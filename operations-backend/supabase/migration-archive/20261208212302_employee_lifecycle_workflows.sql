-- =========================================================
-- STEP 0: PREVENT DUPLICATE PENDING LIFECYCLE REQUESTS
-- =========================================================

CREATE UNIQUE INDEX one_pending_lifecycle_request_per_employee
ON private.employee_lifecycle_requests (employee_id)
WHERE request_status = 'pending';

-- =========================================================
-- EMPLOYEE LIFECYCLE WORKFLOWS
-- STEP 1: SECURE HR REQUEST SUBMISSION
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
    -- Identify the authenticated employee.
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL THEN
        RAISE EXCEPTION 'An active employee account is required.';
    END IF;

    -- Only the current authorised HR Officer may submit.
    IF NOT private.is_current_hr_officer() THEN
        RAISE EXCEPTION 'Only the authorised HR Officer may submit lifecycle requests.';
    END IF;

    -- Validate request type.
    IF p_request_type IS NULL
       OR p_request_type NOT IN ('suspension', 'termination') THEN
        RAISE EXCEPTION 'Request type must be suspension or termination.';
    END IF;

    -- Validate target employee.
    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION 'An employee must be selected.';
    END IF;

    IF p_employee_id = v_requester_id THEN
        RAISE EXCEPTION 'HR cannot submit a disciplinary request against themselves.';
    END IF;

    -- Require a meaningful reason.
    IF p_reason IS NULL OR length(trim(p_reason)) < 10 THEN
        RAISE EXCEPTION 'The reason must contain at least 10 characters.';
    END IF;

    -- Supporting details must be a JSON object.
    IF p_supporting_details IS NULL
       OR jsonb_typeof(p_supporting_details) <> 'object' THEN
        RAISE EXCEPTION 'Supporting details must be a JSON object.';
    END IF;

    -- Lock the target employee record.
    SELECT e.employment_status
    INTO v_target_status
    FROM public.employees e
    WHERE e.id = p_employee_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The selected employee does not exist.';
    END IF;

    -- The employee must currently be active.
    IF v_target_status <> 'active' THEN
        RAISE EXCEPTION 'Only active employees may receive a suspension or termination request.';
    END IF;

    -- Identify whether the target holds an executive appointment.
    SELECT cr.role_code
    INTO v_target_role
    FROM public.management_appointments ma
    JOIN public.company_roles cr
      ON cr.id = ma.role_id
    WHERE ma.employee_id = p_employee_id
      AND ma.appointment_status = 'active'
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
        RAISE EXCEPTION 'This employee already has a pending lifecycle request.';
    END IF;

    -- Create the request using the authenticated employee identity.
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

-- Private implementation is not directly executable by clients.
REVOKE ALL PRIVILEGES
ON FUNCTION private.submit_employee_lifecycle_request(uuid, text, text, jsonb)
FROM PUBLIC, anon, authenticated, service_role;

-- =========================================================
-- STEP 2: PUBLIC RPC WRAPPER
-- =========================================================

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

-- Only authenticated users may call this RPC.
REVOKE ALL PRIVILEGES
ON FUNCTION public.submit_employee_lifecycle_request(uuid, text, text, jsonb)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE
ON FUNCTION public.submit_employee_lifecycle_request(uuid, text, text, jsonb)
TO authenticated;

-- =========================================================
-- STEP 3: SECURE LIFECYCLE REQUEST DECISION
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
    v_request_status text;
    v_employee_status text;
    v_target_role text;
BEGIN
    -- Identify the authenticated executive.
    v_decider_id := private.current_employee_id();

    IF v_decider_id IS NULL
       OR NOT private.is_company_executive() THEN
        RAISE EXCEPTION 'Only an active CEO or Director may decide lifecycle requests.';
    END IF;

    -- Validate the decision.
    IF p_decision IS NULL
       OR p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Decision must be approved or rejected.';
    END IF;

    -- Validate the decision method.
    IF p_decision_method IS NULL
       OR p_decision_method NOT IN (
           'meeting', 'phone', 'email',
           'written', 'verbal', 'system', 'other'
       ) THEN
        RAISE EXCEPTION 'A valid decision method is required.';
    END IF;

    -- Require meaningful decision notes.
    IF p_decision_notes IS NULL
       OR length(trim(p_decision_notes)) < 10 THEN
        RAISE EXCEPTION 'Decision notes must contain at least 10 characters.';
    END IF;

    -- Lock the request so it cannot be decided twice concurrently.
    SELECT
        lr.employee_id,
        lr.request_status
    INTO
        v_employee_id,
        v_request_status
    FROM private.employee_lifecycle_requests lr
    WHERE lr.id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Lifecycle request not found.';
    END IF;

    IF v_request_status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending lifecycle requests can be decided.';
    END IF;

    -- An executive cannot decide their own disciplinary case.
    IF v_employee_id = v_decider_id THEN
        RAISE EXCEPTION 'Executives cannot decide their own disciplinary cases.';
    END IF;

    -- Lock and recheck the target employee.
    SELECT e.employment_status
    INTO v_employee_status
    FROM public.employees e
    WHERE e.id = v_employee_id
    FOR UPDATE;

    IF NOT FOUND OR v_employee_status <> 'active' THEN
        RAISE EXCEPTION 'The target employee is no longer active.';
    END IF;

    -- Recheck that the target is not currently CEO or Director.
    SELECT cr.role_code
    INTO v_target_role
    FROM public.management_appointments ma
    JOIN public.company_roles cr
      ON cr.id = ma.role_id
    WHERE ma.employee_id = v_employee_id
      AND ma.appointment_status = 'active'
      AND cr.role_code IN ('CEO', 'DIRECTOR')
    LIMIT 1;

    IF v_target_role IS NOT NULL THEN
        RAISE EXCEPTION
            'CEO and Director disciplinary matters require higher governance authority.';
    END IF;

    -- Record the decision using the authenticated executive identity.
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


-- =========================================================
-- STEP 4: PUBLIC RPC WRAPPER
-- =========================================================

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
