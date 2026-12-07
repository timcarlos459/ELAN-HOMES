import { useEffect, useMemo, useState } from "react";
import "./AuditTrail.css";

const STORAGE_KEY = "elanFinanceAuditTrail";
const UPDATE_EVENT = "elanFinanceAuditTrailUpdated";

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

const readAuditRecords = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Audit records must be an array.");
    }

    const ids = new Set();

    const validRecords = parsed.filter((record) => {
      if (
        !record ||
        typeof record !== "object" ||
        Array.isArray(record) ||
        typeof record.id !== "string" ||
        !record.id.trim() ||
        ids.has(record.id)
      ) {
        return false;
      }

      ids.add(record.id);
      return true;
    });

    return {
      records: validRecords,
      error: validRecords.length !== parsed.length,
    };
  } catch (error) {
    console.error("Could not read finance audit records:", error);

    return { records: [], error: true };
  }
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return String(date);

  return parsed.toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const escapeCSVValue = (value) => {
  let text = String(value ?? "");

  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

const AuditTrail = () => {
  const [initialState] = useState(readAuditRecords);

  const [records, setRecords] = useState(initialState.records);
  const [storageError, setStorageError] = useState(initialState.error);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    const refreshRecords = () => {
      const result = readAuditRecords();

      setRecords(result.records);
      setStorageError(result.error);
    };

    const handleStorageChange = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        refreshRecords();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(UPDATE_EVENT, refreshRecords);
    window.addEventListener("elanAuditTrailUpdated", refreshRecords);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
      window.removeEventListener("elanAuditTrailUpdated", refreshRecords);
    };
  }, []);

  const categories = useMemo(
    () =>
      [
        ...new Set(
          records
            .map((record) => record.category)
            .filter((value) => typeof value === "string" && value.trim()),
        ),
      ].sort(),
    [records],
  );

  const statuses = useMemo(
    () =>
      [
        ...new Set(
          records
            .map((record) => record.status)
            .filter((value) => typeof value === "string" && value.trim()),
        ),
      ].sort(),
    [records],
  );

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch = [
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
      ].some((value) =>
        String(value ?? "")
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
    if (filteredRecords.length === 0) return;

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
      .map((row) => row.map(escapeCSVValue).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "elan-homes-finance-audit-trail.csv";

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
            Review available financial activity, record changes, approval
            history and security-related audit entries.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCSV}
          disabled={filteredRecords.length === 0 || storageError}
        >
          ↓ Export Audit Records
        </button>
      </div>

      <div className="finance-audit-notice">
        <strong>Audit record status</strong>
        <p>
          This workspace reads records saved in this browser. It does not
          independently verify employee identities, payments, approvals or
          security events. A protected backend audit service is required before
          these records can be relied upon for official company oversight.
        </p>
      </div>

      {storageError && (
        <div className="finance-audit-notice finance-audit-error" role="alert">
          <strong>Audit register requires attention</strong>
          <p>
            Some saved records could not be read or validated. The register may
            be incomplete. Existing saved data has not been intentionally
            overwritten.
          </p>
        </div>
      )}

      <div className="finance-audit-governance">
        <div>
          <span>PROPOSED FINANCIAL GOVERNANCE</span>
          <strong>Director oversight · CEO final authority</strong>
          <p>
            Financial records should remain traceable. Unauthorised deletion
            should be prevented and escalated through the approved company
            process.
          </p>
        </div>

        <div className="finance-audit-governance-icon">§</div>
      </div>

      <div className="finance-audit-summary">
        <div>
          <span>Total Audit Records</span>
          <strong>{records.length}</strong>
          <small>Records currently available</small>
        </div>

        <div>
          <span>Security Alerts</span>
          <strong>{flaggedCount}</strong>
          <small>Flagged or blocked entries</small>
        </div>

        <div>
          <span>Pending Reviews</span>
          <strong>{pendingCount}</strong>
          <small>Entries awaiting review</small>
        </div>
      </div>

      <div className="finance-audit-filters">
        <input
          type="search"
          placeholder="Search employee, record or activity..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search audit records"
        />

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All categories</option>

          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All statuses</option>

          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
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
            {records.length === 0
              ? "No audit records have been recorded yet. Entries will appear here when connected company workflows generate them."
              : "No audit records match your filters."}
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
                      <small>{record.time || "—"}</small>
                    </td>

                    <td>{record.employee || "—"}</td>

                    <td>
                      {DEPARTMENTS.includes(record.department)
                        ? record.department
                        : record.department || "—"}
                    </td>

                    <td>
                      <strong>{record.action || "—"}</strong>
                      <small>{record.details || "—"}</small>
                    </td>

                    <td>{record.record || "—"}</td>

                    <td>
                      <span
                        className={`finance-audit-status ${String(
                          record.status || "unknown",
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {record.status || "Unspecified"}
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
              Approved, paid and historical financial records should retain
              their original history. Corrections should preserve the original
              entry and record the changes made.
            </p>
          </div>
        </div>

        <div>
          <span>02</span>
          <div>
            <strong>Restrict deletion authority</strong>
            <p>
              Deletion requests should follow the required Department Head,
              Director and CEO approval process. Unauthorised attempts should be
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
              should be escalated to the Director and CEO, with IT retaining the
              investigation history.
            </p>
          </div>
        </div>

        <div>
          <span>04</span>
          <div>
            <strong>Maintain accountability</strong>
            <p>
              Sensitive actions should record the responsible employee, date,
              time, affected record and approval reference.
            </p>
          </div>
        </div>
      </div>

      <div className="finance-audit-footer">
        <strong>Backend security requirement</strong>
        <p>
          Browser storage can be edited and is not a secure audit log. The
          completed system must enforce permissions on the server, protect audit
          records against alteration, and retain reliable timestamps and
          employee identities.
        </p>
      </div>
    </div>
  );
};

export default AuditTrail;
