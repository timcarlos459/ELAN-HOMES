
-- =========================================================
-- ÉLAN HOMES
-- EMPLOYEE LIFECYCLE WORKFLOWS
-- MIGRATION: 20261209010000
-- =========================================================


-- =========================================================
-- STEP 1: PREVENT DUPLICATE PENDING REQUESTS
-- =========================================================

CREATE UNIQUE INDEX one_pending_lifecycle_request_per_employee
ON private.employee_lifecycle_requests (employee_id)
WHERE request_status = 'pending';


-- =========================================================
-- STEP 2: SECURE HR LIFECYCLE REQUEST SUBMISSION
-- =========================================================

CREATE OR REPLACE FUNCTION private.submit_employee_lifecycle_request(
    p_employee_id uuid,
    p_request_type text,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_requester_id uuid;
    v_target_status text;
    v_target_role text;
    v_request_id uuid;
BEGIN
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL
       OR NOT private.is_current_hr_officer() THEN
        RAISE EXCEPTION
            'Only the authorised HR Officer may submit ordinary lifecycle requests.';
    END IF;

    IF p_request_type IS NULL
       OR p_request_type NOT IN ('suspension', 'termination') THEN
        RAISE EXCEPTION
            'Request type must be suspension or termination.';
    END IF;

    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION 'An employee must be selected.';
    END IF;

    IF p_employee_id = v_requester_id THEN
        RAISE EXCEPTION
            'HR cannot submit a disciplinary request against themselves.';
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

    -- Lock and verify the target employee.
    SELECT e.employment_status
    INTO v_target_status
    FROM public.employees e
    WHERE e.id = p_employee_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The selected employee does not exist.';
    END IF;

    IF v_target_status <> 'active' THEN
        RAISE EXCEPTION
            'Only active employees may receive a lifecycle request.';
    END IF;

    -- Check whether the target currently holds a valid executive appointment.
    SELECT cr.role_code
    INTO v_target_role
    FROM public.management_appointments ma
    JOIN public.company_roles cr
        ON cr.id = ma.role_id
    WHERE ma.employee_id = p_employee_id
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
            'CEO and Director disciplinary matters require higher governance authority.';
    END IF;

    -- Prevent duplicate pending requests.
    IF EXISTS (
        SELECT 1
        FROM private.employee_lifecycle_requests lr
        WHERE lr.employee_id = p_employee_id
          AND lr.request_status = 'pending'
    ) THEN
        RAISE EXCEPTION
            'This employee already has a pending lifecycle request.';
    END IF;

    INSERT INTO private.employee_lifecycle_requests (
        employee_id,
        request_type,
        request_status,
        requested_by_employee_id,
        reason,
        supporting_details
    )
    VALUES (
        p_employee_id,
        p_request_type,
        'pending',
        v_requester_id,
        trim(p_reason),
        p_supporting_details
    )
    RETURNING id INTO v_request_id;

    RETURN v_request_id;
END;
$function$;


REVOKE ALL PRIVILEGES
ON FUNCTION private.submit_employee_lifecycle_request(uuid, text, text, jsonb)
FROM PUBLIC, anon, authenticated, service_role;


-- Authenticated users call only the public RPC wrapper.
CREATE OR REPLACE FUNCTION public.submit_employee_lifecycle_request(
    p_employee_id uuid,
    p_request_type text,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT private.submit_employee_lifecycle_request(
        p_employee_id,
        p_request_type,
        p_reason,
        p_supporting_details
    );
$function$;


REVOKE ALL PRIVILEGES
ON FUNCTION public.submit_employee_lifecycle_request(uuid, text, text, jsonb)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE
ON FUNCTION public.submit_employee_lifecycle_request(uuid, text, text, jsonb)
TO authenticated;


-- =========================================================
-- STEP 3: EXECUTIVE-INITIATED HR OFFICER LIFECYCLE REQUEST
-- =========================================================

CREATE OR REPLACE FUNCTION private.submit_hr_officer_lifecycle_request(
    p_request_type text,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_requester_id uuid;
    v_hr_employee_id uuid;
    v_request_id uuid;
BEGIN
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL
       OR NOT private.is_company_executive() THEN
        RAISE EXCEPTION
            'Only an active CEO or Director may initiate an HR disciplinary request.';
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
            'An executive cannot initiate a disciplinary request against themselves.';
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

    INSERT INTO private.employee_lifecycle_requests (
        employee_id,
        request_type,
        request_status,
        requested_by_employee_id,
        reason,
        supporting_details
    )
    VALUES (
        v_hr_employee_id,
        p_request_type,
        'pending',
        v_requester_id,
        trim(p_reason),
        p_supporting_details
    )
    RETURNING id INTO v_request_id;

    RETURN v_request_id;
END;
$function$;


REVOKE ALL PRIVILEGES
ON FUNCTION private.submit_hr_officer_lifecycle_request(text, text, jsonb)
FROM PUBLIC, anon, authenticated, service_role;


CREATE OR REPLACE FUNCTION public.submit_hr_officer_lifecycle_request(
    p_request_type text,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT private.submit_hr_officer_lifecycle_request(
        p_request_type,
        p_reason,
        p_supporting_details
    );
$function$;


REVOKE ALL PRIVILEGES
ON FUNCTION public.submit_hr_officer_lifecycle_request(text, text, jsonb)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE
ON FUNCTION public.submit_hr_officer_lifecycle_request(text, text, jsonb)
TO authenticated;


-- =========================================================
-- STEP 4: SECURE EXECUTIVE LIFECYCLE DECISION
-- =========================================================

CREATE OR REPLACE FUNCTION private.decide_employee_lifecycle_request(
    p_request_id uuid,
    p_decision text,
    p_decision_method text,
    p_decision_notes text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_decider_id uuid;
    v_employee_id uuid;
    v_requester_id uuid;
    v_request_status text;
    v_employee_status text;
    v_target_role text;
    v_is_hr_officer boolean;
BEGIN
    v_decider_id := private.current_employee_id();

    IF v_decider_id IS NULL
       OR NOT private.is_company_executive() THEN
        RAISE EXCEPTION
            'Only an active CEO or Director may decide lifecycle requests.';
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

    -- Lock and retrieve the request.
    SELECT
        lr.employee_id,
        lr.requested_by_employee_id,
        lr.request_status
    INTO
        v_employee_id,
        v_requester_id,
        v_request_status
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

    -- The requester cannot decide their own request.
    IF v_requester_id = v_decider_id THEN
        RAISE EXCEPTION
            'The person who submitted a request cannot decide it.';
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

    -- Check whether the target currently holds a valid executive appointment.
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
            'CEO and Director disciplinary matters require higher governance authority.';
    END IF;

    -- Identify whether the target is the current HR Officer.
    SELECT EXISTS (
        SELECT 1
        FROM private.hr_authority_appointments ha
        JOIN public.employees e
            ON e.id = ha.employee_id
        JOIN public.department_assignments da
            ON da.employee_id = e.id
        JOIN public.departments d
            ON d.id = da.department_id
        WHERE ha.employee_id = v_employee_id
          AND ha.appointment_status = 'active'
          AND e.employment_status = 'active'
          AND da.assignment_status = 'active'
          AND d.department_code = 'HR'
          AND d.is_active = true
    )
    INTO v_is_hr_officer;

    -- HR Officer cases must originate from a currently serving executive.
    IF v_is_hr_officer
       AND NOT EXISTS (
           SELECT 1
           FROM public.employees e
           JOIN public.management_appointments ma
               ON ma.employee_id = e.id
           JOIN public.company_roles cr
               ON cr.id = ma.role_id
           WHERE e.id = v_requester_id
             AND e.employment_status = 'active'
             AND ma.appointment_status = 'active'
             AND ma.department_id IS NULL
             AND ma.appointment_date <= current_date
             AND (
                 ma.end_date IS NULL
                 OR ma.end_date >= current_date
             )
             AND cr.role_code IN ('CEO', 'DIRECTOR')
       ) THEN
        RAISE EXCEPTION
            'HR Officer disciplinary requests must be initiated by a currently serving CEO or Director.';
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


REVOKE ALL PRIVILEGES
ON FUNCTION private.decide_employee_lifecycle_request(uuid, text, text, text)
FROM PUBLIC, anon, authenticated, service_role;


CREATE OR REPLACE FUNCTION public.decide_employee_lifecycle_request(
    p_request_id uuid,
    p_decision text,
    p_decision_method text,
    p_decision_notes text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT private.decide_employee_lifecycle_request(
        p_request_id,
        p_decision,
        p_decision_method,
        p_decision_notes
    );
$function$;


REVOKE ALL PRIVILEGES
ON FUNCTION public.decide_employee_lifecycle_request(uuid, text, text, text)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE
ON FUNCTION public.decide_employee_lifecycle_request(uuid, text, text, text)
TO authenticated;
