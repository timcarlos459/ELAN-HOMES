import { useEffect, useMemo, useState } from "react";
import "./EmployeeExit.css";

const STORAGE_KEY = "elanHREmployeeExits";

const initialRecords = [
  {
    id: "EXIT-001",
    employeeName: "Sample Employee",
    employeeId: "ELAN-001",
    department: "Marketing",
    role: "Marketing Officer",
    exitType: "Resignation",
    noticeDate: "2026-11-01",
    lastWorkingDate: "2026-12-01",
    reason: "Sample departure record.",
    status: "In Progress",
    clearance: {
      handover: false,
      companyProperty: false,
      finance: false,
      department: false,
      hrInterview: false,
    },
    itRequest: "Not Requested",
    itRequestDate: "",
    itReference: "",
    notes: "",
    history: [],
    createdAt: new Date().toISOString(),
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

const clearanceItems = [
  { key: "handover", label: "Work handover completed" },
  { key: "companyProperty", label: "Company property returned" },
  { key: "finance", label: "Finance clearance completed" },
  { key: "department", label: "Department clearance completed" },
  { key: "hrInterview", label: "HR exit interview completed" },
];

const emptyForm = {
  employeeName: "",
  employeeId: "",
  department: "",
  role: "",
  exitType: "Resignation",
  noticeDate: "",
  lastWorkingDate: "",
  reason: "",
  notes: "",
};

function readRecords() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialRecords;
  } catch {
    return initialRecords;
  }
}

