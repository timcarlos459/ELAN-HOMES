-- ============================================================
-- LINK HR AUTHORITY HISTORY TO LIFECYCLE REQUESTS
--
-- Records the exact lifecycle request that ends an HR authority
-- appointment. The decision function is updated by transforming
-- its current definition, preserving its existing workflow logic.
--
-- Existing historical appointments are not backfilled.
-- ============================================================


-- ============================================================
-- 1. ADD THE HISTORICAL LINK AND SAME-EMPLOYEE FOREIGN KEY
-- ============================================================

ALTER TABLE private.hr_authority_appointments
ADD COLUMN ended_by_lifecycle_request_id uuid;

ALTER TABLE private.employee_lifecycle_requests
ADD CONSTRAINT employee_lifecycle_requests_id_employee_id_key
UNIQUE (id, employee_id);

ALTER TABLE private.hr_authority_appointments
ADD CONSTRAINT hr_authority_appointments_lifecycle_request_fkey
FOREIGN KEY (ended_by_lifecycle_request_id, employee_id)
REFERENCES private.employee_lifecycle_requests (id, employee_id)
ON DELETE RESTRICT;

ALTER TABLE private.hr_authority_appointments
ADD CONSTRAINT hr_authority_appointments_lifecycle_link_ended_check
CHECK (
    ended_by_lifecycle_request_id IS NULL
    OR appointment_status = 'ended'
);

CREATE UNIQUE INDEX hr_authority_appointments_lifecycle_request_uidx
ON private.hr_authority_appointments (ended_by_lifecycle_request_id)
WHERE ended_by_lifecycle_request_id IS NOT NULL;


-- ============================================================
-- 2. PROTECT AND VALIDATE THE EXACT LINK WHEN IT IS FIRST SET
-- ============================================================

CREATE OR REPLACE FUNCTION private.capture_hr_authority_lifecycle_link()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_request record;
    v_employment_status text;
BEGIN
    -- Once populated, the historical link is immutable.
    IF OLD.ended_by_lifecycle_request_id IS NOT NULL THEN
        IF NEW.ended_by_lifecycle_request_id
           IS DISTINCT FROM OLD.ended_by_lifecycle_request_id THEN
            RAISE EXCEPTION
                'Historical lifecycle request links cannot be changed.';
        END IF;

        RETURN NEW;
    END IF;

    -- Independent HR authority endings remain unlinked.
    IF NEW.ended_by_lifecycle_request_id IS NULL THEN
        RETURN NEW;
    END IF;

    IF OLD.appointment_status <> 'active'
       OR NEW.appointment_status <> 'ended' THEN
        RAISE EXCEPTION
            'A lifecycle request link can only be set while ending an active HR authority appointment.';
    END IF;

    SELECT
        lr.employee_id,
        lr.request_type,
        lr.request_subject_type,
        lr.request_status,
        e.employment_status
    INTO v_request
    FROM private.employee_lifecycle_requests lr
    JOIN public.employees e
      ON e.id = lr.employee_id
    WHERE lr.id = NEW.ended_by_lifecycle_request_id
    FOR KEY SHARE OF lr;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The lifecycle request referenced by the HR authority appointment does not exist.';
    END IF;

    IF v_request.employee_id IS DISTINCT FROM NEW.employee_id
       OR v_request.request_status <> 'pending'
       OR v_request.request_type NOT IN ('suspension', 'termination')
       OR v_request.request_subject_type NOT IN ('employee', 'hr_officer') THEN
        RAISE EXCEPTION
            'The linked lifecycle request is not a matching pending suspension or termination request.';
    END IF;

    IF (v_request.request_type = 'suspension'
        AND v_request.employment_status <> 'suspended')
       OR (v_request.request_type = 'termination'
           AND v_request.employment_status <> 'terminated') THEN
        RAISE EXCEPTION
            'The linked lifecycle request does not match the employee lifecycle state.';
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
private.capture_hr_authority_lifecycle_link()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER capture_hr_authority_lifecycle_link_trigger
BEFORE UPDATE OF appointment_status, ended_by_lifecycle_request_id
ON private.hr_authority_appointments
FOR EACH ROW
EXECUTE FUNCTION private.capture_hr_authority_lifecycle_link();


-- ============================================================
-- 3. VERIFY THE FINAL APPROVED AND IMPLEMENTED REQUEST
--    AT TRANSACTION COMMIT
-- ============================================================

