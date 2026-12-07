import { useEffect, useMemo, useState } from "react";
import "./StaffRecords.css";

const STORAGE_KEY = "elanHRStaffRecords";
const UPDATE_EVENT = "elanHRStaffRecordsUpdated";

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

const documentTypes = [
  "Employment Contract",
  "National ID Record",
  "Academic Certificate",
  "Professional Certificate",
  "CV / Resume",
  "Appointment Letter",
  "Promotion Letter",
  "Warning Letter",
  "Leave Record",
  "Performance Review",
  "Training Certificate",
  "Exit / Clearance Document",
  "Other",
];

const statuses = ["Valid", "Expired", "Pending", "Archived"];

const confidentialityLevels = [
  "Confidential",
  "Highly Confidential",
  "Internal",
];

const emptyForm = {
  employeeName: "",
  employeeId: "",
  department: "",
  documentType: "",
  documentName: "",
  reference: "",
  issueDate: "",
  expiryDate: "",
  status: "Valid",
  confidentiality: "Confidential",
  notes: "",
};

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return `STAFF-${globalThis.crypto.randomUUID()}`;
  }

  return `STAFF-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normaliseRecord(record, index) {
  return {
    id: String(record.id || `STAFF-LEGACY-${index + 1}`),
    employeeName: String(record.employeeName || ""),
    employeeId: String(record.employeeId || ""),
    department: String(record.department || ""),
    documentType: documentTypes.includes(record.documentType)
      ? record.documentType
      : "Other",
    documentName: String(record.documentName || ""),
    reference: String(record.reference || ""),
    issueDate: String(record.issueDate || ""),
    expiryDate: String(record.expiryDate || ""),
    status: statuses.includes(record.status) ? record.status : "Pending",
    confidentiality: confidentialityLevels.includes(record.confidentiality)
      ? record.confidentiality
      : "Confidential",
    notes: String(record.notes || ""),
    createdAt: record.createdAt || null,
    updatedAt: record.updatedAt || null,
  };
}

// Identifies only the old known demonstration record.
function isDemoRecord(record) {
  if (!record || typeof record !== "object") return false;

  const id = String(record.id || "")
    .trim()
    .toUpperCase();
  const employeeName = String(record.employeeName || "")
    .trim()
    .toLowerCase();
  const employeeId = String(record.employeeId || "")
    .trim()
    .toUpperCase();
  const documentType = String(record.documentType || "").trim();
  const reference = String(record.reference || "")
    .trim()
    .toUpperCase();
  const notes = String(record.notes || "")
    .trim()
    .toLowerCase();

  return (
    id === "STAFF-001" ||
    (employeeName === "sample employee" &&
      employeeId === "ELAN-001" &&
      documentType === "Employment Contract" &&
      reference === "DOC-001" &&
      notes === "sample record for workspace demonstration")
  );
}

function readRecords() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    const normalisedRecords = parsed
      .filter(
        (record) =>
          record && typeof record === "object" && !Array.isArray(record),
      )
      .map((record, index) => normaliseRecord(record, index));

    const cleanRecords = normalisedRecords.filter(
      (record) => !isDemoRecord(record),
    );

    let cleanupError = false;

    // Save the cleaned register without hiding genuine records
    // if the browser refuses the cleanup operation.
    if (cleanRecords.length !== normalisedRecords.length) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanRecords));
      } catch {
        cleanupError = true;
      }
    }

    return {
      records: cleanRecords,
      error: cleanupError,
    };
  } catch {
    return { records: [], error: true };
  }
}

function StaffRecords() {
  const [initialData] = useState(() => readRecords());

  const [records, setRecords] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    const refreshRecords = () => {
      const latest = readRecords();

      if (latest.error) {
        setStorageError(true);
        return;
      }

      setRecords(latest.records);
      setStorageError(false);
    };

    const handleStorage = (event) => {
      if (event.key === null || event.key === STORAGE_KEY) {
        refreshRecords();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(UPDATE_EVENT, refreshRecords);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedRecord(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const saveRecords = (nextRecords) => {
    if (storageError) {
      setMessageType("error");
      setMessage(
        "Storage needs attention before staff records can be changed.",
      );
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords));

      setRecords(nextRecords);
      window.dispatchEvent(new Event(UPDATE_EVENT));

      setMessage("");
      return true;
    } catch {
      setMessageType("error");
      setMessage(
        "Unable to save staff records. Check browser storage and try again.",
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
        record.documentName,
        record.documentType,
        record.reference,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesDepartment =
        departmentFilter === "All" || record.department === departmentFilter;

      const matchesType =
        typeFilter === "All" || record.documentType === typeFilter;

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesDepartment && matchesType && matchesStatus;
    });
  }, [records, search, departmentFilter, typeFilter, statusFilter]);

  const openAddForm = () => {
    setMessage("");
    setEditingId(null);
    setForm(emptyForm);
    setSelectedRecord(null);
    setShowForm(true);
  };

  const openEditForm = (record) => {
    setMessage("");
    setEditingId(record.id);
    setForm({ ...emptyForm, ...record });
    setSelectedRecord(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      setMessageType("error");
      setMessage("Resolve the storage issue before saving staff records.");
      return;
    }

    const employeeName = form.employeeName.trim();
    const employeeId = form.employeeId.trim();
    const documentName = form.documentName.trim();
    const reference = form.reference.trim();

    if (
      !employeeName ||
      !employeeId ||
      !form.department ||
      !form.documentType ||
      !documentName
    ) {
      setMessageType("error");
      setMessage("Please complete all required fields.");
      return;
    }

    if (!departments.includes(form.department)) {
      setMessageType("error");
      setMessage("Select a valid company department.");
      return;
    }

    if (!documentTypes.includes(form.documentType)) {
      setMessageType("error");
      setMessage("Select a valid document type.");
      return;
    }

    if (!statuses.includes(form.status)) {
      setMessageType("error");
      setMessage("Select a valid document status.");
      return;
    }

    if (!confidentialityLevels.includes(form.confidentiality)) {
      setMessageType("error");
      setMessage("Select a valid confidentiality level.");
      return;
    }

    if (form.expiryDate && form.issueDate && form.expiryDate < form.issueDate) {
      setMessageType("error");
      setMessage("Expiry date cannot be earlier than issue date.");
      return;
    }

    const duplicateReference = records.some(
      (record) =>
        record.id !== editingId &&
        reference &&
        record.reference.trim().toLowerCase() === reference.toLowerCase(),
    );

    if (duplicateReference) {
      setMessageType("error");
      setMessage("This document reference is already in use.");
      return;
    }

    const now = new Date().toISOString();

    if (editingId) {
      const existingRecord = records.find((record) => record.id === editingId);

      if (!existingRecord) {
        setMessageType("error");
        setMessage(
          "This staff record could not be found. Refresh and try again.",
        );
        return;
      }

      const updatedRecords = records.map((record) =>
        record.id === editingId
          ? {
              ...record,
              ...form,
              employeeName,
              employeeId,
              documentName,
              reference,
              updatedAt: now,
            }
          : record,
      );

      if (saveRecords(updatedRecords)) {
        closeForm();
        setMessageType("success");
        setMessage("Staff document record updated successfully.");
      }

      return;
    }

    const newRecord = {
      ...form,
      id: createId(),
      employeeName,
      employeeId,
      documentName,
      reference,
      createdAt: now,
      updatedAt: null,
    };

    if (saveRecords([newRecord, ...records])) {
      closeForm();
      setMessageType("success");
      setMessage("Staff document record added successfully.");
    }
  };

  const deleteRecord = (id) => {
    if (storageError) {
      setMessageType("error");
      setMessage("Resolve the storage issue before removing records.");
      return;
    }

    const confirmed = window.confirm(
      "Remove this document record from the HR register?",
    );

    if (!confirmed) return;

    const updatedRecords = records.filter((record) => record.id !== id);

    if (saveRecords(updatedRecords)) {
      setSelectedRecord(null);
      setMessageType("success");
      setMessage("Staff document record removed.");
    }
  };

  const totalRecords = records.length;

  const validRecords = records.filter(
    (record) => record.status === "Valid",
  ).length;

  const expiredRecords = records.filter(
    (record) => record.status === "Expired",
  ).length;

  const confidentialRecords = records.filter(
    (record) =>
      record.confidentiality === "Confidential" ||
      record.confidentiality === "Highly Confidential",
  ).length;

  return (
    <section className="hrs-records">
      <div className="hrs-header">
        <div>
          <span className="hrs-eyebrow">HUMAN RESOURCES</span>
          <h1>Staff Records & Documents</h1>
          <p>
            Maintain employee documentation and important staff records in one
            organised workspace.
          </p>
        </div>

        <button
          type="button"
          className="hrs-primary-btn"
          onClick={openAddForm}
          disabled={storageError}
        >
          + Add Staff Record
        </button>
      </div>

      <div className="hrs-notice">
        <strong>Confidentiality notice</strong>
        <p>
          Employee records may contain sensitive personal information. Access
          should be restricted to authorised HR personnel. This frontend
          register does not yet enforce secure document storage or backend
          permissions.
        </p>
      </div>

      {storageError && (
        <div className="hrs-message error" role="alert">
          Staff record storage could not be read or cleaned. Existing genuine
          records have been preserved where possible. Resolve the browser
          storage issue before making changes.
        </div>
      )}

      {message && (
        <div
          className={`hrs-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          <span>{message}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            ×
          </button>
        </div>
      )}

      <div className="hrs-stats">
        <div className="hrs-stat-card">
          <span>Total Records</span>
          <strong>{totalRecords}</strong>
        </div>

        <div className="hrs-stat-card">
          <span>Valid Records</span>
          <strong>{validRecords}</strong>
        </div>

        <div className="hrs-stat-card">
          <span>Expired Records</span>
          <strong>{expiredRecords}</strong>
        </div>

        <div className="hrs-stat-card">
          <span>Confidential</span>
          <strong>{confidentialRecords}</strong>
        </div>
      </div>

      <div className="hrs-toolbar">
        <input
          type="search"
          aria-label="Search staff records"
          placeholder="Search employee, ID, document or reference..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(event) => setDepartmentFilter(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by document type"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option value="All">All Document Types</option>
          {documentTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by document status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="hrs-table-wrapper">
        <table className="hrs-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Document</th>
              <th>Reference</th>
              <th>Issue Date</th>
              <th>Expiry Date</th>
              <th>Status</th>
              <th>Confidentiality</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredRecords.length > 0 ? (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>
                    <strong>{record.employeeName || "Unnamed employee"}</strong>
                    <small>{record.employeeId || "No employee ID"}</small>
                  </td>

                  <td>{record.department || "Not recorded"}</td>

                  <td>
                    <strong>{record.documentName || "Unnamed document"}</strong>
                    <small>{record.documentType}</small>
                  </td>

                  <td>{record.reference || "—"}</td>
                  <td>{record.issueDate || "—"}</td>
                  <td>{record.expiryDate || "—"}</td>

                  <td>
                    <span
                      className={`hrs-status hrs-status-${record.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {record.status}
                    </span>
                  </td>

                  <td>{record.confidentiality}</td>

                  <td>
                    <button
                      type="button"
                      className="hrs-view-btn"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="9" className="hrs-empty">
                  {records.length === 0
                    ? "No staff document records have been added yet."
                    : "No staff records match your search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div
          className="hrs-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <div
            className="hrs-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrs-form-title"
          >
            <div className="hrs-modal-header">
              <div>
                <span className="hrs-eyebrow">STAFF DOCUMENTATION</span>
                <h2 id="hrs-form-title">
                  {editingId ? "Update Staff Record" : "Add Staff Record"}
                </h2>
              </div>

              <button
                type="button"
                className="hrs-close-btn"
                aria-label="Close staff record form"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="hrs-form-grid">
                <label>
                  Employee Name *
                  <input
                    name="employeeName"
                    value={form.employeeName}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    name="employeeId"
                    value={form.employeeId}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Department *
                  <select
                    name="department"
                    value={form.department}
                    onChange={handleChange}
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
                  Document Type *
                  <select
                    name="documentType"
                    value={form.documentType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select document type</option>
                    {documentTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Document Name *
                  <input
                    name="documentName"
                    value={form.documentName}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Document Reference
                  <input
                    name="reference"
                    value={form.reference}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Issue Date
                  <input
                    type="date"
                    name="issueDate"
                    value={form.issueDate}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Expiry Date
                  <input
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    onChange={handleChange}
                    min={form.issueDate || undefined}
                  />
                </label>

                <label>
                  Document Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Confidentiality
                  <select
                    name="confidentiality"
                    value={form.confidentiality}
                    onChange={handleChange}
                  >
                    {confidentialityLevels.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="hrs-full-width">
                  Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="4"
                  />
                </label>
              </div>

              <div className="hrs-form-actions">
                <button
                  type="button"
                  className="hrs-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hrs-primary-btn"
                  disabled={storageError}
                >
                  {editingId ? "Save Changes" : "Save Staff Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div
          className="hrs-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="hrs-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrs-detail-title"
          >
            <div className="hrs-modal-header">
              <div>
                <span className="hrs-eyebrow">DOCUMENT DETAILS</span>
                <h2 id="hrs-detail-title">{selectedRecord.documentName}</h2>
              </div>

              <button
                type="button"
                className="hrs-close-btn"
                aria-label="Close document details"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="hrs-detail-grid">
              <div>
                <span>Employee</span>
                <strong>{selectedRecord.employeeName}</strong>
              </div>

              <div>
                <span>Employee ID</span>
                <strong>{selectedRecord.employeeId}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>

              <div>
                <span>Document Type</span>
                <strong>{selectedRecord.documentType}</strong>
              </div>

              <div>
                <span>Reference</span>
                <strong>{selectedRecord.reference || "—"}</strong>
              </div>

              <div>
                <span>Issue Date</span>
                <strong>{selectedRecord.issueDate || "—"}</strong>
              </div>

              <div>
                <span>Expiry Date</span>
                <strong>{selectedRecord.expiryDate || "—"}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedRecord.status}</strong>
              </div>

              <div>
                <span>Confidentiality</span>
                <strong>{selectedRecord.confidentiality}</strong>
              </div>

              <div className="hrs-detail-full">
                <span>Notes</span>
                <p>{selectedRecord.notes || "No notes added."}</p>
              </div>
            </div>

            <div className="hrs-form-actions">
              <button
                type="button"
                className="hrs-danger-btn"
                onClick={() => deleteRecord(selectedRecord.id)}
                disabled={storageError}
              >
                Remove Record
              </button>

              <button
                type="button"
                className="hrs-primary-btn"
                onClick={() => openEditForm(selectedRecord)}
                disabled={storageError}
              >
                Edit Record
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default StaffRecords;
