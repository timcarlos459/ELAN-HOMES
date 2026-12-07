import { useEffect, useMemo, useState } from "react";
import "./PermissionHistory.css";

const STORAGE_KEY = "elanITPermissionHistory";

const LEGACY_SAMPLE_IDS = new Set([
  "PH-001",
  "PH-002",
  "PH-003",
  "PH-004",
  "PH-005",
]);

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

const actionTypes = [
  "Access Granted",
  "Permission Updated",
  "Access Revoked",
  "Access Change Rejected",
  "Privileged Access Granted",
  "Role Changed",
  "Department Changed",
];

const emptyHistory = [];

function normaliseRecord(record) {
  if (!record || typeof record !== "object") return null;

  const id = String(record.id || "").trim();
  const employee = String(record.employee || record.employeeName || "").trim();

  if (!id || !employee || LEGACY_SAMPLE_IDS.has(id)) return null;

  return {
    id,
    employee,
    email: String(record.email || "").trim(),
    department: String(record.department || "").trim(),
    action: String(record.action || "").trim(),
    previousAccess: String(record.previousAccess || "—"),
    newAccess: String(record.newAccess || "—"),
    requestedBy: String(record.requestedBy || "—"),
    approvedBy: String(record.approvedBy || "—"),
    implementedBy: String(record.implementedBy || "—"),
    reason: String(record.reason || "—"),
    date: String(record.date || "").slice(0, 10),
    time: String(record.time || "").trim(),
    status: String(record.status || "Recorded"),
  };
}

