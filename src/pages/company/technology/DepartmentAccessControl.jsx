import { useMemo, useState } from "react";
import "./DepartmentAccessControl.css";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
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
      "Manages employee records, positions and organisational role assignments.",
    level: "HR administration",
  },
  {
    role: "IT Administrator",
    scope: "Technical administration",
    access: "System administration",
    description:
      "Manages accounts, company email and approved technical permissions without automatic access to private departmental records.",
    level: "Technical access",
  },
];

const demoEmployees = [
  {
    id: 1,
    name: "Sample Department Head",
    department: "Finance & Accounts",
    role: "Department Head",
    status: "Active",
  },
  {
    id: 2,
    name: "Sample Department Officer",
    department: "Marketing",
    role: "Department Officer",
    status: "Active",
  },
  {
    id: 3,
    name: "Sample Department Assistant",
    department: "Customer Service",
    role: "Department Assistant",
    status: "Active",
  },
  {
    id: 4,
    name: "Sample HR Administrator",
    department: "Human Resources",
    role: "HR Administrator",
    status: "Active",
  },
  {
    id: 5,
    name: "Sample IT Administrator",
    department: "Technology & IT",
    role: "IT Administrator",
    status: "Active",
  },
];

function DepartmentAccessControl() {
  const [selectedDepartment, setSelectedDepartment] =
    useState("All Departments");
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState("All Roles");

  const filteredEmployees = useMemo(() => {
    return demoEmployees.filter((employee) => {
      const matchesDepartment =
        selectedDepartment === "All Departments" ||
        employee.department === selectedDepartment;

      const matchesRole =
        selectedRole === "All Roles" || employee.role === selectedRole;

      const matchesSearch =
        employee.name.toLowerCase().includes(search.toLowerCase()) ||
        employee.department.toLowerCase().includes(search.toLowerCase()) ||
        employee.role.toLowerCase().includes(search.toLowerCase());

      return matchesDepartment && matchesRole && matchesSearch;
    });
  }, [selectedDepartment, selectedRole, search]);

  return (
    <div className="department-access-page">
      <div className="department-access-header">
        <div>
          <span className="department-access-eyebrow">
            TECHNOLOGY & IT / ACCESS CONTROL
          </span>
          <h1>Department Access Control</h1>
          <p>
            Define and review how employees access information within their
            assigned departments.
          </p>
        </div>

        <div className="department-access-status">
          <span />
          Department Privacy
        </div>
      </div>

      <div className="department-access-stats">
        <div className="department-access-stat">
          <span>Departments</span>
          <strong>{departments.length}</strong>
          <small>Protected company departments</small>
        </div>

        <div className="department-access-stat">
          <span>Access Profiles</span>
          <strong>{accessProfiles.length}</strong>
          <small>Defined organisational roles</small>
        </div>

        <div className="department-access-stat">
          <span>Demo Employee Records</span>
          <strong>{demoEmployees.length}</strong>
          <small>Sample records for demonstration</small>
        </div>

        <div className="department-access-stat">
          <span>Default Privacy</span>
          <strong>Restricted</strong>
          <small>Other departments remain private</small>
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
              Review demonstration employee assignments and their access
              boundaries.
            </p>
          </div>
        </div>

        <div className="department-access-filters">
          <input
            type="search"
            placeholder="Search employee, role or department..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={selectedDepartment}
            onChange={(event) => setSelectedDepartment(event.target.value)}
          >
            <option>All Departments</option>
            {departments.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>

          <select
            value={selectedRole}
            onChange={(event) => setSelectedRole(event.target.value)}
          >
            <option>All Roles</option>
            {accessProfiles.map((profile) => (
              <option key={profile.role}>{profile.role}</option>
            ))}
          </select>
        </div>

        <div className="department-access-table-wrapper">
          <table className="department-access-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Organisational Role</th>
                <th>Access Boundary</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <strong>{employee.name}</strong>
                  </td>
                  <td>{employee.department}</td>
                  <td>{employee.role}</td>
                  <td>
                    {accessProfiles.find(
                      (profile) => profile.role === employee.role,
                    )?.access || "Assigned access"}
                  </td>
                  <td>
                    <span className="department-employee-status">
                      {employee.status}
                    </span>
                  </td>
                </tr>
              ))}

              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan="5" className="department-access-empty">
                    No matching employee records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="department-access-demo-note">
          These are sample employee records. They are not connected to the
          actual Staff Accounts module yet.
        </div>
      </section>

      <section className="department-access-card">
        <div className="department-access-section-heading">
          <div>
            <span>ROLE-BASED ACCESS</span>
            <h2>Access Boundaries</h2>
            <p>
              The following rules describe the access limits for each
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
        <div className="department-policy-icon">!</div>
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
        <strong>Backend implementation required:</strong> This page is a
        frontend demonstration. Actual department restrictions, employee
        identity checks and access enforcement will be secured by the backend.
        Hiding information in the frontend alone does not provide security.
      </div>
    </div>
  );
}

export default DepartmentAccessControl;
