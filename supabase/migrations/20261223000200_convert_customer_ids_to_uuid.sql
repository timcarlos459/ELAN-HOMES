BEGIN;

-- ============================================================
-- CUSTOMER ID UUID CONVERSION
-- Preserve old IDs privately for audit and traceability.
-- ============================================================

CREATE TABLE private.customer_number_migration_audit (
    user_id uuid PRIMARY KEY,
    previous_customer_number text NOT NULL UNIQUE,
    new_customer_number uuid NOT NULL UNIQUE,
    migrated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.customer_number_migration_audit OWNER TO postgres;

REVOKE ALL ON TABLE private.customer_number_migration_audit
FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE private.customer_number_migration_audit
ENABLE ROW LEVEL SECURITY;

-- Generate a new UUID for every existing customer.
ALTER TABLE public.customer_profiles
ADD COLUMN customer_number_uuid uuid;

UPDATE public.customer_profiles
SET customer_number_uuid = gen_random_uuid();

-- Preserve the old-to-new ID mapping in the private audit table.
INSERT INTO private.customer_number_migration_audit (
    user_id,
    previous_customer_number,
    new_customer_number
)
SELECT
    user_id,
    customer_number,
    customer_number_uuid
FROM public.customer_profiles;

-- Replace the old text column with the native UUID column.
ALTER TABLE public.customer_profiles
DROP COLUMN customer_number;

ALTER TABLE public.customer_profiles
RENAME COLUMN customer_number_uuid TO customer_number;

ALTER TABLE public.customer_profiles
ALTER COLUMN customer_number SET NOT NULL;

ALTER TABLE public.customer_profiles
ADD CONSTRAINT customer_profiles_customer_number_key
UNIQUE (customer_number);


-- ============================================================
-- REPLACE REGISTRATION FUNCTION
-- Preserve existing validation, policy acceptance,
-- email verification, curator application and idempotency.
-- ============================================================

CREATE OR REPLACE FUNCTION public.complete_customer_registration(
    p_first_name text,
    p_last_name text,
    p_phone text,
    p_account_type text,
    p_curator_categories text[],
    p_terms_version text,
    p_terms_accepted boolean,
    p_privacy_version text,
    p_privacy_acknowledged boolean
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_user_id uuid;
    v_email_confirmed_at timestamptz;
    v_first_name text;
    v_last_name text;
    v_phone text;
    v_account_type text;
    v_categories text[];
    v_customer_number uuid;
    v_terms_document_id bigint;
    v_privacy_document_id bigint;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication is required.';
    END IF;

    SELECT u.email_confirmed_at
      INTO v_email_confirmed_at
      FROM auth.users AS u
     WHERE u.id = v_user_id
     FOR UPDATE;

    IF v_email_confirmed_at IS NULL THEN
        RAISE EXCEPTION 'Email verification is required before registration can be completed.';
    END IF;

    IF p_terms_accepted IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'Agreement to the Terms and Conditions is required.';
    END IF;

    IF p_privacy_acknowledged IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'Acknowledgement of the Privacy Policy is required.';
    END IF;

    v_first_name := trim(coalesce(p_first_name, ''));
    v_last_name := trim(coalesce(p_last_name, ''));
    v_phone := regexp_replace(
        trim(coalesce(p_phone, '')),
        '[[:space:]-]',
        '',
        'g'
    );
    v_account_type := lower(trim(coalesce(p_account_type, '')));

    IF v_first_name = '' OR v_last_name = '' THEN
        RAISE EXCEPTION 'First name and last name are required.';
    END IF;

    IF length(v_first_name) > 80 OR length(v_last_name) > 80 THEN
        RAISE EXCEPTION 'First and last names must not exceed 80 characters.';
    END IF;

    IF length(v_phone) > 15 THEN
        RAISE EXCEPTION 'The phone number must not exceed 15 characters.';
    END IF;

    IF v_phone !~ '^(?:\+254|254|0)(?:7[0-9]{8}|1[0-9]{8})$' THEN
        RAISE EXCEPTION 'A valid Kenyan phone number is required.';
    END IF;

    IF v_account_type NOT IN ('explorer', 'curator') THEN
        RAISE EXCEPTION 'Invalid account type.';
    END IF;

    IF EXISTS (
        SELECT 1
          FROM unnest(coalesce(p_curator_categories, ARRAY[]::text[])) AS c(category)
         WHERE c.category IS NULL
            OR trim(c.category) = ''
            OR lower(trim(c.category)) NOT IN ('land', 'properties', 'stays')
    ) THEN
        RAISE EXCEPTION 'One or more curator categories are invalid.';
    END IF;

    SELECT coalesce(
        array_agg(
            DISTINCT lower(trim(c.category))
            ORDER BY lower(trim(c.category))
        ),
        ARRAY[]::text[]
    )
      INTO v_categories
      FROM unnest(coalesce(p_curator_categories, ARRAY[]::text[])) AS c(category);

    IF v_account_type = 'curator' AND cardinality(v_categories) = 0 THEN
        RAISE EXCEPTION 'At least one curator category is required.';
    END IF;

    IF v_account_type = 'explorer' AND cardinality(v_categories) > 0 THEN
        RAISE EXCEPTION 'Explorer accounts cannot submit curator categories.';
    END IF;

    -- Preserve existing registration IDs on repeat calls.
    SELECT cp.customer_number
      INTO v_customer_number
      FROM public.customer_profiles AS cp
     WHERE cp.user_id = v_user_id;

    IF FOUND THEN
        IF EXISTS (
            SELECT 1
              FROM public.customer_profiles AS cp
             WHERE cp.user_id = v_user_id
               AND (
                   cp.first_name IS DISTINCT FROM v_first_name
                   OR cp.last_name IS DISTINCT FROM v_last_name
                   OR cp.phone IS DISTINCT FROM v_phone
                   OR cp.account_type IS DISTINCT FROM v_account_type
               )
        ) THEN
            RAISE EXCEPTION 'Registration already exists with different profile details.';
        END IF;

        IF v_account_type = 'curator' AND NOT EXISTS (
            SELECT 1
              FROM public.curator_applications AS ca
             WHERE ca.user_id = v_user_id
               AND ca.requested_categories = v_categories
        ) THEN
            RAISE EXCEPTION 'The existing curator application does not match this registration.';
        END IF;

        IF v_account_type = 'explorer' AND EXISTS (
            SELECT 1
              FROM public.curator_applications AS ca
             WHERE ca.user_id = v_user_id
        ) THEN
            RAISE EXCEPTION 'The existing account has a curator application.';
        END IF;

        IF NOT EXISTS (
            SELECT 1
              FROM public.policy_acceptances AS pa
             WHERE pa.user_id = v_user_id
               AND pa.document_type = 'terms'
               AND pa.acknowledgement_type = 'terms_accepted'
        ) OR NOT EXISTS (
            SELECT 1
              FROM public.policy_acceptances AS pa
             WHERE pa.user_id = v_user_id
               AND pa.document_type = 'privacy'
               AND pa.acknowledgement_type = 'privacy_acknowledged'
        ) THEN
            RAISE EXCEPTION 'The existing registration is missing required policy acknowledgements.';
        END IF;

        RETURN v_customer_number::text;
    END IF;

    -- Require the currently published policy versions.
    SELECT d.id
      INTO v_terms_document_id
      FROM public.policy_documents AS d
     WHERE d.document_type = 'terms'
       AND d.version = trim(coalesce(p_terms_version, ''))
       AND d.document_status = 'published'
       AND d.effective_at <= now()
     FOR SHARE;

    IF v_terms_document_id IS NULL THEN
        RAISE EXCEPTION 'The current Terms and Conditions version is unavailable.';
    END IF;

    SELECT d.id
      INTO v_privacy_document_id
      FROM public.policy_documents AS d
     WHERE d.document_type = 'privacy'
       AND d.version = trim(coalesce(p_privacy_version, ''))
       AND d.document_status = 'published'
       AND d.effective_at <= now()
     FOR SHARE;

    IF v_privacy_document_id IS NULL THEN
        RAISE EXCEPTION 'The current Privacy Policy version is unavailable.';
    END IF;

    v_customer_number := gen_random_uuid();

    INSERT INTO public.customer_profiles (
        user_id,
        customer_number,
        first_name,
        last_name,
        phone,
        account_type,
        account_status
    )
    VALUES (
        v_user_id,
        v_customer_number,
        v_first_name,
        v_last_name,
        v_phone,
        v_account_type,
        'active'
    );

    IF v_account_type = 'curator' THEN
        INSERT INTO public.curator_applications (
            user_id,
            requested_categories,
            application_status
        )
        VALUES (
            v_user_id,
            v_categories,
            'pending'
        );
    END IF;

    INSERT INTO public.policy_acceptances (
        user_id,
        policy_document_id,
        document_type,
        acknowledgement_type
    )
    VALUES
        (v_user_id, v_terms_document_id, 'terms', 'terms_accepted'),
        (v_user_id, v_privacy_document_id, 'privacy', 'privacy_acknowledged');

    RETURN v_customer_number::text;
END;
$function$;

-- Preserve the trusted owner and authenticated-only execution.
ALTER FUNCTION public.complete_customer_registration(
    text, text, text, text, text[], text, boolean, text, boolean
) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.complete_customer_registration(
    text, text, text, text, text[], text, boolean, text, boolean
) FROM PUBLIC, anon, service_role;

GRANT EXECUTE ON FUNCTION public.complete_customer_registration(
    text, text, text, text, text[], text, boolean, text, boolean
) TO authenticated;

-- The replacement registration function no longer uses this sequence.
DROP SEQUENCE private.customer_number_seq;

COMMIT;



