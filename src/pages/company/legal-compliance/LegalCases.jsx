import { useEffect, useMemo, useState } from "react";
import "./LegalCases.css";

const STORAGE_KEY = "elanLegalCases";
const UPDATE_EVENT = "elanLegalCasesUpdated";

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

const CASE_STATUSES = [
  "Open",
  "Under Review",
  "Awaiting Response",
  "In Proceedings",
  "Resolved",
  "Closed",
];

const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const CONFIDENTIALITY_LEVELS = [
  "Confidential",
  "Highly Confidential",
  "Restricted / Privileged",
];

const emptyForm = {
  title: "",
  caseType: "Contract Dispute",
  department: "Legal & Compliance",
  reference: "",
  parties: "",
  assignedOfficer: "",
  externalCounsel: "",
  openedDate: "",
  nextHearingDate: "",
  deadline: "",
  priority: "Medium",
  status: "Open",
  confidentiality: "Highly Confidential",
  description: "",
  outcome: "",
  notes: "",
};

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readCaseStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    // Remove only the exact demonstration record from the original version.
    const records = parsed.filter(
      (item) =>
        isObject(item) &&
        !(
          item.id === "CASE-001" &&
          item.title === "Sample Property Contract Dispute"
        ),
    );

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
}

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return `CASE-${globalThis.crypto.randomUUID()}`;
  }

  return `CASE-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normaliseCase(item) {
  return {
    ...item,
    id: String(item.id || createId()),
    title: String(item.title || ""),
    caseType: String(item.caseType || "Other"),
    department: departments.includes(item.department)
      ? item.department
      : "Legal & Compliance",
    reference: String(item.reference || ""),
    parties: String(item.parties || ""),
    assignedOfficer: String(item.assignedOfficer || ""),
    externalCounsel: String(item.externalCounsel || ""),
    openedDate: String(item.openedDate || ""),
    nextHearingDate: String(item.nextHearingDate || ""),
    deadline: String(item.deadline || ""),
    priority: PRIORITIES.includes(item.priority) ? item.priority : "Medium",
    status: CASE_STATUSES.includes(item.status) ? item.status : "Open",
    confidentiality: CONFIDENTIALITY_LEVELS.includes(item.confidentiality)
      ? item.confidentiality
      : "Highly Confidential",
    description: String(item.description || ""),
    outcome: String(item.outcome || ""),
    notes: String(item.notes || ""),
    history: Array.isArray(item.history) ? item.history.filter(isObject) : [],
  };
}

function statusClass(status) {
  return String(status || "open")
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function formatHistoryDate(value) {
  if (!value) return "Date not recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date not recorded"
    : date.toLocaleString();
}

function LegalCases() {
  const [initialStore] = useState(readCaseStore);

  const [cases, setCases] = useState(() =>
    initialStore.records.map(normaliseCase),
  );
  const [storageError, setStorageError] = useState(initialStore.error);
  const [feedback, setFeedback] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Persist the initial cleaned records and subsequent changes.
  useEffect(() => {
    if (storageError) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
      window.dispatchEvent(new Event(UPDATE_EVENT));
    } catch {
      Promise.resolve().then(() => setStorageError(true));
    }
  }, [cases, storageError]);

  // Listen for updates made in another browser tab.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== STORAGE_KEY) return;

      try {
        const parsed = event.newValue ? JSON.parse(event.newValue) : [];

        if (!Array.isArray(parsed)) {
          setStorageError(true);
          return;
        }

        setCases(
          parsed
            .filter(
              (item) =>
                isObject(item) &&
                !(
                  item.id === "CASE-001" &&
                  item.title === "Sample Property Contract Dispute"
                ),
            )
            .map(normaliseCase),
        );

        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    }

    window.addEventListener("storage", handleStorage);

    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Close open dialogs with Escape.
  useEffect(() => {
    if (!showForm && !selectedCase) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      if (showForm) {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
      } else {
        setSelectedCase(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedCase]);

  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cases.filter((legalCase) => {
      const searchMatch = [
        legalCase.id,
        legalCase.title,
        legalCase.reference,
        legalCase.department,
        legalCase.parties,
        legalCase.assignedOfficer,
        legalCase.externalCounsel,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const statusMatch =
        statusFilter === "All" || legalCase.status === statusFilter;

      const priorityMatch =
        priorityFilter === "All" || legalCase.priority === priorityFilter;

      return searchMatch && statusMatch && priorityMatch;
    });
  }, [cases, search, statusFilter, priorityFilter]);

  const openCount = cases.filter((item) =>
    ["Open", "Under Review", "Awaiting Response", "In Proceedings"].includes(
      item.status,
    ),
  ).length;

  const urgentCount = cases.filter(
    (item) =>
      ["High", "Urgent"].includes(item.priority) &&
      !["Resolved", "Closed"].includes(item.status),
  ).length;

  const resolvedCount = cases.filter((item) =>
    ["Resolved", "Closed"].includes(item.status),
  ).length;

  const overdueCount = cases.filter((item) => {
    if (!item.deadline || !/^\d{4}-\d{2}-\d{2}$/.test(item.deadline)) {
      return false;
    }

    return (
      item.deadline < new Date().toISOString().slice(0, 10) &&
      !["Resolved", "Closed"].includes(item.status)
    );
  }).length;

  const awaitingCount = cases.filter(
    (item) => item.status === "Awaiting Response",
  ).length;

  function saveRecords(nextRecords) {
    if (storageError) {
      setFeedback({
        type: "error",
        text: "Storage is unavailable. Case changes cannot be saved safely.",
      });
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords));

      setCases(nextRecords);
      setFeedback({
        type: "success",
        text: "Case register updated successfully.",
      });

      return true;
    } catch {
      setStorageError(true);
      setFeedback({
        type: "error",
        text: "The case register could not be saved. Check browser storage and try again.",
      });

      return false;
    }
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setSelectedCase(null);
    setFeedback(null);
    setShowForm(true);
  }

  function openEditForm(legalCase) {
    setEditingId(legalCase.id);
    setForm({ ...emptyForm, ...legalCase });
    setSelectedCase(null);
    setFeedback(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const title = form.title.trim();
    const assignedOfficer = form.assignedOfficer.trim();
    const reference = form.reference.trim();

    if (!title || !assignedOfficer) {
      setFeedback({
        type: "error",
        text: "Enter the case title and assigned legal officer.",
      });
      return;
    }

    if (
      !departments.includes(form.department) ||
      !CASE_STATUSES.includes(form.status) ||
      !PRIORITIES.includes(form.priority) ||
      !CONFIDENTIALITY_LEVELS.includes(form.confidentiality)
    ) {
      setFeedback({
        type: "error",
        text: "One or more selected case options are invalid.",
      });
      return;
    }

    if (
      form.openedDate &&
      form.nextHearingDate &&
      form.nextHearingDate < form.openedDate
    ) {
      setFeedback({
        type: "error",
        text: "The next hearing date cannot be before the opened date.",
      });
      return;
    }

    if (form.openedDate && form.deadline && form.deadline < form.openedDate) {
      setFeedback({
        type: "error",
        text: "The deadline cannot be before the opened date.",
      });
      return;
    }

    if (
      form.nextHearingDate &&
      form.deadline &&
      form.deadline < form.nextHearingDate
    ) {
      setFeedback({
        type: "error",
        text: "The deadline cannot be before the next hearing date.",
      });
      return;
    }

    const duplicateReference =
      reference &&
      cases.some(
        (item) =>
          item.id !== editingId &&
          item.reference.trim().toLowerCase() === reference.toLowerCase(),
      );

    if (duplicateReference) {
      setFeedback({
        type: "error",
        text: "This external reference is already registered.",
      });
      return;
    }

    const now = new Date().toISOString();

    const cleanForm = {
      ...form,
      title,
      assignedOfficer,
      reference,
      parties: form.parties.trim(),
      externalCounsel: form.externalCounsel.trim(),
      description: form.description.trim(),
      outcome: form.outcome.trim(),
      notes: form.notes.trim(),
    };

    let nextRecords;

    if (editingId) {
      const existing = cases.find((item) => item.id === editingId);

      if (!existing) {
        setFeedback({
          type: "error",
          text: "This case could not be found. Refresh the register and try again.",
        });
        return;
      }

      nextRecords = cases.map((item) =>
        item.id === editingId
          ? {
              ...item,
              ...cleanForm,
              history: [
                ...item.history,
                {
                  action: "Case record updated",
                  date: now,
                },
              ],
              updatedAt: now,
            }
          : item,
      );
    } else {
      const newCase = {
        ...cleanForm,
        id: createId(),
        history: [
          {
            action: "Case record created",
            date: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      nextRecords = [newCase, ...cases];
    }

    if (saveRecords(nextRecords)) {
      closeForm();
    }
  }

  function updateStatus(caseId, newStatus) {
    if (!CASE_STATUSES.includes(newStatus)) return;

    const existing = cases.find((item) => item.id === caseId);

    if (!existing || existing.status === newStatus) return;

    const now = new Date().toISOString();

    const nextRecords = cases.map((item) =>
      item.id === caseId
        ? {
            ...item,
            status: newStatus,
            history: [
              ...item.history,
              {
                action: `Status changed to ${newStatus}`,
                date: now,
              },
            ],
            updatedAt: now,
          }
        : item,
    );

    if (saveRecords(nextRecords)) {
      setSelectedCase(nextRecords.find((item) => item.id === caseId) || null);
    }
  }

  function deleteCase(caseId) {
    const confirmed = window.confirm(
      "Remove this case register entry? This action cannot be undone.",
    );

    if (!confirmed) return;

    const nextRecords = cases.filter((item) => item.id !== caseId);

    if (saveRecords(nextRecords)) {
      setSelectedCase(null);
    }
  }

  return (
    <div className="llc-workspace">
      <div className="llc-header">
        <div>
          <h2>Legal Cases & Disputes</h2>
          <p>
            Register and monitor legal disputes, claims, case deadlines and
            related company matters.
          </p>
        </div>

        <button
          type="button"
          className="llc-primary-btn"
          onClick={openCreateForm}
          disabled={storageError}
        >
          + Register Case
        </button>
      </div>

      <div className="llc-notice">
        This workspace is an internal case-management register, not a legal case
        filing service. Case details and privileged communications should only
        be accessible to authorised personnel. Obtain advice from a qualified
        legal professional where required.
      </div>

      {storageError && (
        <div className="llc-feedback error" role="alert">
          The case register could not be read or saved. Existing records have
          been protected from automatic replacement. Check browser storage
          before continuing.
        </div>
      )}

      {feedback && (
        <div
          className={`llc-feedback ${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="llc-stats">
        <div className="llc-stat-card">
          <span>Total Cases</span>
          <strong>{cases.length}</strong>
        </div>

        <div className="llc-stat-card">
          <span>Active Cases</span>
          <strong>{openCount}</strong>
        </div>

        <div className="llc-stat-card">
          <span>High / Urgent Priority</span>
          <strong>{urgentCount}</strong>
        </div>

        <div className="llc-stat-card">
          <span>Overdue Deadlines</span>
          <strong>{overdueCount}</strong>
        </div>
      </div>

      <div className="llc-secondary-stats">
        <div>
          <span>Resolved / Closed</span>
          <strong>{resolvedCount}</strong>
        </div>

        <div>
          <span>Awaiting Attention</span>
          <strong>{awaitingCount}</strong>
        </div>
      </div>

      <div className="llc-panel">
        <div className="llc-panel-heading">
          <div>
            <h3>Legal Case Register</h3>
            <p>Search and manage registered legal matters.</p>
          </div>
        </div>

        <div className="llc-toolbar">
          <div className="llc-search">
            <input
              type="search"
              placeholder="Search case, reference, party or department..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search legal cases"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by case status"
          >
            <option value="All">All Statuses</option>
            {CASE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="Filter by case priority"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        <div className="llc-table-wrap">
          <table className="llc-table">
            <thead>
              <tr>
                <th>Case Reference</th>
                <th>Case Title</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Next Deadline</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan="7" className="llc-empty">
                    {cases.length === 0
                      ? "No legal cases have been registered."
                      : "No legal cases match your search or filters."}
                  </td>
                </tr>
              ) : (
                filteredCases.map((legalCase) => (
                  <tr key={legalCase.id}>
                    <td>
                      <strong>{legalCase.id}</strong>
                    </td>

                    <td>{legalCase.title || "Untitled case"}</td>
                    <td>{legalCase.department}</td>

                    <td>
                      <span
                        className={`llc-priority ${legalCase.priority.toLowerCase()}`}
                      >
                        {legalCase.priority}
                      </span>
                    </td>

                    <td>{legalCase.deadline || "Not set"}</td>

                    <td>
                      <span
                        className={`llc-status ${statusClass(legalCase.status)}`}
                      >
                        {legalCase.status}
                      </span>
                    </td>

                    <td>
                      <div className="llc-actions">
                        <button
                          type="button"
                          className="llc-action-btn"
                          onClick={() => {
                            setFeedback(null);
                            setSelectedCase(legalCase);
                          }}
                        >
                          View
                        </button>

                        <button
                          type="button"
                          className="llc-action-btn"
                          onClick={() => openEditForm(legalCase)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="llc-action-btn danger"
                          onClick={() => deleteCase(legalCase.id)}
                          disabled={storageError}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="llc-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="llc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="llc-form-title"
          >
            <div className="llc-modal-header">
              <h3 id="llc-form-title">
                {editingId ? "Update Legal Case" : "Register Legal Case"}
              </h3>

              <button
                type="button"
                className="llc-close-btn"
                onClick={closeForm}
                aria-label="Close case form"
              >
                ×
              </button>
            </div>

            <form className="llc-form" onSubmit={handleSubmit}>
              <div className="llc-form-group">
                <label htmlFor="llc-title">Case Title *</label>
                <input
                  id="llc-title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter case title"
                  maxLength={150}
                  required
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-case-type">Case Type</label>
                <select
                  id="llc-case-type"
                  name="caseType"
                  value={form.caseType}
                  onChange={handleChange}
                >
                  <option>Contract Dispute</option>
                  <option>Employment Dispute</option>
                  <option>Customer Claim</option>
                  <option>Property Dispute</option>
                  <option>Regulatory Matter</option>
                  <option>Data Protection Matter</option>
                  <option>Debt Recovery</option>
                  <option>Litigation</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-department">Related Department</label>
                <select
                  id="llc-department"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                >
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-reference">External Reference</label>
                <input
                  id="llc-reference"
                  name="reference"
                  value={form.reference}
                  onChange={handleChange}
                  placeholder="Court or external reference"
                  maxLength={100}
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-parties">Parties Involved</label>
                <input
                  id="llc-parties"
                  name="parties"
                  value={form.parties}
                  onChange={handleChange}
                  placeholder="Enter parties involved"
                  maxLength={250}
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-officer">Assigned Legal Officer *</label>
                <input
                  id="llc-officer"
                  name="assignedOfficer"
                  value={form.assignedOfficer}
                  onChange={handleChange}
                  placeholder="Responsible officer"
                  maxLength={120}
                  required
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-counsel">External Counsel</label>
                <input
                  id="llc-counsel"
                  name="externalCounsel"
                  value={form.externalCounsel}
                  onChange={handleChange}
                  placeholder="Law firm or advocate, if applicable"
                  maxLength={150}
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-opened-date">Opened Date</label>
                <input
                  id="llc-opened-date"
                  type="date"
                  name="openedDate"
                  value={form.openedDate}
                  onChange={handleChange}
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-hearing-date">Next Hearing Date</label>
                <input
                  id="llc-hearing-date"
                  type="date"
                  name="nextHearingDate"
                  value={form.nextHearingDate}
                  onChange={handleChange}
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-deadline">Next Deadline</label>
                <input
                  id="llc-deadline"
                  type="date"
                  name="deadline"
                  value={form.deadline}
                  onChange={handleChange}
                />
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-priority">Priority</label>
                <select
                  id="llc-priority"
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-status">Case Status</label>
                <select
                  id="llc-status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  {CASE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="llc-form-group">
                <label htmlFor="llc-confidentiality">Confidentiality</label>
                <select
                  id="llc-confidentiality"
                  name="confidentiality"
                  value={form.confidentiality}
                  onChange={handleChange}
                >
                  {CONFIDENTIALITY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div className="llc-form-group full">
                <label htmlFor="llc-description">Case Description</label>
                <textarea
                  id="llc-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the matter and relevant background..."
                  rows={4}
                  maxLength={5000}
                />
              </div>

              <div className="llc-form-group full">
                <label htmlFor="llc-outcome">Outcome / Resolution</label>
                <textarea
                  id="llc-outcome"
                  name="outcome"
                  value={form.outcome}
                  onChange={handleChange}
                  placeholder="Record the outcome when established..."
                  rows={3}
                  maxLength={3000}
                />
              </div>

              <div className="llc-form-group full">
                <label htmlFor="llc-notes">Internal Notes</label>
                <textarea
                  id="llc-notes"
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add internal case notes..."
                  rows={3}
                  maxLength={5000}
                />
              </div>

              <div className="llc-form-actions">
                <button
                  type="button"
                  className="llc-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="llc-primary-btn"
                  disabled={storageError}
                >
                  {editingId ? "Save Changes" : "Save Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCase && (
        <div
          className="llc-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedCase(null);
            }
          }}
        >
          <div
            className="llc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="llc-details-title"
          >
            <div className="llc-modal-header">
              <h3 id="llc-details-title">Legal Case Details</h3>

              <button
                type="button"
                className="llc-close-btn"
                onClick={() => setSelectedCase(null)}
                aria-label="Close case details"
              >
                ×
              </button>
            </div>

            <div className="llc-details">
              {[
                ["Case ID", selectedCase.id],
                ["Title", selectedCase.title],
                ["Case Type", selectedCase.caseType],
                ["Department", selectedCase.department],
                [
                  "External Reference",
                  selectedCase.reference || "Not provided",
                ],
                ["Parties", selectedCase.parties || "Not provided"],
                ["Assigned Officer", selectedCase.assignedOfficer],
                [
                  "External Counsel",
                  selectedCase.externalCounsel || "Not assigned",
                ],
                ["Opened Date", selectedCase.openedDate || "Not set"],
                ["Next Hearing", selectedCase.nextHearingDate || "Not set"],
                ["Next Deadline", selectedCase.deadline || "Not set"],
                ["Priority", selectedCase.priority],
                ["Status", selectedCase.status],
                ["Confidentiality", selectedCase.confidentiality],
                ["Description", selectedCase.description || "Not provided"],
                ["Outcome", selectedCase.outcome || "Not recorded"],
                ["Internal Notes", selectedCase.notes || "None"],
              ].map(([label, value]) => (
                <div className="llc-detail-item" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className="llc-history">
              <h4>Case Activity History</h4>

              {selectedCase.history.length > 0 ? (
                selectedCase.history
                  .slice()
                  .reverse()
                  .map((entry, index) => (
                    <div
                      className="llc-history-item"
                      key={`${entry.date}-${index}`}
                    >
                      <strong>{entry.action || "Case activity"}</strong>
                      <span>{formatHistoryDate(entry.date)}</span>
                    </div>
                  ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="llc-detail-actions">
              <label htmlFor="llc-status-update">Update Case Status</label>

              <select
                id="llc-status-update"
                value={selectedCase.status}
                onChange={(event) =>
                  updateStatus(selectedCase.id, event.target.value)
                }
                disabled={storageError}
              >
                {CASE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="llc-primary-btn"
                onClick={() => openEditForm(selectedCase)}
                disabled={storageError}
              >
                Edit Case
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LegalCases;
