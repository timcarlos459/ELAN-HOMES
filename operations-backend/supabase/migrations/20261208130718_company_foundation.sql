
-- ============================================================
-- ELAN HOMES COMPANY OPERATIONS
-- MIGRATION 001: COMPANY FOUNDATION
-- ============================================================

-- ============================================================
-- PART 1: COMPANY ROLES
-- ============================================================

create table public.company_roles (
    id uuid primary key default gen_random_uuid(),

    role_code text not null unique,

    role_name text not null unique,

    created_at timestamptz not null default now(),

    constraint valid_role_code
        check (role_code in (
            'CEO',
            'DIRECTOR',
            'DEPT_HEAD',
            'EMPLOYEE'
        ))
);

insert into public.company_roles (role_code, role_name)
values
    ('CEO', 'Chief Executive Officer'),
    ('DIRECTOR', 'Company Director'),
    ('DEPT_HEAD', 'Department Head'),
    ('EMPLOYEE', 'Department Employee');


-- ============================================================
-- PART 2: NINE COMPANY DEPARTMENTS
-- ============================================================

create table public.departments (
    id uuid primary key default gen_random_uuid(),

    department_code text not null unique,

    department_name text not null unique,

    description text,

    is_active boolean not null default true,

    created_at timestamptz not null default now(),

    constraint valid_department_code
        check (department_code in (
            'PROPERTY',
            'CURATOR',
            'FINANCE',
            'RESERVATIONS',
            'CUSTOMER_SERVICE',
            'MARKETING',
            'IT',
            'HR',
            'LEGAL'
        ))
);

insert into public.departments
    (department_code, department_name, description)
values
    (
        'PROPERTY',
        'Property & Accommodation',
        'Property, land and short-stay listing operations'
    ),
    (
        'CURATOR',
        'Curator Relations',
        'Curator applications and relationship management'
    ),
    (
        'FINANCE',
        'Finance & Accounts',
        'Company financial management and accounting'
    ),
    (
        'RESERVATIONS',
        'Customers & Reservations',
        'Customer enquiries, viewings and reservations'
    ),
    (
        'CUSTOMER_SERVICE',
        'Customer Service',
        'Customer and Curator assistance and complaints'
    ),
    (
        'MARKETING',
        'Marketing',
        'Brand management and company promotion'
    ),
    (
        'IT',
        'Technology & IT',
        'Technology, infrastructure and information security'
    ),
    (
        'HR',
        'Human Resources',
        'Employee recruitment and human resource management'
    ),
    (
        'LEGAL',
        'Legal & Compliance',
        'Legal affairs, regulatory compliance and risk'
    );


-- ============================================================
-- PART 3: EMPLOYEE RECORDS
-- ============================================================

create table public.employees (
    id uuid primary key default gen_random_uuid(),

    employee_number bigint
        generated always as identity unique,

    auth_user_id uuid unique
        references auth.users(id)
        on delete restrict,

    first_name text not null,

    middle_name text,

    last_name text not null,

    company_email text not null unique,

    phone_number text,

    employment_status text not null default 'pending'
        check (employment_status in (
            'pending',
            'active',
            'suspended',
            'on_leave',
            'terminated'
        )),

    hired_at date,

    created_at timestamptz not null default now(),

    updated_at timestamptz not null default now(),

    constraint valid_company_email
        check (
            company_email = lower(company_email)
            and company_email ~
            '^[a-z0-9][a-z0-9._-]*@elanhomes[.]ac[.]ke$'
        ),

    constraint valid_employee_names
        check (
            length(trim(first_name)) > 0
            and length(trim(last_name)) > 0
            and (
                middle_name is null
                or length(trim(middle_name)) > 0
            )
        ),

    constraint valid_employee_phone
        check (
            phone_number is null
            or length(trim(phone_number)) > 0
        )
);


-- ============================================================
-- PART 4: EMPLOYEE UPDATED_AT AUTOMATION
-- ============================================================

create or replace function public.set_employee_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger set_employee_updated_at_trigger
before update on public.employees
for each row
execute function public.set_employee_updated_at();


-- ============================================================
-- PART 5: DEPARTMENT ASSIGNMENT HISTORY
-- ============================================================

create table public.department_assignments (
    id uuid primary key default gen_random_uuid(),

    employee_id uuid not null
        references public.employees(id)
        on delete restrict,

    department_id uuid not null
        references public.departments(id)
        on delete restrict,

    assigned_at timestamptz not null default now(),

    ended_at timestamptz,

    assigned_by uuid
        references public.employees(id)
        on delete restrict,

    notes text,

    constraint valid_assignment_dates
        check (
            ended_at is null
            or ended_at >= assigned_at
        )
);


-- One active department assignment per employee.

create unique index one_active_department_per_employee
on public.department_assignments(employee_id)
where ended_at is null;


-- Efficient employee assignment history lookup.

create index department_assignments_employee_history_idx
on public.department_assignments (
    employee_id,
    assigned_at desc
);


-- Efficient department membership lookup.

create index department_assignments_department_idx
on public.department_assignments (
    department_id,
    employee_id
)
where ended_at is null;


-- Efficient assignment approval lookup.

create index department_assignments_assigned_by_idx
on public.department_assignments(assigned_by)
where assigned_by is not null;


-- ============================================================
-- PART 6: MANAGEMENT AND ROLE APPOINTMENT HISTORY
-- ============================================================

-- This table is the authoritative source of employee roles.
-- Ordinary employees also receive an EMPLOYEE appointment.

create table public.management_appointments (
    id uuid primary key default gen_random_uuid(),

    employee_id uuid not null
        references public.employees(id)
        on delete restrict,

    role_id uuid not null
        references public.company_roles(id)
        on delete restrict,

    department_id uuid
        references public.departments(id)
        on delete restrict,

    appointed_by uuid
        references public.employees(id)
        on delete restrict,

    approved_by uuid
        references public.employees(id)
        on delete restrict,

    appointment_date date not null,

    end_date date,

    appointment_status text not null default 'pending'
        check (appointment_status in (
            'pending',
            'active',
            'ended',
            'cancelled'
        )),

    notes text,

    created_at timestamptz not null default now(),

    constraint valid_appointment_dates
        check (
            end_date is null
            or end_date >= appointment_date
        )
);


-- One active role appointment per employee.

create unique index one_active_role_per_employee
on public.management_appointments(employee_id)
where appointment_status = 'active';


-- Efficient employee appointment history lookup.

create index management_appointments_employee_history_idx
on public.management_appointments (
    employee_id,
    appointment_date desc
);


-- Efficient role appointment lookup.

create index management_appointments_role_idx
on public.management_appointments (
    role_id,
    appointment_status
);


-- Efficient department appointment lookup.

create index management_appointments_department_idx
on public.management_appointments (
    department_id,
    appointment_status
)
where department_id is not null;


-- Efficient approval history lookup.

create index management_appointments_approved_by_idx
on public.management_appointments(approved_by)
where approved_by is not null;


-- ============================================================
-- PART 7: ENABLE ROW LEVEL SECURITY
-- ============================================================

-- Access remains blocked for ordinary client roles
-- until reviewed security policies are introduced.

alter table public.company_roles
enable row level security;

alter table public.departments
enable row level security;

alter table public.employees
enable row level security;

alter table public.department_assignments
enable row level security;

alter table public.management_appointments
enable row level security;


-- ============================================================
-- END OF MIGRATION 001
-- ============================================================
