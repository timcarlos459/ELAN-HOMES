import { useEffect, useMemo, useState } from "react";
import "./EmployeeExit.css";

const STORAGE_KEY = "elanHREmployeeExits";

const DEMO_RECORD_IDS = ["EXIT-001"];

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

const exitStatuses = ["In Progress", "Confirmed", "Completed"];
const itStatuses = ["Not Requested", "Requested"];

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

const createId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `EXIT-${crypto.randomUUID().toUpperCase()}`;
  }

  return `EXIT-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;
};

const normaliseRecord = (record, index) => ({
  ...record,
  id: String(record.id || `EXIT-LEGACY-${index + 1}`),
  employeeName: String(record.employeeName || ""),
  employeeId: String(record.employeeId || ""),
  department: String(record.department || ""),
  role: String(record.role || ""),
  exitType: String(record.exitType || "Other"),
  noticeDate: String(record.noticeDate || ""),
  lastWorkingDate: String(record.lastWorkingDate || ""),
  reason: String(record.reason || ""),
  notes: String(record.notes || ""),
  status: exitStatuses.includes(record.status) ? record.status : "In Progress",
  clearance: {
    handover: Boolean(record.clearance?.handover),
    companyProperty: Boolean(record.clearance?.companyProperty),
    finance: Boolean(record.clearance?.finance),
    department: Boolean(record.clearance?.department),
    hrInterview: Boolean(record.clearance?.hrInterview),
  },
  itRequest: itStatuses.includes(record.itRequest)
    ? record.itRequest
    : "Not Requested",
  itRequestDate: String(record.itRequestDate || ""),
  itReference: String(record.itReference || ""),
  history: Array.isArray(record.history)
    ? record.history.filter(
        (entry) => entry && typeof entry === "object" && !Array.isArray(entry),
      )
    : [],
  createdAt: String(record.createdAt || ""),
  updatedAt: String(record.updatedAt || ""),
});

const readRecords = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Exit records must be an array.");
    }

    const normalisedRecords = parsed
      .filter(
        (record) =>
          record && typeof record === "object" && !Array.isArray(record),
      )
      .map(normaliseRecord);

    const records = normalisedRecords.filter(
      (record) => !DEMO_RECORD_IDS.includes(record.id),
    );

    const removedSamples = records.length !== normalisedRecords.length;

    if (removedSamples) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      } catch {
        return { records, error: true };
      }
    }

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
};

const EmployeeExit = () => {
  const [initialRead] = useState(() => readRecords());
  const [records, setRecords] = useState(initialRead.records);
  const [storageError, setStorageError] = useState(initialRead.error);

  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState({ ...emptyForm });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    const refreshRecords = () => {
      const result = readRecords();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setRecords(result.records);
      setStorageError(false);

      setSelectedRecord((current) =>
        current
          ? result.records.find((record) => record.id === current.id) || null
          : null,
      );
    };

    window.addEventListener("storage", refreshRecords);
    window.addEventListener("elanHREmployeeExitsUpdated", refreshRecords);

    return () => {
      window.removeEventListener("storage", refreshRecords);
      window.removeEventListener("elanHREmployeeExitsUpdated", refreshRecords);
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedRecord) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedRecord(null);
        setMessage("");
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRecord]);

  const showFeedback = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const persistRecords = (updatedRecords) => {
    if (storageError) {
      showFeedback(
        "Records cannot be changed because the saved data could not be read. Resolve the storage issue first.",
        "error",
      );
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));

      setRecords(updatedRecords);
      setStorageError(false);

      window.dispatchEvent(new Event("elanHREmployeeExitsUpdated"));

      return true;
    } catch {
      showFeedback(
        "Unable to save the exit record. Check available browser storage and try again.",
        "error",
      );
      return false;
    }
  };

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const matchesSearch = [
        record.employeeName,
        record.employeeId,
        record.department,
        record.role,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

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

  const updateRecord = (id, updates, historyEntry) => {
    const currentRecord = records.find((record) => record.id === id);

    if (!currentRecord) {
      showFeedback("The selected exit record could not be found.", "error");
      return false;
    }

    if (currentRecord.status === "Completed") {
      showFeedback(
        "Completed exit records are read-only and cannot be changed.",
        "error",
      );
      return false;
    }

    const timestamp = new Date().toISOString();

    const updatedRecord = {
      ...currentRecord,
      ...updates,
      updatedAt: timestamp,
      history: historyEntry
        ? [
            ...currentRecord.history,
            {
              action: historyEntry,
              date: timestamp,
            },
          ]
        : currentRecord.history,
    };

    const updatedRecords = records.map((record) =>
      record.id === id ? updatedRecord : record,
    );

    if (persistRecords(updatedRecords)) {
      setSelectedRecord(updatedRecord);
      return true;
    }

    return false;
  };

  const openNewForm = () => {
    setForm({ ...emptyForm });
    setShowForm(true);
    setSelectedRecord(null);
    showFeedback("");
  };

  const closeForm = () => {
    setShowForm(false);
    setForm({ ...emptyForm });
    showFeedback("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    showFeedback("");

    const cleanForm = {
      employeeName: form.employeeName.trim(),
      employeeId: form.employeeId.trim(),
      department: form.department,
      role: form.role.trim(),
      exitType: form.exitType,
      noticeDate: form.noticeDate,
      lastWorkingDate: form.lastWorkingDate,
      reason: form.reason.trim(),
      notes: form.notes.trim(),
    };

    if (
      !cleanForm.employeeName ||
      !cleanForm.employeeId ||
      !cleanForm.department ||
      !cleanForm.lastWorkingDate
    ) {
      showFeedback(
        "Please complete all required employee exit details.",
        "error",
      );
      return;
    }

    if (!departments.includes(cleanForm.department)) {
      showFeedback("Please select a valid department.", "error");
      return;
    }

    if (
      cleanForm.noticeDate &&
      cleanForm.lastWorkingDate < cleanForm.noticeDate
    ) {
      showFeedback(
        "Last working date cannot be earlier than the notice date.",
        "error",
      );
      return;
    }

    const duplicateRecord = records.some(
      (record) =>
        record.employeeId.trim().toLowerCase() ===
          cleanForm.employeeId.toLowerCase() && record.status !== "Completed",
    );

    if (duplicateRecord) {
      showFeedback(
        "An open exit record already exists for this employee. Review that record before creating another.",
        "error",
      );
      return;
    }

    const timestamp = new Date().toISOString();

    const newRecord = {
      ...cleanForm,
      id: createId(),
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
          date: timestamp,
        },
      ],
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    if (persistRecords([newRecord, ...records])) {
      setShowForm(false);
      setForm({ ...emptyForm });
      showFeedback("Employee exit record created successfully.");
    }
  };

  const toggleClearance = (record, key) => {
    if (record.status === "Completed") return;

    const clearanceItem = clearanceItems.find((item) => item.key === key);

    if (!clearanceItem) return;

    const updatedValue = !record.clearance?.[key];

    updateRecord(
      record.id,
      {
        clearance: {
          ...record.clearance,
          [key]: updatedValue,
        },
      },
      `${clearanceItem.label} ${updatedValue ? "marked complete" : "reopened"}`,
    );
  };

  const requestITAction = (record) => {
    if (record.status !== "Confirmed") {
      showFeedback(
        "Confirm the employee's departure before recording the IT deactivation request.",
        "error",
      );
      return;
    }

    if (record.itRequest !== "Not Requested") {
      showFeedback(
        "An IT access deactivation request has already been recorded.",
        "error",
      );
      return;
    }

    const reference = `IT-EXIT-${Date.now()}`;

    const success = updateRecord(
      record.id,
      {
        itRequest: "Requested",
        itRequestDate: new Date().toISOString(),
        itReference: reference,
      },
      `IT account deactivation request recorded. Reference: ${reference}`,
    );

    if (success) {
      showFeedback(
        "The IT deactivation request has been recorded locally. It has not been sent to Technology & IT.",
      );
    }
  };

  const confirmDeparture = (record) => {
    if (record.status !== "In Progress") return;

    const confirmedByUser = window.confirm(
      "Confirm that this employee's departure has been formally approved?",
    );

    if (!confirmedByUser) return;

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
      showFeedback(
        "Complete all clearance steps before closing this exit record.",
        "error",
      );
      return;
    }

    if (record.status !== "Confirmed") {
      showFeedback(
        "Confirm the employee's departure before closing the record.",
        "error",
      );
      return;
    }

    if (record.itRequest !== "Requested") {
      showFeedback(
        "Record the IT access deactivation request before closing.",
        "error",
      );
      return;
    }

    const confirmedByUser = window.confirm(
      "Close this HR exit record? Historical employee records must be retained.",
    );

    if (!confirmedByUser) return;

    updateRecord(
      record.id,
      { status: "Completed" },
      "HR exit and clearance process completed",
    );
  };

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
          type="button"
          className="hrex-primary-btn"
          onClick={openNewForm}
          disabled={storageError}
        >
          + Record Employee Exit
        </button>
      </div>

      {storageError && (
        <div className="hrex-feedback error" role="alert">
          Saved employee exit records could not be read correctly. Changes are
          disabled to protect existing records.
        </div>
      )}

      {message && (
        <div
          className={`hrex-feedback ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </div>
      )}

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
          aria-label="Search employee exit records"
          placeholder="Search employee, ID or department..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter by exit status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Exit Statuses</option>
          {exitStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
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
            {filteredRecords.length > 0 ? (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>
                    <strong>
                      {record.employeeName || "Name not recorded"}
                    </strong>
                    <small>{record.employeeId || "ID not recorded"}</small>
                  </td>

                  <td>{record.department || "Not recorded"}</td>
                  <td>{record.exitType}</td>
                  <td>{record.lastWorkingDate || "Not recorded"}</td>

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
                      type="button"
                      className="hrex-view-btn"
                      onClick={() => {
                        setSelectedRecord(record);
                        showFeedback("");
                      }}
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
        <div
          className="hrex-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="hrex-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrex-form-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="hrex-modal-head">
              <div>
                <span className="hrex-eyebrow">EMPLOYEE DEPARTURE</span>
                <h2 id="hrex-form-title">Record Employee Exit</h2>
              </div>

              <button
                type="button"
                className="hrex-close"
                onClick={closeForm}
                aria-label="Close employee exit form"
              >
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
                      setForm({
                        ...form,
                        employeeName: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    value={form.employeeId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        employeeId: event.target.value,
                      })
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
                    min={form.noticeDate || undefined}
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

              {message && (
                <p
                  className={`hrex-feedback ${messageType}`}
                  role={messageType === "error" ? "alert" : "status"}
                >
                  {message}
                </p>
              )}

              <div className="hrex-actions">
                <button
                  type="button"
                  className="hrex-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hrex-primary-btn"
                  disabled={storageError}
                >
                  Save Exit Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div
          className="hrex-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
              showFeedback("");
            }
          }}
        >
          <div
            className="hrex-modal hrex-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrex-detail-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="hrex-modal-head">
              <div>
                <span className="hrex-eyebrow">EXIT MANAGEMENT</span>
                <h2 id="hrex-detail-title">{selectedRecord.employeeName}</h2>
                <p>{selectedRecord.employeeId}</p>
              </div>

              <button
                type="button"
                className="hrex-close"
                onClick={() => {
                  setSelectedRecord(null);
                  showFeedback("");
                }}
                aria-label="Close exit details"
              >
                ×
              </button>
            </div>

            {message && (
              <p
                className={`hrex-feedback ${messageType}`}
                role={messageType === "error" ? "alert" : "status"}
              >
                {message}
              </p>
            )}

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
                    disabled={
                      selectedRecord.status === "Completed" || storageError
                    }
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

                <span>Request Date</span>
                <strong>
                  {selectedRecord.itRequestDate
                    ? new Date(selectedRecord.itRequestDate).toLocaleString()
                    : "Not recorded"}
                </strong>
              </div>

              {selectedRecord.itRequest === "Not Requested" &&
                selectedRecord.status === "Confirmed" && (
                  <button
                    type="button"
                    className="hrex-secondary-btn"
                    disabled={storageError}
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
                  type="button"
                  className="hrex-primary-btn"
                  disabled={storageError}
                  onClick={() => confirmDeparture(selectedRecord)}
                >
                  Confirm Departure
                </button>
              )}

              {selectedRecord.status === "Confirmed" && (
                <button
                  type="button"
                  className="hrex-primary-btn"
                  disabled={storageError}
                  onClick={() => closeExit(selectedRecord)}
                >
                  Complete Exit Process
                </button>
              )}

              <button
                type="button"
                className="hrex-secondary-btn"
                onClick={() => {
                  setSelectedRecord(null);
                  showFeedback("");
                }}
              >
                Close
              </button>
            </div>

            <div className="hrex-section">
              <h3>Exit History</h3>

              {selectedRecord.history.length > 0 ? (
                selectedRecord.history.map((entry, index) => (
                  <div
                    className="hrex-history-item"
                    key={`${entry.date}-${index}`}
                  >
                    <strong>{entry.action || "Record updated"}</strong>
                    <small>
                      {entry.date && !Number.isNaN(Date.parse(entry.date))
                        ? new Date(entry.date).toLocaleString()
                        : "Date not recorded"}
                    </small>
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
};

export default EmployeeExit;
