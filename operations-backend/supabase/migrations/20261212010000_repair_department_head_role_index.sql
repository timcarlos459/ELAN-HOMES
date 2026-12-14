-- ============================================================
-- REPAIR DEPARTMENT HEAD ROLE INDEX
-- Resolve the generated role ID by its stable role code.
-- ============================================================

DO $$
DECLARE
    v_department_head_role_id uuid;
BEGIN
    SELECT id
    INTO STRICT v_department_head_role_id
    FROM public.company_roles
    WHERE role_code = 'DEPT_HEAD';

    EXECUTE 'DROP INDEX IF EXISTS public.one_active_department_head_per_department';

    EXECUTE format(
        'CREATE UNIQUE INDEX one_active_department_head_per_department
         ON public.management_appointments (department_id)
         WHERE appointment_status = %L
           AND role_id = %L::uuid',
        'active',
        v_department_head_role_id
    );
END;
$$;