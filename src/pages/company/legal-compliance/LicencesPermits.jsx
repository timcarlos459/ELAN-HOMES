import { useEffect, useMemo, useState } from "react";
import "./LicencesPermits.css";

const STORAGE_KEY = "elanLegalLicencesPermits";
const UPDATE_EVENT = "elanLegalLicencesPermitsUpdated";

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

const licenceTypes = [
  "Business Licence",
  "County Permit",
  "Tourism / Accommodation",
  "Professional Licence",
  "Environmental Permit",
  "Health & Safety",
  "Data Protection Registration",
  "Other",
];

const recordStatuses = [
  "Pending",
  "Under Review",
  "Active",
  "Expired",
  "Suspended",
  "Rejected",
  "Renewal Required",
];

const legacySamples = [
  {
    id: "LIC-001",
    name: "Business Operating Licence",
  },
  {
    id: "LIC-002",
    name: "Data Protection Registration",
  },
];

const emptyForm = {
  name: "",
  type: "Business Licence",
  authority: "",
  reference: "",
  department: "Legal & Compliance",
  holder: "ÉLAN HOMES",
  applicationDate: "",
  issueDate: "",
  expiryDate: "",
  renewalDate: "",
  status: "Pending",
  responsible: "",
  notes: "",
};

function isLegacySample(record) {
  return legacySamples.some(
    (sample) => record?.id === sample.id && record?.name === sample.name,
  );
}

function normaliseRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return null;
  }

  const valid = (value, options, fallback) =>
    options.includes(value) ? value : fallback;

  return {
    ...record,
    id: String(record.id || ""),
    name: String(record.name || ""),
    type: valid(record.type, licenceTypes, "Other"),
    authority: String(record.authority || ""),
    reference: String(record.reference || ""),
    department: valid(record.department, departments, "Legal & Compliance"),
    holder: String(record.holder || ""),
    applicationDate: String(record.applicationDate || ""),
    issueDate: String(record.issueDate || ""),
    expiryDate: String(record.expiryDate || ""),
    renewalDate: String(record.renewalDate || ""),
    status: valid(record.status, recordStatuses, "Pending"),
    responsible: String(record.responsible || ""),
    notes: String(record.notes || ""),
    history: Array.isArray(record.history)
      ? record.history.filter(
          (entry) =>
            entry &&
            typeof entry === "object" &&
            typeof entry.action === "string",
        )
      : [],
  };
}

function readRecordStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return {
        records: [],
        error: false,
        needsCleanup: false,
      };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return {
        records: [],
        error: true,
        needsCleanup: false,
      };
    }

    const cleaned = parsed
      .filter((record) => !isLegacySample(record))
      .map(normaliseRecord)
      .filter(Boolean);

    return {
      records: cleaned,
      error: false,
      needsCleanup: cleaned.length !== parsed.length,
    };
  } catch {
    return {
      records: [],
      error: true,
      needsCleanup: false,
    };
  }
}

function writeRecordStore(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    window.dispatchEvent(new Event(UPDATE_EVENT));
    return true;
  } catch {
    return false;
  }
}

