BEGIN;

-- Private sequence for backend-generated customer numbers.
CREATE SEQUENCE private.customer_number_seq
    START WITH 1
    INCREMENT BY 1
    NO CYCLE;

ALTER SEQUENCE private.customer_number_seq OWNER TO postgres;

REVOKE ALL ON SEQUENCE private.customer_number_seq
    FROM PUBLIC, anon, authenticated, service_role;

-- Registry of approved policy-document versions.
-- A new version is published only after its content is approved.
CREATE TABLE public.policy_documents (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    document_type text NOT NULL
        CHECK (document_type IN ('terms', 'privacy')),
    version text NOT NULL,
    content_sha256 text,
    document_status text NOT NULL DEFAULT 'draft'
        CHECK (document_status IN ('draft', 'published', 'retired')),
    effective_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT policy_documents_version_not_empty
        CHECK (length(trim(version)) > 0),
    CONSTRAINT policy_documents_publication_date_required
        CHECK (
            (document_status = 'draft' AND effective_at IS NULL)
            OR
            (document_status IN ('published', 'retired')
                AND effective_at IS NOT NULL
                AND content_sha256 IS NOT NULL)
        ),
    CONSTRAINT policy_documents_content_sha256_format
        CHECK (
            content_sha256 IS NULL
            OR content_sha256 ~ '^[0-9a-f]{64}$'
        ),
    CONSTRAINT policy_documents_type_version_unique
        UNIQUE (document_type, version),
    CONSTRAINT policy_documents_id_type_unique
        UNIQUE (id, document_type)
);

-- Only one current published version per document type.
CREATE UNIQUE INDEX policy_documents_one_published_version
    ON public.policy_documents (document_type)
    WHERE document_status = 'published';

-- Protect published policy versions and preserve their acceptance history.
CREATE FUNCTION private.guard_policy_document_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.document_status <> 'draft' THEN
            RAISE EXCEPTION 'Policy documents must be created as drafts.';
        END IF;

        RETURN NEW;
    END IF;

    IF TG_OP = 'DELETE' THEN
        IF OLD.document_status <> 'draft' THEN
            RAISE EXCEPTION 'Published or retired policy documents cannot be deleted.';
        END IF;

        RETURN OLD;
    END IF;

    IF OLD.document_status = 'retired' THEN
        RAISE EXCEPTION 'Retired policy documents cannot be changed.';
    END IF;

    IF OLD.document_status = 'published' THEN
        IF NEW.document_status = 'retired'
           AND NEW.id IS NOT DISTINCT FROM OLD.id
           AND NEW.document_type IS NOT DISTINCT FROM OLD.document_type
           AND NEW.version IS NOT DISTINCT FROM OLD.version
           AND NEW.content_sha256 IS NOT DISTINCT FROM OLD.content_sha256
           AND NEW.effective_at IS NOT DISTINCT FROM OLD.effective_at
           AND NEW.created_at IS NOT DISTINCT FROM OLD.created_at
        THEN
            RETURN NEW;
        END IF;

        RAISE EXCEPTION 'Published policy documents are immutable; only retirement is permitted.';
    END IF;

    IF OLD.document_status = 'draft'
       AND NEW.document_status = 'retired'
    THEN
        RAISE EXCEPTION 'A draft must be published before it can be retired.';
    END IF;

    RETURN NEW;
END;
$function$;

CREATE TRIGGER policy_documents_guard_changes
    BEFORE INSERT OR UPDATE OR DELETE
    ON public.policy_documents
    FOR EACH ROW
    EXECUTE FUNCTION private.guard_policy_document_changes();

-- Keep the trigger function under trusted ownership.
ALTER FUNCTION private.guard_policy_document_changes()
    OWNER TO postgres;

REVOKE ALL ON FUNCTION private.guard_policy_document_changes()
    FROM PUBLIC, anon, authenticated, service_role;

-- Publish an approved policy version as a single privileged operation.
CREATE FUNCTION private.publish_policy_document(
    p_document_id bigint,
    p_content_sha256 text,
    p_effective_at timestamptz
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
    v_document_type text;
    v_current_status text;
BEGIN
    IF p_document_id IS NULL
       OR p_content_sha256 IS NULL
       OR p_content_sha256 !~ '^[0-9a-f]{64}$'
       OR p_effective_at IS NULL
       OR p_effective_at > now()
    THEN
        RAISE EXCEPTION 'A valid document ID, SHA-256 hash and non-future effective date are required.';
    END IF;

    SELECT d.document_type, d.document_status
      INTO v_document_type, v_current_status
      FROM public.policy_documents AS d
     WHERE d.id = p_document_id
     FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The requested policy document does not exist.';
    END IF;

    IF v_current_status <> 'draft' THEN
        RAISE EXCEPTION 'Only draft policy documents can be published.';
    END IF;

    -- Serialize publication attempts for the same document type.
    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_document_type, 0)
    );

    -- Retire the previous published version, if one exists.
    UPDATE public.policy_documents
       SET document_status = 'retired'
     WHERE document_type = v_document_type
       AND document_status = 'published';

    -- Publish the selected draft with its approved hash and effective date.
    UPDATE public.policy_documents
       SET content_sha256 = p_content_sha256,
           effective_at = p_effective_at,
           document_status = 'published'
     WHERE id = p_document_id
       AND document_status = 'draft';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The policy document could not be published.';
    END IF;

    RETURN p_document_id;
END;
$function$;

-- Keep publication under trusted ownership and prevent API execution.
ALTER FUNCTION private.publish_policy_document(
    bigint, text, timestamptz
) OWNER TO postgres;

