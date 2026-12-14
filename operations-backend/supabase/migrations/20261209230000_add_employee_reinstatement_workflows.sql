
-- ============================================================
-- ÉLAN HOMES
-- EMPLOYEE REINSTATEMENT WORKFLOWS
-- Migration: 20261209230000
--
-- Governance:
-- 1. HR Officers submit ordinary employee reinstatement requests.
-- 2. CEO or Director decides ordinary employee requests.
-- 3. Only the serving CEO submits and decides HR Officer
--    reinstatement requests.
-- 4. Reinstatement restores the employee and exactly one
--    eligible suspended department assignment.
-- 5. Management appointments are NOT automatically restored.
-- 6. HR authority is NOT automatically restored.
-- ============================================================
BEGIN;


-- ------------------------------------------------------------
-- 1. Allow reinstatement as a lifecycle request type
-- ------------------------------------------------------------

ALTER TABLE private.employee_lifecycle_requests
    DROP CONSTRAINT employee_lifecycle_requests_request_type_check;

ALTER TABLE private.employee_lifecycle_requests
    ADD CONSTRAINT employee_lifecycle_requests_request_type_check
    CHECK (
        request_type IN (
            'suspension',
            'termination',
            'reinstatement'
        )
    );


-- ------------------------------------------------------------
-- 2. Replace ordinary employee lifecycle submission
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION private.submit_employee_lifecycle_request(
    p_employee_id uuid,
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
    v_employee_status text;
    v_request_id uuid;
    v_assignment_count integer := 0;
BEGIN
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL
       OR NOT private.is_current_hr_officer() THEN
        RAISE EXCEPTION
            'Only a currently authorised HR Officer may submit this request.';
    END IF;

    IF p_request_type IS NULL
       OR p_request_type NOT IN (
           'suspension',
           'termination',
           'reinstatement'
       ) THEN
        RAISE EXCEPTION 'Invalid employee lifecycle request type.';
    END IF;

    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION 'An employee must be selected.';
    END IF;

    IF p_employee_id = v_requester_id THEN
        RAISE EXCEPTION
            'You cannot submit a lifecycle request for yourself.';
    END IF;

    IF p_reason IS NULL
       OR length(trim(p_reason)) < 10 THEN
        RAISE EXCEPTION
            'The reason must contain at least 10 characters.';
    END IF;

    IF p_supporting_details IS NULL
       OR jsonb_typeof(p_supporting_details) <> 'object' THEN
        RAISE EXCEPTION
            'Supporting details must be a JSON object.';
    END IF;

    SELECT e.employment_status
    INTO v_employee_status
    FROM public.employees e
    WHERE e.id = p_employee_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The selected employee does not exist.';
    END IF;

    IF p_request_type IN ('suspension', 'termination')
       AND v_employee_status <> 'active' THEN
        RAISE EXCEPTION
            'Suspension and termination requests require an active employee.';
    END IF;

    IF p_request_type = 'reinstatement'
       AND v_employee_status <> 'suspended' THEN
        RAISE EXCEPTION
            'Only a suspended employee can be considered for reinstatement.';
    END IF;

    -- CEO and Director positions are excluded from this route.
    IF EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
          ON cr.id = ma.role_id
        WHERE ma.employee_id = p_employee_id
          AND cr.role_code IN ('CEO', 'DIRECTOR')
          AND ma.department_id IS NULL
          AND ma.appointment_status IN ('active', 'suspended')
          AND ma.appointment_date <= CURRENT_DATE
          AND (
              ma.end_date IS NULL
              OR ma.end_date >= CURRENT_DATE
          )
    ) THEN
        RAISE EXCEPTION
            'CEO and Director positions cannot be processed through this employee lifecycle route.';
    END IF;

    IF p_request_type = 'reinstatement' THEN

        IF NOT EXISTS (
            SELECT 1
            FROM private.employee_lifecycle_requests lr
            WHERE lr.employee_id = p_employee_id
              AND lr.request_type = 'suspension'
              AND lr.request_status = 'approved'
              AND lr.implemented_at IS NOT NULL
              AND lr.request_subject_type = 'employee'
        ) THEN
            RAISE EXCEPTION
                'No previously approved and implemented ordinary employee suspension was found.';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.department_assignments da
            WHERE da.employee_id = p_employee_id
              AND da.assignment_status = 'active'
        ) THEN
            RAISE EXCEPTION
                'The employee already has an active department assignment.';
        END IF;

        SELECT count(*)
        INTO v_assignment_count
        FROM public.department_assignments da
        JOIN public.departments d
          ON d.id = da.department_id
        WHERE da.employee_id = p_employee_id
          AND da.assignment_status = 'suspended'
          AND d.is_active = true;

        IF v_assignment_count <> 1 THEN
            RAISE EXCEPTION
                'Reinstatement requires exactly one suspended assignment in an active department. Eligible assignments found: %.',
                v_assignment_count;
        END IF;
    END IF;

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
        supporting_details,
        request_subject_type
    )
    VALUES (
        p_employee_id,
        p_request_type,
        'pending',
        v_requester_id,
        trim(p_reason),
        p_supporting_details,
        'employee'
    )
    RETURNING id INTO v_request_id;

    RETURN v_request_id;
