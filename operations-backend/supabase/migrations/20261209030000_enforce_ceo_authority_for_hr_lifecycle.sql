
BEGIN;

-- ============================================================
-- 0. CLASSIFY LIFECYCLE REQUEST SUBJECTS
-- ============================================================

ALTER TABLE private.employee_lifecycle_requests
ADD COLUMN request_subject_type text NOT NULL DEFAULT 'employee';

ALTER TABLE private.employee_lifecycle_requests
ADD CONSTRAINT employee_lifecycle_requests_subject_type_check
CHECK (request_subject_type IN ('employee', 'hr_officer'));


-- ============================================================
-- 1. ONLY THE ACTIVE CEO MAY INITIATE HR OFFICER DISCIPLINARY
-- ============================================================

CREATE OR REPLACE FUNCTION private.submit_hr_officer_lifecycle_request(
    p_request_type text,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_requester_id uuid;
    v_hr_employee_id uuid;
    v_request_id uuid;
BEGIN
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL THEN
        RAISE EXCEPTION
            'Only the active CEO may initiate an HR disciplinary request.';
    END IF;

    -- Require a currently serving CEO appointment.
    IF NOT EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
            ON cr.id = ma.role_id
        WHERE ma.employee_id = v_requester_id
          AND ma.appointment_status = 'active'
          AND ma.department_id IS NULL
          AND ma.appointment_date <= current_date
          AND (
              ma.end_date IS NULL
              OR ma.end_date >= current_date
          )
          AND cr.role_code = 'CEO'
    ) THEN
        RAISE EXCEPTION
            'Only the active CEO may initiate an HR disciplinary request.';
    END IF;

    IF p_request_type IS NULL
       OR p_request_type NOT IN ('suspension', 'termination') THEN
        RAISE EXCEPTION
            'Request type must be suspension or termination.';
    END IF;

    IF p_reason IS NULL OR length(trim(p_reason)) < 10 THEN
        RAISE EXCEPTION
            'The reason must contain at least 10 characters.';
    END IF;

    IF p_supporting_details IS NULL
       OR jsonb_typeof(p_supporting_details) <> 'object' THEN
        RAISE EXCEPTION
            'Supporting details must be a JSON object.';
    END IF;

    -- Lock and verify the current HR Officer.
    SELECT ha.employee_id
    INTO v_hr_employee_id
    FROM private.hr_authority_appointments ha
    JOIN public.employees e
        ON e.id = ha.employee_id
    JOIN public.department_assignments da
        ON da.employee_id = e.id
    JOIN public.departments d
        ON d.id = da.department_id
    WHERE ha.appointment_status = 'active'
      AND e.employment_status = 'active'
      AND da.assignment_status = 'active'
      AND d.department_code = 'HR'
      AND d.is_active = true
    FOR UPDATE OF ha, e, da, d;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'There is no active HR Officer to process.';
    END IF;

    IF v_hr_employee_id = v_requester_id THEN
        RAISE EXCEPTION
            'The CEO cannot initiate a disciplinary request against themselves.';
    END IF;

    -- Prevent duplicate pending requests.
    IF EXISTS (
        SELECT 1
        FROM private.employee_lifecycle_requests lr
        WHERE lr.employee_id = v_hr_employee_id
          AND lr.request_status = 'pending'
    ) THEN
        RAISE EXCEPTION
            'The HR Officer already has a pending lifecycle request.';
    END IF;

    -- Explicitly classify this as an HR Officer case.
    INSERT INTO private.employee_lifecycle_requests (
        employee_id,
        request_type,
        request_status,
        request_subject_type,
        requested_by_employee_id,
        reason,
        supporting_details
    )
    VALUES (
        v_hr_employee_id,
        p_request_type,
        'pending',
        'hr_officer',
        v_requester_id,
        trim(p_reason),
        p_supporting_details
    )
    RETURNING id INTO v_request_id;

    RETURN v_request_id;
END;
$function$;


-- ============================================================
-- 2. CEO MAKES THE FINAL DECISION ON HR OFFICER CASES
-- ============================================================