REVOKE ALL ON FUNCTION private.publish_policy_document(
    bigint, text, timestamptz
) FROM PUBLIC, anon, authenticated, service_role;

-- Customer profiles are created only after email verification.
CREATE TABLE public.customer_profiles (
    user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    customer_number text NOT NULL UNIQUE,
    first_name text NOT NULL,
    last_name text NOT NULL,
    phone text NOT NULL,
    account_type text NOT NULL
        CHECK (account_type IN ('explorer', 'curator')),
    account_status text NOT NULL DEFAULT 'active'
        CHECK (account_status IN ('active', 'suspended', 'closed')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT customer_profiles_first_name_length
        CHECK (length(trim(first_name)) BETWEEN 1 AND 80),
    CONSTRAINT customer_profiles_last_name_length
        CHECK (length(trim(last_name)) BETWEEN 1 AND 80),
    CONSTRAINT customer_profiles_phone_length
        CHECK (length(phone) BETWEEN 10 AND 15),
    CONSTRAINT customer_profiles_phone_format
        CHECK (phone ~ '^(?:\+254|254|0)(?:7[0-9]{8}|1[0-9]{8})$')
);

-- Curator applications do not grant curator permissions.
CREATE TABLE public.curator_applications (
    user_id uuid PRIMARY KEY
        REFERENCES public.customer_profiles(user_id) ON DELETE CASCADE,
    requested_categories text[] NOT NULL,
    application_status text NOT NULL DEFAULT 'pending'
        CHECK (application_status IN ('pending', 'approved', 'rejected', 'withdrawn')),
    submitted_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT curator_applications_categories_not_empty
        CHECK (cardinality(requested_categories) > 0),
    CONSTRAINT curator_applications_categories_no_nulls
        CHECK (array_position(requested_categories, NULL) IS NULL),
    CONSTRAINT curator_applications_categories_allowed
        CHECK (
            requested_categories <@ ARRAY['land', 'properties', 'stays']::text[]
        )
);

-- Record the exact document version accepted or acknowledged.
-- Terms acceptance and privacy-notice acknowledgement are distinct events.
CREATE TABLE public.policy_acceptances (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL
        REFERENCES public.customer_profiles(user_id) ON DELETE CASCADE,
    policy_document_id bigint NOT NULL,
    document_type text NOT NULL
        CHECK (document_type IN ('terms', 'privacy')),
    acknowledgement_type text NOT NULL
        CHECK (acknowledgement_type IN ('terms_accepted', 'privacy_acknowledged')),
    recorded_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT policy_acceptances_acknowledgement_matches_document
        CHECK (
            (document_type = 'terms' AND acknowledgement_type = 'terms_accepted')
            OR
            (document_type = 'privacy' AND acknowledgement_type = 'privacy_acknowledged')
        ),
    CONSTRAINT policy_acceptances_document_type_fk
        FOREIGN KEY (policy_document_id, document_type)
        REFERENCES public.policy_documents(id, document_type)
        ON DELETE RESTRICT,
    CONSTRAINT policy_acceptances_user_document_unique
        UNIQUE (user_id, policy_document_id)
);

-- Enable row-level security.
ALTER TABLE public.policy_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curator_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_acceptances ENABLE ROW LEVEL SECURITY;

-- Published policy versions can be read by visitors.
CREATE POLICY policy_documents_read_published
    ON public.policy_documents
    FOR SELECT TO anon, authenticated
    USING (
        document_status = 'published'
        AND effective_at <= now()
    );

-- Customers can read only their own records.
CREATE POLICY customer_profiles_select_own
    ON public.customer_profiles
    FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));

CREATE POLICY curator_applications_select_own
    ON public.curator_applications
    FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));

CREATE POLICY policy_acceptances_select_own
    ON public.policy_acceptances
    FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));

-- Remove default API access; grant only the required read permissions.
REVOKE ALL ON TABLE public.policy_documents
    FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.customer_profiles
    FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.curator_applications
    FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.policy_acceptances
    FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE public.policy_documents TO anon, authenticated;
GRANT SELECT ON TABLE public.customer_profiles TO authenticated;
GRANT SELECT ON TABLE public.curator_applications TO authenticated;
GRANT SELECT ON TABLE public.policy_acceptances TO authenticated;

-- Complete registration only for the authenticated, email-verified user.
CREATE FUNCTION public.complete_customer_registration(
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
    v_customer_number text;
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

    -- Reject invalid, null or blank curator categories before normalizing.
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

    -- Repeated calls are successful only when the original registration
    -- details and both policy acknowledgements are still consistent.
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

        RETURN v_customer_number;
    END IF;

    -- New registrations must use the currently published policy versions.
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
    v_customer_number :=
        'ELAN-CUS-' ||
        to_char(
            nextval('private.customer_number_seq'::regclass),
            'FM000000'
        );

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

    RETURN v_customer_number;
END;
$function$;

-- Use a trusted owner for the SECURITY DEFINER registration function.
ALTER FUNCTION public.complete_customer_registration(
    text, text, text, text, text[], text, boolean, text, boolean
) OWNER TO postgres;

-- Restrict registration RPC execution to authenticated users.
REVOKE ALL ON FUNCTION public.complete_customer_registration(
    text, text, text, text, text[], text, boolean, text, boolean
) FROM PUBLIC, anon, service_role;

GRANT EXECUTE ON FUNCTION public.complete_customer_registration(
    text, text, text, text, text[], text, boolean, text, boolean
) TO authenticated;

COMMIT;