END;
$function$;


-- ------------------------------------------------------------
-- 3. Submit HR Officer reinstatement request
--    Only the currently serving CEO may submit this request.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION private.submit_hr_officer_reinstatement_request(
    p_employee_id uuid,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_ceo_id uuid;
    v_employee_status text;
    v_request_id uuid;
    v_assignment_count integer := 0;
BEGIN
    v_ceo_id := private.current_employee_id();

    IF v_ceo_id IS NULL THEN
        RAISE EXCEPTION
            'An authenticated active employee is required.';
    END IF;

    -- Require a currently serving CEO who is also
    -- an active employee.
    IF NOT EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
          ON cr.id = ma.role_id
        JOIN public.employees e
          ON e.id = ma.employee_id
        WHERE ma.employee_id = v_ceo_id
          AND e.employment_status = 'active'
          AND cr.role_code = 'CEO'
          AND ma.department_id IS NULL
          AND ma.appointment_status = 'active'
          AND ma.appointment_date <= CURRENT_DATE
          AND (
              ma.end_date IS NULL
              OR ma.end_date >= CURRENT_DATE
          )
    ) THEN
        RAISE EXCEPTION
            'Only the currently serving CEO may submit an HR Officer reinstatement request.';
    END IF;

    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION 'An HR Officer must be selected.';
    END IF;

    IF p_employee_id = v_ceo_id THEN
        RAISE EXCEPTION
            'The CEO cannot submit an HR Officer reinstatement request for themselves.';
    END IF;

    IF p_reason IS NULL
       OR length(trim(p_reason)) < 10 THEN
        RAISE EXCEPTION
            'The reason must contain at least 10 characters.';
    END IF;

    IF p_supporting_details IS NULL
       OR jsonb_typeof(p_supporting_details) <> 'object' THEN
        RAISE EXCEPTION
            'Supporting details must be a JSON object.';
    END IF;

    SELECT e.employment_status
    INTO v_employee_status
    FROM public.employees e
    WHERE e.id = p_employee_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The selected employee does not exist.';
    END IF;

    IF v_employee_status <> 'suspended' THEN
        RAISE EXCEPTION
            'Only a suspended HR Officer can be considered for reinstatement.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM private.employee_lifecycle_requests lr
        WHERE lr.employee_id = p_employee_id
          AND lr.request_type = 'suspension'
          AND lr.request_status = 'approved'
          AND lr.implemented_at IS NOT NULL
          AND lr.request_subject_type = 'hr_officer'
    ) THEN
        RAISE EXCEPTION
            'No previously approved and implemented HR Officer suspension was found.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM private.hr_authority_appointments haa
        WHERE haa.employee_id = p_employee_id
          AND haa.appointment_status = 'ended'
    ) THEN
        RAISE EXCEPTION
            'The employee does not have the required historical HR authority appointment.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
          ON cr.id = ma.role_id
        WHERE ma.employee_id = p_employee_id
          AND cr.role_code IN ('CEO', 'DIRECTOR')
          AND ma.department_id IS NULL
          AND ma.appointment_status IN ('active', 'suspended')
          AND ma.appointment_date <= CURRENT_DATE
          AND (
              ma.end_date IS NULL
              OR ma.end_date >= CURRENT_DATE
          )
    ) THEN
        RAISE EXCEPTION
            'CEO and Director positions cannot be processed through this HR Officer reinstatement route.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.department_assignments da
        WHERE da.employee_id = p_employee_id
          AND da.assignment_status = 'active'
    ) THEN
        RAISE EXCEPTION
            'The HR Officer already has an active department assignment.';
    END IF;

    SELECT count(*)
    INTO v_assignment_count
    FROM public.department_assignments da
    JOIN public.departments d
      ON d.id = da.department_id
    WHERE da.employee_id = p_employee_id
      AND da.assignment_status = 'suspended'
      AND d.department_code = 'HR'
      AND d.is_active = true;

    IF v_assignment_count <> 1 THEN
        RAISE EXCEPTION
            'HR Officer reinstatement requires exactly one suspended assignment in the active HR department. Eligible assignments found: %.',
            v_assignment_count;
    END IF;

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
        supporting_details,
        request_subject_type
    )
    VALUES (
        p_employee_id,
        'reinstatement',
        'pending',
        v_ceo_id,
        trim(p_reason),
        p_supporting_details,
        'hr_officer'
    )
    RETURNING id INTO v_request_id;

    RETURN v_request_id;
