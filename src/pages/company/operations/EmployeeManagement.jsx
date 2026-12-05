import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./EmployeeManagement.css";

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

const readEmployees = () => {
  try {
    const saved = localStorage.getItem("elanHREmployees");
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

function EmployeeManagement() {
  const [employees, setEmployees] = useState(readEmployees);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => {
    const refreshEmployees = () => {
      setEmployees(readEmployees());
    };

    window.addEventListener("storage", refreshEmployees);
    window.addEventListener("elanHREmployeesUpdated", refreshEmployees);

    return () => {
      window.removeEventListener("storage", refreshEmployees);
      window.removeEventListener("elanHREmployeesUpdated", refreshEmployees);
    };
  }, []);

  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const searchText = [
        employee.name,
        employee.email,
        employee.id,
        employee.position,
        employee.department,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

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

  const departmentCounts = DEPARTMENTS.map((department) => ({
    name: department,
    count: employees.filter((employee) => employee.department === department)
      .length,
  }));

  return (
    <div className="em-workspace">
      <div className="em-header">
        <div>
          <p className="em-eyebrow">INTERNAL COMPANY OPERATIONS</p>
          <h2>Employee Management</h2>
          <p>
            Company-wide visibility of employee records, departments and
            employment status.
          </p>
        </div>

        <div className="em-header-actions">
          <Link
            to="/company/departments/human-resources"
            className="em-primary-btn"
          >
            Open Human Resources
          </Link>
          <Link to="/company/technology" className="em-secondary-btn">
            Open Technology & IT
          </Link>
        </div>
      </div>

      <div className="em-notice">
        <strong>Department responsibilities</strong>
        <p>
          Human Resources manages employee records and employment information.
          Technology & IT manages company accounts, email access and system
          permissions. This workspace provides a central overview without
          replacing either department.
        </p>
      </div>

      <div className="em-stats">
        <div className="em-stat-card">
          <span>Total Employees</span>
          <strong>{employees.length}</strong>
          <small>Records maintained by HR</small>
        </div>

        <div className="em-stat-card">
          <span>Active Employees</span>
          <strong>{activeCount}</strong>
          <small>Currently marked active</small>
        </div>

        <div className="em-stat-card">
          <span>On Leave</span>
          <strong>{leaveCount}</strong>
          <small>Currently marked on leave</small>
        </div>

        <div className="em-stat-card">
          <span>Inactive / Exited</span>
          <strong>{inactiveCount}</strong>
          <small>Inactive employment records</small>
        </div>
      </div>

      <section className="em-panel">
        <div className="em-panel-heading">
          <div>
            <h3>Company Employee Directory</h3>
            <p>Records shared from the Human Resources employee directory.</p>
          </div>

          <span className="em-record-count">
            {filteredEmployees.length} records
          </span>
        </div>

        <div className="em-filters">
          <input
            type="search"
            placeholder="Search employee, email, ID or position..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option>All Departments</option>
            {DEPARTMENTS.map((department) => (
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

        <div className="em-table-wrap">
          <table className="em-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Employee ID</th>
                <th>Department</th>
                <th>Position</th>
                <th>Employment Type</th>
                <th>Status</th>
                <th>Profile</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <strong>{employee.name || "Unnamed employee"}</strong>
                    <small>{employee.email || "No email recorded"}</small>
                  </td>
                  <td>{employee.id || "Not assigned"}</td>
                  <td>{employee.department || "Not assigned"}</td>
                  <td>{employee.position || "Not recorded"}</td>
                  <td>{employee.employmentType || "Not recorded"}</td>
                  <td>
                    <span
                      className={`em-status em-status-${(
                        employee.status || "unknown"
                      )
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {employee.status || "Unknown"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="em-view-btn"
                      onClick={() => setSelectedEmployee(employee)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan="7" className="em-empty">
                    {employees.length === 0
                      ? "No employee records have been added by HR yet."
                      : "No employee records match your filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="em-panel">
        <div className="em-panel-heading">
          <div>
            <h3>Employee Distribution by Department</h3>
            <p>Number of employee records assigned to each department.</p>
          </div>
        </div>

        <div className="em-department-grid">
          {departmentCounts.map((department) => (
            <div className="em-department-card" key={department.name}>
              <span>{department.name}</span>
              <strong>{department.count}</strong>
              <small>{department.count === 1 ? "Employee" : "Employees"}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="em-panel em-access-panel">
        <div className="em-panel-heading">
          <div>
            <h3>Employee Administration</h3>
            <p>Open the department responsible for each function.</p>
          </div>
        </div>

        <div className="em-administration-grid">
          <div className="em-administration-card">
            <div className="em-card-icon">HR</div>
            <div>
              <h4>Human Resources</h4>
              <p>
                Employee profiles, recruitment, employment records, attendance,
                leave and staff exits.
              </p>
              <Link to="/company/departments/human-resources">
                Open HR Workspace →
              </Link>
            </div>
          </div>

          <div className="em-administration-card">
            <div className="em-card-icon">IT</div>
            <div>
              <h4>Technology & IT</h4>
              <p>
                Company accounts, email administration, access permissions,
                account suspension and security controls.
              </p>
              <Link to="/company/technology">Open IT Workspace →</Link>
            </div>
          </div>
        </div>
      </section>

      {selectedEmployee && (
        <div
          className="em-modal-overlay"
          onClick={() => setSelectedEmployee(null)}
        >
          <div
            className="em-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="em-modal-heading">
              <div>
                <p className="em-eyebrow">EMPLOYEE PROFILE</p>
                <h3>{selectedEmployee.name}</h3>
              </div>

              <button
                className="em-close-btn"
                onClick={() => setSelectedEmployee(null)}
                aria-label="Close employee profile"
              >
                ×
              </button>
            </div>

            <div className="em-profile-details">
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
                <strong>Employment Type:</strong>{" "}
                {selectedEmployee.employmentType}
              </p>
              <p>
                <strong>Employment Status:</strong> {selectedEmployee.status}
              </p>
              <p>
                <strong>Date Joined:</strong>{" "}
                {selectedEmployee.joined || "Not recorded"}
              </p>
            </div>

            <div className="em-profile-notice">
              This is a read-only company overview. Employee record changes must
              be made through Human Resources. Account and email changes must be
              handled by Technology & IT.
            </div>

            <div className="em-modal-actions">
              <Link
                to="/company/departments/human-resources"
                className="em-primary-btn"
              >
                Open HR
              </Link>
              <button
                className="em-secondary-btn"
                onClick={() => setSelectedEmployee(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeeManagement;
