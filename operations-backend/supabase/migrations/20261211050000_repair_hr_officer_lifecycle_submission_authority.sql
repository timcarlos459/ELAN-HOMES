       BEGIN;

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

    -- Require a currently serving CEO who is also
    -- an active employee.
    IF NOT EXISTS (
        SELECT 1
        FROM public.management_appointments ma
        JOIN public.company_roles cr
            ON cr.id = ma.role_id
        JOIN public.employees e
            ON e.id = ma.employee_id
        WHERE ma.employee_id = v_requester_id
          AND e.employment_status = 'active'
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

COMMIT;
