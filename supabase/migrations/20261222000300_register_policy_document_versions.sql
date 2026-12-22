BEGIN;

INSERT INTO public.policy_documents (
    document_type,
    version,
    document_status
)
VALUES
    ('terms', '1.0', 'draft'),
    ('privacy', '1.0', 'draft')
ON CONFLICT (document_type, version) DO NOTHING;

COMMIT;