CREATE OR REPLACE FUNCTION private.decide_employee_lifecycle_request(
    p_request_id uuid,
    p_decision text,
    p_decision_method text,
    p_decision_notes text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_decider_id uuid;
    v_employee_id uuid;
    v_requester_id uuid;
    v_request_status text;
    v_request_subject_type text;
    v_employee_status text;
    v_target_role text;
BEGIN
    v_decider_id := private.current_employee_id();

    IF v_decider_id IS NULL
       OR NOT private.is_company_executive() THEN
        RAISE EXCEPTION
            'Only an active CEO or Director may decide ordinary employee lifecycle requests.';
    END IF;

    IF p_decision IS NULL
       OR p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION
            'Decision must be approved or rejected.';
    END IF;

    IF p_decision_method IS NULL
       OR p_decision_method NOT IN (
           'meeting', 'phone', 'email',
           'written', 'verbal', 'system', 'other'
       ) THEN
        RAISE EXCEPTION
            'A valid decision method is required.';
    END IF;

    IF p_decision_notes IS NULL
       OR length(trim(p_decision_notes)) < 10 THEN
        RAISE EXCEPTION
            'Decision notes must contain at least 10 characters.';
    END IF;

    -- Lock and retrieve the request, including its classification.
    SELECT
        lr.employee_id,
        lr.requested_by_employee_id,
        lr.request_status,
        lr.request_subject_type
    INTO
        v_employee_id,
        v_requester_id,
        v_request_status,
        v_request_subject_type
    FROM private.employee_lifecycle_requests lr
    WHERE lr.id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Lifecycle request not found.';
    END IF;

    IF v_request_status <> 'pending' THEN
        RAISE EXCEPTION
            'Only pending lifecycle requests can be decided.';
    END IF;

    -- Lock and recheck the target employee.
    SELECT e.employment_status
    INTO v_employee_status
    FROM public.employees e
    WHERE e.id = v_employee_id
    FOR UPDATE;

    IF NOT FOUND OR v_employee_status <> 'active' THEN
        RAISE EXCEPTION
            'The target employee is no longer active.';
    END IF;

    -- CEO and Director disciplinary cases remain outside this workflow.
    SELECT cr.role_code
    INTO v_target_role
    FROM public.management_appointments ma
    JOIN public.company_roles cr
        ON cr.id = ma.role_id
    WHERE ma.employee_id = v_employee_id
      AND ma.appointment_status = 'active'
      AND ma.department_id IS NULL
      AND ma.appointment_date <= current_date
      AND (
          ma.end_date IS NULL
          OR ma.end_date >= current_date
      )
      AND cr.role_code IN ('CEO', 'DIRECTOR')
    LIMIT 1;

    IF v_target_role IS NOT NULL THEN
        RAISE EXCEPTION
            'CEO and Director disciplinary matters are outside this lifecycle workflow.';
    END IF;

    -- HR Officer disciplinary cases:
    -- The initiating CEO must make the final decision.
    IF v_request_subject_type = 'hr_officer' THEN

        IF v_requester_id <> v_decider_id THEN
            RAISE EXCEPTION
                'Only the CEO who initiated the HR Officer disciplinary request may make the final decision.';
        END IF;

        -- The same person must still hold the active CEO appointment.
        IF NOT EXISTS (
            SELECT 1
            FROM public.management_appointments ma
            JOIN public.company_roles cr
                ON cr.id = ma.role_id
            WHERE ma.employee_id = v_decider_id
              AND ma.appointment_status = 'active'
              AND ma.department_id IS NULL
              AND ma.appointment_date <= current_date
              AND (
                  ma.end_date IS NULL
                  OR ma.end_date >= current_date
              )
              AND cr.role_code = 'CEO'
        ) THEN
            RAISE EXCEPTION
                'Only the currently serving CEO may make the final decision on an HR Officer disciplinary request.';
        END IF;

    ELSE

        -- Ordinary employee cases retain separation of duties.
        IF v_requester_id = v_decider_id THEN
            RAISE EXCEPTION
                'The person who submitted an ordinary employee lifecycle request cannot decide it.';
        END IF;

    END IF;

    -- Record the decision.
    UPDATE private.employee_lifecycle_requests
    SET
        request_status = p_decision,
        decided_by_employee_id = v_decider_id,
        decided_at = now(),
        decision_method = p_decision_method,
        decision_notes = trim(p_decision_notes),
        updated_at = now()
    WHERE id = p_request_id;

END;
$function$;

COMMIT;
