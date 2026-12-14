
BEGIN;

-- ============================================================
-- 1. ALLOW REINSTATEMENT REQUESTS
-- ============================================================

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


-- ============================================================
-- 2. ORDINARY EMPLOYEE REQUEST SUBMISSION
-- ============================================================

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
    v_target_status text;
    v_target_role text;
    v_request_id uuid;
    v_assignment_count integer;
BEGIN
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL
       OR NOT private.is_current_hr_officer() THEN
        RAISE EXCEPTION
            'Only the authorised HR Officer may submit ordinary lifecycle requests.';
    END IF;

    IF p_request_type IS NULL
       OR p_request_type NOT IN (
           'suspension',
           'termination',
           'reinstatement'
       ) THEN
        RAISE EXCEPTION
            'Invalid lifecycle request type.';
    END IF;

    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION 'An employee must be selected.';
    END IF;

    IF p_employee_id = v_requester_id THEN
        RAISE EXCEPTION
            'HR cannot submit a lifecycle request against themselves.';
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

    SELECT e.employment_status
    INTO v_target_status
    FROM public.employees e
    WHERE e.id = p_employee_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The selected employee does not exist.';
    END IF;

    -- Exclude current and suspended executive appointments.
    SELECT cr.role_code
    INTO v_target_role
    FROM public.management_appointments ma
    JOIN public.company_roles cr
        ON cr.id = ma.role_id
    WHERE ma.employee_id = p_employee_id
      AND ma.appointment_status IN ('active', 'suspended')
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
            'CEO and Director lifecycle matters require higher governance authority.';
    END IF;

    IF p_request_type = 'reinstatement' THEN

        IF v_target_status <> 'suspended' THEN
            RAISE EXCEPTION
                'Only suspended employees may receive reinstatement requests.';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM private.employee_lifecycle_requests lr
            WHERE lr.employee_id = p_employee_id
              AND lr.request_type = 'suspension'
              AND lr.request_subject_type = 'employee'
              AND lr.request_status = 'approved'
              AND lr.implemented_at IS NOT NULL
        ) THEN
            RAISE EXCEPTION
                'No approved ordinary employee suspension was found.';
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
                'Reinstatement requires exactly one suspended assignment in an active department.';
        END IF;

    ELSE

        IF v_target_status <> 'active' THEN
            RAISE EXCEPTION
                'Only active employees may receive suspension or termination requests.';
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
        request_subject_type,
        requested_by_employee_id,
        reason,
        supporting_details
    )
    VALUES (
        p_employee_id,
        p_request_type,
        'pending',
        'employee',
        v_requester_id,
        trim(p_reason),
        p_supporting_details
    )
    RETURNING id INTO v_request_id;

    RETURN v_request_id;
END;
$function$;


-- ============================================================
-- 3. CEO HR OFFICER REINSTATEMENT SUBMISSION
-- ============================================================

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
    v_requester_id uuid;
    v_target_status text;
    v_request_id uuid;
    v_assignment_count integer;
BEGIN
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL
       OR NOT EXISTS (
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
            'Only the currently serving CEO may initiate HR Officer reinstatement.';
    END IF;

    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION 'A former HR Officer must be selected.';
    END IF;

    IF p_employee_id = v_requester_id THEN
        RAISE EXCEPTION
            'The CEO cannot submit a reinstatement request against themselves.';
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

    SELECT e.employment_status
    INTO v_target_status
    FROM public.employees e
    WHERE e.id = p_employee_id
    FOR UPDATE;

    IF NOT FOUND OR v_target_status <> 'suspended' THEN
        RAISE EXCEPTION
            'The selected former HR Officer must have suspended employment status.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM private.employee_lifecycle_requests lr
        WHERE lr.employee_id = p_employee_id
          AND lr.request_type = 'suspension'
          AND lr.request_subject_type = 'hr_officer'
          AND lr.request_status = 'approved'
          AND lr.implemented_at IS NOT NULL
    ) THEN
        RAISE EXCEPTION
            'No approved HR Officer suspension was found.';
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
            'The former HR Officer must have exactly one suspended assignment in an active HR department.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM private.hr_authority_appointments ha
        WHERE ha.employee_id = p_employee_id
          AND ha.appointment_status = 'ended'
    ) THEN
        RAISE EXCEPTION
            'No previous ended HR authority appointment was found.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM private.employee_lifecycle_requests lr
        WHERE lr.employee_id = p_employee_id
          AND lr.request_status = 'pending'
    ) THEN
        RAISE EXCEPTION
            'This former HR Officer already has a pending lifecycle request.';
    END IF;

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
        p_employee_id,
        'reinstatement',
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
-- 4. PUBLIC HR OFFICER REINSTATEMENT WRAPPER
-- ============================================================