END;
$function$;


-- ------------------------------------------------------------
-- 4. Public wrapper for HR Officer reinstatement submission
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.submit_hr_officer_reinstatement_request(
    p_employee_id uuid,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    RETURN private.submit_hr_officer_reinstatement_request(
        p_employee_id,
        p_reason,
        p_supporting_details
    );
END;
$function$;


-- ------------------------------------------------------------
-- 5. Replace lifecycle decision function
-- ------------------------------------------------------------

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
    v_request record;
    v_employee_status text;
    v_assignment record;
    v_assignment_id uuid;
    v_assignment_department_id uuid;
    v_assignment_count integer := 0;
    v_assignments_updated integer := 0;
    v_management_appointments_updated integer := 0;
    v_hr_authority_appointments_updated integer := 0;
    v_implementation_details jsonb;
BEGIN
    v_decider_id := private.current_employee_id();

    IF v_decider_id IS NULL
       OR NOT private.is_company_executive() THEN
        RAISE EXCEPTION
            'Only a currently serving CEO or Director may decide employee lifecycle requests.';
    END IF;

    IF p_request_id IS NULL THEN
        RAISE EXCEPTION 'A lifecycle request must be selected.';
    END IF;

    -- Explicit NULL checks are required because SQL NOT IN
    -- evaluates to NULL, rather than TRUE, for a NULL input.
    IF p_decision IS NULL
       OR p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION
            'Decision must be approved or rejected.';
    END IF;

    IF p_decision_method IS NULL
       OR p_decision_method NOT IN (
           'meeting',
           'phone',
           'email',
           'written',
           'verbal',
           'system',
           'other'
       ) THEN
        RAISE EXCEPTION 'Invalid decision method.';
    END IF;

    IF p_decision_notes IS NULL
       OR length(trim(p_decision_notes)) < 10 THEN
        RAISE EXCEPTION
            'Decision notes must contain at least 10 characters.';
    END IF;

    SELECT *
    INTO v_request
    FROM private.employee_lifecycle_requests lr
    WHERE lr.id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Lifecycle request not found.';
    END IF;

    IF v_request.request_status <> 'pending' THEN
        RAISE EXCEPTION
            'This lifecycle request has already been decided.';
    END IF;

    IF v_request.request_type IS NULL
       OR v_request.request_type NOT IN (
           'suspension',
           'termination',
           'reinstatement'
       ) THEN
        RAISE EXCEPTION
            'Unsupported lifecycle request type.';
    END IF;

    SELECT e.employment_status
    INTO v_employee_status
    FROM public.employees e
    WHERE e.id = v_request.employee_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'The employee associated with this request no longer exists.';
    END IF;

    IF v_request.request_type IN ('suspension', 'termination')
       AND v_employee_status <> 'active' THEN
        RAISE EXCEPTION
            'Suspension and termination decisions require an active employee.';
    END IF;

    IF v_request.request_type = 'reinstatement'
       AND v_employee_status <> 'suspended' THEN
        RAISE EXCEPTION
            'Reinstatement decisions require a suspended employee.';
    END IF;

    -- CEO and Director employees are excluded from every route.
    IF EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
          ON cr.id = ma.role_id
        WHERE ma.employee_id = v_request.employee_id
          AND cr.role_code IN ('CEO', 'DIRECTOR')
          AND ma.department_id IS NULL
          AND ma.appointment_status IN ('active', 'suspended')
          AND ma.appointment_date <= CURRENT_DATE
          AND (
              ma.end_date IS NULL
              OR ma.end_date >= CURRENT_DATE
          )
    ) THEN
        RAISE EXCEPTION
            'CEO and Director positions cannot be processed through this employee lifecycle workflow.';
    END IF;

    -- HR Officer requests: only the initiating CEO may decide.
    IF v_request.request_subject_type = 'hr_officer' THEN

        IF v_request.requested_by_employee_id
           IS DISTINCT FROM v_decider_id THEN
            RAISE EXCEPTION
                'Only the CEO who submitted this HR Officer request may decide it.';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.management_appointments ma
            JOIN public.company_roles cr
              ON cr.id = ma.role_id
            JOIN public.employees e
              ON e.id = ma.employee_id
            WHERE ma.employee_id = v_decider_id
              AND e.employment_status = 'active'
              AND cr.role_code = 'CEO'
              AND ma.department_id IS NULL
              AND ma.appointment_status = 'active'
              AND ma.appointment_date <= CURRENT_DATE
              AND (
                  ma.end_date IS NULL
                  OR ma.end_date >= CURRENT_DATE
              )
        ) THEN
            RAISE EXCEPTION
                'The initiating employee is no longer the serving CEO.';
        END IF;

    ELSE
        -- Separation of duties for ordinary employee requests.
        IF v_request.requested_by_employee_id = v_decider_id THEN
            RAISE EXCEPTION
                'The person who submitted an ordinary employee request cannot decide it.';
        END IF;
    END IF;

    -- Rejection changes only the request decision fields.
    IF p_decision = 'rejected' THEN

        UPDATE private.employee_lifecycle_requests
        SET request_status = 'rejected',
            decided_by_employee_id = v_decider_id,
            decided_at = now(),
            decision_method = p_decision_method,
            decision_notes = trim(p_decision_notes),
            updated_at = now()
        WHERE id = p_request_id;

        RETURN;
    END IF;


    -- --------------------------------------------------------
    -- REINSTATEMENT
    -- --------------------------------------------------------

    IF v_request.request_type = 'reinstatement' THEN

        IF v_request.request_subject_type IS NULL
           OR v_request.request_subject_type NOT IN (
               'employee',
               'hr_officer'
           ) THEN
            RAISE EXCEPTION
                'Invalid reinstatement request subject type.';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM private.employee_lifecycle_requests lr
            WHERE lr.employee_id = v_request.employee_id
              AND lr.request_type = 'suspension'
              AND lr.request_status = 'approved'
              AND lr.implemented_at IS NOT NULL
              AND lr.request_subject_type = v_request.request_subject_type
        ) THEN
            RAISE EXCEPTION
                'A matching previously approved and implemented suspension could not be verified.';
        END IF;

        IF v_request.request_subject_type = 'hr_officer' THEN
            IF NOT EXISTS (
                SELECT 1
                FROM private.hr_authority_appointments haa
                WHERE haa.employee_id = v_request.employee_id
                  AND haa.appointment_status = 'ended'
            ) THEN
                RAISE EXCEPTION
                    'The required historical HR authority appointment could not be verified.';
            END IF;
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.department_assignments da
            WHERE da.employee_id = v_request.employee_id
              AND da.assignment_status = 'active'
        ) THEN
            RAISE EXCEPTION
                'The employee already has an active department assignment.';
        END IF;

        -- Lock and count eligible suspended assignments.
        -- Ordinary employees: any active department.
        -- HR Officers: active HR department only.

        v_assignment_count := 0;
        v_assignment_id := NULL;
        v_assignment_department_id := NULL;

        FOR v_assignment IN
            SELECT
                da.id,
                da.department_id
            FROM public.department_assignments da
            JOIN public.departments d
              ON d.id = da.department_id
            WHERE da.employee_id = v_request.employee_id
              AND da.assignment_status = 'suspended'
              AND d.is_active = true
              AND (
                  v_request.request_subject_type <> 'hr_officer'
                  OR d.department_code = 'HR'
              )
            ORDER BY da.assigned_at DESC, da.id
            FOR UPDATE OF da
        LOOP
            v_assignment_count := v_assignment_count + 1;
            v_assignment_id := v_assignment.id;
            v_assignment_department_id := v_assignment.department_id;
        END LOOP;

        IF v_assignment_count <> 1 THEN
            RAISE EXCEPTION
                'Reinstatement requires exactly one eligible suspended department assignment. Eligible assignments found: %.',
                v_assignment_count;
        END IF;

        -- Reactivate the employee.
        UPDATE public.employees
        SET employment_status = 'active',
            updated_at = now()
        WHERE id = v_request.employee_id;

        -- Restore exactly one department assignment.
        UPDATE public.department_assignments
        SET assignment_status = 'active',
            ended_at = NULL
        WHERE id = v_assignment_id
          AND employee_id = v_request.employee_id
          AND assignment_status = 'suspended';

        GET DIAGNOSTICS v_assignments_updated = ROW_COUNT;

        IF v_assignments_updated <> 1 THEN
            RAISE EXCEPTION
                'The suspended department assignment could not be restored safely.';
        END IF;

        -- Management appointments remain suspended.
        -- HR authority remains ended and requires a fresh
        -- CEO appointment through the existing HR process.

        v_management_appointments_updated := 0;
        v_hr_authority_appointments_updated := 0;

        v_implementation_details := jsonb_build_object(
            'request_id', p_request_id,
            'request_type', 'reinstatement',
            'request_subject_type', v_request.request_subject_type,
            'employee_id', v_request.employee_id,
            'previous_employment_status', 'suspended',
            'new_employment_status', 'active',
            'department_assignments_updated', v_assignments_updated,
            'restored_department_assignment_id', v_assignment_id,
            'restored_department_id', v_assignment_department_id,
            'management_appointments_updated', 0,
            'hr_authority_appointments_restored', 0,
            'management_appointments_policy',
                'Management appointments are not automatically restored. A new appointment must follow the company appointment process.',
            'hr_authority_policy',
                'HR authority is not automatically restored. The CEO must make a fresh HR authority appointment.'
        );

        UPDATE private.employee_lifecycle_requests
        SET request_status = 'approved',
            decided_by_employee_id = v_decider_id,
            decided_at = now(),
            decision_method = p_decision_method,
            decision_notes = trim(p_decision_notes),
            implemented_by_employee_id = v_decider_id,
            implemented_at = now(),
            implementation_details = v_implementation_details,
            updated_at = now()
        WHERE id = p_request_id;

        RETURN;
    END IF;


    -- --------------------------------------------------------
    -- SUSPENSION
    -- --------------------------------------------------------

    IF v_request.request_type = 'suspension' THEN

        UPDATE public.employees
        SET employment_status = 'suspended',
            updated_at = now()
        WHERE id = v_request.employee_id;

        UPDATE public.department_assignments
        SET assignment_status = 'suspended'
        WHERE employee_id = v_request.employee_id
          AND assignment_status = 'active';

        GET DIAGNOSTICS v_assignments_updated = ROW_COUNT;

        UPDATE public.management_appointments
        SET appointment_status = 'suspended'
        WHERE employee_id = v_request.employee_id
          AND appointment_status = 'active';

        GET DIAGNOSTICS v_management_appointments_updated = ROW_COUNT;

        UPDATE private.hr_authority_appointments
        SET appointment_status = 'ended',
            ended_at = now(),
            ended_by_employee_id = v_decider_id,
            ending_reason =
                'HR authority ended following an approved employee suspension.'
        WHERE employee_id = v_request.employee_id
          AND appointment_status = 'active';

        GET DIAGNOSTICS v_hr_authority_appointments_updated = ROW_COUNT;

        v_implementation_details := jsonb_build_object(
            'request_id', p_request_id,
            'request_type', 'suspension',
            'employee_id', v_request.employee_id,
            'previous_employment_status', 'active',
            'new_employment_status', 'suspended',
            'department_assignments_updated', v_assignments_updated,
            'management_appointments_updated', v_management_appointments_updated,
            'hr_authority_appointments_ended', v_hr_authority_appointments_updated
        );

    -- --------------------------------------------------------
    -- TERMINATION
    -- --------------------------------------------------------

    ELSIF v_request.request_type = 'termination' THEN

        UPDATE public.employees
        SET employment_status = 'terminated',
            updated_at = now()
        WHERE id = v_request.employee_id;

        UPDATE public.department_assignments
        SET assignment_status = 'ended',
            ended_at = GREATEST(now(), assigned_at)
        WHERE employee_id = v_request.employee_id
          AND assignment_status IN ('active', 'suspended');

        GET DIAGNOSTICS v_assignments_updated = ROW_COUNT;

        UPDATE public.management_appointments
        SET appointment_status = 'ended',
            end_date = GREATEST(CURRENT_DATE, appointment_date)
        WHERE employee_id = v_request.employee_id
          AND appointment_status IN ('active', 'suspended');

        GET DIAGNOSTICS v_management_appointments_updated = ROW_COUNT;

        UPDATE private.hr_authority_appointments
        SET appointment_status = 'ended',
            ended_at = now(),
            ended_by_employee_id = v_decider_id,
            ending_reason =
                'HR authority ended following an approved employee termination.'
        WHERE employee_id = v_request.employee_id
          AND appointment_status = 'active';

        GET DIAGNOSTICS v_hr_authority_appointments_updated = ROW_COUNT;

        v_implementation_details := jsonb_build_object(
            'request_id', p_request_id,
            'request_type', 'termination',
            'employee_id', v_request.employee_id,
            'previous_employment_status', 'active',
            'new_employment_status', 'terminated',
            'department_assignments_updated', v_assignments_updated,
            'management_appointments_updated', v_management_appointments_updated,
            'hr_authority_appointments_ended', v_hr_authority_appointments_updated
        );

    END IF;

    -- Record approval and implementation atomically.
    UPDATE private.employee_lifecycle_requests
    SET request_status = 'approved',
        decided_by_employee_id = v_decider_id,
        decided_at = now(),
        decision_method = p_decision_method,
        decision_notes = trim(p_decision_notes),
        implemented_by_employee_id = v_decider_id,
        implemented_at = now(),
        implementation_details = v_implementation_details,
        updated_at = now()
    WHERE id = p_request_id;

