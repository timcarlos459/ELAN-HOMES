import { useMemo, useState } from "react";
import "./EmployeeDirectory.css";

const initialEmployees = [
  {
    id: "ELN-EMP-001",
    name: "Sample Employee One",
    email: "employee1@example.com",
    department: "Finance & Accounts",
    position: "Accounts Officer",
    employmentType: "Full-time",
    status: "Active",
    joined: "2026-01-15",
  },
  {
    id: "ELN-EMP-002",
    name: "Sample Employee Two",
    email: "employee2@example.com",
    department: "Property & Accommodation",
    position: "Property Officer",
    employmentType: "Full-time",
    status: "Active",
    joined: "2026-02-10",
  },
  {
    id: "ELN-EMP-003",
    name: "Sample Employee Three",
    email: "employee3@example.com",
    department: "Marketing",
    position: "Marketing Assistant",
    employmentType: "Contract",
    status: "On Leave",
    joined: "2026-03-01",
  },
];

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

const emptyEmployee = {
  name: "",
  email: "",
  department: "",
  position: "",
  employmentType: "Full-time",
  status: "Active",
  joined: "",
};

function EmployeeDirectory() {
  const [employees, setEmployees] = useState(() => {
    try {
      const saved = localStorage.getItem("elanHREmployees");
      return saved ? JSON.parse(saved) : initialEmployees;
    } catch {
      return initialEmployees;
    }
  });

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [showForm, setShowForm] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyEmployee);
  const [message, setMessage] = useState("");

  const saveEmployees = (updatedEmployees) => {
    setEmployees(updatedEmployees);
    localStorage.setItem("elanHREmployees", JSON.stringify(updatedEmployees));

    window.dispatchEvent(new Event("elanHREmployeesUpdated"));
  };

  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const matchesSearch = [
        employee.name,
        employee.email,
        employee.id,
        employee.position,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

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

  const inactiveCount = employees.filter(
    (employee) =>
      employee.status === "Inactive" || employee.status === "Exited",
  ).length;

  const openNewForm = () => {
    setEditingId(null);
    setFormData(emptyEmployee);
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
      employmentType: employee.employmentType || "Full-time",
      status: employee.status || "Active",
      joined: employee.joined || "",
    });
    setShowForm(true);
    setMessage("");
    setSelectedEmployee(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.department ||
      !formData.position.trim()
    ) {
      setMessage("Please complete all required employee details.");
      return;
    }

    if (editingId) {
      const updatedEmployees = employees.map((employee) =>
        employee.id === editingId ? { ...employee, ...formData } : employee,
      );

      saveEmployees(updatedEmployees);
      setMessage("Employee record updated.");
    } else {
      const newEmployee = {
        ...formData,
        id: `ELN-EMP-${Date.now()}`,
      };

      saveEmployees([newEmployee, ...employees]);
      setMessage("Employee record added.");
    }

    setShowForm(false);
    setFormData(emptyEmployee);
    setEditingId(null);
  };

  const handleStatusChange = (employee, status) => {
    const updatedEmployees = employees.map((item) =>
      item.id === employee.id ? { ...item, status } : item,
    );

    saveEmployees(updatedEmployees);
    setSelectedEmployee(null);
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

        <button className="hrd-primary-btn" onClick={openNewForm}>
          + Add Employee
        </button>
      </div>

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
            placeholder="Search name, email, ID or position..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option>All Departments</option>
            {departments.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All Statuses</option>
            <option>Active</option>
            <option>On Leave</option>
            <option>Inactive</option>
            <option>Exited</option>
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
                    <strong>{employee.name}</strong>
                    <small>{employee.email}</small>
                  </td>
                  <td>{employee.id}</td>
                  <td>{employee.department}</td>
                  <td>{employee.position}</td>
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
                      className="hrd-view-btn"
                      onClick={() => setSelectedEmployee(employee)}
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
        <div className="hrd-modal-overlay">
          <form className="hrd-modal" onSubmit={handleSubmit}>
            <div className="hrd-modal-heading">
              <div>
                <p className="hrd-eyebrow">EMPLOYEE RECORDS</p>
                <h3>{editingId ? "Edit Employee" : "Add Employee"}</h3>
              </div>

              <button
                type="button"
                className="hrd-close-btn"
                onClick={() => setShowForm(false)}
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
                    <option key={department}>{department}</option>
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
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Contract</option>
                  <option>Internship</option>
                  <option>Temporary</option>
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
                  <option>Active</option>
                  <option>On Leave</option>
                  <option>Inactive</option>
                  <option>Exited</option>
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

            {message && <p className="hrd-message">{message}</p>}

            <div className="hrd-modal-actions">
              <button
                type="button"
                className="hrd-secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="hrd-primary-btn">
                {editingId ? "Save Changes" : "Add Employee"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedEmployee && (
        <div className="hrd-modal-overlay">
          <div className="hrd-modal">
            <div className="hrd-modal-heading">
              <div>
                <p className="hrd-eyebrow">EMPLOYEE PROFILE</p>
                <h3>{selectedEmployee.name}</h3>
              </div>

              <button
                className="hrd-close-btn"
                onClick={() => setSelectedEmployee(null)}
              >
                ×
              </button>
            </div>

            <div className="hrd-profile-details">
              <p>
                <strong>Employee ID:</strong> {selectedEmployee.id}
              </p>
              <p>
                <strong>Email:</strong> {selectedEmployee.email}
              </p>
              <p>
                <strong>Department:</strong> {selectedEmployee.department}
              </p>
              <p>
                <strong>Position:</strong> {selectedEmployee.position}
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
                className="hrd-secondary-btn"
                onClick={() => openEditForm(selectedEmployee)}
              >
                Edit Record
              </button>

              <select
                aria-label="Change employee status"
                value={selectedEmployee.status}
                onChange={(event) =>
                  handleStatusChange(selectedEmployee, event.target.value)
                }
              >
                <option>Active</option>
                <option>On Leave</option>
                <option>Inactive</option>
                <option>Exited</option>
              </select>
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
}

export default EmployeeDirectory;
