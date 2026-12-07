import { useEffect, useMemo, useRef, useState } from "react";
import "./EmployeeRelations.css";

const STORAGE_KEY = "elanHREmployeeRelations";
const UPDATE_EVENT = "elanHREmployeeRelationsUpdated";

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

const CASE_TYPES = [
  "Workplace Concern",
  "Grievance",
  "Disciplinary Matter",
  "Harassment Report",
  "Workplace Conflict",
  "Welfare Concern",
  "Other",
];

const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const STATUSES = [
  "Open",
  "Under Review",
  "Awaiting Response",
  "Resolved",
  "Closed",
];

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `hr-case-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normaliseText(value, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function isDemoCase(item) {
  if (!item || typeof item !== "object") return false;

  const reference = normaliseText(item.reference).toUpperCase();
  const id = normaliseText(item.id).toUpperCase();
  const employeeName = normaliseText(item.employeeName).toLowerCase();

  return (
    reference === "HR-CASE-001" ||
    id === "HR-CASE-001" ||
    (employeeName === "sample employee" && reference.startsWith("HR-CASE-"))
  );
}

function normaliseCase(item, index) {
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return null;
  }

  const employeeName = normaliseText(item.employeeName);
  const employeeId = normaliseText(item.employeeId);
  const subject = normaliseText(item.subject);

  if (!employeeName || !employeeId || !subject) {
    return null;
  }

  const status = STATUSES.includes(item.status) ? item.status : "Open";

  const priority = PRIORITIES.includes(item.priority)
    ? item.priority
    : "Medium";

  const history = Array.isArray(item.history)
    ? item.history
        .filter(
          (entry) =>
            entry && typeof entry === "object" && !Array.isArray(entry),
        )
        .map((entry) => ({
          action: normaliseText(entry.action, "Case activity recorded"),
          date:
            typeof entry.date === "string" &&
            !Number.isNaN(Date.parse(entry.date))
              ? entry.date
              : "",
          by: normaliseText(entry.by),
        }))
    : [];

  return {
    ...item,
    id: normaliseText(item.id) || `legacy-case-${index}`,
    reference: normaliseText(item.reference) || `HR-CASE-LEGACY-${index + 1}`,
    employeeName,
    employeeId,
    department: departments.includes(item.department)
      ? item.department
      : "Human Resources",
    caseType: CASE_TYPES.includes(item.caseType) ? item.caseType : "Other",
    subject,
    description: normaliseText(item.description),
    priority,
    status,
    assignedTo: normaliseText(item.assignedTo),
    openedDate: normaliseText(item.openedDate),
    resolution: normaliseText(item.resolution),
    history,
    createdAt: normaliseText(item.createdAt),
    updatedAt: normaliseText(item.updatedAt),
  };
}

function readCases() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    const normalisedCases = parsed
      .map((item, index) => normaliseCase(item, index))
      .filter(Boolean);

    const cleanCases = normalisedCases.filter((item) => !isDemoCase(item));

    let cleanupError = false;

    if (cleanCases.length !== normalisedCases.length) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanCases));
      } catch {
        cleanupError = true;
      }
    }

    return {
      records: cleanCases,
      error: cleanupError,
    };
  } catch {
    return { records: [], error: true };
  }
}

function formatDate(value) {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not set";
  }

  return date.toLocaleDateString();
}

function formatDateTime(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString();
}

function EmployeeRelations() {
  const [initialData] = useState(readCases);
  const [cases, setCases] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [message, setMessage] = useState(null);

  const formCloseRef = useRef(null);
  const detailCloseRef = useRef(null);
  const formTriggerRef = useRef(null);
  const detailTriggerRef = useRef(null);

  const emptyForm = {
    employeeName: "",
    employeeId: "",
    department: "",
    caseType: "Workplace Concern",
    subject: "",
    description: "",
    priority: "Medium",
    assignedTo: "",
    openedDate: getLocalDate(),
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    function refreshCases() {
      const result = readCases();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setCases(result.records);
      setStorageError(false);
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        refreshCases();
      }
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener(UPDATE_EVENT, refreshCases);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(UPDATE_EVENT, refreshCases);
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedCase) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedCase(null);
        setMessage(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedCase]);

  useEffect(() => {
    if (showForm) {
      formCloseRef.current?.focus();
    } else {
      formTriggerRef.current?.focus();
    }
  }, [showForm]);

  useEffect(() => {
    if (selectedCase) {
      detailCloseRef.current?.focus();
    } else {
      detailTriggerRef.current?.focus();
    }
  }, [selectedCase]);

  function persistCases(nextCases) {
    if (storageError) {
      setMessage({
        type: "error",
        text: "Storage needs attention. Existing records could not be read, so changes are disabled to protect them.",
      });
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCases));

      setCases(nextCases);
      window.dispatchEvent(new Event(UPDATE_EVENT));

      return true;
    } catch {
      setMessage({
        type: "error",
        text: "The case could not be saved. Check browser storage and try again.",
      });

      return false;
    }
  }

  const openCases = cases.filter(
    (item) => !["Resolved", "Closed"].includes(item.status),
  ).length;

  const urgentCases = cases.filter(
    (item) =>
      item.priority === "Urgent" &&
      !["Resolved", "Closed"].includes(item.status),
  ).length;

  const resolvedCases = cases.filter(
    (item) => item.status === "Resolved",
  ).length;

  const filteredCases = useMemo(() => {
    const term = search.trim().toLowerCase();

    return cases.filter((item) => {
      const matchesSearch =
        item.reference.toLowerCase().includes(term) ||
        item.employeeName.toLowerCase().includes(term) ||
        item.employeeId.toLowerCase().includes(term) ||
        item.subject.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesType = typeFilter === "All" || item.caseType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [cases, search, statusFilter, typeFilter]);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function submitCase(event) {
    event.preventDefault();

    if (storageError) {
      setMessage({
        type: "error",
        text: "New cases cannot be saved until the storage issue is resolved.",
      });
      return;
    }

    const cleanedForm = {
      ...form,
      employeeName: form.employeeName.trim(),
      employeeId: form.employeeId.trim(),
      subject: form.subject.trim(),
      description: form.description.trim(),
      assignedTo: form.assignedTo.trim(),
    };

    if (
      !cleanedForm.employeeName ||
      !cleanedForm.employeeId ||
      !cleanedForm.department ||
      !cleanedForm.subject ||
      !cleanedForm.description ||
      !cleanedForm.assignedTo ||
      !cleanedForm.openedDate
    ) {
      setMessage({
        type: "error",
        text: "Complete all required case details.",
      });
      return;
    }

    if (!departments.includes(cleanedForm.department)) {
      setMessage({
        type: "error",
        text: "Select a valid department.",
      });
      return;
    }

    if (
      !CASE_TYPES.includes(cleanedForm.caseType) ||
      !PRIORITIES.includes(cleanedForm.priority)
    ) {
      setMessage({
        type: "error",
        text: "Select a valid case type and priority.",
      });
      return;
    }

    const now = new Date().toISOString();
    const id = createId();

    const newCase = {
      ...cleanedForm,
      id,
      reference: `HR-CASE-${id.slice(-8).toUpperCase()}`,
      status: "Open",
      resolution: "",
      history: [
        {
          action: "Employee relations case opened",
          date: now,
          by: cleanedForm.assignedTo,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    const nextCases = [newCase, ...cases];

    if (!persistCases(nextCases)) return;

    setForm({
      ...emptyForm,
      openedDate: getLocalDate(),
    });

    setShowForm(false);

    setMessage({
      type: "success",
      text: "Employee relations case created successfully.",
    });
  }

  function updateSelectedCase(field, value) {
    setSelectedCase((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        [field]: value,
      };
    });
  }

  function saveCaseChanges() {
    if (!selectedCase || storageError) return;

    const currentCase = cases.find((item) => item.id === selectedCase.id);

    if (!currentCase) {
      setMessage({
        type: "error",
        text: "This case could not be found in the register. Refresh and try again.",
      });
      return;
    }

    if (["Resolved", "Closed"].includes(currentCase.status)) {
      setMessage({
        type: "error",
        text: "This case has already been resolved or closed and cannot be edited.",
      });
      return;
    }

    const cleanedCase = {
      ...selectedCase,
      assignedTo: normaliseText(selectedCase.assignedTo),
      resolution: normaliseText(selectedCase.resolution),
    };

    if (!cleanedCase.assignedTo) {
      setMessage({
        type: "error",
        text: "Enter the assigned HR officer.",
      });
      return;
    }

    if (!STATUSES.includes(cleanedCase.status)) {
      setMessage({
        type: "error",
        text: "Select a valid case status.",
      });
      return;
    }

    if (
      ["Resolved", "Closed"].includes(cleanedCase.status) &&
      !cleanedCase.resolution
    ) {
      setMessage({
        type: "error",
        text: "Add a resolution or action-taken note before resolving or closing a case.",
      });
      return;
    }

    const now = new Date().toISOString();

    const statusChanged = currentCase.status !== cleanedCase.status;

    const assignmentChanged = currentCase.assignedTo !== cleanedCase.assignedTo;

    const resolutionChanged = currentCase.resolution !== cleanedCase.resolution;

    if (!statusChanged && !assignmentChanged && !resolutionChanged) {
      setMessage({
        type: "success",
        text: "There are no changes to save.",
      });
      return;
    }

    let historyAction = "Case details updated";

    if (statusChanged) {
      historyAction = `Case status changed to ${cleanedCase.status}`;
    } else if (assignmentChanged) {
      historyAction = "Assigned HR officer updated";
    } else if (resolutionChanged) {
      historyAction = "Case resolution or action note updated";
    }

    const updatedCase = {
      ...cleanedCase,
      updatedAt: now,
      history: [
        ...(Array.isArray(currentCase.history) ? currentCase.history : []),
        {
          action: historyAction,
          date: now,
          by: cleanedCase.assignedTo,
        },
      ],
    };

    const nextCases = cases.map((item) =>
      item.id === updatedCase.id ? updatedCase : item,
    );

    if (!persistCases(nextCases)) return;

    setSelectedCase(updatedCase);

    setMessage({
      type: "success",
      text: "Employee relations case updated successfully.",
    });
  }

  function closeForm() {
    setShowForm(false);
  }

  function closeDetails() {
    setSelectedCase(null);
  }

  const originalCase = selectedCase
    ? cases.find((item) => item.id === selectedCase.id)
    : null;

  const selectedCaseIsLocked =
    !originalCase ||
    storageError ||
    ["Resolved", "Closed"].includes(originalCase.status);

  return (
    <div className="hr-relations">
      <div className="hre-header">
        <div>
          <span className="hre-eyebrow">
            EMPLOYEE WELLBEING & WORKPLACE MATTERS
          </span>
          <h2>Employee Relations & Cases</h2>
          <p>
            Record, review and manage confidential workplace concerns,
            grievances and employee relations matters.
          </p>
        </div>

        <button
          ref={formTriggerRef}
          className="hre-primary"
          type="button"
          disabled={storageError}
          onClick={() => {
            setMessage(null);
            setForm({
              ...emptyForm,
              openedDate: getLocalDate(),
            });
            setShowForm(true);
          }}
        >
          + Open New Case
        </button>
      </div>

      {message && (
        <div
          className={`hre-message ${message.type || ""}`}
          role={message.type === "error" ? "alert" : "status"}
        >
          <span>{message.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage(null)}
          >
            ×
          </button>
        </div>
      )}

      {storageError && (
        <div className="hre-message error" role="alert">
          <span>
            The employee relations records could not be read or cleaned. Changes
            are disabled to avoid overwriting existing confidential information.
          </span>
        </div>
      )}

      <div className="hre-notice">
        <strong>Confidential employee information</strong>
        <p>
          Employee relations records should only be accessed by authorised
          personnel. Share information with another department only when
          necessary and authorised. This frontend workspace does not yet enforce
          backend access restrictions.
        </p>
      </div>

      <div className="hre-stats">
        <div className="hre-stat">
          <span>Total Cases</span>
          <strong>{cases.length}</strong>
        </div>

        <div className="hre-stat">
          <span>Open Cases</span>
          <strong>{openCases}</strong>
        </div>

        <div className="hre-stat">
          <span>Urgent Cases</span>
          <strong>{urgentCases}</strong>
        </div>

        <div className="hre-stat">
          <span>Resolved Cases</span>
          <strong>{resolvedCases}</strong>
        </div>
      </div>

      <div className="hre-panel">
        <div className="hre-panel-heading">
          <div>
            <h3>Employee Relations Register</h3>
            <p>Workplace concerns and case management records.</p>
          </div>
        </div>

        <div className="hre-filters">
          <input
            type="search"
            aria-label="Search employee relations cases"
            placeholder="Search employee, case reference or subject..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by case status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by case type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All case types</option>
            {CASE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="hre-table-wrap">
          <table className="hre-table">
            <thead>
              <tr>
                <th>Case Reference</th>
                <th>Employee</th>
                <th>Case Type</th>
                <th>Priority</th>
                <th>Date Opened</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredCases.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.reference}</strong>
                    <small>{item.subject}</small>
                  </td>

                  <td>
                    <strong>{item.employeeName}</strong>
                    <small>{item.employeeId}</small>
                  </td>

                  <td>{item.caseType}</td>

                  <td>
                    <span
                      className={`hre-priority ${item.priority
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {item.priority}
                    </span>
                  </td>

                  <td>{formatDate(item.openedDate)}</td>

                  <td>
                    <span
                      className={`hre-status ${item.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td>
                    <button
                      className="hre-view"
                      type="button"
                      onClick={() => {
                        setMessage(null);
                        setSelectedCase({
                          ...item,
                          history: [...item.history],
                        });
                      }}
                    >
                      View Case
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredCases.length === 0 && (
            <div className="hre-empty">
              {cases.length === 0
                ? "No employee relations cases have been recorded."
                : "No employee relations cases match your search."}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div
          className="hre-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="hre-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hre-new-case-title"
          >
            <div className="hre-modal-heading">
              <div>
                <span className="hre-eyebrow">CONFIDENTIAL RECORD</span>
                <h3 id="hre-new-case-title">Open Employee Relations Case</h3>
              </div>

              <button
                ref={formCloseRef}
                className="hre-close"
                type="button"
                aria-label="Close new case form"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={submitCase}>
              <div className="hre-form-grid">
                <label>
                  Employee Name *
                  <input
                    value={form.employeeName}
                    onChange={(event) =>
                      updateForm("employeeName", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    value={form.employeeId}
                    onChange={(event) =>
                      updateForm("employeeId", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Department *
                  <select
                    value={form.department}
                    onChange={(event) =>
                      updateForm("department", event.target.value)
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
                  Case Type *
                  <select
                    value={form.caseType}
                    onChange={(event) =>
                      updateForm("caseType", event.target.value)
                    }
                  >
                    {CASE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="hre-full">
                  Case Subject *
                  <input
                    value={form.subject}
                    onChange={(event) =>
                      updateForm("subject", event.target.value)
                    }
                    required
                  />
                </label>

                <label className="hre-full">
                  Case Description *
                  <textarea
                    rows="5"
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Record relevant facts and the concern raised..."
                    required
                  />
                </label>

                <label>
                  Priority
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      updateForm("priority", event.target.value)
                    }
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Date Opened
                  <input
                    type="date"
                    value={form.openedDate}
                    onChange={(event) =>
                      updateForm("openedDate", event.target.value)
                    }
                    required
                  />
                </label>

                <label className="hre-full">
                  Assigned HR Officer *
                  <input
                    value={form.assignedTo}
                    onChange={(event) =>
                      updateForm("assignedTo", event.target.value)
                    }
                    required
                  />
                </label>
              </div>

              <div className="hre-modal-actions">
                <button
                  type="button"
                  className="hre-secondary"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hre-primary"
                  disabled={storageError}
                >
                  Save Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCase && (
        <div
          className="hre-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <div
            className="hre-modal hre-case-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hre-case-details-title"
          >
            <div className="hre-modal-heading">
              <div>
                <span className="hre-eyebrow">CASE DETAILS</span>
                <h3 id="hre-case-details-title">{selectedCase.reference}</h3>
                <p>
                  {selectedCase.employeeName} · {selectedCase.employeeId}
                </p>
              </div>

              <button
                ref={detailCloseRef}
                className="hre-close"
                type="button"
                aria-label="Close case details"
                onClick={closeDetails}
              >
                ×
              </button>
            </div>

            <div className="hre-detail-grid">
              <div>
                <span>Department</span>
                <strong>{selectedCase.department}</strong>
              </div>

              <div>
                <span>Case Type</span>
                <strong>{selectedCase.caseType}</strong>
              </div>

              <div>
                <span>Priority</span>
                <strong>{selectedCase.priority}</strong>
              </div>

              <div>
                <span>Date Opened</span>
                <strong>{formatDate(selectedCase.openedDate)}</strong>
              </div>

              <div className="hre-detail-full">
                <span>Subject</span>
                <strong>{selectedCase.subject}</strong>
              </div>

              <div className="hre-detail-full">
                <span>Description</span>
                <p>{selectedCase.description || "No description recorded."}</p>
              </div>
            </div>

            <div className="hre-edit-section">
              <label>
                Assigned HR Officer
                <input
                  value={selectedCase.assignedTo}
                  disabled={selectedCaseIsLocked}
                  onChange={(event) =>
                    updateSelectedCase("assignedTo", event.target.value)
                  }
                />
              </label>

              <label>
                Case Status
                <select
                  value={selectedCase.status}
                  disabled={selectedCaseIsLocked}
                  onChange={(event) =>
                    updateSelectedCase("status", event.target.value)
                  }
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Resolution / Action Taken
                <textarea
                  rows="4"
                  value={selectedCase.resolution}
                  disabled={selectedCaseIsLocked}
                  onChange={(event) =>
                    updateSelectedCase("resolution", event.target.value)
                  }
                  placeholder="Record actions taken and resolution..."
                />
              </label>
            </div>

            <div className="hre-history">
              <h4>Case Activity History</h4>

              {selectedCase.history.length > 0 ? (
                selectedCase.history.map((item, index) => (
                  <p key={`${item.date}-${index}`}>
                    {item.action} — {formatDateTime(item.date)}
                    {item.by ? ` · ${item.by}` : ""}
                  </p>
                ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="hre-modal-actions">
              <button
                type="button"
                className="hre-secondary"
                onClick={closeDetails}
              >
                Close
              </button>

              {!selectedCaseIsLocked && (
                <button
                  type="button"
                  className="hre-primary"
                  disabled={storageError}
                  onClick={saveCaseChanges}
                >
                  Save Changes
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeeRelations;
