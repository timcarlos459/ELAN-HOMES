
BEGIN;

-- ============================================================
-- ELAN HOMES
-- EMPLOYEE LIFECYCLE REQUEST CANCELLATION
-- Migration: 20261210010000
--
-- Allows an active employee to cancel their own pending
-- lifecycle request.
--
-- Cancellation does not implement any employment action.
-- All cancellation records are written atomically.
-- ============================================================


-- ------------------------------------------------------------
-- 1. Add cancellation history fields
-- ------------------------------------------------------------

ALTER TABLE private.employee_lifecycle_requests
ADD COLUMN cancelled_by_employee_id uuid,
ADD COLUMN cancelled_at timestamptz,
ADD COLUMN cancellation_reason text;


-- ------------------------------------------------------------
-- 2. Link the cancelling employee to the employee directory
-- ------------------------------------------------------------

ALTER TABLE private.employee_lifecycle_requests
ADD CONSTRAINT employee_lifecycle_requests_cancelled_by_fkey
FOREIGN KEY (cancelled_by_employee_id)
REFERENCES public.employees(id)
ON DELETE RESTRICT;


-- ------------------------------------------------------------
-- 3. Enforce consistent cancellation records
-- ------------------------------------------------------------

ALTER TABLE private.employee_lifecycle_requests
ADD CONSTRAINT consistent_lifecycle_request_cancellation
CHECK (
    (
        request_status = 'cancelled'
        AND cancelled_by_employee_id IS NOT NULL
        AND cancelled_at IS NOT NULL
        AND cancellation_reason IS NOT NULL
        AND length(trim(cancellation_reason)) >= 10
    )
    OR
    (
        request_status <> 'cancelled'
        AND cancelled_by_employee_id IS NULL
        AND cancelled_at IS NULL
        AND cancellation_reason IS NULL
    )
);


-- ------------------------------------------------------------
-- 4. Create the private cancellation function
-- ------------------------------------------------------------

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


    -- Confirm the requester is still an active employee.
    IF NOT EXISTS (
        SELECT 1
        FROM public.employees e
        WHERE e.id = v_requester_id
          AND e.employment_status = 'active'
    ) THEN
        RAISE EXCEPTION
            'Only an active employee can cancel a lifecycle request.';
    END IF;


    -- Validate request ID.
    IF p_request_id IS NULL THEN
        RAISE EXCEPTION
            'A lifecycle request ID is required.';
    END IF;


    -- Validate cancellation reason.
    IF p_cancellation_reason IS NULL
       OR length(trim(p_cancellation_reason)) < 10 THEN
        RAISE EXCEPTION
            'Cancellation reason must contain at least 10 characters.';
    END IF;


    -- Lock the request to prevent concurrent decisions
    -- or cancellation.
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


    -- Only the original requester can cancel.
    IF v_original_requester_id IS DISTINCT FROM v_requester_id THEN
        RAISE EXCEPTION
            'Only the original requester can cancel this request.';
    END IF;


    -- Only pending requests can be cancelled.
    IF v_request_status <> 'pending' THEN
        RAISE EXCEPTION
            'Only pending lifecycle requests can be cancelled.';
    END IF;


    -- Record cancellation without implementing any
    -- employment lifecycle action.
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


-- ------------------------------------------------------------
-- 5. Create the authenticated public wrapper
-- ------------------------------------------------------------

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


-- ------------------------------------------------------------
-- 6. Secure the private function
-- ------------------------------------------------------------

REVOKE ALL ON FUNCTION
    private.cancel_employee_lifecycle_request(uuid, text)
FROM PUBLIC, anon, authenticated, service_role;


-- ------------------------------------------------------------
-- 7. Secure the public wrapper
-- ------------------------------------------------------------

REVOKE ALL ON FUNCTION
    public.cancel_employee_lifecycle_request(uuid, text)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE ON FUNCTION
    public.cancel_employee_lifecycle_request(uuid, text)
TO authenticated;


-- ------------------------------------------------------------
-- 8. Document the cancellation function
-- ------------------------------------------------------------

COMMENT ON FUNCTION
    private.cancel_employee_lifecycle_request(uuid, text)
IS
'Allows an active employee to cancel their own pending employee lifecycle request. Records the cancelling employee, timestamp and reason. Cancellation does not implement an employment action.';

COMMIT;
