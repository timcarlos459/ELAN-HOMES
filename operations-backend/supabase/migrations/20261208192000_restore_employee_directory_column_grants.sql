
-- Restore the minimum column permissions required
-- by the security-invoker employee directory view.

GRANT SELECT (
    id,
    employee_number,
    first_name,
    last_name,
    company_email,
    employment_status
)
ON TABLE public.employees
TO authenticated;
