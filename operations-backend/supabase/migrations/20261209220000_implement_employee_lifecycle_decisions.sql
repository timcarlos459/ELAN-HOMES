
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
BEGIN
    /*
     * 1. Identify and validate the decision-maker.
     */
    v_decider_id := private.current_employee_id();

    IF v_decider_id IS NULL
       OR NOT private.is_company_executive() THEN
        RAISE EXCEPTION
            'Only an active CEO or Director may decide ordinary employee lifecycle requests.';
    END IF;

    /*
     * 2. Validate decision information.
     */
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

    /*
     * 3. Lock and retrieve the lifecycle request.
     */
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

    IF v_request_type NOT IN ('suspension', 'termination') THEN
        RAISE EXCEPTION
            'Unsupported employee lifecycle request type.';
    END IF;

    /*
     * 4. Lock and verify the target employee.
     */
    SELECT e.employment_status
    INTO v_employee_status
    FROM public.employees e
    WHERE e.id = v_employee_id
    FOR UPDATE;

    IF NOT FOUND OR v_employee_status <> 'active' THEN
        RAISE EXCEPTION
            'The target employee is no longer active.';
    END IF;

    /*
     * 5. CEO and Director disciplinary cases remain excluded.
     */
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

    /*
     * 6. Preserve HR Officer disciplinary approval rules.
     */
    IF v_request_subject_type = 'hr_officer' THEN

        IF v_requester_id <> v_decider_id THEN
            RAISE EXCEPTION
                'Only the CEO who initiated the HR Officer disciplinary request may make the final decision.';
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
                'Only the currently serving CEO may make the final decision on an HR Officer disciplinary request.';
        END IF;

    ELSE

        /*
         * Ordinary employee cases retain separation of duties.
         */
        IF v_requester_id = v_decider_id THEN
            RAISE EXCEPTION
                'The person who submitted an ordinary employee lifecycle request cannot decide it.';
        END IF;

    END IF;

    /*
     * 7. Rejected requests are recorded without changing the employee.
     */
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

    /*
     * 8. Approved requests: update the employee's employment status.
     */
    UPDATE public.employees
    SET employment_status = CASE
        WHEN v_request_type = 'suspension' THEN 'suspended'
        WHEN v_request_type = 'termination' THEN 'terminated'
    END
    WHERE id = v_employee_id;

    /*
     * 9. Update department assignments.
     *
     * Suspension preserves the assignment for a possible
     * future reinstatement workflow.
     *
     * Termination ends active and suspended assignments.
     */
    IF v_request_type = 'suspension' THEN

        UPDATE public.department_assignments
        SET assignment_status = 'suspended'
        WHERE employee_id = v_employee_id
          AND assignment_status = 'active';

    ELSE

        UPDATE public.department_assignments da
        SET
            assignment_status = 'ended',
            ended_at = GREATEST(now(), da.assigned_at)
        WHERE da.employee_id = v_employee_id
          AND da.assignment_status IN ('active', 'suspended');

    END IF;

    GET DIAGNOSTICS v_assignment_count = ROW_COUNT;

    /*
     * 10. Update management appointments.
     */
    IF v_request_type = 'suspension' THEN

        UPDATE public.management_appointments
        SET appointment_status = 'suspended'
        WHERE employee_id = v_employee_id
          AND appointment_status = 'active';

    ELSE

        UPDATE public.management_appointments ma
        SET
            appointment_status = 'ended',
            end_date = GREATEST(current_date, ma.appointment_date)
        WHERE ma.employee_id = v_employee_id
          AND ma.appointment_status IN ('active', 'suspended');

    END IF;

    GET DIAGNOSTICS v_management_count = ROW_COUNT;

    /*
     * 11. End any active HR authority appointment.
     *
     * HR authority appointments support active/ended only.
     * Therefore, suspension also ends the current authority.
     * A new appointment will be required after reinstatement.
     */
    UPDATE private.hr_authority_appointments
    SET
        appointment_status = 'ended',
        ended_at = now(),
        ended_by_employee_id = v_decider_id,
        ending_reason = format(
            'Approved %s request %s: %s',
            v_request_type,
            p_request_id,
            trim(p_decision_notes)
        ),
        updated_at = now()
    WHERE employee_id = v_employee_id
      AND appointment_status = 'active';

    GET DIAGNOSTICS v_hr_authority_count = ROW_COUNT;

    /*
     * 12. Record the decision and implementation together.
     *
     * This function runs in one database transaction.
     * If any update fails, all changes are rolled back.
     */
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
            'employee_id', v_employee_id,
            'previous_employment_status', v_employee_status,
            'new_employment_status',
                CASE
                    WHEN v_request_type = 'suspension'
                        THEN 'suspended'
                    ELSE 'terminated'
                END,
            'department_assignments_updated', v_assignment_count,
            'management_appointments_updated', v_management_count,
            'hr_authority_appointments_ended', v_hr_authority_count,
            'implemented_by_employee_id', v_decider_id,
            'implemented_at', now()
        ),

        updated_at = now()
    WHERE id = p_request_id;

END;
$function$;
