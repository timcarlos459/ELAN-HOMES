import { useEffect, useMemo, useState } from "react";
import "./DepartmentAccessControl.css";

const HR_STORAGE_KEY = "elanHREmployees";
const IT_STORAGE_KEY = "elanITStaffAccounts";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const accessProfiles = [
  {
    role: "Company Director",
    scope: "All departments",
    access: "Company-wide",
    description:
      "Can view and oversee authorised information across all company departments.",
    level: "Full access",
  },
  {
    role: "CEO",
    scope: "All departments",
    access: "Company-wide",
    description:
      "Has company-wide executive access and final decision-making authority.",
    level: "Full access",
  },
  {
    role: "Department Head",
    scope: "Assigned department",
    access: "Department only",
    description:
      "Manages the records, staff activities and operations of their assigned department.",
    level: "Department access",
  },
  {
    role: "Department Officer",
    scope: "Assigned department",
    access: "Assigned functions",
    description:
      "Can access information required to perform authorised departmental duties.",
    level: "Limited access",
  },
  {
    role: "Department Assistant",
    scope: "Assigned functions",
    access: "Specific tasks",
    description:
      "Can access only the information and tools needed for assigned tasks.",
    level: "Restricted access",
  },
  {
    role: "Auditor",
    scope: "Authorised records",
    access: "Read-only",
    description:
      "Can inspect specifically authorised records but cannot edit or delete them.",
    level: "Read-only",
  },
  {
    role: "HR Administrator",
    scope: "Human Resources",
    access: "HR records",
    description:
      "Manages employee master records and authorised HR administration functions.",
    level: "HR administration",
  },
  {
    role: "IT Administrator",
    scope: "Technical administration",
    access: "System administration",
    description:
      "Manages technical accounts and approved system permissions without automatic access to private departmental records.",
    level: "Technical access",
  },
];

function readLocalRecords(key) {
  try {
    const stored = localStorage.getItem(key);

    if (!stored) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    return { records: parsed, error: false };
  } catch {
    return { records: [], error: true };
  }
}

function normaliseText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normaliseAccountStatus(status) {
  const value = normaliseText(status).toLowerCase();

  if (value === "active") return "Active";
  if (value === "pending setup" || value === "pending") return "Pending Setup";
  if (value === "suspended") return "Suspended";
  if (value === "deactivated" || value === "inactive") return "Deactivated";

  return "Unknown";
}

function matchAccount(employee, accounts) {
  const employeeId = normaliseText(employee.id);
  const employeeEmail = normaliseText(employee.email).toLowerCase();

  return accounts.find((account) => {
    const accountEmployeeId = normaliseText(
      account.employeeId || account.hrEmployeeId || account.staffId,
    );

    const accountEmail = normaliseText(account.email).toLowerCase();

    return (
      (employeeId && accountEmployeeId === employeeId) ||
      (employeeEmail && accountEmail === employeeEmail)
    );
  });
}

