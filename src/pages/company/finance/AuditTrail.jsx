import { useMemo, useState } from "react";
import "./AuditTrail.css";

const initialAuditRecords = [
  {
    id: "AUD-001",
    date: "2026-12-01",
    time: "09:15 AM",
    employee: "Finance Officer",
    department: "Finance & Accounts",
    action: "Created financial record",
    record: "INV-001",
    category: "Record Creation",
    status: "Completed",
    details: "Demonstration invoice record created.",
  },
  {
    id: "AUD-002",
    date: "2026-12-01",
    time: "10:30 AM",
    employee: "Department Head",
    department: "Marketing",
    action: "Submitted budget adjustment",
    record: "BCR-001",
    category: "Budget Approval",
    status: "Pending Review",
    details: "Demonstration budget adjustment submitted for review.",
  },
  {
    id: "AUD-003",
    date: "2026-12-01",
    time: "11:05 AM",
    employee: "Finance Officer",
    department: "Finance & Accounts",
    action: "Reviewed payment",
    record: "PAY-001",
    category: "Payment",
    status: "Completed",
    details: "Demonstration payment review recorded.",
  },
  {
    id: "AUD-004",
    date: "2026-12-01",
    time: "11:45 AM",
    employee: "System",
    department: "Technology & IT",
    action: "Restricted access attempt",
    record: "SEC-001",
    category: "Security Alert",
    status: "Flagged",
    details: "Demonstration restricted access alert.",
  },
  {
    id: "AUD-005",
    date: "2026-12-01",
    time: "12:10 PM",
    employee: "System",
    department: "Finance & Accounts",
    action: "Deletion request blocked",
    record: "FIN-001",
    category: "Record Protection",
    status: "Blocked",
    details: "Demonstration unauthorised deletion attempt was blocked.",
  },
];

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const AuditTrail = () => {
  const [records] = useState(() => {
    try {
      const saved = localStorage.getItem("elanFinanceAuditTrail");

      if (!saved) return initialAuditRecords;

      const parsed = JSON.parse(saved);

      return Array.isArray(parsed) ? parsed : initialAuditRecords;
    } catch {
      return initialAuditRecords;
    }
  });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchText = search.toLowerCase();

      const matchesSearch = [
        record.id,
        record.employee,
        record.department,
        record.action,
        record.record,
        record.details,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(searchText),
      );

      const matchesCategory =
        categoryFilter === "All" || record.category === categoryFilter;

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [records, search, categoryFilter, statusFilter]);

  const flaggedCount = records.filter(
    (record) => record.status === "Flagged" || record.status === "Blocked",
  ).length;

  const pendingCount = records.filter(
    (record) => record.status === "Pending Review",
  ).length;

  const exportCSV = () => {
    const headings = [
      "Audit ID",
      "Date",
      "Time",
      "Employee",
      "Department",
      "Action",
      "Record Reference",
      "Category",
      "Status",
      "Details",
    ];

    const rows = filteredRecords.map((record) => [
      record.id,
      record.date,
      record.time,
      record.employee,
      record.department,
      record.action,
      record.record,
      record.category,
      record.status,
      record.details,
    ]);

    const csv = [headings, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "elan-homes-audit-trail.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setStatusFilter("All");
  };

  return (
    <div className="finance-audit">
      <div className="finance-audit-heading">
        <div>
          <span>FINANCIAL GOVERNANCE & SECURITY</span>
          <h2>Audit Trail & Security</h2>
          <p>
            Review financial activity, record changes, approval history and
            security alerts across the company.
          </p>
        </div>

        <button type="button" onClick={exportCSV}>
          ↓ Export Audit Records
        </button>
      </div>

      <div className="finance-audit-notice">
        <strong>Demonstration audit records</strong>
        <p>
          These are sample frontend records. They are not live security logs or
          verified employee activity. A protected backend audit system will be
          required before the company relies on these records.
        </p>
      </div>

      <div className="finance-audit-governance">
        <div>
          <span>FINANCIAL RECORD PROTECTION</span>
          <strong>Director oversight · CEO final authority</strong>
          <p>
            Financial records must remain traceable. Unauthorised deletion must
            be blocked and escalated.
          </p>
        </div>

        <div className="finance-audit-governance-icon">§</div>
      </div>

      <div className="finance-audit-summary">
        <div>
          <span>Total Audit Records</span>
          <strong>{records.length}</strong>
          <small>Available demonstration entries</small>
        </div>

        <div>
          <span>Security Alerts</span>
          <strong>{flaggedCount}</strong>
          <small>Flagged or blocked entries</small>
        </div>

        <div>
          <span>Pending Reviews</span>
          <strong>{pendingCount}</strong>
          <small>Awaiting authorised review</small>
        </div>
      </div>

      <div className="finance-audit-filters">
        <input
          type="search"
          placeholder="Search employee, record or activity..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="All">All categories</option>
          <option value="Record Creation">Record Creation</option>
          <option value="Budget Approval">Budget Approval</option>
          <option value="Payment">Payment</option>
          <option value="Security Alert">Security Alert</option>
          <option value="Record Protection">Record Protection</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All statuses</option>
          <option value="Completed">Completed</option>
          <option value="Pending Review">Pending Review</option>
          <option value="Flagged">Flagged</option>
          <option value="Blocked">Blocked</option>
        </select>

        <button type="button" onClick={clearFilters}>
          Clear
        </button>
      </div>

      <div className="finance-audit-table-section">
        <div className="finance-audit-section-heading">
          <div>
            <span>ACTIVITY HISTORY</span>
            <h3>Financial & Security Records</h3>
          </div>

          <small>{filteredRecords.length} records</small>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="finance-audit-empty">
            No audit records match your filters.
          </div>
        ) : (
          <div className="finance-audit-table-wrap">
            <table className="finance-audit-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date & Time</th>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Activity</th>
                  <th>Record</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.id}</strong>
                    </td>

                    <td>
                      <strong>{formatDate(record.date)}</strong>
                      <small>{record.time}</small>
                    </td>

                    <td>{record.employee}</td>
                    <td>{record.department}</td>

                    <td>
                      <strong>{record.action}</strong>
                      <small>{record.details}</small>
                    </td>

                    <td>{record.record}</td>

                    <td>
                      <span
                        className={`finance-audit-status ${String(
                          record.status || "",
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="finance-audit-rules">
        <div>
          <span>01</span>
          <div>
            <strong>Preserve financial history</strong>
            <p>
              Paid, approved and historical financial records must not be
              permanently erased. Corrections should retain the original record
              and change history.
            </p>
          </div>
        </div>

        <div>
          <span>02</span>
          <div>
            <strong>Restrict deletion authority</strong>
            <p>
              Deletion requests must follow the required Department Head,
              Director and CEO approval process. Unauthorised attempts must be
              blocked.
            </p>
          </div>
        </div>

        <div>
          <span>03</span>
          <div>
            <strong>Escalate security incidents</strong>
            <p>
              Serious access violations and attempted unauthorised deletions
              must be escalated to the Director and CEO, with IT retaining the
              investigation trail.
            </p>
          </div>
        </div>

        <div>
          <span>04</span>
          <div>
            <strong>Maintain accountability</strong>
            <p>
              Every sensitive action should eventually record the employee,
              date, time, affected record and approval reference.
            </p>
          </div>
        </div>
      </div>

      <div className="finance-audit-footer">
        <strong>Backend security requirement</strong>
        <p>
          Browser storage is editable and is not a secure audit log. The
          completed system must enforce access permissions on the server,
          protect audit records against alteration and retain reliable
          timestamps and employee identities.
        </p>
      </div>
    </div>
  );
};

export default AuditTrail;