function createRecordId() {
  if (window.crypto?.randomUUID) {
    return `LIC-${window.crypto.randomUUID()}`;
  }

  return `LIC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function validDate(value) {
  if (!value) return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function formatDate(value) {
  if (!validDate(value)) {
    return "Not recorded";
  }

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatHistoryDate(value) {
  if (!value) return "Date not recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date not recorded"
    : date.toLocaleString("en-GB");
}

function getStatusClass(status) {
  return String(status || "pending")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}

function getEffectiveStatus(record, today) {
  if (
    record?.expiryDate &&
    validDate(record.expiryDate) &&
    record.expiryDate < today &&
    record.status === "Active"
  ) {
    return "Expired";
  }

  return record?.status || "Pending";
}

function LicencesPermits() {
  const [initialStore] = useState(() => readRecordStore());

  const [records, setRecords] = useState(initialStore.records);
  const [storageError, setStorageError] = useState(initialStore.error);
  const [feedback, setFeedback] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const today = new Date().toISOString().slice(0, 10);

  // Subscribe to register updates and clean up identified legacy samples.
  useEffect(() => {
    if (initialStore.needsCleanup && !initialStore.error) {
      if (!writeRecordStore(initialStore.records)) {
        // Defer the state update instead of calling it directly in the effect.
        Promise.resolve().then(() => {
          setStorageError(true);
        });
      }
    }

    function refreshRecords() {
      const result = readRecordStore();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setRecords(result.records);
      setStorageError(false);

      if (result.needsCleanup && !writeRecordStore(result.records)) {
        setStorageError(true);
      }
    }

    function handleStorage(event) {
      if (event.key !== STORAGE_KEY) return;

      if (event.newValue === null) {
        setRecords([]);
        setSelectedRecord(null);
        setStorageError(false);
        return;
      }

      refreshRecords();
    }

    window.addEventListener(UPDATE_EVENT, refreshRecords);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
      window.removeEventListener("storage", handleStorage);
    };
  }, [initialStore]);

  // Close open dialogs when Escape is pressed.
  useEffect(() => {
    if (!showForm && !selectedRecord) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      if (showForm) {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
      } else {
        setSelectedRecord(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRecord]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const searchable = [
        record.name,
        record.reference,
        record.authority,
        record.department,
        record.holder,
      ]
        .join(" ")
        .toLowerCase();

      return (
        searchable.includes(query) &&
        (statusFilter === "All" ||
          getEffectiveStatus(record, today) === statusFilter) &&
        (typeFilter === "All" || record.type === typeFilter)
      );
    });
  }, [records, search, statusFilter, typeFilter, today]);

  const activeCount = records.filter(
    (record) => getEffectiveStatus(record, today) === "Active",
  ).length;

  const expiredCount = records.filter(
    (record) => getEffectiveStatus(record, today) === "Expired",
  ).length;

  const pendingCount = records.filter((record) =>
    ["Pending", "Under Review"].includes(getEffectiveStatus(record, today)),
  ).length;

  const dueSoonCount = records.filter((record) => {
    const date = record.renewalDate || record.expiryDate;

    if (!date || !validDate(date)) return false;

    if (getEffectiveStatus(record, today) !== "Active") {
      return false;
    }

    const days = Math.ceil(
      (new Date(`${date}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000,
    );

    return days >= 0 && days <= 60;
  }).length;

  function saveRecords(nextRecords, message) {
    if (storageError) {
      setFeedback({
        type: "error",
        message: "The register is unavailable. No changes have been saved.",
      });

      return false;
    }

    if (!writeRecordStore(nextRecords)) {
      setStorageError(true);

      setFeedback({
        type: "error",
        message: "The record could not be saved. Check browser storage.",
      });

      return false;
    }

    setRecords(nextRecords);
    setFeedback({
      type: "success",
      message,
    });

    return true;
  }

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openNewForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setSelectedRecord(null);
    setFeedback(null);
  }

  function openEditForm(record) {
    setForm({
      ...emptyForm,
      ...record,
    });

    setEditingId(record.id);
    setSelectedRecord(null);
    setShowForm(true);
    setFeedback(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (storageError) return;

    if (!form.name.trim() || !form.authority.trim()) {
      setFeedback({
        type: "error",
        message: "Enter the licence name and issuing authority.",
      });

      return;
    }

    if (
      !licenceTypes.includes(form.type) ||
      !departments.includes(form.department) ||
      !recordStatuses.includes(form.status)
    ) {
      setFeedback({
        type: "error",
        message: "One or more selected values are invalid.",
      });

      return;
    }

    const dateFields = [
      form.applicationDate,
      form.issueDate,
      form.expiryDate,
      form.renewalDate,
    ];

    if (dateFields.some((date) => date && !validDate(date))) {
      setFeedback({
        type: "error",
        message: "Enter valid dates for the licence record.",
      });

      return;
    }

    if (
      form.issueDate &&
      form.applicationDate &&
      form.issueDate < form.applicationDate
    ) {
      setFeedback({
        type: "error",
        message: "The issue date cannot be before the application date.",
      });

      return;
    }

    if (form.expiryDate && form.issueDate && form.expiryDate < form.issueDate) {
      setFeedback({
        type: "error",
        message: "The expiry date cannot be before the issue date.",
      });

      return;
    }

    if (
      form.renewalDate &&
      form.expiryDate &&
      form.renewalDate > form.expiryDate
    ) {
      setFeedback({
        type: "error",
        message: "The renewal reminder cannot be after the expiry date.",
      });

      return;
    }

    const reference = form.reference.trim().toLowerCase();

    if (
      reference &&
      records.some(
        (record) =>
          record.id !== editingId &&
          record.reference.trim().toLowerCase() === reference,
      )
    ) {
      setFeedback({
        type: "error",
        message: "That licence reference is already in use.",
      });

      return;
    }

    const now = new Date().toISOString();
    let nextRecords;

    if (editingId) {
      const existing = records.find((record) => record.id === editingId);

      if (!existing) {
        setFeedback({
          type: "error",
          message: "This record could not be found. Refresh the register.",
        });

        return;
      }

      nextRecords = records.map((record) =>
        record.id === editingId
          ? {
              ...record,
              ...form,
              name: form.name.trim(),
              authority: form.authority.trim(),
              reference: form.reference.trim(),
              updatedAt: now,
              history: [
                ...(record.history || []),
                {
                  action: "Licence record updated",
                  date: now,
                },
              ],
            }
          : record,
      );
    } else {
      nextRecords = [
        {
          ...form,
          id: createRecordId(),
          name: form.name.trim(),
          authority: form.authority.trim(),
          reference: form.reference.trim(),
          createdAt: now,
          updatedAt: now,
          history: [
            {
              action: "Licence record created",
              date: now,
            },
          ],
        },
        ...records,
      ];
    }

    if (
      saveRecords(
        nextRecords,
        editingId ? "Licence record updated." : "Licence record added.",
      )
    ) {
      closeForm();
    }
  }

  function updateStatus(record, status) {
    if (!recordStatuses.includes(status)) return;

    const now = new Date().toISOString();

    const updatedRecord = {
      ...record,
      status,
      updatedAt: now,
      history: [
        ...(record.history || []),
        {
          action: `Status changed to ${status}`,
          date: now,
        },
      ],
    };

    const nextRecords = records.map((item) =>
      item.id === record.id ? updatedRecord : item,
    );

    if (saveRecords(nextRecords, `Status updated to ${status}.`)) {
      setSelectedRecord(updatedRecord);
    }
  }

  function deleteRecord(record) {
    if (
      !window.confirm(
        `Remove ${record.name} from the licence and permit register?`,
      )
    ) {
      return;
    }

    const nextRecords = records.filter((item) => item.id !== record.id);

    if (saveRecords(nextRecords, "Licence or permit entry removed.")) {
      setSelectedRecord(null);
    }
  }

  return (
    <div className="llp-page">
      <div className="llp-header">
        <div>
          <span className="llp-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Licences & Permits</h1>
          <p>
            Maintain records of company licences, permits, applications and
            renewal deadlines.
          </p>
        </div>

        <button
          type="button"
          className="llp-primary-button"
          onClick={openNewForm}
          disabled={storageError}
        >
          + Add Licence / Permit
        </button>
      </div>

      <div className="llp-notice">
        <strong>Licensing and renewal reminder</strong>
        <p>
          The register is for internal tracking only. Licence requirements,
          issuing authorities, fees and renewal periods depend on the actual
          business activity and applicable jurisdiction. Confirm these details
          with the relevant authority or qualified adviser.
        </p>
      </div>

      {storageError && (
        <div className="llp-feedback error" role="alert">
          The licence register could not be read or saved safely. Existing
          records have not been overwritten. Check browser storage before
          continuing.
        </div>
      )}

      {feedback && (
        <div
          className={`llp-feedback ${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.message}</span>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="llp-stats">
        <article>
          <span>Total Records</span>
          <strong>{records.length}</strong>
        </article>

        <article>
          <span>Active</span>
          <strong>{activeCount}</strong>
        </article>

        <article>
          <span>Pending / Review</span>
          <strong>{pendingCount}</strong>
        </article>

        <article>
          <span>Renewal Due Within 60 Days</span>
          <strong>{dueSoonCount}</strong>
        </article>
      </div>

      <section className="llp-panel">
        <div className="llp-panel-heading">
          <div>
            <h2>Licence & Permit Register</h2>
            <p>Search and manage recorded licences and permits.</p>
          </div>

          <span>{filteredRecords.length} records</span>
        </div>

        <div className="llp-filters">
          <input
            type="search"
            aria-label="Search licences and permits"
            placeholder="Search name, reference or authority..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by licence type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All Types</option>

            {licenceTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>

            {recordStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="llp-table-wrapper">
          <table className="llp-table">
            <thead>
              <tr>
                <th>Licence / Permit</th>
                <th>Type</th>
                <th>Authority</th>
                <th>Department</th>
                <th>Expiry Date</th>
                <th>Renewal Reminder</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => {
                const status = getEffectiveStatus(record, today);

                return (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.name}</strong>
                      <small>{record.reference || record.id}</small>
                    </td>

                    <td>{record.type}</td>
                    <td>{record.authority}</td>
                    <td>{record.department}</td>
                    <td>{formatDate(record.expiryDate)}</td>
                    <td>{formatDate(record.renewalDate)}</td>

                    <td>
                      <span className={`llp-status ${getStatusClass(status)}`}>
                        {status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="llp-view-button"
                        onClick={() => {
                          setSelectedRecord(record);
                          setFeedback(null);
                        }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="8" className="llp-empty">
                    {records.length === 0
                      ? "No licences or permits have been recorded yet."
                      : "No matching licences or permits found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {expiredCount > 0 && (
          <p className="llp-expired-notice">
            {expiredCount} record(s) have passed their recorded expiry date.
            Review their status and renewal position.
          </p>
        )}
      </section>

      {showForm && (
        <div
          className="llp-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <form
            className="llp-modal"
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="llp-form-title"
          >
            <div className="llp-modal-heading">
              <div>
                <span className="llp-eyebrow">LICENCE REGISTER</span>

                <h2 id="llp-form-title">
                  {editingId ? "Edit Licence / Permit" : "Add Licence / Permit"}
                </h2>
              </div>

              <button
                type="button"
                className="llp-close"
                onClick={closeForm}
                aria-label="Close licence form"
              >
                ×
              </button>
            </div>

            <div className="llp-form-grid">
              <label>
                Licence / Permit Name *
                <input
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  maxLength={160}
                  required
                />
              </label>

              <label>
                Licence Type
                <select
                  value={form.type}
                  onChange={(event) => updateField("type", event.target.value)}
                >
                  {licenceTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Issuing Authority *
                <input
                  value={form.authority}
                  onChange={(event) =>
                    updateField("authority", event.target.value)
                  }
                  maxLength={180}
                  required
                />
              </label>

              <label>
                Licence / Application Reference
                <input
                  value={form.reference}
                  onChange={(event) =>
                    updateField("reference", event.target.value)
                  }
                  maxLength={100}
                />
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
                Licence Holder
                <input
                  value={form.holder}
                  onChange={(event) =>
                    updateField("holder", event.target.value)
                  }
                  maxLength={160}
                />
              </label>

              <label>
                Responsible Person / Team
                <input
                  value={form.responsible}
                  onChange={(event) =>
                    updateField("responsible", event.target.value)
                  }
                  maxLength={120}
                />
              </label>

              <label>
                Application Date
                <input
                  type="date"
                  value={form.applicationDate}
                  onChange={(event) =>
                    updateField("applicationDate", event.target.value)
                  }
                />
              </label>

              <label>
                Issue Date
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={(event) =>
                    updateField("issueDate", event.target.value)
                  }
                />
              </label>

              <label>
                Expiry Date
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) =>
                    updateField("expiryDate", event.target.value)
                  }
                />
              </label>

              <label>
                Renewal Reminder Date
                <input
                  type="date"
                  value={form.renewalDate}
                  onChange={(event) =>
                    updateField("renewalDate", event.target.value)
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
                  {recordStatuses
                    .filter((status) => status !== "Expired")
                    .map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                </select>
              </label>

              <label className="llp-full-width">
                Notes
                <textarea
                  rows="4"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  maxLength={4000}
                  placeholder="Record renewal requirements, correspondence or other notes..."
                />
              </label>
            </div>

            <div className="llp-modal-actions">
              <button
                type="button"
                className="llp-secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="llp-primary-button"
                disabled={storageError}
              >
                {editingId ? "Save Changes" : "Save Record"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div
          className="llp-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="llp-modal llp-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="llp-detail-title"
          >
            <div className="llp-modal-heading">
              <div>
                <span className="llp-eyebrow">LICENCE DETAILS</span>
                <h2 id="llp-detail-title">{selectedRecord.name}</h2>
              </div>

              <button
                type="button"
                className="llp-close"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close licence details"
              >
                ×
              </button>
            </div>

            <div className="llp-detail-grid">
              <div>
                <span>Record ID</span>
                <strong>{selectedRecord.id}</strong>
              </div>

              <div>
                <span>Reference</span>
                <strong>{selectedRecord.reference || "Not recorded"}</strong>
              </div>

              <div>
                <span>Type</span>
                <strong>{selectedRecord.type}</strong>
              </div>

              <div>
                <span>Authority</span>
                <strong>{selectedRecord.authority}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>

              <div>
                <span>Licence Holder</span>
                <strong>{selectedRecord.holder || "Not recorded"}</strong>
              </div>

              <div>
                <span>Responsible</span>
                <strong>{selectedRecord.responsible || "Not assigned"}</strong>
              </div>

              <div>
                <span>Application Date</span>
                <strong>{formatDate(selectedRecord.applicationDate)}</strong>
              </div>

              <div>
                <span>Issue Date</span>
                <strong>{formatDate(selectedRecord.issueDate)}</strong>
              </div>

              <div>
                <span>Expiry Date</span>
                <strong>{formatDate(selectedRecord.expiryDate)}</strong>
              </div>

              <div>
                <span>Renewal Reminder</span>
                <strong>{formatDate(selectedRecord.renewalDate)}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{getEffectiveStatus(selectedRecord, today)}</strong>
              </div>
            </div>

            <div className="llp-detail-notes">
              <span>Notes</span>
              <p>{selectedRecord.notes || "No notes recorded."}</p>
            </div>

            <div className="llp-status-actions">
              <label>
                Update Status
                <select
                  value={selectedRecord.status}
                  onChange={(event) =>
                    updateStatus(selectedRecord, event.target.value)
                  }
                  disabled={storageError}
                >
                  {recordStatuses
                    .filter((status) => status !== "Expired")
                    .map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                </select>
              </label>
            </div>

            <div className="llp-history">
              <h3>Record Activity History</h3>

              {selectedRecord.history?.length ? (
                [...selectedRecord.history].reverse().map((entry, index) => (
                  <div
                    className="llp-history-item"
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

            <div className="llp-modal-actions">
              <button
                type="button"
                className="llp-danger-button"
                onClick={() => deleteRecord(selectedRecord)}
                disabled={storageError}
              >
                Remove Entry
              </button>

              <button
                type="button"
                className="llp-primary-button"
                onClick={() => openEditForm(selectedRecord)}
                disabled={storageError}
              >
                Edit Record
              </button>
            </div>

            <p className="llp-disclaimer">
              This is an internal record-keeping workspace. It does not submit
              applications, renew licences or confirm that a licence is legally
              required or valid.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default LicencesPermits;
