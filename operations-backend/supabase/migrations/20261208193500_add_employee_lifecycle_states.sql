

-- =========================================================
-- EMPLOYEE LIFECYCLE: SUSPENSION, LEAVE AND COVERAGE
-- Structural changes must run before access-control updates.
-- =========================================================

-- 1. Add explicit status to department assignments.

ALTER TABLE public.department_assignments
ADD COLUMN assignment_status text NOT NULL DEFAULT 'active';

-- Preserve previously ended assignments.

UPDATE public.department_assignments
SET assignment_status = 'ended'
WHERE ended_at IS NOT NULL;

ALTER TABLE public.department_assignments
ADD CONSTRAINT valid_department_assignment_status
CHECK (
    (
        assignment_status = 'active'
        AND ended_at IS NULL
    )
    OR
    (
        assignment_status = 'suspended'
        AND ended_at IS NULL
    )
    OR
    (
        assignment_status = 'ended'
        AND ended_at IS NOT NULL
    )
);

-- 2. Allow suspended management appointments.

ALTER TABLE public.management_appointments
DROP CONSTRAINT management_appointments_appointment_status_check;

ALTER TABLE public.management_appointments
ADD CONSTRAINT management_appointments_appointment_status_check
CHECK (
    appointment_status IN (
        'pending',
        'active',
        'suspended',
        'ended',
        'cancelled'
    )
);

-- 3. Update department assignment indexes.

DROP INDEX IF EXISTS public.one_active_department_per_employee;

CREATE UNIQUE INDEX one_active_department_per_employee
ON public.department_assignments (employee_id)
WHERE assignment_status = 'active';

DROP INDEX IF EXISTS public.department_assignments_department_idx;

CREATE INDEX department_assignments_department_idx
ON public.department_assignments (department_id, employee_id)
WHERE assignment_status = 'active';

-- 4. Enforce one active Department Head per department.

CREATE UNIQUE INDEX one_active_department_head_per_department
ON public.management_appointments (department_id)
WHERE
    appointment_status = 'active'
    AND role_id = 'a1fed306-2c6c-488a-8503-9b5e45339a18'::uuid;

-- 5. Create private employee lifecycle audit records.

CREATE TABLE private.employee_lifecycle_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id uuid NOT NULL
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    event_type text NOT NULL
        CHECK (
            event_type IN (
                'suspended',
                'leave_started',
                'terminated',
                'reinstatement_requested',
                'reinstated',
                'reinstatement_blocked'
            )
        ),

    previous_employment_status text,
    new_employment_status text,

    performed_by_employee_id uuid
        REFERENCES public.employees(id)
        ON DELETE RESTRICT,

    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX employee_lifecycle_events_employee_history_idx
ON private.employee_lifecycle_events (employee_id, created_at DESC);

-- 6. Protect lifecycle audit records.

ALTER TABLE private.employee_lifecycle_events
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.employee_lifecycle_events
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA private TO service_role;

GRANT SELECT, INSERT ON TABLE private.employee_lifecycle_events
TO service_role;

-- =========================================================
-- UPDATE ACCESS-CONTROL FUNCTIONS FOR ASSIGNMENT STATUS
-- =========================================================

-- 1. A Department Head can manage access only within
--    their currently active department assignment.

CREATE OR REPLACE FUNCTION private.is_department_head(
    requested_department_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.employees e
        JOIN public.department_assignments da
            ON da.employee_id = e.id
        JOIN public.management_appointments ma
            ON ma.employee_id = e.id
        JOIN public.company_roles cr
            ON cr.id = ma.role_id
        JOIN public.departments d
            ON d.id = da.department_id
        WHERE e.auth_user_id = (SELECT auth.uid())
          AND e.employment_status = 'active'
          AND d.is_active = true
          AND da.department_id = requested_department_id
          AND da.assignment_status = 'active'
          AND ma.appointment_status = 'active'
          AND ma.appointment_date <= current_date
          AND (
              ma.end_date IS NULL
              OR ma.end_date >= current_date
          )
          AND cr.role_code = 'DEPT_HEAD'
          AND ma.department_id = requested_department_id
    );
$function$;


-- 2. Employees can only see records belonging to
--    active employees, subject to their own permissions.

