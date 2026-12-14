
BEGIN;

CREATE OR REPLACE FUNCTION private.appoint_hr_officer(
    p_employee_id uuid,
    p_appointment_type text,
    p_appointment_method text,
    p_appointment_reference text,
    p_appointment_reason text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_actor_id uuid;
    v_existing_id uuid;
    v_existing_employee_id uuid;
    v_new_appointment_id uuid;
BEGIN
    v_actor_id := private.current_employee_id();

    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION
            'An active employee session is required.';
    END IF;

    -- Only a currently serving CEO who is also
    -- an active employee may appoint or replace HR authority.
    IF NOT EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
            ON cr.id = ma.role_id
        JOIN public.employees e
            ON e.id = ma.employee_id
        WHERE ma.employee_id = v_actor_id
          AND e.employment_status = 'active'
          AND cr.role_code = 'CEO'
          AND ma.appointment_status = 'active'
          AND ma.department_id IS NULL
          AND ma.appointment_date <= current_date
          AND (
              ma.end_date IS NULL
              OR ma.end_date >= current_date
          )
    ) THEN
        RAISE EXCEPTION
            'Only the currently serving CEO can appoint HR authority.';
    END IF;

    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION
            'An employee must be selected.';
    END IF;

    IF p_appointment_type IS NULL
       OR p_appointment_type NOT IN ('regular', 'acting') THEN
        RAISE EXCEPTION
            'Appointment type must be regular or acting.';
    END IF;

    IF p_appointment_method IS NULL
       OR p_appointment_method NOT IN (
            'meeting',
            'phone',
            'email',
            'written',
            'verbal',
            'system',
            'other'
       ) THEN
        RAISE EXCEPTION
            'Invalid appointment method.';
    END IF;

    IF p_appointment_reason IS NULL
       OR length(trim(p_appointment_reason)) < 10 THEN
        RAISE EXCEPTION
            'A meaningful appointment reason is required.';
    END IF;

    IF p_employee_id = v_actor_id THEN
        RAISE EXCEPTION
            'An executive cannot appoint themselves as HR Officer.';
    END IF;

    -- Verify the proposed officer is active and assigned to HR.
    IF NOT EXISTS (
        SELECT 1
        FROM public.employees e
        JOIN public.department_assignments da
            ON da.employee_id = e.id
        JOIN public.departments d
            ON d.id = da.department_id
        WHERE e.id = p_employee_id
          AND e.employment_status = 'active'
          AND da.assignment_status = 'active'
          AND d.department_code = 'HR'
          AND d.is_active = true
    ) THEN
        RAISE EXCEPTION
            'The proposed HR Officer must be an active employee with an active HR department assignment.';
    END IF;

    -- A CEO or Director cannot also hold HR authority.
    -- Suspended executive appointments remain disqualifying.
    IF EXISTS (
        SELECT 1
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
    ) THEN
        RAISE EXCEPTION
            'A CEO or Director cannot be appointed as HR Officer.';
    END IF;

    -- Serialize HR authority appointment requests to prevent
    -- concurrent requests from creating competing appointments.
    PERFORM pg_catalog.pg_advisory_xact_lock(
        20261210,
        20000
    );

    -- Lock any existing active HR authority appointment.
    SELECT
        ha.id,
        ha.employee_id
    INTO
        v_existing_id,
        v_existing_employee_id
    FROM private.hr_authority_appointments ha
    WHERE ha.appointment_status = 'active'
    FOR UPDATE;

    IF FOUND THEN

        -- A valid existing officer cannot be replaced until
        -- management has ended that appointment.
        IF EXISTS (
            SELECT 1
            FROM public.employees e
            JOIN public.department_assignments da
                ON da.employee_id = e.id
            JOIN public.departments d
                ON d.id = da.department_id
            WHERE e.id = v_existing_employee_id
              AND e.employment_status = 'active'
              AND da.assignment_status = 'active'
              AND d.department_code = 'HR'
              AND d.is_active = true
        ) THEN
            RAISE EXCEPTION
                'A valid HR authority appointment already exists. Management must end it before appointing another officer.';
        END IF;

        -- Close stale authority while preserving its history.
        UPDATE private.hr_authority_appointments
        SET appointment_status = 'ended',
            ended_at = now(),
            ended_by_employee_id = v_actor_id,
            ending_reason =
                'Automatically ended because the previous officer no longer has active HR authority.',
            updated_at = now()
        WHERE id = v_existing_id;

    END IF;

    INSERT INTO private.hr_authority_appointments (
        employee_id,
        appointment_type,
        appointment_status,
        appointed_by_employee_id,
        appointment_method,
        appointment_reference,
        appointment_reason
    )
    VALUES (
        p_employee_id,
        p_appointment_type,
        'active',
        v_actor_id,
        p_appointment_method,
        p_appointment_reference,
        p_appointment_reason
    )
    RETURNING id INTO v_new_appointment_id;

    RETURN v_new_appointment_id;
END;
$function$;

COMMIT;
