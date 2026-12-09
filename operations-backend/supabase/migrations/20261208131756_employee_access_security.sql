
-- ============================================================
-- ELAN HOMES COMPANY OPERATIONS
-- MIGRATION 002: EMPLOYEE ACCESS & SECURITY
-- ============================================================


-- ============================================================
-- PART 1: PRIVATE SECURITY SCHEMA
-- ============================================================

-- Internal security functions must not be exposed as public
-- Supabase API endpoints.

create schema if not exists private;

revoke all on schema private from public, anon;

grant usage on schema private to authenticated;


-- ============================================================
-- PART 2: EMPLOYEE IDENTITY AND PERMISSION HELPERS
-- ============================================================

-- 1. IDENTIFY THE AUTHENTICATED ACTIVE EMPLOYEE

create or replace function private.current_employee_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
    select e.id
    from public.employees e
    where e.auth_user_id = (select auth.uid())
      and e.employment_status = 'active'
    limit 1;
$$;


-- 2. CHECK ACTIVE EMPLOYMENT

create or replace function private.is_active_employee()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.employees e
        where e.auth_user_id = (select auth.uid())
          and e.employment_status = 'active'
    );
$$;


-- 3. IDENTIFY THE CURRENT EMPLOYEE ROLE

create or replace function private.current_employee_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
    select cr.role_code
    from public.employees e
    join public.management_appointments ma
        on ma.employee_id = e.id
    join public.company_roles cr
        on cr.id = ma.role_id
    where e.auth_user_id = (select auth.uid())
      and e.employment_status = 'active'
      and ma.appointment_status = 'active'
      and ma.appointment_date <= current_date
      and (
          ma.end_date is null
          or ma.end_date >= current_date
      )
    order by ma.appointment_date desc
    limit 1;
$$;


-- 4. CHECK COMPANY-WIDE EXECUTIVE AUTHORITY

create or replace function private.is_company_executive()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.employees e
        join public.management_appointments ma
            on ma.employee_id = e.id
        join public.company_roles cr
            on cr.id = ma.role_id
        where e.auth_user_id = (select auth.uid())
          and e.employment_status = 'active'
          and ma.appointment_status = 'active'
          and ma.department_id is null
          and ma.appointment_date <= current_date
          and (
              ma.end_date is null
              or ma.end_date >= current_date
          )
          and cr.role_code in ('CEO', 'DIRECTOR')
    );
$$;


-- 5. CHECK DEPARTMENT MEMBERSHIP

create or replace function private.is_department_member(
    requested_department_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.employees e
        join public.department_assignments da
            on da.employee_id = e.id
        join public.departments d
            on d.id = da.department_id
        where e.auth_user_id = (select auth.uid())
          and e.employment_status = 'active'
          and d.is_active = true
          and da.department_id = requested_department_id
          and da.ended_at is null
    );
$$;


-- 6. CHECK DEPARTMENT HEAD AUTHORITY

create or replace function private.is_department_head(
    requested_department_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.employees e
        join public.department_assignments da
            on da.employee_id = e.id
        join public.management_appointments ma
            on ma.employee_id = e.id
        join public.company_roles cr
            on cr.id = ma.role_id
        join public.departments d
            on d.id = da.department_id
        where e.auth_user_id = (select auth.uid())
          and e.employment_status = 'active'
          and d.is_active = true
          and da.department_id = requested_department_id
          and da.ended_at is null
          and ma.appointment_status = 'active'
          and ma.appointment_date <= current_date
          and (
              ma.end_date is null
              or ma.end_date >= current_date
          )
          and cr.role_code = 'DEPT_HEAD'
          and ma.department_id = requested_department_id
    );
$$;


-- 7. CHECK EMPLOYEE RECORD VISIBILITY