function EmployeeExit() {
  const [records, setRecords] = useState(readRecords);
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const query = search.toLowerCase();

      const matchesSearch =
        record.employeeName?.toLowerCase().includes(query) ||
        record.employeeId?.toLowerCase().includes(query) ||
        record.department?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  const updateRecord = (id, updates, historyEntry) => {
    setRecords((previous) =>
      previous.map((record) =>
        record.id === id
          ? {
              ...record,
              ...updates,
              updatedAt: new Date().toISOString(),
              history: historyEntry
                ? [
                    ...(record.history || []),
                    {
                      action: historyEntry,
                      date: new Date().toISOString(),
                    },
                  ]
                : record.history || [],
            }
          : record,
      ),
    );

    setSelectedRecord((previous) =>
      previous?.id === id
        ? {
            ...previous,
            ...updates,
            updatedAt: new Date().toISOString(),
            history: historyEntry
              ? [
                  ...(previous.history || []),
                  {
                    action: historyEntry,
                    date: new Date().toISOString(),
                  },
                ]
              : previous.history || [],
          }
        : previous,
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !form.employeeName.trim() ||
      !form.employeeId.trim() ||
      !form.department ||
      !form.lastWorkingDate
    ) {
      alert("Please complete all required employee exit details.");
      return;
    }

    if (form.noticeDate && form.lastWorkingDate < form.noticeDate) {
      alert("Last working date cannot be earlier than the notice date.");
      return;
    }

    const newRecord = {
      ...form,
      id: `EXIT-${Date.now()}`,
      status: "In Progress",
      clearance: {
        handover: false,
        companyProperty: false,
        finance: false,
        department: false,
        hrInterview: false,
      },
      itRequest: "Not Requested",
      itRequestDate: "",
      itReference: "",
      history: [
        {
          action: "Employee exit record created",
          date: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };

    setRecords((previous) => [newRecord, ...previous]);
    setShowForm(false);
    setForm(emptyForm);
  };

  const toggleClearance = (record, key) => {
    const updatedClearance = {
      ...record.clearance,
      [key]: !record.clearance[key],
    };

    updateRecord(
      record.id,
      { clearance: updatedClearance },
      `${clearanceItems.find((item) => item.key === key)?.label} ${
        updatedClearance[key] ? "marked complete" : "reopened"
      }`,
    );
  };

  const requestITAction = (record) => {
    if (record.status !== "Confirmed") {
      alert(
        "Confirm the employee's departure before requesting IT account deactivation.",
      );
      return;
    }

    if (record.itRequest !== "Not Requested") {
      alert("An IT access request has already been recorded.");
      return;
    }

    const reference = `IT-EXIT-${Date.now()}`;

    updateRecord(
      record.id,
      {
        itRequest: "Requested",
        itRequestDate: new Date().toISOString(),
        itReference: reference,
      },
      `IT account deactivation request recorded. Reference: ${reference}`,
    );

    alert(
      "The IT deactivation request has been recorded in this HR workspace. It has not been sent to the Technology & IT department.",
    );
  };

  const confirmDeparture = (record) => {
    const confirmed = window.confirm(
      "Confirm that this employee's departure has been formally approved?",
    );

    if (!confirmed) return;

    updateRecord(
      record.id,
      { status: "Confirmed" },
      "Employee departure confirmed by HR",
    );
  };

  const closeExit = (record) => {
    const allComplete = clearanceItems.every(
      (item) => record.clearance?.[item.key],
    );

    if (!allComplete) {
      alert("Complete all clearance steps before closing this exit record.");
      return;
    }

    if (record.status !== "Confirmed") {
      alert("Confirm the employee's departure before closing the record.");
      return;
    }

    if (record.itRequest === "Not Requested") {
      alert("Record the IT access deactivation request before closing.");
      return;
    }

    const confirmed = window.confirm(
      "Close this HR exit record? Historical employee records must be retained.",
    );

    if (!confirmed) return;

    updateRecord(
      record.id,
      { status: "Completed" },
      "HR exit and clearance process completed",
    );
  };

  const totalRecords = records.length;
  const inProgress = records.filter(
    (record) => record.status === "In Progress",
  ).length;
  const confirmed = records.filter(
    (record) => record.status === "Confirmed",
  ).length;
  const completed = records.filter(
    (record) => record.status === "Completed",
  ).length;

  return (
    <section className="hrex-exit">
      <div className="hrex-header">
        <div>
          <span className="hrex-eyebrow">HUMAN RESOURCES</span>
          <h1>Employee Exit & Clearance</h1>
          <p>
            Manage employee departures, handovers, clearance and IT access
            requests.
          </p>
        </div>

        <button
          className="hrex-primary-btn"
          onClick={() => {
            setForm(emptyForm);
            setShowForm(true);
          }}
        >
          + Record Employee Exit
        </button>
      </div>

      <div className="hrex-notice">
        <strong>HR and Technology & IT responsibilities</strong>
        <p>
          HR confirms employee departures and records the IT access deactivation
          request. Technology & IT is responsible for suspending accounts,
          revoking access and managing company email access. Historical
          transactions, documents and audit records must be preserved.
        </p>
        <small>
          This frontend currently records the request locally. It does not send
          a live notification or deactivate an account.
        </small>
      </div>

      <div className="hrex-stats">
        <div className="hrex-stat">
          <span>Total Exit Records</span>
          <strong>{totalRecords}</strong>
        </div>
        <div className="hrex-stat">
          <span>In Progress</span>
          <strong>{inProgress}</strong>
        </div>
        <div className="hrex-stat">
          <span>Confirmed Departures</span>
          <strong>{confirmed}</strong>
        </div>
        <div className="hrex-stat">
          <span>Completed</span>
          <strong>{completed}</strong>
        </div>
      </div>

      <div className="hrex-toolbar">
        <input
          type="search"
          placeholder="Search employee, ID or department..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Exit Statuses</option>
          <option value="In Progress">In Progress</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <div className="hrex-table-wrap">
        <table className="hrex-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Exit Type</th>
              <th>Last Working Day</th>
              <th>IT Request</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredRecords.length ? (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>
                    <strong>{record.employeeName}</strong>
                    <small>{record.employeeId}</small>
                  </td>
                  <td>{record.department}</td>
                  <td>{record.exitType}</td>
                  <td>{record.lastWorkingDate}</td>
                  <td>
                    <span
                      className={`hrex-status hrex-${record.itRequest
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {record.itRequest}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`hrex-status hrex-${record.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {record.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="hrex-view-btn"
                      onClick={() => setSelectedRecord(record)}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="hrex-empty">
                  No employee exit records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="hrex-overlay">
          <div className="hrex-modal">
            <div className="hrex-modal-head">
              <div>
                <span className="hrex-eyebrow">EMPLOYEE DEPARTURE</span>
                <h2>Record Employee Exit</h2>
              </div>
              <button className="hrex-close" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="hrex-form-grid">
                <label>
                  Employee Name *
                  <input
                    value={form.employeeName}
                    onChange={(event) =>
                      setForm({ ...form, employeeName: event.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    value={form.employeeId}
                    onChange={(event) =>
                      setForm({ ...form, employeeId: event.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Department *
                  <select
                    value={form.department}
                    onChange={(event) =>
                      setForm({ ...form, department: event.target.value })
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
                  Job Title
                  <input
                    value={form.role}
                    onChange={(event) =>
                      setForm({ ...form, role: event.target.value })
                    }
                  />
                </label>

                <label>
                  Exit Type
                  <select
                    value={form.exitType}
                    onChange={(event) =>
                      setForm({ ...form, exitType: event.target.value })
                    }
                  >
                    <option>Resignation</option>
                    <option>Retirement</option>
                    <option>End of Contract</option>
                    <option>Termination</option>
                    <option>Redundancy</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Notice Date
                  <input
                    type="date"
                    value={form.noticeDate}
                    onChange={(event) =>
                      setForm({ ...form, noticeDate: event.target.value })
                    }
                  />
                </label>

                <label>
                  Last Working Date *
                  <input
                    type="date"
                    value={form.lastWorkingDate}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        lastWorkingDate: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label className="hrex-full">
                  Reason for Departure
                  <textarea
                    rows="3"
                    value={form.reason}
                    onChange={(event) =>
                      setForm({ ...form, reason: event.target.value })
                    }
                  />
                </label>

                <label className="hrex-full">
                  HR Notes
                  <textarea
                    rows="3"
                    value={form.notes}
                    onChange={(event) =>
                      setForm({ ...form, notes: event.target.value })
                    }
                  />
                </label>
              </div>

              <div className="hrex-actions">
                <button
                  type="button"
                  className="hrex-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="hrex-primary-btn">
                  Save Exit Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div className="hrex-overlay">
          <div className="hrex-modal hrex-detail-modal">
            <div className="hrex-modal-head">
              <div>
                <span className="hrex-eyebrow">EXIT MANAGEMENT</span>
                <h2>{selectedRecord.employeeName}</h2>
                <p>{selectedRecord.employeeId}</p>
              </div>
              <button
                className="hrex-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="hrex-detail-grid">
              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>
              <div>
                <span>Job Title</span>
                <strong>{selectedRecord.role || "—"}</strong>
              </div>
              <div>
                <span>Exit Type</span>
                <strong>{selectedRecord.exitType}</strong>
              </div>
              <div>
                <span>Last Working Day</span>
                <strong>{selectedRecord.lastWorkingDate}</strong>
              </div>
              <div>
                <span>Notice Date</span>
                <strong>{selectedRecord.noticeDate || "—"}</strong>
              </div>
              <div>
                <span>Exit Status</span>
                <strong>{selectedRecord.status}</strong>
              </div>
            </div>

            <div className="hrex-section">
              <h3>Clearance Checklist</h3>
              {clearanceItems.map((item) => (
                <label className="hrex-check" key={item.key}>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedRecord.clearance?.[item.key])}
                    disabled={selectedRecord.status === "Completed"}
                    onChange={() => toggleClearance(selectedRecord, item.key)}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="hrex-section hrex-it-box">
              <h3>Technology & IT Access Request</h3>
              <p>
                HR records the request after departure confirmation. IT must
                perform and verify account suspension and access revocation.
              </p>
              <div className="hrex-it-details">
                <span>Request Status</span>
                <strong>{selectedRecord.itRequest}</strong>
                <span>Request Reference</span>
                <strong>{selectedRecord.itReference || "Not assigned"}</strong>
              </div>

              {selectedRecord.itRequest === "Not Requested" && (
                <button
                  className="hrex-secondary-btn"
                  onClick={() => requestITAction(selectedRecord)}
                >
                  Record IT Deactivation Request
                </button>
              )}
            </div>

            {selectedRecord.reason && (
              <div className="hrex-section">
                <h3>Reason for Departure</h3>
                <p>{selectedRecord.reason}</p>
              </div>
            )}

            {selectedRecord.notes && (
              <div className="hrex-section">
                <h3>HR Notes</h3>
                <p>{selectedRecord.notes}</p>
              </div>
            )}

            <div className="hrex-actions hrex-detail-actions">
              {selectedRecord.status === "In Progress" && (
                <button
                  className="hrex-primary-btn"
                  onClick={() => confirmDeparture(selectedRecord)}
                >
                  Confirm Departure
                </button>
              )}

              {selectedRecord.status === "Confirmed" && (
                <button
                  className="hrex-primary-btn"
                  onClick={() => closeExit(selectedRecord)}
                >
                  Complete Exit Process
                </button>
              )}

              <button
                className="hrex-secondary-btn"
                onClick={() => setSelectedRecord(null)}
              >
                Close
              </button>
            </div>

            <div className="hrex-section">
              <h3>Exit History</h3>
              {selectedRecord.history?.length ? (
                selectedRecord.history.map((entry, index) => (
                  <div className="hrex-history-item" key={index}>
                    <strong>{entry.action}</strong>
                    <small>{new Date(entry.date).toLocaleString()}</small>
                  </div>
                ))
              ) : (
                <p>No history recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default EmployeeExit;
