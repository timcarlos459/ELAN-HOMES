import { useEffect, useMemo, useState } from "react";
import "./EmployeeDirectory.css";

const EMPLOYEE_STORAGE_KEY = "elanHREmployees";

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

const employmentTypes = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
  "Temporary",
];

const employmentStatuses = ["Active", "On Leave", "Inactive", "Exited"];

const emptyEmployee = {
  name: "",
  email: "",
  department: "",
  position: "",
  employmentType: "Full-time",
  status: "Active",
  joined: "",
};

const readEmployeeRecords = () => {
  try {
    const saved = localStorage.getItem(EMPLOYEE_STORAGE_KEY);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Employee records must be an array.");
    }

    const records = parsed
      .filter(
        (employee) =>
          employee && typeof employee === "object" && !Array.isArray(employee),
      )
      .map((employee, index) => ({
        ...employee,
        id: String(
          employee.id || employee.employeeId || `ELN-EMP-LEGACY-${index + 1}`,
        ),
        name: String(employee.name || ""),
        email: String(employee.email || ""),
        department: String(employee.department || ""),
        position: String(employee.position || ""),
        employmentType: String(employee.employmentType || "Full-time"),
        status: employmentStatuses.includes(employee.status)
          ? employee.status
          : "Active",
        joined: String(employee.joined || ""),
      }));

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
};