create or replace function private.can_view_employee(
    requested_employee_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select
        private.is_company_executive()
        or private.current_employee_id() = requested_employee_id
        or exists (
            select 1
            from public.department_assignments target_assignment
            where target_assignment.employee_id =
                requested_employee_id
              and target_assignment.ended_at is null
              and private.is_department_head(
                  target_assignment.department_id
              )
        );
$$;


-- ============================================================
-- PART 3: MANAGEMENT APPOINTMENT VALIDATION
-- ============================================================

create or replace function private.validate_management_appointment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    selected_role_code text;
    selected_department_active boolean;
    selected_employee_status text;
    matching_department_assignment boolean;
begin

    -- Confirm that the selected role exists.

    select cr.role_code
    into selected_role_code
    from public.company_roles cr
    where cr.id = new.role_id;

    if selected_role_code is null then
        raise exception 'Invalid company role.';
    end if;


    -- CEO and Director are company-wide positions.

    if selected_role_code in ('CEO', 'DIRECTOR') then

        if new.department_id is not null then
            raise exception
                'CEO and Director appointments cannot belong to a department.';
        end if;


    -- Department Heads and Employees require a department.

    elsif selected_role_code in ('DEPT_HEAD', 'EMPLOYEE') then

        if new.department_id is null then
            raise exception
                'Department Heads and Employees must have a department.';
        end if;


        -- Confirm the department exists and is active
        -- when the appointment is being activated.

        if new.appointment_status = 'active' then

            select d.is_active
            into selected_department_active
            from public.departments d
            where d.id = new.department_id;

            if selected_department_active is distinct from true then
                raise exception
                    'Active appointments require an active department.';
            end if;

        end if;

    else
        raise exception 'Unsupported company role.';
    end if;


    -- Active appointments require active employment.

    if new.appointment_status = 'active' then

        select e.employment_status
        into selected_employee_status
        from public.employees e
        where e.id = new.employee_id;

        if selected_employee_status is distinct from 'active' then
            raise exception
                'Only active employees can receive active appointments.';
        end if;

    end if;


    -- Department appointments require a matching
    -- active department assignment.

    if new.appointment_status = 'active'
       and selected_role_code in ('DEPT_HEAD', 'EMPLOYEE') then

        select exists (
            select 1
            from public.department_assignments da
            where da.employee_id = new.employee_id
              and da.department_id = new.department_id
              and da.ended_at is null
        )
        into matching_department_assignment;

        if not matching_department_assignment then
            raise exception
                'The employee must have an active assignment to the appointment department.';
        end if;

    end if;


    -- Future appointments cannot be active.

    if new.appointment_status = 'active'
       and new.appointment_date > current_date then

        raise exception
            'A future appointment cannot be marked active.';

    end if;


    -- Expired appointments cannot remain active.

    if new.appointment_status = 'active'
       and new.end_date is not null
       and new.end_date < current_date then

        raise exception
            'An expired appointment cannot remain active.';

    end if;

    return new;
end;
$$;


drop trigger if exists validate_management_appointment_trigger
on public.management_appointments;

create trigger validate_management_appointment_trigger
before insert or update of
    employee_id,
    role_id,
    department_id,
    appointment_status,
    appointment_date,
    end_date
on public.management_appointments
for each row
execute function private.validate_management_appointment();


-- ============================================================
-- PART 4: MANAGEMENT APPOINTMENT UNIQUENESS
-- ============================================================

-- Migration 001 already creates:
-- one_active_role_per_employee
-- Do not create it again here.


-- Only one active CEO may exist company-wide.

do $$
declare
    selected_role_id uuid;
begin

    select id
    into selected_role_id
    from public.company_roles
    where role_code = 'CEO';

    if selected_role_id is null then
        raise exception 'CEO role is missing.';
    end if;

    execute format(
        'create unique index one_active_company_ceo
         on public.management_appointments (role_id)
         where appointment_status = ''active''
         and role_id = %L::uuid',
        selected_role_id
    );

end;
$$;


-- Only one active Company Director may exist.

do $$
declare
    selected_role_id uuid;
begin

    select id
    into selected_role_id
    from public.company_roles
    where role_code = 'DIRECTOR';

    if selected_role_id is null then
        raise exception 'Director role is missing.';
    end if;

    execute format(
        'create unique index one_active_company_director
         on public.management_appointments (role_id)
         where appointment_status = ''active''
         and role_id = %L::uuid',
        selected_role_id
    );

end;
$$;


-- ============================================================
-- PART 5: SAFE EMPLOYEE DIRECTORY
-- ============================================================

-- Expose only basic work identity.
-- Authentication IDs and private information remain excluded.

create or replace view public.employee_directory
with (security_invoker = true)
as
select
    e.id,
    e.employee_number,
    e.first_name,
    e.last_name,
    e.company_email,
    e.employment_status
from public.employees e;


-- Remove all direct employee table permissions
-- from ordinary client roles.

revoke all on table public.employees
from anon, authenticated;


-- Grant only the columns needed by the directory view.

grant select (
    id,
    employee_number,
    first_name,
    last_name,
    company_email,
    employment_status
)
on public.employees
to authenticated;


-- Remove inherited/default client privileges first.

revoke all on public.employee_directory
from public, anon, authenticated;

-- Only authenticated employees may query the directory.
-- Employee RLS still determines which records they can see.

grant select on public.employee_directory
to authenticated;


-- ============================================================
-- PART 6: EXPLICIT DATABASE PRIVILEGES
-- ============================================================

-- Remove ordinary client privileges from company tables.

revoke all on table
    public.company_roles,
    public.departments,
    public.department_assignments,
    public.management_appointments
from anon, authenticated;


revoke all on table public.employees
from anon, authenticated;


-- Employees can read role and department reference data.

grant select on table
    public.company_roles,
    public.departments
to authenticated;


-- Employees can read only records allowed by RLS.

grant select on table
    public.department_assignments,
    public.management_appointments
to authenticated;


-- No direct INSERT, UPDATE or DELETE privileges
-- are granted to ordinary authenticated clients.


-- ============================================================
-- PART 7: ROW LEVEL SECURITY POLICIES
-- ============================================================


-- ------------------------------------------------------------
-- COMPANY ROLES
-- ------------------------------------------------------------

drop policy if exists
"Active employees can read company roles"
on public.company_roles;

create policy "Active employees can read company roles"
on public.company_roles
for select
to authenticated
using (
    (select private.is_active_employee())
);


-- ------------------------------------------------------------
-- DEPARTMENTS
-- ------------------------------------------------------------

drop policy if exists
"Active employees can read departments"
on public.departments;

create policy "Active employees can read departments"
on public.departments
for select
to authenticated
using (
    (select private.is_active_employee())
);


-- ------------------------------------------------------------
-- EMPLOYEES
-- ------------------------------------------------------------

drop policy if exists
"Employees can read authorised employee records"
on public.employees;

create policy "Employees can read authorised employee records"
on public.employees
for select
to authenticated
using (
    (select private.can_view_employee(id))
);


-- ------------------------------------------------------------
-- DEPARTMENT ASSIGNMENTS
-- ------------------------------------------------------------

drop policy if exists
"Employees can read authorised department assignments"
on public.department_assignments;

create policy "Employees can read authorised department assignments"
on public.department_assignments
for select
to authenticated
using (
    (select private.is_company_executive())
    or employee_id = (select private.current_employee_id())
    or (select private.is_department_head(department_id))
);


-- ------------------------------------------------------------
-- MANAGEMENT APPOINTMENTS
-- ------------------------------------------------------------

drop policy if exists
"Employees can read authorised management appointments"
on public.management_appointments;

create policy "Employees can read authorised management appointments"
on public.management_appointments
for select
to authenticated
using (
    (select private.is_company_executive())
    or employee_id = (select private.current_employee_id())
    or (
        department_id is not null
        and (select private.is_department_head(department_id))
    )
);


-- ============================================================
-- PART 8: FUNCTION EXECUTION PERMISSIONS
-- ============================================================

-- Internal helper functions are not directly executable
-- by ordinary API users.

revoke all on function private.current_employee_id()
from public, anon, authenticated;

revoke all on function private.current_employee_role()
from public, anon, authenticated;

revoke all on function private.is_department_member(uuid)
from public, anon, authenticated;


-- These functions are used directly by RLS policies.
-- They must be executable by authenticated users.
-- The private schema must remain outside exposed API schemas.

revoke all on function private.is_active_employee()
from public, anon, authenticated;

grant execute on function private.is_active_employee()
to authenticated;


revoke all on function private.is_company_executive()
from public, anon, authenticated;

grant execute on function private.is_company_executive()
to authenticated;


revoke all on function private.is_department_head(uuid)
from public, anon, authenticated;

grant execute on function private.is_department_head(uuid)
to authenticated;


revoke all on function private.can_view_employee(uuid)
from public, anon, authenticated;

grant execute on function private.can_view_employee(uuid)
to authenticated;


-- Trigger functions are not callable by ordinary clients.

revoke all on function private.validate_management_appointment()
from public, anon, authenticated;


-- ============================================================
-- END OF MIGRATION 002
-- ============================================================
