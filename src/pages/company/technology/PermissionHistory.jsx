import { useMemo, useState } from "react";
import "./PermissionHistory.css";

const initialHistory = [
  {
    id: "PH-001",
    employee: "Sample Employee",
    email: "employee@elanhomes.co.ke",
    department: "Finance & Accounts",
    action: "Permission Updated",
    previousAccess: "View Records",
    newAccess: "View and Create Records",
    requestedBy: "Department Head",
    approvedBy: "Company Director",
    implementedBy: "IT Administrator",
    reason: "Additional responsibilities assigned.",
    date: "2026-11-25",
    time: "09:30",
    status: "Completed - Demo Only",
  },
  {
    id: "PH-002",
    employee: "Sample Assistant",
    email: "assistant@elanhomes.co.ke",
    department: "Marketing",
    action: "Access Granted",
    previousAccess: "No Department Access",
    newAccess: "Limited Marketing Access",
    requestedBy: "Department Head",
    approvedBy: "HR Administrator",
    implementedBy: "IT Administrator",
    reason: "New employee onboarding.",
    date: "2026-11-27",
    time: "11:15",
    status: "Completed - Demo Only",
  },
  {
    id: "PH-003",
    employee: "Former Staff Member",
    email: "former.staff@elanhomes.co.ke",
    department: "Customer Service",
    action: "Access Revoked",
    previousAccess: "Customer Service Access",
    newAccess: "No Access",
    requestedBy: "HR Administrator",
    approvedBy: "Company Director",
    implementedBy: "IT Administrator",
    reason: "Employee departure.",
    date: "2026-11-29",
    time: "15:45",
    status: "Completed - Demo Only",
  },
  {
    id: "PH-004",
    employee: "Sample Employee",
    email: "employee@elanhomes.co.ke",
    department: "Finance & Accounts",
    action: "Access Change Rejected",
    previousAccess: "View and Create Records",
    newAccess: "Manage Department Permissions",
    requestedBy: "Department Head",
    approvedBy: "Company Director",
    implementedBy: "Not Implemented",
    reason: "Requested permission exceeded the approved department scope.",
    date: "2026-11-30",
    time: "14:20",
    status: "Rejected",
  },
  {
    id: "PH-005",
    employee: "Sample IT Officer",
    email: "it.officer@elanhomes.co.ke",
    department: "Technology & IT",
    action: "Privileged Access Granted",
    previousAccess: "Standard IT Access",
    newAccess: "Temporary System Administration",
    requestedBy: "IT Administrator",
    approvedBy: "CEO",
    implementedBy: "IT Administrator",
    reason: "Authorised system maintenance.",
    date: "2026-12-01",
    time: "08:45",
    status: "Completed - Demo Only",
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

const actionTypes = [
  "Access Granted",
  "Permission Updated",
  "Access Revoked",
  "Access Change Rejected",
  "Privileged Access Granted",
  "Role Changed",
  "Department Changed",
];

function formatDate(date) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function PermissionHistory() {
  const [history] = useState(initialHistory);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [actionFilter, setActionFilter] = useState("All Actions");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  const filteredHistory = useMemo(() => {
    return history.filter((record) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        record.employee.toLowerCase().includes(searchValue) ||
        record.email.toLowerCase().includes(searchValue) ||
        record.id.toLowerCase().includes(searchValue) ||
        record.requestedBy.toLowerCase().includes(searchValue) ||
        record.approvedBy.toLowerCase().includes(searchValue);

      const matchesDepartment =
        departmentFilter === "All Departments" ||
        record.department === departmentFilter;

      const matchesAction =
        actionFilter === "All Actions" || record.action === actionFilter;

      const matchesStatus =
        statusFilter === "All Statuses" || record.status === statusFilter;

      const matchesStartDate = !startDate || record.date >= startDate;

      const matchesEndDate = !endDate || record.date <= endDate;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesAction &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [
    history,
    search,
    departmentFilter,
    actionFilter,
    statusFilter,
    startDate,
    endDate,
  ]);

  const completedCount = history.filter(
    (record) => record.status === "Completed - Demo Only",
  ).length;

  const rejectedCount = history.filter(
    (record) => record.status === "Rejected",
  ).length;

  const revokedCount = history.filter(
    (record) => record.action === "Access Revoked",
  ).length;

  const clearFilters = () => {
    setSearch("");
    setDepartmentFilter("All Departments");
    setActionFilter("All Actions");
    setStatusFilter("All Statuses");
    setStartDate("");
    setEndDate("");
  };

  return (
    <div className="permission-history">
      <div className="permission-history-header">
        <div>
          <span className="permission-history-eyebrow">
            TECHNOLOGY & IT / ACCESS MANAGEMENT
          </span>

          <h2>Permission History</h2>

          <p>
            Review the historical record of employee access, permission changes,
            approvals and access revocations across the company.
          </p>
        </div>

        <div className="permission-history-readonly">
          <span className="readonly-dot"></span>
          Read-only audit records
        </div>
      </div>

      <div className="permission-history-stats">
        <div className="permission-history-stat">
          <span>Total Records</span>
          <strong>{history.length}</strong>
          <small>Recorded access events</small>
        </div>

        <div className="permission-history-stat">
          <span>Completed Changes</span>
          <strong>{completedCount}</strong>
          <small>Demo implementation records</small>
        </div>

        <div className="permission-history-stat">
          <span>Rejected Requests</span>
          <strong>{rejectedCount}</strong>
          <small>Requests not implemented</small>
        </div>

        <div className="permission-history-stat">
          <span>Access Revocations</span>
          <strong>{revokedCount}</strong>
          <small>Recorded revocation events</small>
        </div>
      </div>

      <section className="permission-history-panel">
        <div className="permission-history-section-heading">
          <div>
            <h3>Access Audit Trail</h3>
            <p>Search and review historical access management activities.</p>
          </div>

          <span className="permission-history-record-count">
            {filteredHistory.length} records
          </span>
        </div>

        <div className="permission-history-filters">
          <div className="permission-history-search">
            <label htmlFor="permission-history-search">Search records</label>

            <input
              id="permission-history-search"
              type="search"
              placeholder="Employee, email, record ID or approver..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="permission-history-department">Department</label>

            <select
              id="permission-history-department"
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
            >
              <option>All Departments</option>

              {departments.map((department) => (
                <option key={department}>{department}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="permission-history-action">Action</label>

            <select
              id="permission-history-action"
              value={actionFilter}
              onChange={(event) => setActionFilter(event.target.value)}
            >
              <option>All Actions</option>

              {actionTypes.map((action) => (
                <option key={action}>{action}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="permission-history-status">Status</label>

            <select
              id="permission-history-status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All Statuses</option>
              <option>Completed - Demo Only</option>
              <option>Rejected</option>
            </select>
          </div>

          <div>
            <label htmlFor="permission-history-start">From date</label>

            <input
              id="permission-history-start"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="permission-history-end">To date</label>

            <input
              id="permission-history-end"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        </div>

        <div className="permission-history-filter-actions">
          <button type="button" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>

        <div className="permission-history-table-wrapper">
          <table className="permission-history-table">
            <thead>
              <tr>
                <th>Record ID</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Action</th>
                <th>Date & Time</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredHistory.map((record) => (
                <tr key={record.id}>
                  <td>
                    <strong>{record.id}</strong>
                  </td>

                  <td>
                    <div className="permission-history-employee">
                      <strong>{record.employee}</strong>
                      <small>{record.email}</small>
                    </div>
                  </td>

                  <td>{record.department}</td>

                  <td>{record.action}</td>

                  <td>
                    <div className="permission-history-date">
                      <strong>{formatDate(record.date)}</strong>
                      <small>{record.time}</small>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`permission-history-status ${
                        record.status === "Rejected" ? "rejected" : "completed"
                      }`}
                    >
                      {record.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="permission-history-view-button"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View Record
                    </button>
                  </td>
                </tr>
              ))}

              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan="7" className="permission-history-empty">
                    No permission history records match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="permission-history-policy">
        <div className="permission-history-policy-icon">⌑</div>

        <div>
          <h3>Audit Integrity & Record Retention</h3>

          <p>
            Permission history must provide a reliable record of who requested,
            approved and implemented every access change. Historical records
            must remain available for authorised investigations and audits, even
            after an employee leaves the company.
          </p>

          <ul>
            <li>
              Historical permission records must not be editable by ordinary
              employees or IT administrators.
            </li>
            <li>
              Every access change must record the responsible user, approval
              authority, reason, date and time.
            </li>
            <li>Access to audit records must itself be logged.</li>
            <li>
              Record retention and deletion must follow company policy and
              applicable Kenyan data protection requirements.
            </li>
          </ul>
        </div>
      </section>

      <div className="permission-history-demo-notice">
        <strong>Frontend demonstration only</strong>
        <p>
          These are sample records. A future backend will connect this audit
          trail to real access requests, approvals, employee accounts and system
          activity. It will enforce protected, tamper-resistant audit records
          and authorised access.
        </p>
      </div>

      {selectedRecord && (
        <div
          className="permission-history-modal-overlay"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="permission-history-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="permission-history-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="permission-history-modal-header">
              <div>
                <span>ACCESS AUDIT RECORD</span>
                <h3 id="permission-history-modal-title">{selectedRecord.id}</h3>
              </div>

              <button
                type="button"
                aria-label="Close record details"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="permission-history-modal-content">
              <div className="permission-history-detail">
                <span>Employee</span>
                <strong>{selectedRecord.employee}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Email</span>
                <strong>{selectedRecord.email}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Action</span>
                <strong>{selectedRecord.action}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Previous Access</span>
                <strong>{selectedRecord.previousAccess}</strong>
              </div>

              <div className="permission-history-detail">
                <span>New Access</span>
                <strong>{selectedRecord.newAccess}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Requested By</span>
                <strong>{selectedRecord.requestedBy}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Approved By</span>
                <strong>{selectedRecord.approvedBy}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Implemented By</span>
                <strong>{selectedRecord.implementedBy}</strong>
              </div>

              <div className="permission-history-detail">
                <span>Date & Time</span>
                <strong>
                  {formatDate(selectedRecord.date)} at {selectedRecord.time}
                </strong>
              </div>

              <div className="permission-history-detail">
                <span>Status</span>
                <strong>{selectedRecord.status}</strong>
              </div>

              <div className="permission-history-detail full">
                <span>Reason / Explanation</span>
                <p>{selectedRecord.reason}</p>
              </div>
            </div>

            <div className="permission-history-modal-footer">
              <button type="button" onClick={() => setSelectedRecord(null)}>
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PermissionHistory;
