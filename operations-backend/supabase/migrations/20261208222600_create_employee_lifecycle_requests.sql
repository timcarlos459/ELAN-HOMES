
-- =========================================================
-- EMPLOYEE LIFECYCLE REQUESTS
-- Separates proposed employment decisions from completed
-- lifecycle events.
-- =========================================================

CREATE TABLE private.employee_lifecycle_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id uuid NOT NULL
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    request_type text NOT NULL
        CHECK (
            request_type IN ('suspension', 'termination')
        ),

    request_status text NOT NULL DEFAULT 'pending'
        CHECK (
            request_status IN (
                'pending',
                'approved',
                'rejected',
                'cancelled'
            )
        ),

    requested_by_employee_id uuid NOT NULL
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    requested_at timestamptz NOT NULL DEFAULT now(),

    reason text NOT NULL
        CHECK (length(trim(reason)) >= 10),

    supporting_details jsonb NOT NULL DEFAULT '{}'::jsonb,

    -- Management decision

    decided_by_employee_id uuid
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    decided_at timestamptz,

    decision_method text,

    decision_notes text,

    -- HR implementation

    implemented_by_employee_id uuid
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    implemented_at timestamptz,

    implementation_details jsonb NOT NULL DEFAULT '{}'::jsonb,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT valid_lifecycle_decision_method
    CHECK (
        decision_method IS NULL
        OR decision_method IN (
            'meeting',
            'phone',
            'email',
            'written',
            'verbal',
            'system',
            'other'
        )
    ),

    CONSTRAINT consistent_lifecycle_request_decision
    CHECK (
        (
            request_status = 'pending'
            AND decided_by_employee_id IS NULL
            AND decided_at IS NULL
            AND decision_method IS NULL
        )
        OR
        (
            request_status IN ('approved', 'rejected')
            AND decided_by_employee_id IS NOT NULL
            AND decided_at IS NOT NULL
            AND decision_method IS NOT NULL
        )
        OR
        (
            request_status = 'cancelled'
            AND decided_by_employee_id IS NULL
            AND decided_at IS NULL
            AND decision_method IS NULL
        )
    ),

    CONSTRAINT consistent_lifecycle_implementation
    CHECK (
        (
            implemented_by_employee_id IS NULL
            AND implemented_at IS NULL
        )
        OR
        (
            implemented_by_employee_id IS NOT NULL
            AND implemented_at IS NOT NULL
            AND request_status = 'approved'
        )
    )
);

-- Employee request history

CREATE INDEX employee_lifecycle_requests_employee_history_idx
ON private.employee_lifecycle_requests (
    employee_id,
    requested_at DESC
);

-- Management review queue

CREATE INDEX employee_lifecycle_requests_pending_idx
ON private.employee_lifecycle_requests (requested_at)
WHERE request_status = 'pending';

-- Protect requests from direct client access.

ALTER TABLE private.employee_lifecycle_requests
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.employee_lifecycle_requests
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA private TO service_role;

GRANT SELECT, INSERT, UPDATE
ON TABLE private.employee_lifecycle_requests
TO service_role;