function DepartmentAccessControl() {
  const [hrRecords, setHrRecords] = useState(() =>
    readLocalRecords(HR_STORAGE_KEY),
  );
  const [itRecords, setItRecords] = useState(() =>
    readLocalRecords(IT_STORAGE_KEY),
  );

  const [selectedDepartment, setSelectedDepartment] =
    useState("All Departments");
  const [selectedRole, setSelectedRole] = useState("All Roles");
  const [selectedStatus, setSelectedStatus] = useState("All Account Statuses");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const refreshRecords = () => {
      setHrRecords(readLocalRecords(HR_STORAGE_KEY));
      setItRecords(readLocalRecords(IT_STORAGE_KEY));
    };

    window.addEventListener("elanHREmployeesUpdated", refreshRecords);
    window.addEventListener("elanITStaffAccountsUpdated", refreshRecords);
    window.addEventListener("storage", refreshRecords);

    return () => {
      window.removeEventListener("elanHREmployeesUpdated", refreshRecords);
      window.removeEventListener("elanITStaffAccountsUpdated", refreshRecords);
      window.removeEventListener("storage", refreshRecords);
    };
  }, []);

  const employees = useMemo(() => {
    return hrRecords.records.map((employee) => {
      const account = matchAccount(employee, itRecords.records);

      return {
        id: employee.id,
        name: normaliseText(employee.name) || "Unnamed employee",
        email: normaliseText(employee.email),
        department: normaliseText(employee.department) || "Unassigned",
        position: normaliseText(employee.position),
        employmentStatus: normaliseText(employee.status) || "Unknown",
        role: account
          ? normaliseText(account.role) || "Role not assigned"
          : "No IT account",
        accountStatus: account
          ? normaliseAccountStatus(account.status)
          : "No IT account",
        hasAccount: Boolean(account),
      };
    });
  }, [hrRecords.records, itRecords.records]);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const matchesDepartment =
        selectedDepartment === "All Departments" ||
        employee.department === selectedDepartment;

      const matchesRole =
        selectedRole === "All Roles" || employee.role === selectedRole;

      const matchesStatus =
        selectedStatus === "All Account Statuses" ||
        employee.accountStatus === selectedStatus;

      const matchesSearch =
        !query ||
        employee.name.toLowerCase().includes(query) ||
        employee.email.toLowerCase().includes(query) ||
        employee.department.toLowerCase().includes(query) ||
        employee.role.toLowerCase().includes(query);

      return matchesDepartment && matchesRole && matchesStatus && matchesSearch;
    });
  }, [employees, selectedDepartment, selectedRole, selectedStatus, search]);

  const accountStats = useMemo(() => {
    return {
      total: employees.length,
      active: employees.filter(
        (employee) => employee.accountStatus === "Active",
      ).length,
      pending: employees.filter(
        (employee) => employee.accountStatus === "Pending Setup",
      ).length,
      restricted: employees.filter(
        (employee) =>
          employee.accountStatus === "Suspended" ||
          employee.accountStatus === "Deactivated",
      ).length,
      withoutAccount: employees.filter((employee) => !employee.hasAccount)
        .length,
    };
  }, [employees]);

  const dataError = hrRecords.error || itRecords.error;

  return (
    <div className="department-access-page">
      <div className="department-access-header">
        <div>
          <span className="department-access-eyebrow">
            TECHNOLOGY & IT / ACCESS CONTROL
          </span>
          <h1>Department Access Control</h1>
          <p>
            Review employee department assignments and their associated
            technical account status.
          </p>
        </div>

        <div className="department-access-status">
          <span />
          Department Privacy
        </div>
      </div>

      {dataError && (
        <div className="department-access-data-error" role="alert">
          Some employee or account records could not be read. Check the HR
          Employee Directory and IT Staff Accounts storage before relying on the
          information displayed here.
        </div>
      )}

      <div className="department-access-stats">
        <div className="department-access-stat">
          <span>Departments</span>
          <strong>{departments.length}</strong>
          <small>Company departments</small>
        </div>

        <div className="department-access-stat">
          <span>Access Profiles</span>
          <strong>{accessProfiles.length}</strong>
          <small>Defined organisational roles</small>
        </div>

        <div className="department-access-stat">
          <span>HR Employees</span>
          <strong>{accountStats.total}</strong>
          <small>Records in the HR directory</small>
        </div>

        <div className="department-access-stat">
          <span>Active IT Accounts</span>
          <strong>{accountStats.active}</strong>
          <small>Accounts marked active</small>
        </div>

        <div className="department-access-stat">
          <span>Pending Setup</span>
          <strong>{accountStats.pending}</strong>
          <small>Accounts awaiting setup</small>
        </div>

        <div className="department-access-stat">
          <span>No IT Account</span>
          <strong>{accountStats.withoutAccount}</strong>
          <small>Employees without a matched account</small>
        </div>
      </div>

      <section className="department-access-card">
        <div className="department-access-section-heading">
          <div>
            <span>ORGANISATIONAL STRUCTURE</span>
            <h2>Department Directory</h2>
            <p>
              Each department maintains its own private operational records.
            </p>
          </div>
        </div>

        <div className="department-access-grid">
          {departments.map((department, index) => (
            <div className="department-access-item" key={department}>
              <span className="department-access-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <strong>{department}</strong>

              <span className="department-private-label">
                <span />
                Private department
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="department-access-card">
        <div className="department-access-section-heading">
          <div>
            <span>EMPLOYEE ACCESS REVIEW</span>
            <h2>Department Assignments</h2>
            <p>
              Employee details come from HR. Technical account details come from
              the IT Staff Accounts workspace.
            </p>
          </div>
        </div>

        <div className="department-access-filters">
          <input
            type="search"
            placeholder="Search employee, email, role or department..."
            aria-label="Search employee access records"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by department"
            value={selectedDepartment}
            onChange={(event) => setSelectedDepartment(event.target.value)}
          >
            <option value="All Departments">All Departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by role"
            value={selectedRole}
            onChange={(event) => setSelectedRole(event.target.value)}
          >
            <option value="All Roles">All Roles</option>
            {accessProfiles.map((profile) => (
              <option key={profile.role} value={profile.role}>
                {profile.role}
              </option>
            ))}
            <option value="No IT account">No IT account</option>
            <option value="Role not assigned">Role not assigned</option>
          </select>

          <select
            aria-label="Filter by account status"
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
          >
            <option value="All Account Statuses">All Account Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending Setup">Pending Setup</option>
            <option value="Suspended">Suspended</option>
            <option value="Deactivated">Deactivated</option>
            <option value="No IT account">No IT account</option>
            <option value="Unknown">Unknown</option>
          </select>
        </div>

        <div className="department-access-table-wrapper">
          <table className="department-access-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Position</th>
                <th>IT Role</th>
                <th>Access Boundary</th>
                <th>HR Status</th>
                <th>IT Account</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.map((employee, index) => {
                const profile = accessProfiles.find(
                  (item) => item.role === employee.role,
                );

                return (
                  <tr key={employee.id || employee.email || index}>
                    <td>
                      <strong>{employee.name}</strong>
                      {employee.email && (
                        <small className="department-access-email">
                          {employee.email}
                        </small>
                      )}
                    </td>

                    <td>{employee.department}</td>
                    <td>{employee.position || "—"}</td>
                    <td>{employee.role}</td>
                    <td>{profile?.access || "Not assigned"}</td>
                    <td>{employee.employmentStatus}</td>
                    <td>
                      <span
                        className={`department-employee-status department-account-${employee.accountStatus
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {employee.accountStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan="7" className="department-access-empty">
                    {hrRecords.records.length === 0
                      ? "No employee records are currently available in the HR directory."
                      : "No matching employee records found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="department-access-demo-note">
          This workspace displays HR and IT records for review. It does not
          create accounts, change employee details or grant permissions. Account
          administration remains in IT Staff Accounts.
        </div>
      </section>

      <section className="department-access-card">
        <div className="department-access-section-heading">
          <div>
            <span>ROLE-BASED ACCESS</span>
            <h2>Access Boundaries</h2>
            <p>
              These profiles describe the intended access limits for each
              organisational role.
            </p>
          </div>
        </div>

        <div className="department-access-profile-grid">
          {accessProfiles.map((profile) => (
            <article className="department-access-profile" key={profile.role}>
              <div className="department-profile-top">
                <h3>{profile.role}</h3>
                <span
                  className={
                    profile.level === "Full access"
                      ? "department-level-full"
                      : "department-level-restricted"
                  }
                >
                  {profile.level}
                </span>
              </div>

              <p>{profile.description}</p>

              <div className="department-profile-detail">
                <span>Access scope</span>
                <strong>{profile.scope}</strong>
              </div>

              <div className="department-profile-detail">
                <span>Access type</span>
                <strong>{profile.access}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="department-access-policy">
        <div className="department-policy-icon" aria-hidden="true">
          !
        </div>

        <div>
          <h3>Department Privacy Policy</h3>
          <p>
            Employees must not browse another department's private records
            unless specific access has been authorised. When departments need to
            collaborate, selected records must be shared through the Internal
            Communication & Shared Records process. Sharing one record does not
            grant access to the entire department.
          </p>
        </div>
      </section>

      <div className="department-access-backend-note">
        <strong>Backend implementation required:</strong> This workspace is
        currently a frontend review tool using browser storage. Actual
        department restrictions, employee identity checks and permission
        enforcement must be implemented through authenticated backend services
        and server-side access policies. Displaying or hiding information in the
        frontend alone does not provide security.
      </div>
    </div>
  );
}

export default DepartmentAccessControl;
