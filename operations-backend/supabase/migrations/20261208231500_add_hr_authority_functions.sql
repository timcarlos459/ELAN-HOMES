
-- =========================================================
-- HR AUTHORITY SECURITY FUNCTIONS
-- =========================================================

-- 1. Check whether the logged-in employee is the
-- currently authorised HR Officer.

CREATE OR REPLACE FUNCTION private.is_current_hr_officer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM private.hr_authority_appointments ha
        JOIN public.employees e
            ON e.id = ha.employee_id
        JOIN public.department_assignments da
            ON da.employee_id = e.id
        JOIN public.departments d
            ON d.id = da.department_id
        WHERE e.auth_user_id = (SELECT auth.uid())
          AND e.employment_status = 'active'
          AND ha.appointment_status = 'active'
          AND da.assignment_status = 'active'
          AND d.department_code = 'HR'
          AND d.is_active = true
    );
$function$;


-- 2. Appoint a regular or acting HR Officer.
-- The actual appointing employee is derived from auth.uid().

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
        RAISE EXCEPTION 'An active employee session is required.';
    END IF;

    IF NOT private.is_company_executive() THEN
        RAISE EXCEPTION 'Only the CEO or Company Director can appoint HR authority.';
    END IF;

    IF p_employee_id IS NULL THEN
        RAISE EXCEPTION 'An employee must be selected.';
    END IF;

      IF p_appointment_type IS NULL
       OR p_appointment_type NOT IN ('regular', 'acting') THEN
        RAISE EXCEPTION 'Appointment type must be regular or acting.';
    END IF;

    IF p_appointment_method IS NULL
       OR p_appointment_method NOT IN (
            'meeting', 'phone', 'email', 'written',
            'verbal', 'system', 'other'
       ) THEN
        RAISE EXCEPTION 'Invalid appointment method.';
    END IF;

    IF p_appointment_reason IS NULL
       OR length(trim(p_appointment_reason)) < 10 THEN
        RAISE EXCEPTION 'A meaningful appointment reason is required.';
    END IF;

    IF p_employee_id = v_actor_id THEN
        RAISE EXCEPTION 'An executive cannot appoint themselves as HR Officer.';
    END IF;

    -- Verify the proposed officer is an active employee
    -- with an active HR department assignment.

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

    IF EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
            ON cr.id = ma.role_id
        WHERE ma.employee_id = p_employee_id
          AND ma.appointment_status = 'active'
          AND ma.department_id IS NULL
          AND ma.appointment_date <= current_date
          AND (ma.end_date IS NULL OR ma.end_date >= current_date)
          AND cr.role_code IN ('CEO', 'DIRECTOR')
    ) THEN
        RAISE EXCEPTION
            'A CEO or Director cannot be appointed as HR Officer.';
    END IF;


    -- Lock any existing active HR authority appointment.

    SELECT ha.id, ha.employee_id
    INTO v_existing_id, v_existing_employee_id
    FROM private.hr_authority_appointments ha
    WHERE ha.appointment_status = 'active'
    FOR UPDATE;

    IF FOUND THEN

        -- A valid existing officer cannot be replaced
        -- without management first ending that appointment.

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

        -- Close stale authority while preserving history.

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


-- 3. End an active HR authority appointment.

CREATE OR REPLACE FUNCTION private.end_hr_authority(
    p_appointment_id uuid,
    p_ending_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_actor_id uuid;
BEGIN
    v_actor_id := private.current_employee_id();

    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'An active employee session is required.';
    END IF;

    IF NOT private.is_company_executive() THEN
        RAISE EXCEPTION 'Only the CEO or Company Director can end HR authority.';
    END IF;

    IF p_ending_reason IS NULL
       OR length(trim(p_ending_reason)) < 10 THEN
        RAISE EXCEPTION 'A meaningful reason for ending HR authority is required.';
    END IF;

    UPDATE private.hr_authority_appointments
    SET appointment_status = 'ended',
        ended_at = now(),
        ended_by_employee_id = v_actor_id,
        ending_reason = trim(p_ending_reason),
        updated_at = now()
    WHERE id = p_appointment_id
      AND appointment_status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No active HR authority appointment was found.';
    END IF;
END;
$function$;


-- 4. Public RPC wrappers.
-- These expose controlled operations while the actual
-- security checks remain inside private functions.

CREATE OR REPLACE FUNCTION public.appoint_hr_officer(
    p_employee_id uuid,
    p_appointment_type text,
    p_appointment_method text,
    p_appointment_reference text,
    p_appointment_reason text
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT private.appoint_hr_officer(
        p_employee_id,
        p_appointment_type,
        p_appointment_method,
        p_appointment_reference,
        p_appointment_reason
    );
$function$;


CREATE OR REPLACE FUNCTION public.end_hr_authority(
    p_appointment_id uuid,
    p_ending_reason text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT private.end_hr_authority(
        p_appointment_id,
        p_ending_reason
    );
$function$;


-- 5. Explicit function permissions.

REVOKE ALL ON FUNCTION private.is_current_hr_officer()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.appoint_hr_officer(
    uuid, text, text, text, text
)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.end_hr_authority(uuid, text)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.appoint_hr_officer(
    uuid, text, text, text, text
)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.end_hr_authority(uuid, text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.appoint_hr_officer(
    uuid, text, text, text, text
)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.end_hr_authority(uuid, text)
TO authenticated;
