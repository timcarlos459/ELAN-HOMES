import { useEffect, useMemo, useState } from "react";
import "./DataProtection.css";

const STORAGE_KEY = "elanLegalDataProtection";
const UPDATE_EVENT = "elanLegalDataProtectionUpdated";

const DEMO_RECORD_IDS = ["DPR-001", "DPR-002"];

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

const recordTypes = [
  "Data Processing Activity",
  "Privacy Notice",
  "Consent Record",
  "Data Subject Request",
  "Data Incident",
  "Retention Review",
  "Processor Agreement",
  "Privacy Assessment",
  "Other",
];

const dataCategories = [
  "Customer Information",
  "Curator Information",
  "Employee Information",
  "Financial Information",
  "Property Information",
  "Website & Usage Information",
  "Marketing Information",
  "Other",
];

const statuses = [
  "Draft",
  "Under Review",
  "Action Required",
  "In Progress",
  "Completed",
  "Closed",
];

const sensitivityOptions = [
  "Internal",
  "Confidential",
  "Highly Confidential",
  "Restricted",
];

const emptyForm = {
  title: "",
  recordType: "Data Processing Activity",
  department: "Legal & Compliance",
  dataCategory: "Customer Information",
  purpose: "",
  dataSubjects: "",
  dataCollected: "",
  legalBasis: "",
  retentionPeriod: "",
  responsible: "",
  sensitivity: "Confidential",
  reviewDate: "",
  status: "Draft",
  actionRequired: "",
  notes: "",
};

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return `DPR-${globalThis.crypto.randomUUID()}`;
  }

  return `DPR-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normaliseRecord(record, index) {
  const safeRecord =
    record && typeof record === "object" && !Array.isArray(record)
      ? record
      : {};

  return {
    ...emptyForm,
    ...safeRecord,
    id:
      typeof safeRecord.id === "string" && safeRecord.id.trim()
        ? safeRecord.id
        : `DPR-LEGACY-${index + 1}`,
    title: String(safeRecord.title || ""),
    recordType: recordTypes.includes(safeRecord.recordType)
      ? safeRecord.recordType
      : "Other",
    department: departments.includes(safeRecord.department)
      ? safeRecord.department
      : "Legal & Compliance",
    dataCategory: dataCategories.includes(safeRecord.dataCategory)
      ? safeRecord.dataCategory
      : "Other",
    status: statuses.includes(safeRecord.status) ? safeRecord.status : "Draft",
    sensitivity: sensitivityOptions.includes(safeRecord.sensitivity)
      ? safeRecord.sensitivity
      : "Confidential",
    history: Array.isArray(safeRecord.history)
      ? safeRecord.history.filter(
          (entry) =>
            entry &&
            typeof entry === "object" &&
            typeof entry.action === "string",
        )
      : [],
  };
}

function readRecords() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    // Remove only the known demo records.
    const cleanedRecords = parsed.filter(
      (record) => !DEMO_RECORD_IDS.includes(record?.id),
    );

    // Persist the cleaned register without removing genuine records.
    if (cleanedRecords.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanedRecords));
    }

    return {
      records: cleanedRecords.map((record, index) =>
        normaliseRecord(record, index),
      ),
      error: false,
    };
  } catch {
    return { records: [], error: true };
  }
}

function formatDate(date) {
  if (!date) return "Not set";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "Not set";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatHistoryDate(date) {
  if (!date) return "Date not recorded";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date not recorded";

  return parsed.toLocaleString("en-GB");
}

export default function DataProtection() {
  const [initialData] = useState(readRecords);

  const [records, setRecords] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterSensitivity, setFilterSensitivity] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    const refreshRecords = () => {
      const result = readRecords();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setRecords(result.records);
      setStorageError(false);
    };

    window.addEventListener("storage", refreshRecords);
    window.addEventListener(UPDATE_EVENT, refreshRecords);

    return () => {
      window.removeEventListener("storage", refreshRecords);
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedRecord) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeForm();
        setSelectedRecord(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showForm, selectedRecord]);

  const stats = useMemo(
    () => ({
      total: records.length,
      processing: records.filter(
        (record) => record.recordType === "Data Processing Activity",
      ).length,
      requests: records.filter(
        (record) => record.recordType === "Data Subject Request",
      ).length,
      incidents: records.filter(
        (record) => record.recordType === "Data Incident",
      ).length,
      actionRequired: records.filter(
        (record) => record.status === "Action Required",
      ).length,
      completed: records.filter((record) =>
        ["Completed", "Closed"].includes(record.status),
      ).length,
    }),
    [records],
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const searchable = [
        record.id,
        record.title,
        record.purpose,
        record.department,
        record.responsible,
        record.dataSubjects,
      ]
        .join(" ")
        .toLowerCase();

      return (
        searchable.includes(query) &&
        (filterType === "All" || record.recordType === filterType) &&
        (filterDepartment === "All" ||
          record.department === filterDepartment) &&
        (filterStatus === "All" || record.status === filterStatus) &&
        (filterSensitivity === "All" ||
          record.sensitivity === filterSensitivity)
      );
    });
  }, [
    records,
    search,
    filterType,
    filterDepartment,
    filterStatus,
    filterSensitivity,
  ]);

  function showFeedback(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  function persistRecords(nextRecords) {
    if (storageError) {
      showFeedback(
        "The existing privacy records could not be read safely. No changes have been saved.",
        "error",
      );
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords));

      setRecords(nextRecords);
      window.dispatchEvent(new Event(UPDATE_EVENT));

      showFeedback("Privacy register updated successfully.");
      return true;
    } catch {
      showFeedback(
        "Unable to save privacy records. Please check browser storage and try again.",
        "error",
      );
      return false;
    }
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openNewForm() {
    setMessage("");
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function openEditForm(record) {
    setMessage("");
    setEditingId(record.id);
    setForm({ ...emptyForm, ...record });
    setSelectedRecord(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function saveRecord(event) {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      showFeedback(
        "Resolve the storage issue before editing records.",
        "error",
      );
      return;
    }

    if (!form.title.trim() || !form.purpose.trim()) {
      showFeedback("Enter a record title and processing purpose.", "error");
      return;
    }

    if (!form.responsible.trim()) {
      showFeedback("Enter the responsible officer or department.", "error");
      return;
    }

    if (
      !recordTypes.includes(form.recordType) ||
      !departments.includes(form.department) ||
      !dataCategories.includes(form.dataCategory) ||
      !statuses.includes(form.status) ||
      !sensitivityOptions.includes(form.sensitivity)
    ) {
      showFeedback(
        "Select valid options for all record classifications.",
        "error",
      );
      return;
    }

    const now = new Date().toISOString();

    let nextRecords;

    if (editingId) {
      const existingRecord = records.find((record) => record.id === editingId);

      if (!existingRecord) {
        showFeedback(
          "The selected privacy record could not be found.",
          "error",
        );
        return;
      }

      nextRecords = records.map((record) =>
        record.id === editingId
          ? {
              ...record,
              ...form,
              title: form.title.trim(),
              purpose: form.purpose.trim(),
              responsible: form.responsible.trim(),
              updatedAt: now,
              history: [
                ...record.history,
                {
                  action: "Privacy record updated",
                  date: now,
                },
              ],
            }
          : record,
      );
    } else {
      const newRecord = {
        ...form,
        id: createId(),
        title: form.title.trim(),
        purpose: form.purpose.trim(),
        responsible: form.responsible.trim(),
        createdAt: now,
        updatedAt: now,
        history: [
          {
            action: "Privacy record created",
            date: now,
          },
        ],
      };

      nextRecords = [newRecord, ...records];
    }

    if (persistRecords(nextRecords)) {
      closeForm();
    }
  }

  function updateStatus(record, status) {
    if (!statuses.includes(status)) return;

    const now = new Date().toISOString();

    const nextRecords = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            status,
            updatedAt: now,
            history: [
              ...item.history,
              {
                action: `Status changed to ${status}`,
                date: now,
              },
            ],
          }
        : item,
    );

    if (persistRecords(nextRecords)) {
      const updatedRecord = nextRecords.find((item) => item.id === record.id);

      setSelectedRecord(updatedRecord || null);
    }
  }

  function deleteRecord(record) {
    const confirmed = window.confirm(
      `Delete privacy record ${record.id} - ${record.title}?`,
    );

    if (!confirmed) return;

    const nextRecords = records.filter((item) => item.id !== record.id);

    if (persistRecords(nextRecords)) {
      setSelectedRecord(null);
    }
  }

  return (
    <div className="dp-page">
      <div className="dp-heading">
        <div>
          <span className="dp-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Data Protection & Privacy</h1>
          <p>
            Maintain and oversee internal records relating to personal data
            processing, privacy reviews, data subject requests and incidents.
          </p>
        </div>

        <button
          type="button"
          className="dp-primary-btn"
          onClick={openNewForm}
          disabled={storageError}
        >
          + Create Privacy Record
        </button>
      </div>

      <div className="dp-notice">
        <strong>Confidentiality and data protection</strong>
        <p>
          This workspace supports the internal documentation and oversight of
          personal data protection activities. It is intended to facilitate
          record management, compliance monitoring and accountability in
          accordance with applicable data protection requirements.
        </p>
      </div>

      {message && (
        <div
          className={`dp-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {storageError && (
        <div className="dp-message error" role="alert">
          <span>
            Privacy register storage could not be read safely. Editing is
            disabled to protect existing records.
          </span>
        </div>
      )}

      <div className="dp-stats">
        <div className="dp-stat-card">
          <span>Total Records</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="dp-stat-card">
          <span>Processing Activities</span>
          <strong>{stats.processing}</strong>
        </div>
        <div className="dp-stat-card">
          <span>Data Subject Requests</span>
          <strong>{stats.requests}</strong>
        </div>
        <div className="dp-stat-card">
          <span>Data Incidents</span>
          <strong>{stats.incidents}</strong>
        </div>
        <div className="dp-stat-card">
          <span>Action Required</span>
          <strong>{stats.actionRequired}</strong>
        </div>
        <div className="dp-stat-card">
          <span>Completed / Closed</span>
          <strong>{stats.completed}</strong>
        </div>
      </div>

      <div className="dp-guidance">
        <h2>Privacy Management Areas</h2>

        <div className="dp-guidance-grid">
          <div>
            <strong>Processing activities</strong>
            <p>
              Document the personal information processed, the purposes of
              processing and the department responsible.
            </p>
          </div>

          <div>
            <strong>Data subject requests</strong>
            <p>
              Monitor requests relating to personal information and record their
              handling and resolution.
            </p>
          </div>

          <div>
            <strong>Data incidents</strong>
            <p>
              Maintain incident records and document investigation, corrective
              measures and follow-up actions.
            </p>
          </div>

          <div>
            <strong>Retention reviews</strong>
            <p>
              Document retention periods and schedule reviews of information
              that may no longer be required.
            </p>
          </div>
        </div>
      </div>

      <div className="dp-toolbar">
        <input
          type="search"
          placeholder="Search privacy records..."
          aria-label="Search privacy records"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter by record type"
          value={filterType}
          onChange={(event) => setFilterType(event.target.value)}
        >
          <option value="All">All Record Types</option>
          {recordTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by department"
          value={filterDepartment}
          onChange={(event) => setFilterDepartment(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by record status"
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by sensitivity level"
          value={filterSensitivity}
          onChange={(event) => setFilterSensitivity(event.target.value)}
        >
          <option value="All">All Sensitivity Levels</option>
          {sensitivityOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="dp-table-card">
        <div className="dp-table-heading">
          <div>
            <h2>Privacy Records Register</h2>
            <p>
              {filteredRecords.length}{" "}
              {filteredRecords.length === 1 ? "record" : "records"} found
            </p>
          </div>
        </div>

        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Record Title</th>
                <th>Record Type</th>
                <th>Department</th>
                <th>Data Category</th>
                <th>Sensitivity</th>
                <th>Review Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td className="dp-reference">{record.id}</td>
                  <td>
                    <strong>{record.title}</strong>
                  </td>
                  <td>{record.recordType}</td>
                  <td>{record.department}</td>
                  <td>{record.dataCategory}</td>
                  <td>
                    <span className="dp-sensitivity">{record.sensitivity}</span>
                  </td>
                  <td>{formatDate(record.reviewDate)}</td>
                  <td>
                    <span className="dp-status">{record.status}</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="dp-view-btn"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="9" className="dp-empty">
                    {records.length === 0
                      ? "No privacy records have been created."
                      : "No privacy records match your search or filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="dp-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="dp-modal dp-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dp-form-title"
          >
            <div className="dp-modal-header">
              <div>
                <span className="dp-eyebrow">PRIVACY REGISTER</span>
                <h2 id="dp-form-title">
                  {editingId ? "Edit Privacy Record" : "Create Privacy Record"}
                </h2>
              </div>

              <button
                type="button"
                className="dp-close"
                onClick={closeForm}
                aria-label="Close privacy record form"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveRecord}>
              <div className="dp-form-grid">
                <label className="dp-full">
                  Record Title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="Enter record title"
                    required
                  />
                </label>

                <label>
                  Record Type
                  <select
                    name="recordType"
                    value={form.recordType}
                    onChange={updateField}
                  >
                    {recordTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Responsible Department
                  <select
                    name="department"
                    value={form.department}
                    onChange={updateField}
                  >
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Data Category
                  <select
                    name="dataCategory"
                    value={form.dataCategory}
                    onChange={updateField}
                  >
                    {dataCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Sensitivity Level
                  <select
                    name="sensitivity"
                    value={form.sensitivity}
                    onChange={updateField}
                  >
                    {sensitivityOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dp-full">
                  Processing Purpose *
                  <textarea
                    name="purpose"
                    value={form.purpose}
                    onChange={updateField}
                    rows="3"
                    placeholder="Describe the purpose for collecting or processing the information"
                    required
                  />
                </label>

                <label>
                  Data Subjects
                  <input
                    name="dataSubjects"
                    value={form.dataSubjects}
                    onChange={updateField}
                    placeholder="e.g. Customers, employees"
                  />
                </label>

                <label>
                  Responsible Officer or Team *
                  <input
                    name="responsible"
                    value={form.responsible}
                    onChange={updateField}
                    placeholder="Enter responsible officer or team"
                    required
                  />
                </label>

                <label className="dp-full">
                  Personal Information Categories
                  <textarea
                    name="dataCollected"
                    value={form.dataCollected}
                    onChange={updateField}
                    rows="2"
                    placeholder="Describe the categories of personal information involved"
                  />
                </label>

                <label className="dp-full">
                  Proposed or Assessed Legal Basis
                  <textarea
                    name="legalBasis"
                    value={form.legalBasis}
                    onChange={updateField}
                    rows="2"
                    placeholder="Document the legal basis being assessed"
                  />
                </label>

                <label>
                  Retention Period
                  <input
                    name="retentionPeriod"
                    value={form.retentionPeriod}
                    onChange={updateField}
                    placeholder="e.g. As defined in approved policy"
                  />
                </label>

                <label>
                  Next Review Date
                  <input
                    type="date"
                    name="reviewDate"
                    value={form.reviewDate}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Record Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={updateField}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dp-full">
                  Required Follow-up Actions
                  <textarea
                    name="actionRequired"
                    value={form.actionRequired}
                    onChange={updateField}
                    rows="3"
                    placeholder="Document outstanding privacy actions and follow-up requirements"
                  />
                </label>

                <label className="dp-full">
                  Internal Review Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateField}
                    rows="3"
                    placeholder="Enter relevant internal review notes"
                  />
                </label>
              </div>

              <div className="dp-form-actions">
                <button
                  type="button"
                  className="dp-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="dp-primary-btn"
                  disabled={storageError}
                >
                  {editingId ? "Save Changes" : "Save Privacy Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div
          className="dp-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="dp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dp-detail-title"
          >
            <div className="dp-modal-header">
              <div>
                <span className="dp-eyebrow">{selectedRecord.id}</span>
                <h2 id="dp-detail-title">{selectedRecord.title}</h2>
              </div>

              <button
                type="button"
                className="dp-close"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close privacy record details"
              >
                ×
              </button>
            </div>

            <div className="dp-detail-grid">
              <div>
                <span>Record Type</span>
                <strong>{selectedRecord.recordType}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>

              <div>
                <span>Data Category</span>
                <strong>{selectedRecord.dataCategory}</strong>
              </div>

              <div>
                <span>Sensitivity</span>
                <strong>{selectedRecord.sensitivity}</strong>
              </div>

              <div>
                <span>Data Subjects</span>
                <strong>{selectedRecord.dataSubjects || "Not recorded"}</strong>
              </div>

              <div>
                <span>Responsible Officer or Team</span>
                <strong>{selectedRecord.responsible}</strong>
              </div>

              <div className="dp-detail-full">
                <span>Processing Purpose</span>
                <p>{selectedRecord.purpose}</p>
              </div>

              <div className="dp-detail-full">
                <span>Personal Information Categories</span>
                <p>{selectedRecord.dataCollected || "Not recorded"}</p>
              </div>

              <div className="dp-detail-full">
                <span>Legal Basis Assessment</span>
                <p>{selectedRecord.legalBasis || "Not recorded"}</p>
              </div>

              <div>
                <span>Retention Period</span>
                <strong>
                  {selectedRecord.retentionPeriod || "Not recorded"}
                </strong>
              </div>

              <div>
                <span>Next Review Date</span>
                <strong>{formatDate(selectedRecord.reviewDate)}</strong>
              </div>

              <div className="dp-detail-full">
                <span>Required Follow-up Actions</span>
                <p>{selectedRecord.actionRequired || "No actions recorded."}</p>
              </div>

              <div className="dp-detail-full">
                <span>Internal Review Notes</span>
                <p>{selectedRecord.notes || "No additional notes recorded."}</p>
              </div>
            </div>

            <div className="dp-status-update">
              <label>
                Update Record Status
                <select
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

            <div className="dp-history">
              <h3>Activity History</h3>

              {selectedRecord.history.length ? (
                [...selectedRecord.history].reverse().map((entry, index) => (
                  <div
                    className="dp-history-item"
                    key={`${entry.date}-${index}`}
                  >
                    <strong>{entry.action}</strong>
                    <span>{formatHistoryDate(entry.date)}</span>
                  </div>
                ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="dp-detail-actions">
              <button
                type="button"
                className="dp-danger-btn"
                onClick={() => deleteRecord(selectedRecord)}
                disabled={storageError}
              >
                Delete Record
              </button>

              <button
                type="button"
                className="dp-secondary-btn"
                onClick={() => openEditForm(selectedRecord)}
                disabled={storageError}
              >
                Edit Record
              </button>

              <button
                type="button"
                className="dp-primary-btn"
                onClick={() => setSelectedRecord(null)}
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
