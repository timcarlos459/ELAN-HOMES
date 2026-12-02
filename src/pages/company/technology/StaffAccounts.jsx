import { useMemo, useState } from "react";
import "./StaffAccounts.css";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const ROLES = [
  "Company Director",
  "CEO",
  "Department Head",
  "Department Officer",
  "Department Assistant",
  "Auditor",
];

const initialStaff = [
  {
    id: 1,
    name: "Sample Employee",
    employeeId: "EL-0001",
    email: "employee@example.com",
    department: "Finance & Accounts",
    position: "Accounts Officer",
    role: "Department Officer",
    employmentStatus: "Employed",
    hrStatus: "HR Confirmed",
    accountStatus: "Active",
    dateJoined: "2026-10-01",
  },
  {
    id: 2,
    name: "Sample Assistant",
    employeeId: "EL-0002",
    email: "assistant@example.com",
    department: "Marketing",
    position: "Marketing Assistant",
    role: "Department Assistant",
    employmentStatus: "Employed",
    hrStatus: "HR Confirmed",
    accountStatus: "Active",
    dateJoined: "2026-10-15",
  },
];

const emptyForm = {
  name: "",
  employeeId: "",
  email: "",
  department: "",
  position: "",
  role: "",
  employmentStatus: "Employed",
  dateJoined: "",
};

const normalise = (value) => value.trim().toLowerCase();