CREATE OR REPLACE FUNCTION private.can_view_employee(
    requested_employee_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT
        private.is_company_executive()
        OR private.current_employee_id() = requested_employee_id
        OR EXISTS (
            SELECT 1
            FROM public.employees target_employee
            JOIN public.department_assignments target_assignment
                ON target_assignment.employee_id = target_employee.id
            WHERE target_employee.id = requested_employee_id
              AND target_employee.employment_status = 'active'
              AND target_assignment.assignment_status = 'active'
              AND private.is_department_head(
                  target_assignment.department_id
              )
        );
$function$;


-- 3. A department-specific role is current only when
--    the employee has a matching active assignment.

CREATE OR REPLACE FUNCTION private.current_employee_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT cr.role_code
    FROM public.employees e
    JOIN public.management_appointments ma
        ON ma.employee_id = e.id
    JOIN public.company_roles cr
        ON cr.id = ma.role_id
    WHERE e.auth_user_id = (SELECT auth.uid())
      AND e.employment_status = 'active'
      AND ma.appointment_status = 'active'
      AND ma.appointment_date <= current_date
      AND (
          ma.end_date IS NULL
          OR ma.end_date >= current_date
      )
      AND (
          (
              cr.role_code IN ('CEO', 'DIRECTOR')
              AND ma.department_id IS NULL
          )
          OR
          (
              cr.role_code IN ('DEPT_HEAD', 'EMPLOYEE')
              AND ma.department_id IS NOT NULL
              AND EXISTS (
                  SELECT 1
                  FROM public.department_assignments da
                  WHERE da.employee_id = e.id
                    AND da.department_id = ma.department_id
                    AND da.assignment_status = 'active'
              )
          )
      )
    ORDER BY ma.appointment_date DESC
    LIMIT 1;
$function$;


-- 4. Appointment validation must require an active
--    department assignment.

CREATE OR REPLACE FUNCTION private.validate_management_appointment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    selected_role_code text;
    selected_department_active boolean;
    selected_employee_status text;
    matching_department_assignment boolean;
BEGIN
    SELECT cr.role_code
    INTO selected_role_code
    FROM public.company_roles cr
    WHERE cr.id = NEW.role_id;

    IF selected_role_code IS NULL THEN
        RAISE EXCEPTION 'Invalid company role.';
    END IF;

    IF selected_role_code IN ('CEO', 'DIRECTOR') THEN
        IF NEW.department_id IS NOT NULL THEN
            RAISE EXCEPTION
                'CEO and Director appointments cannot belong to a department.';
        END IF;

    ELSIF selected_role_code IN ('DEPT_HEAD', 'EMPLOYEE') THEN
        IF NEW.department_id IS NULL THEN
            RAISE EXCEPTION
                'Department Heads and Employees must have a department.';
        END IF;

        IF NEW.appointment_status = 'active' THEN
            SELECT d.is_active
            INTO selected_department_active
            FROM public.departments d
            WHERE d.id = NEW.department_id;

            IF selected_department_active IS DISTINCT FROM true THEN
                RAISE EXCEPTION
                    'Active appointments require an active department.';
            END IF;
        END IF;

    ELSE
        RAISE EXCEPTION 'Unsupported company role.';
    END IF;

    IF NEW.appointment_status = 'active' THEN
        SELECT e.employment_status
        INTO selected_employee_status
        FROM public.employees e
        WHERE e.id = NEW.employee_id;

        IF selected_employee_status IS DISTINCT FROM 'active' THEN
            RAISE EXCEPTION
                'Only active employees can receive active appointments.';
        END IF;
    END IF;

    IF NEW.appointment_status = 'active'
       AND selected_role_code IN ('DEPT_HEAD', 'EMPLOYEE') THEN

        SELECT EXISTS (
            SELECT 1
            FROM public.department_assignments da
            WHERE da.employee_id = NEW.employee_id
              AND da.department_id = NEW.department_id
              AND da.assignment_status = 'active'
        )
        INTO matching_department_assignment;

        IF NOT matching_department_assignment THEN
            RAISE EXCEPTION
                'The employee must have an active assignment to the appointment department.';
        END IF;
    END IF;

    IF NEW.appointment_status = 'active'
       AND NEW.appointment_date > current_date THEN
        RAISE EXCEPTION
            'A future appointment cannot be marked active.';
    END IF;

    IF NEW.appointment_status = 'active'
       AND NEW.end_date IS NOT NULL
       AND NEW.end_date < current_date THEN
        RAISE EXCEPTION
            'An expired appointment cannot remain active.';
    END IF;

    RETURN NEW;
END;
$function$;
