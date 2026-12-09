
-- =========================================================
-- HR AUTHORITY APPOINTMENTS
-- Records the regular HR Officer and temporary acting
-- HR appointments authorised by company management.
-- =========================================================

CREATE TABLE private.hr_authority_appointments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id uuid NOT NULL
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    appointment_type text NOT NULL
        CHECK (
            appointment_type IN ('regular', 'acting')
        ),

    appointment_status text NOT NULL DEFAULT 'active'
        CHECK (
            appointment_status IN ('active', 'ended')
        ),

    appointed_at timestamptz NOT NULL DEFAULT now(),

    appointed_by_employee_id uuid NOT NULL
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    appointment_method text NOT NULL
        CHECK (
            appointment_method IN (
                'meeting',
                'phone',
                'email',
                'written',
                'verbal',
                'system',
                'other'
            )
        ),

    appointment_reference text,

    appointment_reason text NOT NULL
        CHECK (length(trim(appointment_reason)) >= 10),

    ended_at timestamptz,

    ended_by_employee_id uuid
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    ending_reason text,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT hr_authority_no_self_appointment
    CHECK (
        employee_id <> appointed_by_employee_id
    ),

    CONSTRAINT consistent_hr_authority_ending
    CHECK (
        (
            appointment_status = 'active'
            AND ended_at IS NULL
            AND ended_by_employee_id IS NULL
            AND ending_reason IS NULL
        )
        OR
        (
            appointment_status = 'ended'
            AND ended_at IS NOT NULL
            AND ended_by_employee_id IS NOT NULL
            AND ending_reason IS NOT NULL
            AND length(trim(ending_reason)) >= 10
        )
    )
);

-- Only one active HR authority appointment company-wide.

CREATE UNIQUE INDEX one_active_hr_authority_appointment
ON private.hr_authority_appointments (appointment_status)
WHERE appointment_status = 'active';

-- HR authority appointment history.

CREATE INDEX hr_authority_employee_history_idx
ON private.hr_authority_appointments (
    employee_id,
    appointed_at DESC
);

-- Management appointment history.

CREATE INDEX hr_authority_management_history_idx
ON private.hr_authority_appointments (
    appointed_by_employee_id,
    appointed_at DESC
);

-- Protect the table from direct client access.

ALTER TABLE private.hr_authority_appointments
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.hr_authority_appointments
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA private TO service_role;

GRANT SELECT, INSERT, UPDATE
ON TABLE private.hr_authority_appointments
TO service_role;