const createEmployeeId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `ELN-EMP-${crypto.randomUUID().toUpperCase()}`;
  }

  return `ELN-EMP-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;
};

const EmployeeDirectory = () => {
  const [initialRead] = useState(() => readEmployeeRecords());
  const [employees, setEmployees] = useState(initialRead.records);
  const [storageError, setStorageError] = useState(initialRead.error);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [statusFilter, setStatusFilter] = useState("All Statuses");

  const [showForm, setShowForm] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState(emptyEmployee);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Listen for updates made elsewhere in the company workspace.
  useEffect(() => {
    const refreshEmployees = () => {
      const result = readEmployeeRecords();

      setEmployees(result.records);
      setStorageError(result.error);
    };

    window.addEventListener("elanHREmployeesUpdated", refreshEmployees);
    window.addEventListener("storage", refreshEmployees);

    return () => {
      window.removeEventListener("elanHREmployeesUpdated", refreshEmployees);
      window.removeEventListener("storage", refreshEmployees);
    };
  }, []);

  // Close open dialogs with Escape.
  useEffect(() => {
    if (!showForm && !selectedEmployee) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedEmployee(null);
        setMessage("");
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedEmployee]);

  const saveEmployees = (updatedEmployees) => {
    try {
      localStorage.setItem(
        EMPLOYEE_STORAGE_KEY,
        JSON.stringify(updatedEmployees),
      );

      setEmployees(updatedEmployees);
      setStorageError(false);

      window.dispatchEvent(new Event("elanHREmployeesUpdated"));

      return true;
    } catch {
      setStorageError(true);
      setMessage(
        "Unable to save employee records. Check browser storage and try again.",
      );
      setMessageType("error");

      return false;
    }
  };

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const searchableText = [
        employee.name,
        employee.email,
        employee.id,
        employee.position,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(query);

      const matchesDepartment =
        departmentFilter === "All Departments" ||
        employee.department === departmentFilter;

      const matchesStatus =
        statusFilter === "All Statuses" || employee.status === statusFilter;

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [employees, search, departmentFilter, statusFilter]);

  const activeCount = employees.filter(
    (employee) => employee.status === "Active",
  ).length;

  const leaveCount = employees.filter(
    (employee) => employee.status === "On Leave",
  ).length;

  const inactiveCount = employees.filter((employee) =>
    ["Inactive", "Exited"].includes(employee.status),
  ).length;

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const openNewForm = () => {
    setEditingId(null);
    setFormData({ ...emptyEmployee });
    setSelectedEmployee(null);
    setShowForm(true);
    setMessage("");
  };

  const openEditForm = (employee) => {
    setEditingId(employee.id);

    setFormData({
      name: employee.name || "",
      email: employee.email || "",
      department: employee.department || "",
      position: employee.position || "",
      employmentType: employmentTypes.includes(employee.employmentType)
        ? employee.employmentType
        : "Full-time",
      status: employmentStatuses.includes(employee.status)
        ? employee.status
        : "Active",
      joined: employee.joined || "",
    });

    setSelectedEmployee(null);
    setShowForm(true);
    setMessage("");
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ ...emptyEmployee });
    setMessage("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleanEmployee = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      department: formData.department,
      position: formData.position.trim(),
      employmentType: formData.employmentType,
      status: formData.status,
      joined: formData.joined,
    };

    if (
      !cleanEmployee.name ||
      !cleanEmployee.email ||
      !cleanEmployee.department ||
      !cleanEmployee.position
    ) {
      showMessage("Please complete all required employee details.", "error");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmployee.email)) {
      showMessage("Please enter a valid email address.", "error");
      return;
    }

    if (!departments.includes(cleanEmployee.department)) {
      showMessage("Please select a valid department.", "error");
      return;
    }

    if (!employmentTypes.includes(cleanEmployee.employmentType)) {
      showMessage("Please select a valid employment type.", "error");
      return;
    }

    if (!employmentStatuses.includes(cleanEmployee.status)) {
      showMessage("Please select a valid employment status.", "error");
      return;
    }

    const duplicateEmail = employees.some(
      (employee) =>
        employee.email.trim().toLowerCase() === cleanEmployee.email &&
        employee.id !== editingId,
    );

    if (duplicateEmail) {
      showMessage(
        "An employee with this email address already exists.",
        "error",
      );
      return;
    }

    let updatedEmployees;

    if (editingId) {
      updatedEmployees = employees.map((employee) =>
        employee.id === editingId
          ? { ...employee, ...cleanEmployee }
          : employee,
      );
    } else {
      const newEmployee = {
        ...cleanEmployee,
        id: createEmployeeId(),
      };

      updatedEmployees = [newEmployee, ...employees];
    }

    if (saveEmployees(updatedEmployees)) {
      setShowForm(false);
      setEditingId(null);
      setFormData({ ...emptyEmployee });

      showMessage(
        editingId
          ? "Employee record updated successfully."
          : "Employee record added successfully.",
      );
    }
  };

  const handleStatusChange = (employee, status) => {
    if (!employmentStatuses.includes(status)) {
      showMessage("Please select a valid employee status.", "error");
      return;
    }

    const updatedEmployee = { ...employee, status };

    const updatedEmployees = employees.map((item) =>
      item.id === employee.id ? updatedEmployee : item,
    );

    if (saveEmployees(updatedEmployees)) {
      setSelectedEmployee(updatedEmployee);
      showMessage("Employee status updated successfully.");
    }
  };

  return (
    <div className="hrd-workspace">
      <div className="hrd-header">
        <div>
          <p className="hrd-eyebrow">HUMAN RESOURCES</p>
          <h2>Employee Directory</h2>
          <p>
            Maintain employee profiles and view staff information across the
            company.
          </p>
        </div>

        <button type="button" className="hrd-primary-btn" onClick={openNewForm}>
          + Add Employee
        </button>
      </div>

      {storageError && (
        <div className="hrd-message error" role="alert">
          Employee records could not be read correctly from browser storage.
          Check the stored data before making changes.
        </div>
      )}

      {message && (
        <div
          className={`hrd-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </div>
      )}

      <div className="hrd-stats">
        <div className="hrd-stat-card">
          <span>Total Employees</span>
          <strong>{employees.length}</strong>
        </div>

        <div className="hrd-stat-card">
          <span>Active Employees</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="hrd-stat-card">
          <span>On Leave</span>
          <strong>{leaveCount}</strong>
        </div>

        <div className="hrd-stat-card">
          <span>Inactive / Exited</span>
          <strong>{inactiveCount}</strong>
        </div>
      </div>

      <div className="hrd-panel">
        <div className="hrd-panel-heading">
          <div>
            <h3>Company Employees</h3>
            <p>Search and filter employee records.</p>
          </div>

          <span>{filteredEmployees.length} records</span>
        </div>

        <div className="hrd-filters">
          <input
            type="search"
            aria-label="Search employees"
            placeholder="Search name, email, ID or position..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option>All Departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by employment status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All Statuses</option>
            {employmentStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="hrd-table-wrap">
          <table className="hrd-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Employee ID</th>
                <th>Department</th>
                <th>Position</th>
                <th>Employment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <strong>{employee.name || "Name not recorded"}</strong>
                    <small>{employee.email || "Email not recorded"}</small>
                  </td>

                  <td>{employee.id}</td>
                  <td>{employee.department || "Not assigned"}</td>
                  <td>{employee.position || "Not recorded"}</td>
                  <td>{employee.employmentType}</td>

                  <td>
                    <span
                      className={`hrd-status hrd-status-${employee.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {employee.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="hrd-view-btn"
                      onClick={() => {
                        setSelectedEmployee(employee);
                        setMessage("");
                      }}
                      aria-label={`View employee ${employee.name || employee.id}`}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan="7" className="hrd-empty">
                    No employee records match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="hrd-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <form
            className="hrd-modal"
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrd-form-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="hrd-modal-heading">
              <div>
                <p className="hrd-eyebrow">EMPLOYEE RECORDS</p>
                <h3 id="hrd-form-title">
                  {editingId ? "Edit Employee" : "Add Employee"}
                </h3>
              </div>

              <button
                type="button"
                className="hrd-close-btn"
                onClick={closeForm}
                aria-label="Close employee form"
              >
                ×
              </button>
            </div>

            <div className="hrd-form-grid">
              <label>
                Full Name *
                <input
                  value={formData.name}
                  onChange={(event) =>
                    setFormData({ ...formData, name: event.target.value })
                  }
                  placeholder="Enter employee name"
                  autoComplete="name"
                  required
                />
              </label>

              <label>
                Email Address *
                <input
                  type="email"
                  value={formData.email}
                  onChange={(event) =>
                    setFormData({ ...formData, email: event.target.value })
                  }
                  placeholder="employee@elanhomes.co.ke"
                  autoComplete="email"
                  required
                />
              </label>

              <label>
                Department *
                <select
                  value={formData.department}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      department: event.target.value,
                    })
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
              </label>

              <label>
                Job Title *
                <input
                  value={formData.position}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      position: event.target.value,
                    })
                  }
                  placeholder="Enter job title"
                  required
                />
              </label>

              <label>
                Employment Type
                <select
                  value={formData.employmentType}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      employmentType: event.target.value,
                    })
                  }
                >
                  {employmentTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Employment Status
                <select
                  value={formData.status}
                  onChange={(event) =>
                    setFormData({ ...formData, status: event.target.value })
                  }
                >
                  {employmentStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Date Joined
                <input
                  type="date"
                  value={formData.joined}
                  onChange={(event) =>
                    setFormData({ ...formData, joined: event.target.value })
                  }
                />
              </label>
            </div>

            {message && (
              <p
                className={`hrd-message ${messageType}`}
                role={messageType === "error" ? "alert" : "status"}
              >
                {message}
              </p>
            )}

            <div className="hrd-modal-actions">
              <button
                type="button"
                className="hrd-secondary-btn"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="hrd-primary-btn"
                disabled={storageError}
              >
                {editingId ? "Save Changes" : "Add Employee"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedEmployee && (
        <div
          className="hrd-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedEmployee(null);
            }
          }}
        >
          <div
            className="hrd-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrd-profile-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="hrd-modal-heading">
              <div>
                <p className="hrd-eyebrow">EMPLOYEE PROFILE</p>
                <h3 id="hrd-profile-title">
                  {selectedEmployee.name || "Employee Profile"}
                </h3>
              </div>

              <button
                type="button"
                className="hrd-close-btn"
                onClick={() => setSelectedEmployee(null)}
                aria-label="Close employee profile"
              >
                ×
              </button>
            </div>

            <div className="hrd-profile-details">
              <p>
                <strong>Employee ID:</strong> {selectedEmployee.id}
              </p>
              <p>
                <strong>Email:</strong>{" "}
                {selectedEmployee.email || "Not recorded"}
              </p>
              <p>
                <strong>Department:</strong>{" "}
                {selectedEmployee.department || "Not assigned"}
              </p>
              <p>
                <strong>Position:</strong>{" "}
                {selectedEmployee.position || "Not recorded"}
              </p>
              <p>
                <strong>Employment:</strong> {selectedEmployee.employmentType}
              </p>
              <p>
                <strong>Status:</strong> {selectedEmployee.status}
              </p>
              <p>
                <strong>Date Joined:</strong>{" "}
                {selectedEmployee.joined || "Not recorded"}
              </p>
            </div>

            <div className="hrd-modal-actions">
              <button
                type="button"
                className="hrd-secondary-btn"
                onClick={() => openEditForm(selectedEmployee)}
              >
                Edit Record
              </button>

              <label className="hrd-status-control">
                Change Status
                <select
                  aria-label="Change employee status"
                  value={selectedEmployee.status}
                  onChange={(event) =>
                    handleStatusChange(selectedEmployee, event.target.value)
                  }
                >
                  {employmentStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <p className="hrd-security-note">
              Employee account access and company email changes are handled by
              Technology & IT. Updating this HR record does not change system
              access.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeDirectory;
