import { useMemo, useState } from "react";
import "./RolePermissionMatrix.css";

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

const roles = [
  "Company Director",
  "CEO",
  "Department Head",
  "Department Officer",
  "Department Assistant",
  "Auditor",
  "HR Administrator",
  "IT Administrator",
];

const permissionTypes = [
  "View",
  "Create",
  "Edit",
  "Delete",
  "Approve",
  "Manage Access",
];

const initialPermissions = [
  {
    role: "Company Director",
    department: "All Departments",
    scope: "All departments",
    view: true,
    create: true,
    edit: true,
    delete: true,
    approve: true,
    manageAccess: true,
    description:
      "Provides company-wide oversight, reviews departmental operations and exercises authorised management authority.",
  },
  {
    role: "CEO",
    department: "All Departments",
    scope: "All departments",
    view: true,
    create: true,
    edit: true,
    delete: true,
    approve: true,
    manageAccess: true,
    description:
      "Exercises company-wide executive authority and holds final executive approval authority.",
  },
  {
    role: "Department Head",
    department: "Assigned Department",
    scope: "Assigned department only",
    view: true,
    create: true,
    edit: true,
    delete: false,
    approve: true,
    manageAccess: false,
    description:
      "Manages departmental operations, supervises staff and approves authorised matters within their own department. Company-wide and final approvals remain with senior management.",
  },
  {
    role: "Department Officer",
    department: "Assigned Department",
    scope: "Assigned department only",
    view: true,
    create: true,
    edit: true,
    delete: false,
    approve: false,
    manageAccess: false,
    description:
      "Performs assigned departmental responsibilities and works with records within their authorised functions.",
  },
  {
    role: "Department Assistant",
    department: "Assigned Department",
    scope: "Specifically assigned functions",
    view: true,
    create: true,
    edit: false,
    delete: false,
    approve: false,
    manageAccess: false,
    description:
      "Has limited access to specifically assigned duties and records.",
  },
  {
    role: "Auditor",
    department: "Authorised Records",
    scope: "Authorised records only",
    view: true,
    create: false,
    edit: false,
    delete: false,
    approve: false,
    manageAccess: false,
    description:
      "Reviews authorised company records through read-only access. Cannot create, change, approve or delete records.",
  },
  {
    role: "HR Administrator",
    department: "Human Resources",
    scope: "Human Resources",
    view: true,
    create: true,
    edit: true,
    delete: false,
    approve: true,
    manageAccess: false,
    description:
      "Maintains employee records, confirms employment information and manages organisational position, department and role assignments.",
  },
  {
    role: "IT Administrator",
    department: "Technology & IT",
    scope: "Technical administration only",
    view: true,
    create: true,
    edit: true,
    delete: false,
    approve: false,
    manageAccess: true,
    description:
      "Creates and manages technical accounts, company email access and authorised system permissions. Does not automatically receive access to confidential departmental business records.",
  },
];

const initialSensitiveRules = [
  {
    name: "Payroll and salary records",
    owner: "Finance & Accounts / Human Resources",
    restriction: "Restricted",
    itAccess: "Authorised directive only",
  },
  {
    name: "Private employee records",
    owner: "Human Resources",
    restriction: "Restricted",
    itAccess: "Authorised directive only",
  },
  {
    name: "Legal and compliance documents",
    owner: "Legal & Compliance",
    restriction: "Restricted",
    itAccess: "Authorised directive only",
  },
  {
    name: "Customer and reservation records",
    owner: "Customers & Reservations",
    restriction: "Restricted",
    itAccess: "Authorised directive only",
  },
  {
    name: "Customer support and complaint records",
    owner: "Customer Service",
    restriction: "Restricted",
    itAccess: "Authorised directive only",
  },
  {
    name: "Private departmental business records",
    owner: "Respective Department",
    restriction: "Restricted",
    itAccess: "Authorised directive only",
  },
];

const PermissionBadge = ({ enabled }) => (
  <span
    className={`permission-status ${
      enabled ? "permission-allowed" : "permission-denied"
    }`}
  >
    {enabled ? "Allowed" : "Restricted"}
  </span>
);

