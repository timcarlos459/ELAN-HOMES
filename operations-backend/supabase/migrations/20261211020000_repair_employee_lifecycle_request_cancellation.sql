BEGIN;

CREATE OR REPLACE FUNCTION private.cancel_employee_lifecycle_request(
    p_request_id uuid,
    p_cancellation_reason text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_requester_id uuid;
    v_original_requester_id uuid;
    v_request_status text;
BEGIN
    -- Identify the authenticated employee.
    v_requester_id := private.current_employee_id();

    IF v_requester_id IS NULL THEN
        RAISE EXCEPTION
            'An active employee session is required.';
    END IF;

    -- Independently verify current employment status.
    IF NOT EXISTS (
        SELECT 1
        FROM public.employees AS e
        WHERE e.id = v_requester_id
          AND e.employment_status = 'active'
    ) THEN
        RAISE EXCEPTION
            'An active employee session is required.';
    END IF;

    IF p_request_id IS NULL THEN
        RAISE EXCEPTION
            'A lifecycle request ID is required.';
    END IF;

    IF p_cancellation_reason IS NULL
       OR length(trim(p_cancellation_reason)) < 10 THEN
        RAISE EXCEPTION
            'Cancellation reason must contain at least 10 characters.';
    END IF;

    -- Lock the request against concurrent decisions or cancellation.
    SELECT
        requested_by_employee_id,
        request_status
    INTO
        v_original_requester_id,
        v_request_status
    FROM private.employee_lifecycle_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Lifecycle request was not found.';
    END IF;

    -- Only the original requester may cancel.
    IF v_original_requester_id IS DISTINCT FROM v_requester_id THEN
        RAISE EXCEPTION
            'Only the original requester can cancel this request.';
    END IF;

    IF v_request_status <> 'pending' THEN
        RAISE EXCEPTION
            'Only pending lifecycle requests can be cancelled.';
    END IF;

    UPDATE private.employee_lifecycle_requests
    SET
        request_status = 'cancelled',
        cancelled_by_employee_id = v_requester_id,
        cancelled_at = now(),
        cancellation_reason = trim(p_cancellation_reason),
        updated_at = now()
    WHERE id = p_request_id;

    RETURN p_request_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_employee_lifecycle_request(
    p_request_id uuid,
    p_cancellation_reason text
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT private.cancel_employee_lifecycle_request(
        p_request_id,
        p_cancellation_reason
    );
$function$;

REVOKE ALL ON FUNCTION private.cancel_employee_lifecycle_request(uuid, text)
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.cancel_employee_lifecycle_request(uuid, text)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE ON FUNCTION public.cancel_employee_lifecycle_request(uuid, text)
TO authenticated;

COMMENT ON FUNCTION private.cancel_employee_lifecycle_request(uuid, text)
IS 'Allows an active employee to cancel their own pending lifecycle request with a recorded reason.';

COMMIT;