CREATE OR REPLACE FUNCTION public.submit_hr_officer_reinstatement_request(
    p_employee_id uuid,
    p_reason text,
    p_supporting_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT private.submit_hr_officer_reinstatement_request(
        p_employee_id,
        p_reason,
        p_supporting_details
    );
$function$;


-- ============================================================
-- 5. LIFECYCLE DECISION AND IMPLEMENTATION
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
    v_request_type text;
    v_employee_status text;
    v_target_role text;

    v_assignment_count integer := 0;
    v_management_count integer := 0;
    v_hr_authority_count integer := 0;

    v_restored_assignment_id uuid;
    v_restored_department_id uuid;

    v_assignment record;
BEGIN
    -- 1. Verify decision-maker.
    v_decider_id := private.current_employee_id();

    IF v_decider_id IS NULL
       OR NOT private.is_company_executive() THEN
        RAISE EXCEPTION
            'Only an active CEO or Director may decide ordinary employee lifecycle requests.';
    END IF;

    -- 2. Validate decision.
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

    -- 3. Lock and retrieve request.
    SELECT
        lr.employee_id,
        lr.requested_by_employee_id,
        lr.request_status,
        lr.request_subject_type,
        lr.request_type
    INTO
        v_employee_id,
        v_requester_id,
        v_request_status,
        v_request_subject_type,
        v_request_type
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

    IF v_request_type NOT IN (
        'suspension', 'termination', 'reinstatement'
    ) THEN
        RAISE EXCEPTION
            'Unsupported employee lifecycle request type.';
    END IF;

    -- 4. Lock and validate target employee.
    SELECT e.employment_status
    INTO v_employee_status
    FROM public.employees e
    WHERE e.id = v_employee_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The target employee no longer exists.';
    END IF;

    IF v_request_type = 'reinstatement' THEN

        IF v_employee_status <> 'suspended' THEN
            RAISE EXCEPTION
                'The target employee must still be suspended.';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM private.employee_lifecycle_requests lr
            WHERE lr.employee_id = v_employee_id
              AND lr.request_type = 'suspension'
              AND lr.request_subject_type = v_request_subject_type
              AND lr.request_status = 'approved'
              AND lr.implemented_at IS NOT NULL
        ) THEN
            RAISE EXCEPTION
                'A matching approved and implemented suspension was not found.';
        END IF;

    ELSE

        IF v_employee_status <> 'active' THEN
            RAISE EXCEPTION
                'The target employee is no longer active.';
        END IF;

    END IF;

    -- 5. CEO and Director appointments are excluded from
    --    every route, including reinstatement.
    SELECT cr.role_code
    INTO v_target_role
    FROM public.management_appointments ma
    JOIN public.company_roles cr
        ON cr.id = ma.role_id
    WHERE ma.employee_id = v_employee_id
      AND ma.appointment_status IN ('active', 'suspended')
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
            'CEO and Director lifecycle matters are outside this workflow.';
    END IF;

    -- 6. Preserve approval governance.
    IF v_request_subject_type = 'hr_officer' THEN

        IF v_requester_id <> v_decider_id THEN
            RAISE EXCEPTION
                'Only the CEO who initiated the HR Officer request may make the final decision.';
        END IF;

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
                'Only the currently serving CEO may decide an HR Officer request.';
        END IF;

    ELSE

        IF v_requester_id = v_decider_id THEN
            RAISE EXCEPTION
                'The person who submitted an ordinary employee lifecycle request cannot decide it.';
        END IF;

    END IF;

    -- 7. Rejection records the decision without implementation.
    IF p_decision = 'rejected' THEN

        UPDATE private.employee_lifecycle_requests
        SET
            request_status = 'rejected',
            decided_by_employee_id = v_decider_id,
            decided_at = now(),
            decision_method = p_decision_method,
            decision_notes = trim(p_decision_notes),
            updated_at = now()
        WHERE id = p_request_id;

        RETURN;
    END IF;

    -- ========================================================
    -- 8. REINSTATEMENT
    -- ========================================================

    IF v_request_type = 'reinstatement' THEN

        -- Lock every eligible suspended assignment.
        -- Reinstatement must have exactly one eligible assignment.
        FOR v_assignment IN
            SELECT da.id, da.department_id
            FROM public.department_assignments da
            JOIN public.departments d
                ON d.id = da.department_id
            WHERE da.employee_id = v_employee_id
              AND da.assignment_status = 'suspended'
              AND d.is_active = true
              AND (
                  v_request_subject_type <> 'hr_officer'
                  OR d.department_code = 'HR'
              )
            ORDER BY da.assigned_at DESC, da.id
            FOR UPDATE OF da
        LOOP
            v_assignment_count := v_assignment_count + 1;

            v_restored_assignment_id := v_assignment.id;
            v_restored_department_id := v_assignment.department_id;
        END LOOP;

        IF v_assignment_count <> 1 THEN
            RAISE EXCEPTION
                'Reinstatement requires exactly one eligible suspended department assignment.';
        END IF;

        -- Prevent conflict with an existing active assignment.
        IF EXISTS (
            SELECT 1
            FROM public.department_assignments da
            WHERE da.employee_id = v_employee_id
              AND da.assignment_status = 'active'
        ) THEN
            RAISE EXCEPTION
                'The employee already has an active department assignment.';
        END IF;

        -- Restore the original assignment.
        UPDATE public.department_assignments
        SET assignment_status = 'active'
        WHERE id = v_restored_assignment_id
          AND assignment_status = 'suspended';

        GET DIAGNOSTICS v_assignment_count = ROW_COUNT;

        IF v_assignment_count <> 1 THEN
            RAISE EXCEPTION
                'The previous department assignment could not be restored.';
        END IF;

        -- Reactivate employment.
        UPDATE public.employees
        SET
            employment_status = 'active',
            updated_at = now()
        WHERE id = v_employee_id
          AND employment_status = 'suspended';

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Employee reinstatement could not be completed.';
        END IF;

    -- ========================================================
    -- 9. SUSPENSION
    -- ========================================================

    ELSIF v_request_type = 'suspension' THEN

        UPDATE public.employees
        SET
            employment_status = 'suspended',
            updated_at = now()
        WHERE id = v_employee_id;

        UPDATE public.department_assignments
        SET assignment_status = 'suspended'
        WHERE employee_id = v_employee_id
          AND assignment_status = 'active';

        GET DIAGNOSTICS v_assignment_count = ROW_COUNT;

        UPDATE public.management_appointments
        SET appointment_status = 'suspended'
        WHERE employee_id = v_employee_id
          AND appointment_status = 'active';

        GET DIAGNOSTICS v_management_count = ROW_COUNT;

        UPDATE private.hr_authority_appointments
        SET
            appointment_status = 'ended',
            ended_at = now(),
            ended_by_employee_id = v_decider_id,
            ending_reason = format(
                'Approved suspension request %s: %s',
                p_request_id,
                trim(p_decision_notes)
            ),
            updated_at = now()
        WHERE employee_id = v_employee_id
          AND appointment_status = 'active';

        GET DIAGNOSTICS v_hr_authority_count = ROW_COUNT;

    -- ========================================================
    -- 10. TERMINATION
    -- ========================================================

    ELSIF v_request_type = 'termination' THEN

        UPDATE public.employees
        SET
            employment_status = 'terminated',
            updated_at = now()
        WHERE id = v_employee_id;

        UPDATE public.department_assignments da
        SET
            assignment_status = 'ended',
            ended_at = GREATEST(now(), da.assigned_at)
        WHERE da.employee_id = v_employee_id
          AND da.assignment_status IN ('active', 'suspended');

        GET DIAGNOSTICS v_assignment_count = ROW_COUNT;

        UPDATE public.management_appointments ma
        SET
            appointment_status = 'ended',
            end_date = GREATEST(current_date, ma.appointment_date)
        WHERE ma.employee_id = v_employee_id
          AND ma.appointment_status IN ('active', 'suspended');

        GET DIAGNOSTICS v_management_count = ROW_COUNT;

        UPDATE private.hr_authority_appointments
        SET
            appointment_status = 'ended',
            ended_at = now(),
            ended_by_employee_id = v_decider_id,
            ending_reason = format(
                'Approved termination request %s: %s',
                p_request_id,
                trim(p_decision_notes)
            ),
            updated_at = now()
        WHERE employee_id = v_employee_id
          AND appointment_status = 'active';

        GET DIAGNOSTICS v_hr_authority_count = ROW_COUNT;

    END IF;

    -- ========================================================
    -- 11. RECORD DECISION AND IMPLEMENTATION AUDIT
    -- ========================================================

    UPDATE private.employee_lifecycle_requests
    SET
        request_status = 'approved',
        decided_by_employee_id = v_decider_id,
        decided_at = now(),
        decision_method = p_decision_method,
        decision_notes = trim(p_decision_notes),

        implemented_by_employee_id = v_decider_id,
        implemented_at = now(),

        implementation_details = jsonb_build_object(
            'request_id', p_request_id,
            'request_type', v_request_type,
            'request_subject_type', v_request_subject_type,
            'employee_id', v_employee_id,
            'previous_employment_status', v_employee_status,
            'new_employment_status',
                CASE
                    WHEN v_request_type = 'suspension'
                        THEN 'suspended'
                    WHEN v_request_type = 'termination'
                        THEN 'terminated'
                    ELSE 'active'
                END,
            'department_assignments_updated', v_assignment_count,
            'restored_assignment_id', v_restored_assignment_id,
            'restored_department_id', v_restored_department_id,
            'management_appointments_updated', v_management_count,
            'hr_authority_appointments_ended', v_hr_authority_count,
            'management_appointments_reactivated', false,
            'hr_authority_reactivated', false,
            'implemented_by_employee_id', v_decider_id,
            'implemented_at', now()
        ),
        updated_at = now()
    WHERE id = p_request_id;

END;
$function$;


-- ============================================================
-- 12. SECURE FUNCTION PERMISSIONS
-- ============================================================

REVOKE ALL ON FUNCTION private.submit_employee_lifecycle_request(
    uuid, text, text, jsonb
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION private.submit_hr_officer_reinstatement_request(
    uuid, text, jsonb
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION private.decide_employee_lifecycle_request(
    uuid, text, text, text
) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.submit_hr_officer_reinstatement_request(
    uuid, text, jsonb
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.submit_employee_lifecycle_request(
    uuid, text, text, jsonb
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.submit_hr_officer_lifecycle_request(
    text, text, jsonb
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.submit_hr_officer_reinstatement_request(
    uuid, text, jsonb
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.decide_employee_lifecycle_request(
    uuid, text, text, text
) TO authenticated;

COMMIT;
