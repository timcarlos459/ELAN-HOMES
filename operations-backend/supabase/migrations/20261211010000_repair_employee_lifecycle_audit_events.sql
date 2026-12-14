BEGIN;


-- ============================================================
-- ELAN HOMES
-- EMPLOYEE LIFECYCLE AUDIT EVENTS
-- Migration: 20261211010000
--
-- Records lifecycle request submissions, rejections,
-- cancellations and successfully implemented decisions.
--
-- All audit events are written in the same transaction as
-- the lifecycle request operation.
-- ============================================================


-- ------------------------------------------------------------
-- 1. Expand lifecycle audit event types
-- ------------------------------------------------------------

ALTER TABLE private.employee_lifecycle_events
DROP CONSTRAINT IF EXISTS employee_lifecycle_events_event_type_check;

ALTER TABLE private.employee_lifecycle_events
ADD CONSTRAINT employee_lifecycle_events_event_type_check
CHECK (
    event_type IN (
        'suspended',
        'leave_started',
        'terminated',
        'reinstatement_requested',
        'reinstated',
        'reinstatement_blocked',
        'request_submitted',
        'request_rejected',
        'cancelled'
    )
);


-- ------------------------------------------------------------
-- 2. Create the lifecycle audit trigger function
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION private.record_employee_lifecycle_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_event_type text;
    v_previous_status text;
    v_new_status text;
BEGIN

    -- Record every submitted lifecycle request.
    IF TG_OP = 'INSERT' THEN

        IF NEW.request_type = 'reinstatement' THEN
            v_event_type := 'reinstatement_requested';
            v_previous_status := 'suspended';
        ELSE
            v_event_type := 'request_submitted';
            v_previous_status := NULL;
        END IF;

        INSERT INTO private.employee_lifecycle_events (
            employee_id,
            event_type,
            previous_employment_status,
            new_employment_status,
            performed_by_employee_id,
            details
        )
        VALUES (
            NEW.employee_id,
            v_event_type,
            v_previous_status,
            NULL,
            NEW.requested_by_employee_id,
            jsonb_build_object(
                'request_id', NEW.id,
                'request_type', NEW.request_type,
                'request_subject_type', NEW.request_subject_type,
                'reason', NEW.reason,
                'supporting_details', NEW.supporting_details,
                'request_status', NEW.request_status
            )
        );

        RETURN NEW;
    END IF;


    IF TG_OP = 'UPDATE' THEN

        -- Record lifecycle request cancellation.
        IF OLD.request_status = 'pending'
           AND NEW.request_status = 'cancelled' THEN

            INSERT INTO private.employee_lifecycle_events (
                employee_id,
                event_type,
                previous_employment_status,
                new_employment_status,
                performed_by_employee_id,
                details
            )
            VALUES (
                NEW.employee_id,
                'cancelled',
                NULL,
                NULL,
                NEW.cancelled_by_employee_id,
                jsonb_build_object(
                    'request_id', NEW.id,
                    'request_type', NEW.request_type,
                    'request_subject_type', NEW.request_subject_type,
                    'reason', NEW.reason,
                    'cancellation_reason', NEW.cancellation_reason,
                    'cancelled_at', NEW.cancelled_at
                )
            );

            RETURN NEW;
        END IF;


        -- Record rejected lifecycle requests.
        IF OLD.request_status = 'pending'
           AND NEW.request_status = 'rejected' THEN

            INSERT INTO private.employee_lifecycle_events (
                employee_id,
                event_type,
                previous_employment_status,
                new_employment_status,
                performed_by_employee_id,
                details
            )
            VALUES (
                NEW.employee_id,
                'request_rejected',
                NULL,
                NULL,
                NEW.decided_by_employee_id,
                jsonb_build_object(
                    'request_id', NEW.id,
                    'request_type', NEW.request_type,
                    'request_subject_type', NEW.request_subject_type,
                    'reason', NEW.reason,
                    'decision_notes', NEW.decision_notes,
                    'decision_method', NEW.decision_method,
                    'decided_at', NEW.decided_at
                )
            );

            RETURN NEW;
        END IF;


        -- Record only successfully approved and implemented actions.
        IF OLD.request_status = 'pending'
           AND NEW.request_status = 'approved'
           AND OLD.implemented_at IS NULL
           AND NEW.implemented_at IS NOT NULL THEN

            CASE NEW.request_type

                WHEN 'suspension' THEN
                    v_event_type := 'suspended';
                    v_previous_status := 'active';
                    v_new_status := 'suspended';

                WHEN 'termination' THEN
                    v_event_type := 'terminated';
                    v_previous_status := 'active';
                    v_new_status := 'terminated';

                WHEN 'reinstatement' THEN
                    v_event_type := 'reinstated';
                    v_previous_status := 'suspended';
                    v_new_status := 'active';

                ELSE
                    RETURN NEW;

            END CASE;

            INSERT INTO private.employee_lifecycle_events (
                employee_id,
                event_type,
                previous_employment_status,
                new_employment_status,
                performed_by_employee_id,
                details,
                approved_by_employee_id,
                approved_at,
                approval_method
            )
            VALUES (
                NEW.employee_id,
                v_event_type,
                v_previous_status,
                v_new_status,
                NEW.implemented_by_employee_id,
                jsonb_build_object(
                    'request_id', NEW.id,
                    'request_type', NEW.request_type,
                    'request_subject_type', NEW.request_subject_type,
                    'reason', NEW.reason,
                    'decision_notes', NEW.decision_notes,
                    'supporting_details', NEW.supporting_details,
                    'implementation_details', NEW.implementation_details
                ),
                NEW.decided_by_employee_id,
                NEW.decided_at,
                NEW.decision_method
            );

        END IF;

        RETURN NEW;
    END IF;

    RETURN NEW;

END;
$function$;


-- ------------------------------------------------------------
-- 3. Attach the trigger to lifecycle requests
-- ------------------------------------------------------------

DROP TRIGGER IF EXISTS
    record_employee_lifecycle_event_trigger
ON private.employee_lifecycle_requests;

CREATE TRIGGER record_employee_lifecycle_event_trigger
AFTER INSERT OR UPDATE OF request_status, implemented_at
ON private.employee_lifecycle_requests
FOR EACH ROW
EXECUTE FUNCTION private.record_employee_lifecycle_event();


-- ------------------------------------------------------------
-- 4. Restrict direct execution of the trigger function
-- ------------------------------------------------------------

REVOKE ALL ON FUNCTION
    private.record_employee_lifecycle_event()
FROM PUBLIC, anon, authenticated, service_role;


-- ------------------------------------------------------------
-- 5. Document the audit function
-- ------------------------------------------------------------

COMMENT ON FUNCTION private.record_employee_lifecycle_event()
IS
'Automatically records employee lifecycle request submissions, rejections, reinstatement requests, cancellations, and successfully implemented suspension, termination and reinstatement events. Audit records are written atomically with the lifecycle request transaction.';

COMMIT;