END;
$function$;


-- ------------------------------------------------------------
-- 6. Lock down private function execution
-- ------------------------------------------------------------

REVOKE ALL ON FUNCTION
    private.submit_employee_lifecycle_request(uuid, text, text, jsonb)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION
    private.submit_hr_officer_reinstatement_request(uuid, text, jsonb)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION
    private.decide_employee_lifecycle_request(uuid, text, text, text)
FROM PUBLIC, anon, authenticated, service_role;


-- ------------------------------------------------------------
-- 7. Secure public application-facing wrapper
-- ------------------------------------------------------------

REVOKE ALL ON FUNCTION
    public.submit_hr_officer_reinstatement_request(uuid, text, jsonb)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE ON FUNCTION
    public.submit_hr_officer_reinstatement_request(uuid, text, jsonb)
TO authenticated;


-- ------------------------------------------------------------
-- 8. Documentation
-- ------------------------------------------------------------

COMMENT ON FUNCTION
    private.submit_hr_officer_reinstatement_request(uuid, text, jsonb)
IS
'Allows the currently serving CEO to submit a reinstatement request for a previously suspended HR Officer.';

COMMENT ON FUNCTION
    public.submit_hr_officer_reinstatement_request(uuid, text, jsonb)
IS
'Application-facing function for CEO-submitted HR Officer reinstatement requests.';

COMMENT ON FUNCTION
    private.decide_employee_lifecycle_request(uuid, text, text, text)
IS
'Allows an authorised CEO or Director to decide lifecycle requests. Reinstatement restores the employee and one eligible suspended department assignment only. Management appointments and HR authority require fresh appointments.';

COMMIT;
