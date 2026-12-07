import { useEffect, useState } from "react";
import "./RegulatoryCompliance.css";

const STORAGE_KEY = "elanLegalRegulatoryCompliance";

const departments = [
  "Legal & Compliance",
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
];

const categories = [
  "Corporate Governance",
  "Business Registration",
  "Tax & Financial",
  "Employment & Labour",
  "Data Protection",
  "Consumer Protection",
  "Property & Accommodation",
  "Licensing & Permits",
  "Health & Safety",
  "Other",
];

const statuses = ["Pending", "Under Review", "Completed", "Not Applicable"];

const priorities = ["Low", "Medium", "High", "Critical"];

// Only remove the two known sample entries.
// Genuine compliance records are preserved.
const legacySamples = [
  {
    id: "REG-001",
    requirement: "Business registration records review",
  },
  {
    id: "REG-002",
    requirement: "Personal data protection review",
  },
];

const emptyForm = {
  requirement: "",
  category: "Corporate Governance",
  authority: "",
  department: "Legal & Compliance",
  description: "",
  responsible: "",
  dueDate: "",
  reviewDate: "",
  status: "Pending",
  priority: "Medium",
  evidenceReference: "",
  actionRequired: "",
  notes: "",
};

function normaliseRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return null;
  }

  if (!record.id || !record.requirement) {
    return null;
  }

  return {
    ...record,
    id: String(record.id),
    requirement: String(record.requirement),
    category: record.category || "Other",
    authority: record.authority || "",
    department: departments.includes(record.department)
      ? record.department
      : "Legal & Compliance",
    description: record.description || "",
    responsible: record.responsible || "",
    dueDate: record.dueDate || "",
    reviewDate: record.reviewDate || "",
    status: statuses.includes(record.status) ? record.status : "Pending",
    priority: priorities.includes(record.priority) ? record.priority : "Medium",
    evidenceReference: record.evidenceReference || "",
    actionRequired: record.actionRequired || "",
    notes: record.notes || "",
    history: Array.isArray(record.history) ? record.history : [],
  };
}

function readRecordStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return {
        records: [],
        error: false,
        cleaned: false,
      };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return {
        records: [],
        error: true,
        cleaned: false,
      };
    }

    const validRecords = parsed.map(normaliseRecord).filter(Boolean);

    const records = validRecords.filter(
      (record) =>
        !legacySamples.some(
          (sample) =>
            record.id === sample.id &&
            record.requirement === sample.requirement,
        ),
    );

    return {
      records,
      error: false,
      cleaned: records.length !== parsed.length,
    };
  } catch {
    return {
      records: [],
      error: true,
      cleaned: false,
    };
  }
}