function RolePermissionMatrix() {
  const [activeSection, setActiveSection] = useState("matrix");
  const [permissions, setPermissions] = useState(initialPermissions);
  const [selectedRole, setSelectedRole] = useState("IT Administrator");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All Departments");

  const filteredPermissions = useMemo(() => {
    return permissions.filter((item) => {
      const term = search.trim().toLowerCase();

      const matchesSearch =
        !term ||
        item.role.toLowerCase().includes(term) ||
        item.scope.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term);

      const matchesDepartment =
        department === "All Departments" ||
        item.department === "All Departments" ||
        item.department === "Assigned Department" ||
        item.department === department;

      return matchesSearch && matchesDepartment;
    });
  }, [permissions, search, department]);

  const selectedPermission = permissions.find(
    (item) => item.role === selectedRole,
  );

  const restoreDefaultPermissions = () => {
    setPermissions(initialPermissions);
    setSelectedRole("IT Administrator");
    setSearch("");
    setDepartment("All Departments");
  };

  const handleRoleSelection = (role) => {
    setSelectedRole(role);
  };

  return (
    <div className="role-permission-page">
      {/* HEADER */}
      <div className="role-permission-header">
        <div>
          <span className="role-eyebrow">TECHNOLOGY & IT / ACCESS CONTROL</span>

          <h1>Role & Permission Matrix</h1>

          <p>
            Manage employee system permissions, departmental access and
            restricted information.
          </p>
        </div>

        <div className="role-header-label">
          <span className="role-header-dot" />
          Access Administration
        </div>
      </div>

      {/* STATISTICS */}
      <div className="role-stat-grid">
        <div className="role-stat-card">
          <span>Organisational Roles</span>
          <strong>{roles.length}</strong>
          <small>Defined company roles</small>
        </div>

        <div className="role-stat-card">
          <span>Departments</span>
          <strong>{departments.length}</strong>
          <small>Company departments</small>
        </div>

        <div className="role-stat-card">
          <span>Permission Types</span>
          <strong>{permissionTypes.length}</strong>
          <small>System permission categories</small>
        </div>

        <div className="role-stat-card">
          <span>Restricted Categories</span>
          <strong>{initialSensitiveRules.length}</strong>
          <small>Protected information groups</small>
        </div>
      </div>

      {/* NAVIGATION */}
      <div className="role-navigation" aria-label="Permission sections">
        <button
          type="button"
          className={activeSection === "matrix" ? "active" : ""}
          onClick={() => setActiveSection("matrix")}
          aria-current={activeSection === "matrix" ? "page" : undefined}
        >
          Permission Matrix
        </button>

        <button
          type="button"
          className={activeSection === "details" ? "active" : ""}
          onClick={() => setActiveSection("details")}
          aria-current={activeSection === "details" ? "page" : undefined}
        >
          Role Details
        </button>

        <button
          type="button"
          className={activeSection === "sensitive" ? "active" : ""}
          onClick={() => setActiveSection("sensitive")}
          aria-current={activeSection === "sensitive" ? "page" : undefined}
        >
          Sensitive Records
        </button>

        <button
          type="button"
          className={activeSection === "rules" ? "active" : ""}
          onClick={() => setActiveSection("rules")}
          aria-current={activeSection === "rules" ? "page" : undefined}
        >
          Access Rules
        </button>
      </div>

      {/* PERMISSION MATRIX */}
      {activeSection === "matrix" && (
        <section className="role-content-card">
          <div className="role-section-heading">
            <div>
              <span>PERMISSION CONFIGURATION</span>
              <h2>Company Role Matrix</h2>
              <p>
                Review the permissions assigned to each organisational role.
              </p>
            </div>

            <button
              type="button"
              className="role-reset-button"
              onClick={restoreDefaultPermissions}
            >
              Restore Default Permissions
            </button>
          </div>

          <div className="role-filters">
            <input
              type="search"
              placeholder="Search role or permission..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search roles"
            />

            <select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              aria-label="Filter by department"
            >
              <option value="All Departments">All Departments</option>

              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="role-table-wrapper">
            <table className="role-permission-table">
              <thead>
                <tr>
                  <th>Organisational Role</th>
                  <th>Access Scope</th>
                  <th>View</th>
                  <th>Create</th>
                  <th>Edit</th>
                  <th>Delete</th>
                  <th>Approve</th>
                  <th>Manage Access</th>
                </tr>
              </thead>

              <tbody>
                {filteredPermissions.map((item) => (
                  <tr key={item.role}>
                    <td>
                      <strong>{item.role}</strong>
                    </td>

                    <td>{item.scope}</td>

                    {[
                      "view",
                      "create",
                      "edit",
                      "delete",
                      "approve",
                      "manageAccess",
                    ].map((permission) => (
                      <td key={permission}>
                        <PermissionBadge enabled={item[permission]} />
                      </td>
                    ))}
                  </tr>
                ))}

                {filteredPermissions.length === 0 && (
                  <tr>
                    <td colSpan="8" className="role-empty">
                      No matching roles found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="role-notice">
            <strong>Important:</strong> This is the proposed default permission
            matrix. Actual access restrictions must be enforced by the company
            backend. Displaying or hiding a menu item alone does not secure
            company information.
          </div>
        </section>
      )}

      {/* ROLE DETAILS */}
      {activeSection === "details" && (
        <section className="role-content-card">
          <div className="role-section-heading">
            <div>
              <span>ROLE ADMINISTRATION</span>
              <h2>Role Details</h2>
              <p>
                Select a role to review its responsibilities and permissions.
              </p>
            </div>
          </div>

          <div className="role-details-layout">
            <div className="role-list">
              {roles.map((role) => (
                <button
                  type="button"
                  key={role}
                  className={selectedRole === role ? "selected" : ""}
                  onClick={() => handleRoleSelection(role)}
                  aria-pressed={selectedRole === role}
                >
                  {role}
                  <span aria-hidden="true">›</span>
                </button>
              ))}
            </div>

            <div className="role-detail-panel">
              {selectedPermission && (
                <>
                  <span className="role-eyebrow">SELECTED ROLE</span>

                  <h3>{selectedPermission.role}</h3>

                  <p>{selectedPermission.description}</p>

                  <div className="role-detail-line">
                    <span>Department Scope</span>
                    <strong>{selectedPermission.department}</strong>
                  </div>

                  <div className="role-detail-line">
                    <span>Access Scope</span>
                    <strong>{selectedPermission.scope}</strong>
                  </div>

                  {permissionTypes.map((label) => {
                    const key =
                      label === "Manage Access"
                        ? "manageAccess"
                        : label.toLowerCase();

                    return (
                      <div className="role-detail-line" key={key}>
                        <span>{label}</span>

                        <PermissionBadge enabled={selectedPermission[key]} />
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SENSITIVE RECORDS */}
      {activeSection === "sensitive" && (
        <section className="role-content-card">
          <div className="role-section-heading">
            <div>
              <span>CONFIDENTIAL INFORMATION</span>
              <h2>Sensitive Records Protection</h2>
              <p>
                IT administration does not automatically grant access to
                confidential business information.
              </p>
            </div>
          </div>

          <div className="sensitive-record-list">
            {initialSensitiveRules.map((item) => (
              <div className="sensitive-record-card" key={item.name}>
                <div>
                  <h3>{item.name}</h3>
                  <p>Responsible department: {item.owner}</p>
                  <small>IT access: {item.itAccess}</small>
                </div>

                <PermissionBadge enabled={false} />
              </div>
            ))}
          </div>

          <div className="role-notice">
            <strong>Exceptional access policy:</strong> Technical access to
            sensitive records requires an authorised directive, a specific
            purpose, limited scope, a recorded audit trail and removal of
            temporary access when the task is complete.
          </div>
        </section>
      )}

      {/* ACCESS GOVERNANCE RULES */}
      {activeSection === "rules" && (
        <section className="role-content-card">
          <div className="role-section-heading">
            <div>
              <span>COMPANY ACCESS POLICY</span>
              <h2>Access Governance Rules</h2>
              <p>The principles governing employee access across ÉLAN HOMES.</p>
            </div>
          </div>

          <div className="role-policy-list">
            <article>
              <span>01</span>
              <div>
                <h3>Department Privacy</h3>
                <p>
                  Employees can access only the departmental information
                  authorised for their roles. Access to another department's
                  private records is restricted.
                </p>
              </div>
            </article>

            <article>
              <span>02</span>
              <div>
                <h3>HR Role Assignment</h3>
                <p>
                  Human Resources maintains employee records, employment status,
                  positions, departments and organisational role assignments.
                </p>
              </div>
            </article>

            <article>
              <span>03</span>
              <div>
                <h3>IT Administrative Authority</h3>
                <p>
                  IT creates and manages technical accounts, company email
                  access, password recovery and approved system permissions. IT
                  does not automatically receive access to private business
                  records.
                </p>
              </div>
            </article>

            <article>
              <span>04</span>
              <div>
                <h3>Senior Management Approval</h3>
                <p>
                  Company-wide privileges and sensitive permission changes
                  require authorised senior management approval. The CEO holds
                  final executive approval authority.
                </p>
              </div>
            </article>

            <article>
              <span>05</span>
              <div>
                <h3>Controlled Information Sharing</h3>
                <p>
                  Departments may share selected records with an authorised
                  receiving department. Sharing a record does not grant access
                  to the source department's entire collection of private
                  records.
                </p>
              </div>
            </article>

            <article>
              <span>06</span>
              <div>
                <h3>Accountability and Audit</h3>
                <p>
                  Permission changes, account suspensions, exceptional access
                  and administrative actions must record the responsible person,
                  purpose, approval and date.
                </p>
              </div>
            </article>

            <article>
              <span>07</span>
              <div>
                <h3>Employee Departure and Access Revocation</h3>
                <p>
                  After HR confirms an employee's departure, IT must promptly
                  suspend or revoke the employee's system access and active
                  sessions. Historical company records and audit trails must be
                  retained.
                </p>
              </div>
            </article>

            <article>
              <span>08</span>
              <div>
                <h3>Technical Security Monitoring</h3>
                <p>
                  IT monitors security events such as failed logins, unusual
                  access attempts, suspicious downloads and unauthorised
                  permission changes. Monitoring actions must be proportionate
                  and recorded.
                </p>
              </div>
            </article>
          </div>
        </section>
      )}
    </div>
  );
}

export default RolePermissionMatrix;
