import { useEffect, useMemo, useState } from "react";
import "./StaffAccounts.css";

const HR_STORAGE_KEY = "elanHREmployees";
const IT_STORAGE_KEY = "elanITStaffAccounts";

const DEPARTMENTS = [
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

const ROLES = [
  "Department Head",
  "Department Officer",
  "Department Assistant",
  "Auditor",
];

const ACCOUNT_STATUSES = [
  "Pending Setup",
  "Active",
  "Suspended",
  "Deactivated",
];

const EMPLOYMENT_STATUSES = ["Active", "On Leave", "Inactive", "Exited"];

const emptyForm = {
  employeeId: "",
  role: "",
};

const normalise = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const createId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

const readHRRecords = () => {
  try {
    const saved = localStorage.getItem(HR_STORAGE_KEY);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Invalid HR employee records.");
    }

    const records = parsed
      .filter(
        (employee) =>
          employee && typeof employee === "object" && !Array.isArray(employee),
      )
      .map((employee, index) => ({
        id: String(
          employee.id || employee.employeeId || `HR-RECORD-${index + 1}`,
        ),
        name: String(employee.name || ""),
        email: String(employee.email || ""),
        department: String(employee.department || ""),
        position: String(employee.position || ""),
        employmentType: String(employee.employmentType || ""),
        employmentStatus: EMPLOYMENT_STATUSES.includes(employee.status)
          ? employee.status
          : "Inactive",
        dateJoined: String(employee.joined || ""),
      }));

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
};

const readITAccounts = () => {
  try {
    const saved = localStorage.getItem(IT_STORAGE_KEY);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Invalid IT account records.");
    }

    const records = parsed
      .filter(
        (account) =>
          account && typeof account === "object" && !Array.isArray(account),
      )
      .map((account) => ({
        id: String(account.id || createId()),
        employeeId: String(account.employeeId || ""),
        role: ROLES.includes(account.role) ? account.role : "",
        accountStatus: ACCOUNT_STATUSES.includes(account.accountStatus)
          ? account.accountStatus
          : "Pending Setup",
        employeeName: String(account.employeeName || ""),
        employeeEmail: String(account.employeeEmail || ""),
        employeeDepartment: String(account.employeeDepartment || ""),
        createdAt: String(account.createdAt || ""),
        updatedAt: String(account.updatedAt || ""),
      }))
      .filter((account) => account.employeeId);

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
};

function StaffAccounts() {
  const [initialHR] = useState(() => readHRRecords());
  const [initialIT] = useState(() => readITAccounts());

  const [employees, setEmployees] = useState(initialHR.records);
  const [accounts, setAccounts] = useState(initialIT.records);

  const [hrError, setHrError] = useState(initialHR.error);
  const [itError, setItError] = useState(initialIT.error);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [employmentFilter, setEmploymentFilter] = useState("All");
  const [accountFilter, setAccountFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  // Keep the IT workspace synchronised with HR and IT account updates.
  useEffect(() => {
    const refreshHR = () => {
      const result = readHRRecords();
      setEmployees(result.records);
      setHrError(result.error);
    };

    const refreshIT = () => {
      const result = readITAccounts();
      setAccounts(result.records);
      setItError(result.error);
    };

    const handleStorage = (event) => {
      if (!event || event.key === HR_STORAGE_KEY || event.key === null) {
        refreshHR();
      }

      if (!event || event.key === IT_STORAGE_KEY || event.key === null) {
        refreshIT();
      }
    };

    window.addEventListener("elanHREmployeesUpdated", refreshHR);
    window.addEventListener("elanITStaffAccountsUpdated", refreshIT);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("elanHREmployeesUpdated", refreshHR);
      window.removeEventListener("elanITStaffAccountsUpdated", refreshIT);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Close the account form using Escape.
  useEffect(() => {
    if (!showForm) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setEditingEmployeeId(null);
        setForm(emptyForm);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  const saveAccounts = (updatedAccounts) => {
    try {
      localStorage.setItem(IT_STORAGE_KEY, JSON.stringify(updatedAccounts));

      setAccounts(updatedAccounts);
      setItError(false);

      window.dispatchEvent(new Event("elanITStaffAccountsUpdated"));

      return true;
    } catch {
      setItError(true);
      showMessage(
        "Unable to save IT account records. Check browser storage and try again.",
        "error",
      );

      return false;
    }
  };

  // Combine HR employee details with separate IT account records.
  const staff = useMemo(() => {
    const accountMap = new Map(
      accounts.map((account) => [account.employeeId, account]),
    );

    const hrEmployees = employees.map((employee) => {
      const account = accountMap.get(employee.id);

      return {
        ...employee,
        account,
        accountStatus: account?.accountStatus || "Not Provisioned",
        role: account?.role || "Not Assigned",
        hrStatus: employee.employmentStatus,
        hasHRRecord: true,
      };
    });

    // Keep account records visible if their HR record is missing.
    // This ensures existing access can still be reviewed and revoked.
    const orphanAccounts = accounts
      .filter(
        (account) =>
          !employees.some((employee) => employee.id === account.employeeId),
      )
      .map((account) => ({
        id: account.employeeId,
        name: account.employeeName || "Employee record unavailable",
        email: account.employeeEmail,
        department: account.employeeDepartment || "Not available",
        position: "HR record unavailable",
        employmentStatus: "Unknown",
        hrStatus: "HR record unavailable",
        account,
        accountStatus: account.accountStatus,
        role: account.role || "Not Assigned",
        hasHRRecord: false,
      }));

    return [...hrEmployees, ...orphanAccounts];
  }, [employees, accounts]);

  const filteredStaff = useMemo(() => {
    const term = normalise(search);

    return staff.filter((person) => {
      const matchesSearch =
        !term ||
        [
          person.name,
          person.id,
          person.email,
          person.department,
          person.position,
          person.role,
        ].some((value) => normalise(value).includes(term));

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

  const activeCount = accounts.filter(
    (account) => account.accountStatus === "Active",
  ).length;

  const suspendedCount = accounts.filter(
    (account) => account.accountStatus === "Suspended",
  ).length;

  const pendingCount = accounts.filter(
    (account) => account.accountStatus === "Pending Setup",
  ).length;

  const openNewForm = (person) => {
    if (!person?.hasHRRecord) {
      showMessage(
        "An employee must have an HR record before an IT account can be provisioned.",
        "error",
      );
      return;
    }

    if (person.employmentStatus !== "Active") {
      showMessage(
        "Only employees with Active HR employment status can receive a new IT account.",
        "error",
      );
      return;
    }

    setEditingEmployeeId(person.id);
    setForm({
      employeeId: person.id,
      role: person.account?.role || "",
    });
    setMessage("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingEmployeeId(null);
    setForm(emptyForm);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (hrError || itError) {
      showMessage(
        "Resolve the employee or account storage error before continuing.",
        "error",
      );
      return;
    }

    const employee = employees.find(
      (person) => person.id === editingEmployeeId,
    );

    if (!employee) {
      showMessage(
        "The employee could not be found in the HR directory.",
        "error",
      );
      return;
    }

    if (employee.status !== "Active") {
      showMessage(
        "HR must show Active employment status before IT can provision an account.",
        "error",
      );
      return;
    }

    if (!ROLES.includes(form.role)) {
      showMessage("Select a valid system role.", "error");
      return;
    }

    const existingAccount = accounts.find(
      (account) => account.employeeId === employee.id,
    );

    const now = new Date().toISOString();

    let updatedAccounts;

    if (existingAccount) {
      updatedAccounts = accounts.map((account) =>
        account.employeeId === employee.id
          ? {
              ...account,
              role: form.role,
              employeeName: employee.name,
              employeeEmail: employee.email,
              employeeDepartment: employee.department,
              updatedAt: now,
            }
          : account,
      );
    } else {
      const newAccount = {
        id: createId(),
        employeeId: employee.id,
        role: form.role,
        accountStatus: "Pending Setup",
        employeeName: employee.name,
        employeeEmail: employee.email,
        employeeDepartment: employee.department,
        createdAt: now,
        updatedAt: now,
      };

      updatedAccounts = [...accounts, newAccount];
    }

    if (saveAccounts(updatedAccounts)) {
      closeForm();

      showMessage(
        existingAccount
          ? "IT account role updated. Account status remains unchanged."
          : "IT account record created. It remains Pending Setup until authorised activation.",
      );
    }
  };

  const updateAccountStatus = (person, nextStatus) => {
    if (!person.account) {
      showMessage(
        "Provision an IT account before changing its status.",
        "error",
      );
      return;
    }

    if (!ACCOUNT_STATUSES.includes(nextStatus)) {
      showMessage("Invalid account status.", "error");
      return;
    }

    if (
      nextStatus === "Active" &&
      (!person.hasHRRecord || person.employmentStatus !== "Active")
    ) {
      showMessage(
        "IT cannot activate this account because HR does not show an active employee record.",
        "error",
      );
      return;
    }

    const updatedAccounts = accounts.map((account) =>
      account.employeeId === person.id
        ? {
            ...account,
            accountStatus: nextStatus,
            updatedAt: new Date().toISOString(),
          }
        : account,
    );

    if (saveAccounts(updatedAccounts)) {
      showMessage(`${person.name}'s account status updated to ${nextStatus}.`);
    }
  };

  const handleAccountAction = (person) => {
    if (!person.account) {
      openNewForm(person);
      return;
    }

    if (person.accountStatus === "Active") {
      updateAccountStatus(person, "Suspended");
      return;
    }

    if (person.accountStatus === "Suspended") {
      updateAccountStatus(person, "Active");
      return;
    }

    if (person.accountStatus === "Pending Setup") {
      updateAccountStatus(person, "Active");
      return;
    }

    showMessage(
      "This account is deactivated. A new activation requires a fresh authorised provisioning process.",
      "error",
    );
  };

  const revokeAccess = (person) => {
    if (!person.account) return;

    const confirmed = window.confirm(
      `Revoke IT account access for ${person.name}? This changes the local account record only.`,
    );

    if (!confirmed) return;

    updateAccountStatus(person, "Deactivated");
  };

  const requestPasswordRecovery = (person) => {
    showMessage(
      `Password recovery for ${person.name} requires the company's backend identity system. No password has been changed or reset.`,
      "info",
    );
  };

  const getStatusClass = (value) =>
    normalise(value).replaceAll(" ", "-").replaceAll("/", "-");

  return (
    <section className="staff-accounts">
      <div className="staff-accounts-header">
        <div>
          <span className="staff-accounts-eyebrow">TECHNOLOGY & IT</span>
          <h2>Staff Accounts</h2>
          <p>
            Manage technical accounts and system access using employee records
            maintained by Human Resources.
          </p>
        </div>
      </div>

      {hrError && (
        <div className="staff-hr-notice" role="alert">
          The HR employee directory could not be read. IT account provisioning
          and activation are unavailable until the HR records can be read
          correctly.
        </div>
      )}

      {itError && (
        <div className="staff-hr-notice" role="alert">
          IT account records could not be read correctly. Check browser storage
          before making account changes.
        </div>
      )}

      {message && (
        <div
          className={`staff-hr-notice staff-message-${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </div>
      )}

      <div className="staff-stat-grid">
        <div className="staff-stat-card">
          <span>HR Employee Records</span>
          <strong>{employees.length}</strong>
          <small>Employee records supplied by HR</small>
        </div>

        <div className="staff-stat-card">
          <span>Active Accounts</span>
          <strong>{activeCount}</strong>
          <small>IT accounts marked active</small>
        </div>

        <div className="staff-stat-card">
          <span>Suspended Accounts</span>
          <strong>{suspendedCount}</strong>
          <small>Accounts temporarily restricted</small>
        </div>

        <div className="staff-stat-card">
          <span>Pending Setup</span>
          <strong>{pendingCount}</strong>
          <small>Accounts awaiting activation</small>
        </div>
      </div>

      {showForm && (
        <form className="staff-form" onSubmit={handleSubmit}>
          <h3>
            {accounts.some(
              (account) => account.employeeId === editingEmployeeId,
            )
              ? "Configure IT Account"
              : "Provision IT Account"}
          </h3>

          <p className="staff-form-description">
            Employee details below come from Human Resources. IT can assign a
            system role but cannot edit the employee's HR record.
          </p>

          {(() => {
            const employee = employees.find(
              (person) => person.id === editingEmployeeId,
            );

            if (!employee) return null;

            return (
              <div className="staff-hr-notice">
                <strong>{employee.name}</strong>
                <p>{employee.id}</p>
                <p>{employee.email}</p>
                <p>{employee.department}</p>
                <p>{employee.position}</p>
                <p>HR employment status: {employee.status}</p>
              </div>
            );
          })()}

          <div className="staff-form-grid">
            <div className="staff-form-group">
              <label htmlFor="staff-role">System Role</label>
              <select
                id="staff-role"
                value={form.role}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    role: event.target.value,
                  }))
                }
                required
              >
                <option value="">Select system role</option>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="staff-hr-notice">
            <strong>Account provisioning notice</strong>
            <p>
              Creating an IT account record does not create a real login,
              company email address or password. Those functions require the
              backend identity system and authorised access controls.
            </p>
          </div>

          <div className="staff-form-actions">
            <button
              type="submit"
              className="technology-primary-button"
              disabled={hrError || itError}
            >
              Save IT Account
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
          placeholder="Search by employee name, ID, email or position..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search staff accounts"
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
          aria-label="Filter by HR employment status"
        >
          <option value="All">All HR Employment Statuses</option>
          {EMPLOYMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
          <option value="Unknown">HR Record Unavailable</option>
        </select>

        <select
          value={accountFilter}
          onChange={(event) => setAccountFilter(event.target.value)}
          aria-label="Filter by IT account status"
        >
          <option value="All">All Account Statuses</option>
          <option value="Not Provisioned">Not Provisioned</option>
          {ACCOUNT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="staff-table-wrapper">
        <table className="staff-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Position & Role</th>
              <th>HR Employment</th>
              <th>IT Account Status</th>
              <th>Account Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredStaff.map((person) => (
              <tr key={person.id}>
                <td>
                  <strong>{person.name || "Name not recorded"}</strong>
                  <small>{person.id}</small>
                  <small>{person.email || "Email not recorded"}</small>
                </td>

                <td>{person.department || "Not assigned"}</td>

                <td>
                  <strong>{person.position || "Not recorded"}</strong>
                  <small>{person.role}</small>
                </td>

                <td>
                  <span
                    className={`staff-status ${getStatusClass(
                      person.employmentStatus,
                    )}`}
                  >
                    {person.employmentStatus}
                  </span>
                  {!person.hasHRRecord && (
                    <small>HR verification required</small>
                  )}
                </td>

                <td>
                  <span
                    className={`staff-status ${getStatusClass(
                      person.accountStatus,
                    )}`}
                  >
                    {person.accountStatus}
                  </span>
                </td>

                <td>
                  <div className="staff-actions">
                    {person.hasHRRecord && (
                      <button
                        type="button"
                        className="staff-action-button"
                        onClick={() => openNewForm(person)}
                        disabled={
                          hrError ||
                          itError ||
                          person.employmentStatus !== "Active"
                        }
                      >
                        {person.account
                          ? "Configure Role"
                          : "Provision Account"}
                      </button>
                    )}

                    {person.account &&
                      person.accountStatus !== "Deactivated" && (
                        <button
                          type="button"
                          className="staff-action-button"
                          onClick={() => handleAccountAction(person)}
                          disabled={
                            itError ||
                            (person.accountStatus !== "Active" &&
                              person.accountStatus !== "Suspended" &&
                              person.accountStatus !== "Pending Setup") ||
                            (person.accountStatus !== "Active" &&
                              (!person.hasHRRecord ||
                                person.employmentStatus !== "Active"))
                          }
                        >
                          {person.accountStatus === "Active"
                            ? "Suspend"
                            : person.accountStatus === "Suspended"
                              ? "Reactivate"
                              : "Activate"}
                        </button>
                      )}

                    {person.account &&
                      person.accountStatus !== "Deactivated" && (
                        <button
                          type="button"
                          className="staff-action-button staff-danger-button"
                          onClick={() => revokeAccess(person)}
                          disabled={itError}
                        >
                          Revoke Access
                        </button>
                      )}

                    {person.account && (
                      <button
                        type="button"
                        className="staff-action-button"
                        onClick={() => requestPasswordRecovery(person)}
                      >
                        Password Recovery
                      </button>
                    )}

                    {person.accountStatus === "Deactivated" && (
                      <span className="staff-pending-note">
                        Account deactivated
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {filteredStaff.length === 0 && (
              <tr>
                <td colSpan="6">
                  <div className="staff-empty-state">
                    {employees.length === 0 && !hrError
                      ? "No employee records are currently available. Add employees through the Human Resources directory."
                      : "No staff records match your search or filters."}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="staff-hr-notice">
        <strong>Department responsibilities</strong>
        <p>
          Human Resources owns employee records, employment status, job
          positions and department assignments. Technology & IT manages
          technical account records and authorised system access. Changes made
          in this workspace do not modify HR employee records.
        </p>
      </div>

      <p className="staff-demo-note">
        Frontend demonstration: employee information is read from the HR
        directory and IT account records are stored separately in browser
        storage. Actual login creation, password recovery, access enforcement,
        secure account revocation and audit logging require backend
        authentication and permissions.
      </p>
    </section>
  );
}

export default StaffAccounts;