function readHistory() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return { records: emptyHistory, error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { records: emptyHistory, error: true };
    }

    return {
      records: parsed.map(normaliseRecord).filter(Boolean),
      error: false,
    };
  } catch {
    return { records: emptyHistory, error: true };
  }
}

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function PermissionHistory() {
  const [initialData] = useState(() => readHistory());
  const [history, setHistory] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [actionFilter, setActionFilter] = useState("All Actions");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    const refreshHistory = () => {
      const result = readHistory();

      setHistory(result.records);
      setStorageError(result.error);
    };

    window.addEventListener("storage", refreshHistory);
    window.addEventListener("elanPermissionHistoryUpdated", refreshHistory);
    window.addEventListener("elanPrivilegedAccessUpdated", refreshHistory);
    window.addEventListener("elanITAccessRequestsUpdated", refreshHistory);

    return () => {
      window.removeEventListener("storage", refreshHistory);
      window.removeEventListener(
        "elanPermissionHistoryUpdated",
        refreshHistory,
      );
      window.removeEventListener("elanPrivilegedAccessUpdated", refreshHistory);
      window.removeEventListener("elanITAccessRequestsUpdated", refreshHistory);
    };
  }, []);

  useEffect(() => {
    if (!selectedRecord) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedRecord(null);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [selectedRecord]);

  const filteredHistory = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return history.filter((record) => {
      const searchableValues = [
        record.employee,
        record.email,
        record.id,
        record.requestedBy,
        record.approvedBy,
        record.implementedBy,
        record.action,
      ];

      const matchesSearch = searchableValues.some((value) =>
        value.toLowerCase().includes(searchValue),
      );

      const matchesDepartment =
        departmentFilter === "All Departments" ||
        record.department === departmentFilter;

      const matchesAction =
        actionFilter === "All Actions" || record.action === actionFilter;

      const matchesStatus =
        statusFilter === "All Statuses" || record.status === statusFilter;

      const matchesStartDate =
        !startDate || (record.date && record.date >= startDate);

      const matchesEndDate =
        !endDate || (record.date && record.date <= endDate);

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

  const completedCount = history.filter((record) =>
    record.status.toLowerCase().includes("completed"),
  ).length;

  const rejectedCount = history.filter((record) =>
    record.status.toLowerCase().includes("rejected"),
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

  const closeRecord = () => setSelectedRecord(null);

  return (
    <div className="permission-history">
      <div className="permission-history-header">
        <div>
          <span className="permission-history-eyebrow">
            TECHNOLOGY & IT / ACCESS MANAGEMENT
          </span>

          <h2>Permission History</h2>

          <p>
            Review recorded employee access changes, permission decisions,
            approvals and revocations across the company.
          </p>
        </div>

        <div className="permission-history-readonly">
          <span className="readonly-dot" />
          Read-only workspace
        </div>
      </div>

      {storageError && (
        <div className="permission-history-demo-notice" role="alert">
          <strong>Storage could not be read</strong>
          <p>
            The saved audit history could not be loaded. Existing browser data
            has not been intentionally deleted. Check the stored records before
            making further changes.
          </p>
        </div>
      )}

      <div className="permission-history-stats">
        <div className="permission-history-stat">
          <span>Total Records</span>
          <strong>{history.length}</strong>
          <small>Available audit entries</small>
        </div>

        <div className="permission-history-stat">
          <span>Completed Changes</span>
          <strong>{completedCount}</strong>
          <small>Recorded completed events</small>
        </div>

        <div className="permission-history-stat">
          <span>Rejected Requests</span>
          <strong>{rejectedCount}</strong>
          <small>Recorded rejected events</small>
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
            <p>Search and review available historical access records.</p>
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

              {Array.from(new Set(history.map((record) => record.status))).map(
                (status) => (
                  <option key={status}>{status}</option>
                ),
              )}
            </select>
          </div>

          <div>
            <label htmlFor="permission-history-start">From date</label>

            <input
              id="permission-history-start"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="permission-history-end">To date</label>

            <input
              id="permission-history-end"
              type="date"
              min={startDate || undefined}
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
                      <small>{record.email || "—"}</small>
                    </div>
                  </td>

                  <td>{record.department || "—"}</td>
                  <td>{record.action || "—"}</td>

                  <td>
                    <div className="permission-history-date">
                      <strong>{formatDate(record.date)}</strong>
                      <small>{record.time || "—"}</small>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`permission-history-status ${
                        record.status.toLowerCase().includes("reject")
                          ? "rejected"
                          : "completed"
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
        <div className="permission-history-policy-icon" aria-hidden="true">
          ⌑
        </div>

        <div>
          <h3>Audit Integrity & Record Retention</h3>

          <p>
            Permission history should provide a reliable record of who
            requested, approved and implemented each access change. Historical
            records should remain available to authorised investigators and
            auditors.
          </p>

          <ul>
            <li>
              Historical permission records should not be editable by ordinary
              employees or IT administrators.
            </li>
            <li>
              Every access change should record the responsible user, approval
              authority, reason, date and time.
            </li>
            <li>Access to audit records should itself be logged.</li>
            <li>
              Record retention and deletion should follow company policy and
              applicable Kenyan data protection requirements.
            </li>
          </ul>
        </div>
      </section>

      <div className="permission-history-demo-notice">
        <strong>Frontend demonstration only</strong>
        <p>
          This workspace reads browser-stored records. It does not yet receive
          verified audit events from a secure backend. A future backend must
          enforce authorised access and tamper-resistant audit logging.
        </p>
      </div>

      {selectedRecord && (
        <div className="permission-history-modal-overlay" onClick={closeRecord}>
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
                onClick={closeRecord}
              >
                ×
              </button>
            </div>

            <div className="permission-history-modal-content">
              {[
                ["Employee", selectedRecord.employee],
                ["Email", selectedRecord.email],
                ["Department", selectedRecord.department],
                ["Action", selectedRecord.action],
                ["Previous Access", selectedRecord.previousAccess],
                ["New Access", selectedRecord.newAccess],
                ["Requested By", selectedRecord.requestedBy],
                ["Approved By", selectedRecord.approvedBy],
                ["Implemented By", selectedRecord.implementedBy],
                [
                  "Date & Time",
                  `${formatDate(selectedRecord.date)} at ${selectedRecord.time || "—"}`,
                ],
                ["Status", selectedRecord.status],
              ].map(([label, value]) => (
                <div className="permission-history-detail" key={label}>
                  <span>{label}</span>
                  <strong>{value || "—"}</strong>
                </div>
              ))}

              <div className="permission-history-detail full">
                <span>Reason / Explanation</span>
                <p>{selectedRecord.reason || "—"}</p>
              </div>
            </div>

            <div className="permission-history-modal-footer">
              <button type="button" onClick={closeRecord}>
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