function StaffAccounts() {
  const [staff, setStaff] = useState(initialStaff);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [employmentFilter, setEmploymentFilter] = useState("All");
  const [accountFilter, setAccountFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  const filteredStaff = useMemo(() => {
    const term = normalise(search);

    return staff.filter((person) => {
      const matchesSearch =
        !term ||
        [
          person.name,
          person.employeeId,
          person.email,
          person.department,
          person.position,
        ].some((value) => normalise(value || "").includes(term));

      const matchesDepartment =
        departmentFilter === "All" || person.department === departmentFilter;

      const matchesEmployment =
        employmentFilter === "All" ||
        person.employmentStatus === employmentFilter;

      const matchesAccount =
        accountFilter === "All" || person.accountStatus === accountFilter;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesEmployment &&
        matchesAccount
      );
    });
  }, [staff, search, departmentFilter, employmentFilter, accountFilter]);

  const activeCount = staff.filter(
    (person) => person.accountStatus === "Active",
  ).length;

  const suspendedCount = staff.filter(
    (person) => person.accountStatus === "Suspended",
  ).length;

  const pendingCount = staff.filter(
    (person) =>
      person.hrStatus !== "HR Confirmed" ||
      person.accountStatus === "Pending Setup",
  ).length;

  const openNewForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setShowForm(true);
  };

  const openEditForm = (person) => {
    setEditingId(person.id);
    setForm({
      name: person.name,
      employeeId: person.employeeId,
      email: person.email,
      department: person.department,
      position: person.position,
      role: person.role,
      employmentStatus: person.employmentStatus,
      dateJoined: person.dateJoined || "",
    });
    setMessage("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    const requiredFields = [
      "name",
      "employeeId",
      "email",
      "department",
      "position",
      "role",
      "dateJoined",
    ];

    const missingField = requiredFields.some(
      (field) => !String(form[field] || "").trim(),
    );

    if (missingField) {
      setMessage("Please complete all required fields.");
      return;
    }

    const duplicateEmployeeId = staff.some(
      (person) =>
        person.id !== editingId &&
        normalise(person.employeeId) === normalise(form.employeeId),
    );

    const duplicateEmail = staff.some(
      (person) =>
        person.id !== editingId &&
        normalise(person.email) === normalise(form.email),
    );

    if (duplicateEmployeeId) {
      setMessage("This employee ID is already registered.");
      return;
    }

    if (duplicateEmail) {
      setMessage("This email address is already registered.");
      return;
    }

    if (editingId !== null) {
      setStaff((previous) =>
        previous.map((person) =>
          person.id === editingId
            ? {
                ...person,
                name: form.name.trim(),
                employeeId: form.employeeId.trim(),
                email: form.email.trim(),
                department: form.department,
                position: form.position.trim(),
                role: form.role,
                employmentStatus: form.employmentStatus,
                dateJoined: form.dateJoined,
              }
            : person,
        ),
      );

      setMessage("Staff record updated in this demonstration.");
    } else {
      const newPerson = {
        id: Date.now(),
        name: form.name.trim(),
        employeeId: form.employeeId.trim(),
        email: form.email.trim(),
        department: form.department,
        position: form.position.trim(),
        role: form.role,
        employmentStatus: form.employmentStatus,
        hrStatus: "Pending HR Confirmation",
        accountStatus: "Pending Setup",
        dateJoined: form.dateJoined,
      };

      setStaff((previous) => [...previous, newPerson]);
      setMessage(
        "Staff record created. HR confirmation is required before account activation.",
      );
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const toggleAccountStatus = (person) => {
    if (person.employmentStatus === "Departed") {
      setStaff((previous) =>
        previous.map((item) =>
          item.id === person.id
            ? { ...item, accountStatus: "Deactivated" }
            : item,
        ),
      );
      return;
    }

    if (person.hrStatus !== "HR Confirmed") {
      window.alert(
        "HR must confirm this employee before IT can activate their account.",
      );
      return;
    }

    setStaff((previous) =>
      previous.map((item) =>
        item.id === person.id
          ? {
              ...item,
              accountStatus:
                item.accountStatus === "Active" ? "Suspended" : "Active",
            }
          : item,
      ),
    );
  };

  const confirmDeparture = (person) => {
    const confirmed = window.confirm(
      `Confirm that ${person.name}'s employment has ended? This demonstration will revoke their account access.`,
    );

    if (!confirmed) return;

    setStaff((previous) =>
      previous.map((item) =>
        item.id === person.id
          ? {
              ...item,
              employmentStatus: "Departed",
              accountStatus: "Deactivated",
            }
          : item,
      ),
    );
  };

  const resetPassword = (person) => {
    window.alert(
      `Password recovery for ${person.name} would be initiated through the secure company identity system. This is a frontend demonstration only.`,
    );
  };

  return (
    <section className="staff-accounts">
      <div className="staff-accounts-header">
        <div>
          <span className="staff-accounts-eyebrow">TECHNOLOGY & IT</span>
          <h2>Staff Accounts</h2>
          <p>
            Manage employee system accounts, company email access and account
            status.
          </p>
        </div>

        <button
          type="button"
          className="technology-primary-button"
          onClick={openNewForm}
        >
          + Create Staff Account
        </button>
      </div>

      <div className="staff-stat-grid">
        <div className="staff-stat-card">
          <span>Total Staff Records</span>
          <strong>{staff.length}</strong>
          <small>Registered employee records</small>
        </div>

        <div className="staff-stat-card">
          <span>Active Accounts</span>
          <strong>{activeCount}</strong>
          <small>Accounts currently marked active</small>
        </div>

        <div className="staff-stat-card">
          <span>Suspended Accounts</span>
          <strong>{suspendedCount}</strong>
          <small>Accounts temporarily restricted</small>
        </div>

        <div className="staff-stat-card">
          <span>Pending Setup</span>
          <strong>{pendingCount}</strong>
          <small>Awaiting HR confirmation or setup</small>
        </div>
      </div>

      {message && (
        <div className="staff-hr-notice" role="status">
          {message}
        </div>
      )}

      {showForm && (
        <form className="staff-form" onSubmit={handleSubmit}>
          <h3>
            {editingId !== null ? "Edit Staff Record" : "Create Staff Record"}
          </h3>

          <p className="staff-form-description">
            Enter the employee details supplied and confirmed by Human
            Resources. New accounts remain pending until HR confirmation.
          </p>

          <div className="staff-form-grid">
            <div className="staff-form-group">
              <label htmlFor="staff-name">Full Name</label>
              <input
                id="staff-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="staff-form-group">
              <label htmlFor="staff-id">Employee ID</label>
              <input
                id="staff-id"
                name="employeeId"
                value={form.employeeId}
                onChange={handleChange}
                required
              />
            </div>

            <div className="staff-form-group">
              <label htmlFor="staff-email">Company Email</label>
              <input
                id="staff-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="staff-form-group">
              <label htmlFor="staff-department">Department</label>
              <select
                id="staff-department"
                name="department"
                value={form.department}
                onChange={handleChange}
                required
              >
                <option value="">Select department</option>
                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </div>

            <div className="staff-form-group">
              <label htmlFor="staff-position">Job Position</label>
              <input
                id="staff-position"
                name="position"
                value={form.position}
                onChange={handleChange}
                required
              />
            </div>

            <div className="staff-form-group">
              <label htmlFor="staff-role">System Role</label>
              <select
                id="staff-role"
                name="role"
                value={form.role}
                onChange={handleChange}
                required
              >
                <option value="">Select role</option>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="staff-form-group">
              <label htmlFor="staff-employment">Employment Status</label>
              <select
                id="staff-employment"
                name="employmentStatus"
                value={form.employmentStatus}
                onChange={handleChange}
              >
                <option value="Employed">Employed</option>
                <option value="On Leave">On Leave</option>
                <option value="Departed">Departed</option>
              </select>
            </div>

            <div className="staff-form-group">
              <label htmlFor="staff-date">Date Joined</label>
              <input
                id="staff-date"
                type="date"
                name="dateJoined"
                value={form.dateJoined}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="staff-hr-notice">
            <strong>HR confirmation required</strong>
            <p>
              Human Resources is responsible for confirming employment,
              department, position and organisational role. IT manages technical
              accounts and implements authorised system access. New staff
              records cannot activate accounts before HR confirmation.
            </p>
          </div>

          <div className="staff-form-actions">
            <button type="submit" className="technology-primary-button">
              {editingId !== null ? "Save Changes" : "Create Staff Record"}
            </button>

            <button
              type="button"
              className="technology-cancel-button"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="staff-filters">
        <input
          className="staff-search"
          type="search"
          placeholder="Search by name, employee ID, email or position..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={departmentFilter}
          onChange={(event) => setDepartmentFilter(event.target.value)}
          aria-label="Filter by department"
        >
          <option value="All">All Departments</option>
          {DEPARTMENTS.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>

        <select
          value={employmentFilter}
          onChange={(event) => setEmploymentFilter(event.target.value)}
          aria-label="Filter by employment status"
        >
          <option value="All">All Employment Statuses</option>
          <option value="Employed">Employed</option>
          <option value="On Leave">On Leave</option>
          <option value="Departed">Departed</option>
        </select>

        <select
          value={accountFilter}
          onChange={(event) => setAccountFilter(event.target.value)}
          aria-label="Filter by account status"
        >
          <option value="All">All Account Statuses</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
          <option value="Pending Setup">Pending Setup</option>
          <option value="Deactivated">Deactivated</option>
        </select>
      </div>

      <div className="staff-table-wrapper">
        <table className="staff-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Position & Role</th>
              <th>Employment</th>
              <th>HR Confirmation</th>
              <th>Account Status</th>
              <th>Account Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredStaff.map((person) => (
              <tr key={person.id}>
                <td>
                  <strong>{person.name}</strong>
                  <small>{person.employeeId}</small>
                  <small>{person.email}</small>
                </td>

                <td>{person.department}</td>

                <td>
                  <strong>{person.position}</strong>
                  <small>{person.role}</small>
                </td>

                <td>
                  <span
                    className={`staff-status ${person.employmentStatus
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {person.employmentStatus}
                  </span>
                </td>

                <td>
                  <span
                    className={`staff-status ${
                      person.hrStatus === "HR Confirmed"
                        ? "confirmed"
                        : "pending"
                    }`}
                  >
                    {person.hrStatus}
                  </span>
                </td>

                <td>
                  <span
                    className={`staff-status ${person.accountStatus
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {person.accountStatus}
                  </span>
                </td>

                <td>
                  <div className="staff-actions">
                    <button
                      type="button"
                      className="staff-action-button"
                      onClick={() => openEditForm(person)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="staff-action-button"
                      onClick={() => toggleAccountStatus(person)}
                      disabled={
                        person.employmentStatus !== "Departed" &&
                        person.hrStatus !== "HR Confirmed"
                      }
                    >
                      {person.accountStatus === "Active"
                        ? "Suspend"
                        : person.employmentStatus === "Departed"
                          ? "Revoke Access"
                          : "Activate"}
                    </button>

                    <button
                      type="button"
                      className="staff-action-button"
                      onClick={() => resetPassword(person)}
                    >
                      Password Reset
                    </button>

                    {person.employmentStatus !== "Departed" ? (
                      <button
                        type="button"
                        className="staff-action-button staff-danger-button"
                        onClick={() => confirmDeparture(person)}
                      >
                        Mark Departed
                      </button>
                    ) : (
                      <span className="staff-pending-note">
                        Access revoked; historical records retained.
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {filteredStaff.length === 0 && (
              <tr>
                <td colSpan="7">
                  <div className="staff-empty-state">
                    No staff records match your search or filters.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="staff-demo-note">
        Demonstration only: staff records are currently held in component state
        and will reset when the page is refreshed. Real employee verification,
        account creation, email provisioning, password recovery, access
        revocation and audit logging will require the company backend and
        authorised HR/IT workflows.
      </p>
    </section>
  );
}

export default StaffAccounts;
