
-- =========================================================
-- LIFECYCLE APPROVAL AUDIT FIELDS
-- Keep approver separate from the person implementing.
-- =========================================================

ALTER TABLE private.employee_lifecycle_events
ADD COLUMN approved_by_employee_id uuid
    REFERENCES public.employees(id)
    ON DELETE RESTRICT,

ADD COLUMN approved_at timestamptz,

ADD COLUMN approval_method text,

ADD COLUMN approval_reference text;

-- Record only recognised approval methods.

ALTER TABLE private.employee_lifecycle_events
ADD CONSTRAINT valid_lifecycle_approval_method
CHECK (
    approval_method IS NULL
    OR approval_method IN (
        'meeting',
        'phone',
        'email',
        'written',
        'verbal',
        'system',
        'other'
    )
);

-- An approval must have an approver, timestamp and method.
-- An event without formal approval leaves all three null.

ALTER TABLE private.employee_lifecycle_events
ADD CONSTRAINT consistent_lifecycle_approval_details
CHECK (
    (
        approved_by_employee_id IS NULL
        AND approved_at IS NULL
        AND approval_method IS NULL
    )
    OR
    (
        approved_by_employee_id IS NOT NULL
        AND approved_at IS NOT NULL
        AND approval_method IS NOT NULL
    )
);