CREATE OR REPLACE FUNCTION private.validate_hr_authority_lifecycle_link()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_request record;
BEGIN
    IF NEW.ended_by_lifecycle_request_id IS NULL THEN
        RETURN NEW;
    END IF;

    IF NEW.appointment_status <> 'ended' THEN
        RAISE EXCEPTION
            'A linked HR authority appointment must be ended.';
    END IF;

    SELECT
        lr.employee_id,
        lr.request_type,
        lr.request_status,
        lr.decided_by_employee_id,
        lr.implemented_by_employee_id,
        lr.implemented_at
    INTO v_request
    FROM private.employee_lifecycle_requests lr
    WHERE lr.id = NEW.ended_by_lifecycle_request_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The lifecycle request referenced by the HR authority appointment does not exist.';
    END IF;

    IF v_request.employee_id IS DISTINCT FROM NEW.employee_id
       OR v_request.request_type NOT IN ('suspension', 'termination')
       OR v_request.request_status <> 'approved'
       OR v_request.implemented_at IS NULL
       OR v_request.decided_by_employee_id
          IS DISTINCT FROM NEW.ended_by_employee_id
       OR v_request.implemented_by_employee_id
          IS DISTINCT FROM NEW.ended_by_employee_id THEN
        RAISE EXCEPTION
            'The linked lifecycle request was not successfully approved and implemented by the recorded actor.';
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
private.validate_hr_authority_lifecycle_link()
FROM PUBLIC, anon, authenticated, service_role;

CREATE CONSTRAINT TRIGGER validate_hr_authority_lifecycle_link_trigger
AFTER INSERT OR UPDATE
ON private.hr_authority_appointments
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION private.validate_hr_authority_lifecycle_link();


-- ============================================================
-- 4. UPDATE THE EXISTING DECISION FUNCTION WITHOUT REWRITING
--    ITS APPROVAL, REJECTION, SUSPENSION, TERMINATION OR
--    REINSTATEMENT LOGIC.
--
--    The two HR authority ending branches both contain the
--    same assignment fragment. Add p_request_id to each one.
--    Abort if the live definition is not exactly as expected.
-- ============================================================

DO $migration$
DECLARE
    v_function_definition text;
    v_occurrences integer;
BEGIN
    SELECT pg_catalog.pg_get_functiondef(
        'private.decide_employee_lifecycle_request(uuid,text,text,text)'::regprocedure
    )
    INTO v_function_definition;

    SELECT pg_catalog.count(*)
    INTO v_occurrences
    FROM pg_catalog.regexp_matches(
        v_function_definition,
        'ended_by_employee_id = v_decider_id,[[:space:]]+ending_reason =',
        'g'
    );

    IF v_occurrences <> 2 THEN
        RAISE EXCEPTION
            'Expected exactly two HR authority ending statements in private.decide_employee_lifecycle_request; found %. No function replacement performed.',
            v_occurrences;
    END IF;

    v_function_definition := pg_catalog.regexp_replace(
        v_function_definition,
        '(ended_by_employee_id = v_decider_id,)([[:space:]]+)(ending_reason =)',
        E'\\1\\2ended_by_lifecycle_request_id = p_request_id,\\2\\3',
        'g'
    );

    EXECUTE v_function_definition;
END;
$migration$;

-- ============================================================
-- 5. REQUIRE THE EXACT LINKED HR OFFICER SUSPENSION FOR
--    HR OFFICER REINSTATEMENT SUBMISSION AND APPROVAL
-- ============================================================

CREATE OR REPLACE FUNCTION private.validate_hr_officer_reinstatement_link()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_suspension_request_id uuid;
    v_matching_appointments integer;
BEGIN
    IF NEW.request_type <> 'reinstatement'
       OR NEW.request_subject_type <> 'hr_officer' THEN
        RETURN NEW;
    END IF;

    -- On UPDATE, validate only the transition from pending to approved.
    -- INSERT validation covers initial submission.
    IF TG_OP = 'UPDATE' THEN
        IF OLD.request_status <> 'pending'
           OR NEW.request_status <> 'approved' THEN
            RETURN NEW;
        END IF;
    END IF;

    -- Select the most recently implemented HR Officer suspension.
    SELECT lr.id
    INTO v_suspension_request_id
    FROM private.employee_lifecycle_requests lr
    WHERE lr.employee_id = NEW.employee_id
      AND lr.request_type = 'suspension'
      AND lr.request_subject_type = 'hr_officer'
      AND lr.request_status = 'approved'
      AND lr.implemented_at IS NOT NULL
    ORDER BY lr.implemented_at DESC, lr.requested_at DESC, lr.id DESC
    LIMIT 1;

    IF v_suspension_request_id IS NULL THEN
        RAISE EXCEPTION
            'No approved and implemented HR Officer suspension could be verified.';
    END IF;

    -- The ended appointment must point to that exact suspension request.
    SELECT pg_catalog.count(*)
    INTO v_matching_appointments
    FROM private.hr_authority_appointments haa
    WHERE haa.employee_id = NEW.employee_id
      AND haa.appointment_status = 'ended'
      AND haa.ended_by_lifecycle_request_id =
          v_suspension_request_id;

    IF v_matching_appointments <> 1 THEN
        RAISE EXCEPTION
            'The exact HR authority appointment associated with the latest HR Officer suspension could not be verified.';
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION
private.validate_hr_officer_reinstatement_link()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER validate_hr_officer_reinstatement_link_trigger
BEFORE INSERT OR UPDATE
ON private.employee_lifecycle_requests
FOR EACH ROW
EXECUTE FUNCTION private.validate_hr_officer_reinstatement_link();


-- ============================================================
-- END OF MIGRATION
-- ============================================================