function createRecordId() {
  if (globalThis.crypto?.randomUUID) {
    return `REG-${globalThis.crypto.randomUUID()}`;
  }

  return `REG-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getEffectiveStatus(record, today) {
  if (
    record.dueDate &&
    record.dueDate < today &&
    !["Completed", "Not Applicable"].includes(record.status)
  ) {
    return "Overdue";
  }

  return record.status;
}

function getStatusClass(status) {
  return String(status || "Pending")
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

function RegulatoryCompliance() {
  const [initialStore] = useState(readRecordStore);

  const [records, setRecords] = useState(initialStore.records);
  const [storageError, setStorageError] = useState(initialStore.error);

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const today = getLocalDate();

  // Remove only recognised legacy samples from persistent storage.
  useEffect(() => {
    if (storageError || !initialStore.cleaned) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      Promise.resolve().then(() => setStorageError(true));
    }
  }, [initialStore.cleaned, records, storageError]);

  // Listen for updates made in another browser tab.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== STORAGE_KEY) return;

      const latest = readRecordStore();

      if (latest.error) {
        setStorageError(true);
        setFeedback({
          type: "error",
          text: "The compliance register could not be refreshed from browser storage.",
        });
        return;
      }

      setRecords(latest.records);
      setStorageError(false);

      setSelectedRecord((previous) => {
        if (!previous) return null;

        return (
          latest.records.find((record) => record.id === previous.id) || null
        );
      });
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Close open modals with Escape.
  useEffect(() => {
    if (!showForm && !selectedRecord) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      setSelectedRecord(null);
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRecord]);

  function persistRecords(updatedRecords) {
    if (storageError) return false;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
      setRecords(updatedRecords);
      return true;
    } catch {
      setStorageError(true);
      setFeedback({
        type: "error",
        text: "The compliance register could not be saved. Browser storage may be unavailable.",
      });
      return false;
    }
  }

  const filteredRecords = records.filter((record) => {
    const text = [
      record.requirement,
      record.id,
      record.authority,
      record.department,
      record.responsible,
      record.evidenceReference,
    ]
      .join(" ")
      .toLowerCase();

    const searchMatch = text.includes(search.trim().toLowerCase());

    const statusMatch =
      statusFilter === "All" ||
      getEffectiveStatus(record, today) === statusFilter;

    const priorityMatch =
      priorityFilter === "All" || record.priority === priorityFilter;

    return searchMatch && statusMatch && priorityMatch;
  });

  const overdueCount = records.filter(
    (record) => getEffectiveStatus(record, today) === "Overdue",
  ).length;

  const completedCount = records.filter(
    (record) => record.status === "Completed",
  ).length;

  const pendingCount = records.filter(
    (record) =>
      ["Pending", "Under Review"].includes(record.status) &&
      getEffectiveStatus(record, today) !== "Overdue",
  ).length;

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openNewForm() {
    if (storageError) return;

    setForm(emptyForm);
    setEditingId(null);
    setFeedback(null);
    setShowForm(true);
  }

  function openEditForm(record) {
    if (storageError) return;

    setForm({
      ...emptyForm,
      ...record,
    });

    setEditingId(record.id);
    setSelectedRecord(null);
    setFeedback(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (storageError || submitting) return;

    const requirement = form.requirement.trim();
    const authority = form.authority.trim();
    const responsible = form.responsible.trim();

    if (!requirement || !authority) {
      setFeedback({
        type: "error",
        text: "Enter the compliance requirement and relevant authority.",
      });
      return;
    }

    if (form.dueDate && form.reviewDate && form.reviewDate > form.dueDate) {
      setFeedback({
        type: "error",
        text: "The review date cannot be after the compliance due date.",
      });
      return;
    }

    const now = new Date().toISOString();

    const cleanForm = {
      ...form,
      requirement,
      authority,
      responsible,
      description: form.description.trim(),
      evidenceReference: form.evidenceReference.trim(),
      actionRequired: form.actionRequired.trim(),
      notes: form.notes.trim(),
    };

    let updatedRecords;

    if (editingId) {
      const existing = records.find((record) => record.id === editingId);

      if (!existing) {
        setFeedback({
          type: "error",
          text: "This compliance record could not be found. Refresh the register and try again.",
        });
        return;
      }

      updatedRecords = records.map((record) =>
        record.id === editingId
          ? {
              ...existing,
              ...cleanForm,
              history: [
                ...existing.history,
                {
                  action: "Compliance record updated",
                  date: now,
                },
              ],
              updatedAt: now,
            }
          : record,
      );
    } else {
      const newRecord = {
        ...cleanForm,
        id: createRecordId(),
        history: [
          {
            action: "Compliance record created",
            date: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      updatedRecords = [newRecord, ...records];
    }

    setSubmitting(true);

    const saved = persistRecords(updatedRecords);

    if (saved) {
      closeForm();
      setFeedback({
        type: "success",
        text: editingId
          ? "Compliance record updated successfully."
          : "Compliance requirement registered successfully.",
      });
    }

    setSubmitting(false);
  }

  function updateStatus(record, newStatus) {
    if (storageError || !statuses.includes(newStatus)) return;
    if (record.status === newStatus) return;

    const existing = records.find((item) => item.id === record.id);

    if (!existing) return;

    const now = new Date().toISOString();

    const updatedRecords = records.map((item) =>
      item.id === record.id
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

    if (persistRecords(updatedRecords)) {
      const updatedRecord = updatedRecords.find(
        (item) => item.id === record.id,
      );

      setSelectedRecord(updatedRecord);

      setFeedback({
        type: "success",
        text: "Compliance status updated successfully.",
      });
    }
  }

  function deleteRecord(id) {
    if (storageError) return;

    const confirmed = window.confirm(
      "Remove this compliance register entry? This action cannot be undone.",
    );

    if (!confirmed) return;

    const updatedRecords = records.filter((record) => record.id !== id);

    if (persistRecords(updatedRecords)) {
      setSelectedRecord(null);

      setFeedback({
        type: "success",
        text: "Compliance register entry removed.",
      });
    }
  }

  return (
    <div className="lrc-page">
      <div className="lrc-header">
        <div>
          <span className="lrc-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Regulatory Compliance</h1>
          <p>
            Monitor regulatory obligations, compliance reviews and corrective
            actions across ÉLAN HOMES.
          </p>
        </div>

        <button
          className="lrc-primary-button"
          onClick={openNewForm}
          disabled={storageError}
          type="button"
        >
          + Add Requirement
        </button>
      </div>

      <div className="lrc-notice">
        <strong>Compliance tracking notice</strong>
        <p>
          This register helps organise internal compliance reviews. It does not
          establish that a requirement applies to the company or certify legal
          compliance. Confirm applicable obligations, deadlines and filings with
          the relevant authorities and qualified professionals.
        </p>
      </div>

      {storageError && (
        <div className="lrc-feedback error" role="alert">
          Compliance storage is unavailable or contains invalid data. Changes
          are disabled to protect existing records.
        </div>
      )}

      {feedback && (
        <div
          className={`lrc-feedback ${feedback.type}`}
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

      <div className="lrc-stats">
        <article>
          <span>Total Requirements</span>
          <strong>{records.length}</strong>
        </article>

        <article>
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </article>

        <article>
          <span>Pending Review</span>
          <strong>{pendingCount}</strong>
        </article>

        <article>
          <span>Overdue</span>
          <strong>{overdueCount}</strong>
        </article>
      </div>

      <section className="lrc-panel">
        <div className="lrc-panel-heading">
          <div>
            <h2>Compliance Register</h2>
            <p>Track requirements, ownership and review progress.</p>
          </div>

          <span>{filteredRecords.length} records</span>
        </div>

        <div className="lrc-filters">
          <input
            type="search"
            placeholder="Search requirements, authority or department..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search compliance requirements"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by compliance status"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Completed">Completed</option>
            <option value="Overdue">Overdue</option>
            <option value="Not Applicable">Not Applicable</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="Filter by priority"
          >
            <option value="All">All Priorities</option>
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        <div className="lrc-table-wrapper">
          <table className="lrc-table">
            <thead>
              <tr>
                <th>Requirement</th>
                <th>Category</th>
                <th>Department</th>
                <th>Responsible</th>
                <th>Due Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="8" className="lrc-empty">
                    No matching compliance requirements found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => {
                  const status = getEffectiveStatus(record, today);

                  return (
                    <tr key={record.id}>
                      <td>
                        <strong>{record.requirement}</strong>
                        <small>{record.id}</small>
                      </td>

                      <td>{record.category}</td>
                      <td>{record.department}</td>
                      <td>{record.responsible || "Not assigned"}</td>
                      <td>{record.dueDate || "Not set"}</td>

                      <td>
                        <span
                          className={`lrc-priority ${getStatusClass(record.priority)}`}
                        >
                          {record.priority}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`lrc-status ${getStatusClass(status)}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="lrc-view-button"
                          onClick={() => setSelectedRecord(record)}
                          type="button"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div
          className="lrc-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <form
            className="lrc-modal"
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lrc-form-title"
          >
            <div className="lrc-modal-heading">
              <div>
                <span className="lrc-eyebrow">COMPLIANCE REGISTER</span>
                <h2 id="lrc-form-title">
                  {editingId ? "Edit Requirement" : "Add Requirement"}
                </h2>
              </div>

              <button
                type="button"
                className="lrc-close"
                onClick={closeForm}
                aria-label="Close compliance form"
              >
                ×
              </button>
            </div>

            <div className="lrc-form-grid">
              <label>
                Requirement *
                <input
                  value={form.requirement}
                  onChange={(event) =>
                    updateField("requirement", event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Relevant Authority *
                <input
                  value={form.authority}
                  onChange={(event) =>
                    updateField("authority", event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Responsible Department
                <select
                  value={form.department}
                  onChange={(event) =>
                    updateField("department", event.target.value)
                  }
                >
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Responsible Person / Team
                <input
                  value={form.responsible}
                  onChange={(event) =>
                    updateField("responsible", event.target.value)
                  }
                />
              </label>

              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={(event) =>
                    updateField("priority", event.target.value)
                  }
                >
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Due Date
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    updateField("dueDate", event.target.value)
                  }
                />
              </label>

              <label>
                Next Review Date
                <input
                  type="date"
                  value={form.reviewDate}
                  onChange={(event) =>
                    updateField("reviewDate", event.target.value)
                  }
                />
              </label>

              <label>
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    updateField("status", event.target.value)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Evidence Reference
                <input
                  value={form.evidenceReference}
                  onChange={(event) =>
                    updateField("evidenceReference", event.target.value)
                  }
                  placeholder="Document or record reference"
                />
              </label>

              <label className="lrc-full-width">
                Description
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                />
              </label>

              <label className="lrc-full-width">
                Required Corrective Action
                <textarea
                  rows="3"
                  value={form.actionRequired}
                  onChange={(event) =>
                    updateField("actionRequired", event.target.value)
                  }
                />
              </label>

              <label className="lrc-full-width">
                Internal Notes
                <textarea
                  rows="3"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                />
              </label>
            </div>

            <div className="lrc-modal-actions">
              <button
                type="button"
                className="lrc-secondary-button"
                onClick={closeForm}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="lrc-primary-button"
                disabled={submitting || storageError}
              >
                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Save Requirement"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div
          className="lrc-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="lrc-modal lrc-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lrc-details-title"
          >
            <div className="lrc-modal-heading">
              <div>
                <span className="lrc-eyebrow">COMPLIANCE DETAILS</span>
                <h2 id="lrc-details-title">{selectedRecord.requirement}</h2>
              </div>

              <button
                className="lrc-close"
                onClick={() => setSelectedRecord(null)}
                type="button"
                aria-label="Close compliance details"
              >
                ×
              </button>
            </div>

            <div className="lrc-detail-grid">
              <div>
                <span>Record ID</span>
                <strong>{selectedRecord.id}</strong>
              </div>

              <div>
                <span>Authority</span>
                <strong>{selectedRecord.authority}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{selectedRecord.category}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>

              <div>
                <span>Responsible</span>
                <strong>{selectedRecord.responsible || "Not assigned"}</strong>
              </div>

              <div>
                <span>Priority</span>
                <strong>{selectedRecord.priority}</strong>
              </div>

              <div>
                <span>Due Date</span>
                <strong>{selectedRecord.dueDate || "Not set"}</strong>
              </div>

              <div>
                <span>Next Review</span>
                <strong>{selectedRecord.reviewDate || "Not set"}</strong>
              </div>

              <div>
                <span>Evidence Reference</span>
                <strong>
                  {selectedRecord.evidenceReference || "Not recorded"}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{getEffectiveStatus(selectedRecord, today)}</strong>
              </div>
            </div>

            <div className="lrc-detail-section">
              <span>Description</span>
              <p>{selectedRecord.description || "No description recorded."}</p>
            </div>

            <div className="lrc-detail-section">
              <span>Required Corrective Action</span>
              <p>{selectedRecord.actionRequired || "No action recorded."}</p>
            </div>

            <div className="lrc-detail-section">
              <span>Internal Notes</span>
              <p>{selectedRecord.notes || "No notes recorded."}</p>
            </div>

            <div className="lrc-history">
              <h3>Record History</h3>

              {selectedRecord.history.length > 0 ? (
                selectedRecord.history
                  .slice()
                  .reverse()
                  .map((entry, index) => (
                    <div
                      className="lrc-history-item"
                      key={`${entry.date}-${index}`}
                    >
                      <strong>{entry.action}</strong>
                      <span>{formatHistoryDate(entry.date)}</span>
                    </div>
                  ))
              ) : (
                <p>No history recorded.</p>
              )}
            </div>

            <div className="lrc-status-actions">
              <label htmlFor="lrc-status-update">
                Update Status
                <select
                  id="lrc-status-update"
                  value={selectedRecord.status}
                  onChange={(event) =>
                    updateStatus(selectedRecord, event.target.value)
                  }
                  disabled={storageError}
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="lrc-modal-actions">
              <button
                className="lrc-danger-button"
                onClick={() => deleteRecord(selectedRecord.id)}
                disabled={storageError}
                type="button"
              >
                Remove Entry
              </button>

              <button
                className="lrc-primary-button"
                onClick={() => openEditForm(selectedRecord)}
                disabled={storageError}
                type="button"
              >
                Edit Requirement
              </button>
            </div>

            <p className="lrc-disclaimer">
              This register is an internal tracking tool, not a legal opinion,
              regulatory filing or certification. Verify legal requirements and
              deadlines with qualified advisers and the relevant authorities.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default RegulatoryCompliance;
