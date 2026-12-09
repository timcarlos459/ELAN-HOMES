
-- The updated-at function is trigger-only.
-- Client roles do not need permission to execute it directly.

REVOKE ALL PRIVILEGES
ON FUNCTION public.set_employee_updated_at()
FROM PUBLIC, anon, authenticated, service_role;
