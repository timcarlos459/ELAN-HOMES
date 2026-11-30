import { useState } from "react";
import { Link } from "react-router-dom";
import "./TechnologyIT.css";

const initialStaff = [
  {
    id: 1,
    name: "Sample Employee",
    email: "employee@elanhomes.co.ke",
    department: "Finance & Accounts",
    role: "Department Officer",
    status: "Active",
  },
  {
    id: 2,
    name: "Sample Assistant",
    email: "assistant@elanhomes.co.ke",
    department: "Marketing",
    role: "Department Assistant",
    status: "Active",
  },
];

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

const roles = [
  "Company Director",
  "CEO",
  "Department Head",
  "Department Officer",
  "Department Assistant",
  "Auditor",
];

function TechnologyIT() {
  const [activeTab, setActiveTab] = useState("overview");
  const [staff, setStaff] = useState(initialStaff);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState(null);

  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    department: "",
    role: "Department Officer",
  });

  const [securityAlerts] = useState([
    {
      id: 1,
      title: "Security monitoring preview",
      description:
        "Security alerts will appear here when backend monitoring is connected.",
      severity: "Information",
      time: "Demo",
    },
    {
      id: 2,
      title: "Account access monitoring",
      description:
        "Login attempts and access changes will be recorded by the future security service.",
      severity: "Information",
      time: "Demo",
    },
  ]);

  const filteredStaff = staff.filter((employee) => {
    const matchesSearch =
      `${employee.name} ${employee.email} ${employee.department} ${employee.role}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesDepartment =
      departmentFilter === "All Departments" ||
      employee.department === departmentFilter;

    return matchesSearch && matchesDepartment;
  });

  const resetStaffForm = () => {
    setNewStaff({
      name: "",
      email: "",
      department: "",
      role: "Department Officer",
    });
    setEditingStaffId(null);
    setShowStaffForm(false);
  };

  const handleCreateStaff = (event) => {
    event.preventDefault();

    if (
      !newStaff.name.trim() ||
      !newStaff.email.trim() ||
      !newStaff.department
    ) {
      alert("Please complete all required fields.");
      return;
    }

    const employeeEmail = newStaff.email.trim().toLowerCase();

    const duplicateEmail = staff.some(
      (employee) =>
        employee.email.toLowerCase() === employeeEmail &&
        employee.id !== editingStaffId,
    );

    if (duplicateEmail) {
      alert("An employee with this email address already exists.");
      return;
    }

    if (editingStaffId !== null) {
      setStaff((previous) =>
        previous.map((employee) =>
          employee.id === editingStaffId
            ? {
                ...employee,
                ...newStaff,
                name: newStaff.name.trim(),
                email: employeeEmail,
              }
            : employee,
        ),
      );

      alert("Demo employee record updated.");
    } else {
      const employee = {
        id: Date.now(),
        ...newStaff,
        name: newStaff.name.trim(),
        email: employeeEmail,
        status: "Pending Setup",
      };

      setStaff((previous) => [...previous, employee]);

      alert(
        "Demo employee record created. Real account creation requires the secure backend.",
      );
    }

    resetStaffForm();
  };

  const handleEditStaff = (employee) => {
    setNewStaff({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      role: employee.role,
    });

    setEditingStaffId(employee.id);
    setShowStaffForm(true);
  };

  const handleStatusChange = (id) => {
    setStaff((previous) =>
      previous.map((employee) =>
        employee.id === id
          ? {
              ...employee,
              status: employee.status === "Suspended" ? "Active" : "Suspended",
            }
          : employee,
      ),
    );
  };

  const handleMarkDeparted = (id) => {
    const confirmed = window.confirm(
      "Mark this employee as departed? Their historical records should be preserved.",
    );

    if (!confirmed) return;

    setStaff((previous) =>
      previous.map((employee) =>
        employee.id === id ? { ...employee, status: "Departed" } : employee,
      ),
    );
  };

  const menuItems = [
    { id: "overview", label: "Overview", icon: "▦" },
    { id: "staff", label: "Staff Accounts", icon: "♙" },
    { id: "permissions", label: "Access & Permissions", icon: "♧" },
    { id: "security", label: "Security Monitoring", icon: "◈" },
    { id: "systems", label: "System Management", icon: "⚙" },
  ];

  return (
    <div className="technology-it-page">
      <aside className="technology-sidebar">
        <div className="technology-brand">
          <h2>ÉLAN</h2>
          <span>H O M E S</span>
          <small>TECHNOLOGY & IT</small>
        </div>

        <div className="technology-menu">
          <p className="technology-menu-heading">DEPARTMENT</p>

          {menuItems.map((item) => (
            <button
              key={item.id}
              className={activeTab === item.id ? "active" : ""}
              onClick={() => setActiveTab(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div className="technology-sidebar-bottom">
          <Link to="/company/dashboard">← Company Dashboard</Link>
          <Link to="/company/login">Sign Out</Link>
        </div>
      </aside>

      <main className="technology-main">
        <header className="technology-header">
          <div>
            <span className="technology-eyebrow">COMPANY DEPARTMENT</span>
            <h1>Technology & IT</h1>
            <p>
              Technology infrastructure, employee access and security
              management.
            </p>
          </div>

          <div className="technology-header-profile">
            <span className="technology-profile-avatar">IT</span>
            <div>
              <strong>IT Department</strong>
              <small>Department Portal Preview</small>
            </div>
          </div>
        </header>

        {activeTab === "overview" && (
          <section className="technology-content">
            <div className="technology-welcome">
              <span>DEPARTMENT CONTROL CENTRE</span>
              <h2>Technology & Information Systems</h2>
              <p>
                Manage employee access, monitor system security and maintain the
                company's technology infrastructure.
              </p>
            </div>

            <div className="technology-stat-grid">
              <div className="technology-stat-card">
                <span>Registered Staff</span>
                <h3>{staff.length}</h3>
                <small>Demo records</small>
              </div>

              <div className="technology-stat-card">
                <span>Active Accounts</span>
                <h3>
                  {staff.filter((person) => person.status === "Active").length}
                </h3>
                <small>Demo records</small>
              </div>

              <div className="technology-stat-card">
                <span>Suspended Accounts</span>
                <h3>
                  {
                    staff.filter((person) => person.status === "Suspended")
                      .length
                  }
                </h3>
                <small>Demo records</small>
              </div>

              <div className="technology-stat-card">
                <span>Security Alerts</span>
                <h3>{securityAlerts.length}</h3>
                <small>Preview notices</small>
              </div>
            </div>

            <div className="technology-section-heading">
              <div>
                <span>IT RESPONSIBILITIES</span>
                <h2>Department Operations</h2>
              </div>
            </div>

            <div className="technology-operation-grid">
              <button onClick={() => setActiveTab("staff")}>
                <span>♙</span>
                <strong>Employee Accounts</strong>
                <small>Create and manage individual staff records.</small>
              </button>

              <button onClick={() => setActiveTab("permissions")}>
                <span>♧</span>
                <strong>Access Management</strong>
                <small>
                  Review department roles and permission structures.
                </small>
              </button>

              <button onClick={() => setActiveTab("security")}>
                <span>◈</span>
                <strong>Security Monitoring</strong>
                <small>Review security monitoring and alert previews.</small>
              </button>

              <button onClick={() => setActiveTab("systems")}>
                <span>⚙</span>
                <strong>System Management</strong>
                <small>
                  Plan infrastructure, backups and system maintenance.
                </small>
              </button>
            </div>
          </section>
        )}

        {activeTab === "staff" && (
          <section className="technology-content">
            <div className="technology-section-heading">
              <div>
                <span>EMPLOYEE MANAGEMENT</span>
                <h2>Staff Accounts</h2>
                <p>Manage individual employee records and account status.</p>
              </div>

              <button
                className="technology-primary-button"
                onClick={() => {
                  if (showStaffForm) {
                    resetStaffForm();
                  } else {
                    setNewStaff({
                      name: "",
                      email: "",
                      department: "",
                      role: "Department Officer",
                    });
                    setEditingStaffId(null);
                    setShowStaffForm(true);
                  }
                }}
              >
                {showStaffForm ? "Close Form" : "+ Add Employee"}
              </button>
            </div>

            {showStaffForm && (
              <form
                className="technology-staff-form"
                onSubmit={handleCreateStaff}
              >
                <h3>
                  {editingStaffId !== null
                    ? "Edit Employee Record"
                    : "New Employee Record"}
                </h3>

                <label>Employee Full Name</label>
                <input
                  value={newStaff.name}
                  onChange={(event) =>
                    setNewStaff({ ...newStaff, name: event.target.value })
                  }
                  placeholder="Enter full name"
                  required
                />

                <label>Company Email</label>
                <input
                  type="email"
                  value={newStaff.email}
                  onChange={(event) =>
                    setNewStaff({ ...newStaff, email: event.target.value })
                  }
                  placeholder="employee@elanhomes.co.ke"
                  required
                />

                <label>Department</label>
                <select
                  value={newStaff.department}
                  onChange={(event) =>
                    setNewStaff({ ...newStaff, department: event.target.value })
                  }
                  required
                >
                  <option value="">Select department</option>
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>

                <label>Employee Role</label>
                <select
                  value={newStaff.role}
                  onChange={(event) =>
                    setNewStaff({ ...newStaff, role: event.target.value })
                  }
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>

                <div className="technology-form-actions">
                  <button type="submit" className="technology-primary-button">
                    {editingStaffId !== null
                      ? "Update Employee Record"
                      : "Save Employee Record"}
                  </button>

                  <button
                    type="button"
                    className="technology-cancel-button"
                    onClick={resetStaffForm}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="technology-staff-filters">
              <div className="technology-search">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search employees by name, email, role or department..."
                />
              </div>

              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
              >
                <option>All Departments</option>
                {departments.map((department) => (
                  <option key={department}>{department}</option>
                ))}
              </select>
            </div>

            <div className="technology-table-wrapper">
              <table className="technology-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStaff.map((employee) => (
                    <tr key={employee.id}>
                      <td>
                        <strong>{employee.name}</strong>
                        <small>{employee.email}</small>
                      </td>

                      <td>{employee.department}</td>
                      <td>{employee.role}</td>

                      <td>
                        <span
                          className={`technology-status ${employee.status
                            .toLowerCase()
                            .replace(" ", "-")}`}
                        >
                          {employee.status}
                        </span>
                      </td>

                      <td>
                        <div className="technology-staff-actions">
                          {employee.status !== "Departed" && (
                            <>
                              <button
                                className="technology-table-action"
                                onClick={() => handleEditStaff(employee)}
                              >
                                Edit
                              </button>

                              {employee.status !== "Pending Setup" && (
                                <button
                                  className="technology-table-action"
                                  onClick={() =>
                                    handleStatusChange(employee.id)
                                  }
                                >
                                  {employee.status === "Suspended"
                                    ? "Reactivate"
                                    : "Suspend"}
                                </button>
                              )}

                              <button
                                className="technology-table-action technology-departure-action"
                                onClick={() => handleMarkDeparted(employee.id)}
                              >
                                Mark Departed
                              </button>
                            </>
                          )}

                          {employee.status === "Departed" && (
                            <span>Record retained</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredStaff.length === 0 && (
                    <tr>
                      <td colSpan="5">No matching employee records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="technology-demo-note">
              Demo only: employee records are held in temporary page state. Real
              account creation, access suspension, session revocation and
              company email provisioning require the secure backend.
            </p>
          </section>
        )}

        {activeTab === "permissions" && (
          <section className="technology-content">
            <div className="technology-section-heading">
              <div>
                <span>ACCESS CONTROL</span>
                <h2>Roles & Permissions</h2>
                <p>
                  Planned access structure for the ÉLAN HOMES company portal.
                </p>
              </div>
            </div>

            <div className="technology-permission-list">
              <div>
                <strong>Company Director</strong>
                <span>Full company-wide access</span>
              </div>
              <div>
                <strong>CEO</strong>
                <span>Full company-wide access</span>
              </div>
              <div>
                <strong>Department Head</strong>
                <span>Access to their assigned department</span>
              </div>
              <div>
                <strong>Department Officer</strong>
                <span>Access to authorised department functions</span>
              </div>
              <div>
                <strong>Department Assistant</strong>
                <span>Limited access to assigned functions</span>
              </div>
              <div>
                <strong>Auditor</strong>
                <span>Authorised read-only access</span>
              </div>
            </div>

            <div className="technology-notice">
              <strong>Department Privacy</strong>
              <p>
                Employees will only access their authorised department
                information. Selected records can be shared with other
                departments through the Internal Communication & Shared Records
                system.
              </p>
            </div>
          </section>
        )}

        {activeTab === "security" && (
          <section className="technology-content">
            <div className="technology-section-heading">
              <div>
                <span>SECURITY CENTRE</span>
                <h2>Security Monitoring</h2>
                <p>
                  Planned company-wide monitoring and security incident
                  management.
                </p>
              </div>
            </div>

            <div className="technology-security-grid">
              {[
                "Failed login attempts",
                "Unusual login locations or devices",
                "Restricted access attempts",
                "Unusual bulk downloads or exports",
                "Suspended account login attempts",
                "Unauthorised permission changes",
                "Suspicious record sharing",
                "Unusual account activity",
              ].map((item) => (
                <div key={item}>
                  <span>◈</span>
                  <strong>{item}</strong>
                  <small>Monitoring integration pending</small>
                </div>
              ))}
            </div>

            <h3 className="technology-subheading">Security Notices</h3>

            {securityAlerts.map((alert) => (
              <div className="technology-alert" key={alert.id}>
                <div>
                  <strong>{alert.title}</strong>
                  <p>{alert.description}</p>
                </div>
                <span>{alert.severity}</span>
              </div>
            ))}

            <div className="technology-notice">
              <strong>Security and Privacy</strong>
              <p>
                Monitoring will be implemented transparently and
                proportionately, with appropriate safeguards for employee
                privacy and applicable Kenyan data protection requirements.
                Critical incidents will be escalated to the Company Director and
                CEO.
              </p>
            </div>
          </section>
        )}

        {activeTab === "systems" && (
          <section className="technology-content">
            <div className="technology-section-heading">
              <div>
                <span>IT INFRASTRUCTURE</span>
                <h2>System Management</h2>
                <p>Technology operations and infrastructure planning.</p>
              </div>
            </div>

            <div className="technology-system-grid">
              <div>
                <span>01</span>
                <h3>Company Email</h3>
                <p>
                  Manage employee email accounts, access and account
                  provisioning.
                </p>
                <small>Configuration pending</small>
              </div>

              <div>
                <span>02</span>
                <h3>Data Backups</h3>
                <p>
                  Plan secure backups, restoration procedures and recovery
                  operations.
                </p>
                <small>Integration pending</small>
              </div>

              <div>
                <span>03</span>
                <h3>System Maintenance</h3>
                <p>
                  Manage platform updates, technical issues and infrastructure
                  maintenance.
                </p>
                <small>Integration pending</small>
              </div>

              <div>
                <span>04</span>
                <h3>Access Records</h3>
                <p>
                  Maintain records of employee access and important IT
                  administration actions.
                </p>
                <small>Audit integration pending</small>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default TechnologyIT;
