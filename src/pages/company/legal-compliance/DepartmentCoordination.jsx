import { useEffect, useMemo, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./DepartmentCoordination.css";

const DEPARTMENT = "Legal & Compliance";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
];

const recordTypes = [
  "Legal Request",
  "Contract Review",
  "Compliance Information",
  "Policy Review",
  "Regulatory Matter",
  "Risk Information",
  "Data Protection Matter",
  "Licence or Permit",
  "Approval Request",
  "General Coordination",
];

const emptyForm = {
  title: "",
  recordType: "Legal Request",
  sharedWith: [],
  relatedReference: "",
  description: "",
  sharedDataText: "",
};

function readDepartmentRecords() {
  try {
    const result = readSharedRecords(DEPARTMENT);

    if (!Array.isArray(result)) {
      return { records: [], error: true };
    }

    return { records: result, error: false };
  } catch {
    return { records: [], error: true };
  }
}

function formatDate(value) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not recorded";

  return date.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getRecordDepartments(record) {
  return Array.isArray(record?.sharedWith)
    ? record.sharedWith.filter((department) => departments.includes(department))
    : [];
}

function getHistory(record) {
  return Array.isArray(record?.history) ? record.history : [];
}

function getRecordText(value) {
  return typeof value === "string" ? value : "";
}

export default function DepartmentCoordination() {
  const [initialData] = useState(readDepartmentRecords);

  const [records, setRecords] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterDepartment, setFilterDepartment] = useState("All");

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const refreshRecords = () => {
      const result = readDepartmentRecords();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setRecords(result.records);
      setStorageError(false);
    };

    let unsubscribe;

    try {
      unsubscribe = subscribeToSharedRecords(refreshRecords);
    } catch {
      Promise.resolve().then(() => {
        setStorageError(true);
      });
    }

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedRecord) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      if (showForm) {
        setShowForm(false);
        setForm(emptyForm);
      } else {
        setSelectedRecord(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRecord]);

  const incomingRecords = useMemo(
    () => records.filter((record) => record.fromDepartment !== DEPARTMENT),
    [records],
  );

  const outgoingRecords = useMemo(
    () => records.filter((record) => record.fromDepartment === DEPARTMENT),
    [records],
  );

  const filteredRecords = useMemo(() => {
    let source = records;

    if (activeTab === "incoming") source = incomingRecords;
    if (activeTab === "outgoing") source = outgoingRecords;

    const query = search.trim().toLowerCase();

    return source.filter((record) => {
      const sharedWith = getRecordDepartments(record);

      const searchableText = [
        record.reference,
        record.title,
        record.description,
        record.fromDepartment,
        record.relatedReference,
        ...sharedWith,
      ]
        .map(getRecordText)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(query);

      const matchesType =
        filterType === "All" || record.recordType === filterType;

      const matchesDepartment =
        filterDepartment === "All" ||
        record.fromDepartment === filterDepartment ||
        sharedWith.includes(filterDepartment);

      return matchesSearch && matchesType && matchesDepartment;
    });
  }, [
    records,
    incomingRecords,
    outgoingRecords,
    activeTab,
    search,
    filterType,
    filterDepartment,
  ]);

  function showFeedback(message, type = "success") {
    setFeedback(message);
    setFeedbackType(type);
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function toggleDepartment(department) {
    setForm((previous) => ({
      ...previous,
      sharedWith: previous.sharedWith.includes(department)
        ? previous.sharedWith.filter((item) => item !== department)
        : [...previous.sharedWith, department],
    }));
  }

  function openForm() {
    setForm(emptyForm);
    setFeedback("");
    setShowForm(true);
  }

  function closeForm() {
    if (submitting) return;

    setShowForm(false);
    setForm(emptyForm);
  }

  function submitRecord(event) {
    event.preventDefault();

    if (submitting) return;

    setFeedback("");

    if (storageError) {
      showFeedback(
        "Shared records are currently unavailable. Please try again when storage is accessible.",
        "error",
      );
      return;
    }

    const title = form.title.trim();
    const description = form.description.trim();
    const relatedReference = form.relatedReference.trim();

    if (!title || !description) {
      showFeedback(
        "Enter a record title and description before submitting.",
        "error",
      );
      return;
    }

    if (!recordTypes.includes(form.recordType)) {
      showFeedback("Select a valid record type.", "error");
      return;
    }

    const validRecipients = [
      ...new Set(
        form.sharedWith.filter((department) =>
          departments.includes(department),
        ),
      ),
    ];

    if (validRecipients.length === 0) {
      showFeedback("Select at least one receiving department.", "error");
      return;
    }

    if (title.length > 180 || description.length > 3000) {
      showFeedback(
        "The title or description exceeds the permitted length.",
        "error",
      );
      return;
    }

    if (relatedReference.length > 120) {
      showFeedback("The related reference is too long.", "error");
      return;
    }

    let sharedData = {};

    if (form.sharedDataText.trim()) {
      try {
        sharedData = JSON.parse(form.sharedDataText);

        if (
          sharedData === null ||
          Array.isArray(sharedData) ||
          typeof sharedData !== "object"
        ) {
          showFeedback(
            "Selected information must be a valid JSON object.",
            "error",
          );
          return;
        }
      } catch {
        showFeedback(
          "The selected information contains invalid JSON. Correct it before submitting.",
          "error",
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: validRecipients,
        recordType: form.recordType,
        title,
        description,
        relatedReference,
        sharedData,
      });

      const result = readDepartmentRecords();

      if (result.error) {
        throw new Error("Unable to verify the saved record.");
      }

      setRecords(result.records);
      setShowForm(false);
      setForm(emptyForm);

      showFeedback("The selected information has been shared successfully.");
    } catch {
      showFeedback(
        "The record could not be shared. Please check the shared records store and try again.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const incomingCount = incomingRecords.length;
  const outgoingCount = outgoingRecords.length;

  return (
    <div className="dc-page">
      <div className="dc-heading">
        <div>
          <span className="dc-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Department Coordination</h1>
          <p>
            Share selected legal information with authorised company departments
            and receive relevant shared records.
          </p>
        </div>

        <button
          type="button"
          className="dc-primary-btn"
          onClick={openForm}
          disabled={storageError}
        >
          + Share a Record
        </button>
      </div>

      <div className="dc-notice">
        <strong>Controlled information sharing</strong>
        <p>
          Only the information deliberately selected for sharing should be
          included. Sharing a record does not grant another department access to
          the full legal register, confidential case files, privileged
          communications or unrelated documents. Backend permissions and access
          controls are required to enforce confidentiality when the system is
          connected to live company data.
        </p>
      </div>

      {storageError && (
        <div className="dc-feedback error" role="alert">
          Shared records are currently unavailable. Existing information may not
          be up to date, and new records cannot be shared.
        </div>
      )}

      {feedback && (
        <div
          className={`dc-feedback ${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
        >
          {feedback}
          <button
            type="button"
            onClick={() => setFeedback("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="dc-stats">
        <div className="dc-stat">
          <span>Records Received</span>
          <strong>{incomingCount}</strong>
        </div>

        <div className="dc-stat">
          <span>Records Shared</span>
          <strong>{outgoingCount}</strong>
        </div>

        <div className="dc-stat">
          <span>Total Coordination Records</span>
          <strong>{records.length}</strong>
        </div>
      </div>

      <div className="dc-workflow">
        <h2>How Department Sharing Works</h2>

        <div className="dc-workflow-grid">
          <div>
            <span>01</span>
            <strong>Select Information</strong>
            <p>Choose the specific record and information to share.</p>
          </div>

          <div>
            <span>02</span>
            <strong>Select Recipient</strong>
            <p>Choose the department or departments that need it.</p>
          </div>

          <div>
            <span>03</span>
            <strong>Recipient Reviews</strong>
            <p>The receiving department sees the shared record.</p>
          </div>

          <div>
            <span>04</span>
            <strong>Coordinate</strong>
            <p>Departments use the shared information for their work.</p>
          </div>
        </div>
      </div>

      <div className="dc-toolbar">
        <div className="dc-tabs" role="group" aria-label="Record categories">
          <button
            type="button"
            className={activeTab === "all" ? "active" : ""}
            aria-pressed={activeTab === "all"}
            onClick={() => setActiveTab("all")}
          >
            All Records
          </button>

          <button
            type="button"
            className={activeTab === "incoming" ? "active" : ""}
            aria-pressed={activeTab === "incoming"}
            onClick={() => setActiveTab("incoming")}
          >
            Received ({incomingCount})
          </button>

          <button
            type="button"
            className={activeTab === "outgoing" ? "active" : ""}
            aria-pressed={activeTab === "outgoing"}
            onClick={() => setActiveTab("outgoing")}
          >
            Shared ({outgoingCount})
          </button>
        </div>

        <div className="dc-filters">
          <input
            type="search"
            aria-label="Search shared records"
            placeholder="Search shared records..."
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
            {[DEPARTMENT, ...departments].map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="dc-table-card">
        <div className="dc-table-heading">
          <div>
            <h2>Internal Shared Records</h2>
            <p>{filteredRecords.length} records found</p>
          </div>
        </div>

        <div className="dc-table-wrap">
          <table className="dc-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Title</th>
                <th scope="col">Record Type</th>
                <th scope="col">From Department</th>
                <th scope="col">Shared With</th>
                <th scope="col">Date Shared</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record, index) => (
                <tr key={record.id || record.reference || index}>
                  <td className="dc-reference">
                    {record.reference || record.id || "Not recorded"}
                  </td>

                  <td>
                    <strong>{record.title || "Untitled record"}</strong>
                  </td>

                  <td>{record.recordType || "Not specified"}</td>

                  <td>{record.fromDepartment || "Not recorded"}</td>

                  <td>
                    {getRecordDepartments(record).join(", ") || "Not specified"}
                  </td>

                  <td>{formatDate(record.createdAt)}</td>

                  <td>
                    <span className="dc-status">
                      {record.status || "Shared"}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="dc-view-btn"
                      onClick={() => setSelectedRecord(record)}
                      aria-label={`View shared record ${record.reference || record.id || ""}`}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="8" className="dc-empty">
                    No shared records match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="dc-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="dc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dc-form-title"
          >
            <div className="dc-modal-header">
              <div>
                <span className="dc-eyebrow">INTERNAL COMMUNICATION</span>
                <h2 id="dc-form-title">Share a Department Record</h2>
              </div>

              <button
                type="button"
                className="dc-close"
                onClick={closeForm}
                disabled={submitting}
                aria-label="Close sharing form"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitRecord}>
              <div className="dc-form-grid">
                <label className="dc-full">
                  Record Title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="Enter a clear record title"
                    maxLength="180"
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
                  Related Reference
                  <input
                    name="relatedReference"
                    value={form.relatedReference}
                    onChange={updateField}
                    placeholder="Optional reference number"
                    maxLength="120"
                  />
                </label>

                <label className="dc-full">
                  Description of Shared Information *
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    rows="4"
                    maxLength="3000"
                    placeholder="Explain exactly what information the receiving department needs."
                    required
                  />
                </label>

                <div className="dc-full">
                  <span className="dc-field-label">
                    Receiving Departments *
                  </span>

                  <p className="dc-help">
                    Select only departments that need this information.
                  </p>

                  <div className="dc-department-options">
                    {departments.map((department) => (
                      <label className="dc-department-option" key={department}>
                        <input
                          type="checkbox"
                          checked={form.sharedWith.includes(department)}
                          onChange={() => toggleDepartment(department)}
                        />
                        <span>{department}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <label className="dc-full">
                  Selected Information (Optional JSON)
                  <textarea
                    name="sharedDataText"
                    value={form.sharedDataText}
                    onChange={updateField}
                    rows="5"
                    placeholder={
                      'Example:\n{\n  "reference": "LEG-001",\n  "reviewRequired": true\n}'
                    }
                  />
                  <span className="dc-help">
                    Include only necessary information. Do not enter passwords,
                    personal identification numbers, sensitive personal data or
                    privileged legal communications here.
                  </span>
                </label>
              </div>

              {feedback && showForm && (
                <div
                  className={`dc-feedback ${feedbackType}`}
                  role={feedbackType === "error" ? "alert" : "status"}
                >
                  {feedback}
                </div>
              )}

              <div className="dc-form-actions">
                <button
                  type="button"
                  className="dc-secondary-btn"
                  onClick={closeForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="dc-primary-btn"
                  disabled={submitting || storageError}
                >
                  {submitting ? "Sharing..." : "Share Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div
          className="dc-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="dc-modal dc-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dc-detail-title"
          >
            <div className="dc-modal-header">
              <div>
                <span className="dc-eyebrow">
                  {selectedRecord.reference || selectedRecord.id}
                </span>
                <h2 id="dc-detail-title">
                  {selectedRecord.title || "Untitled record"}
                </h2>
              </div>

              <button
                type="button"
                className="dc-close"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close record details"
              >
                ×
              </button>
            </div>

            <div className="dc-detail-grid">
              <div>
                <span>Record Type</span>
                <strong>{selectedRecord.recordType || "Not specified"}</strong>
              </div>

              <div>
                <span>Sharing Department</span>
                <strong>
                  {selectedRecord.fromDepartment || "Not recorded"}
                </strong>
              </div>

              <div>
                <span>Receiving Departments</span>
                <strong>
                  {getRecordDepartments(selectedRecord).join(", ") ||
                    "Not specified"}
                </strong>
              </div>

              <div>
                <span>Date Shared</span>
                <strong>{formatDate(selectedRecord.createdAt)}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedRecord.status || "Shared"}</strong>
              </div>

              <div>
                <span>Related Reference</span>
                <strong>
                  {selectedRecord.relatedReference || "Not provided"}
                </strong>
              </div>

              <div className="dc-detail-full">
                <span>Description</span>
                <p>
                  {selectedRecord.description || "No description provided."}
                </p>
              </div>

              <div className="dc-detail-full">
                <span>Selected Shared Information</span>
                <pre>
                  {JSON.stringify(selectedRecord.sharedData || {}, null, 2)}
                </pre>
              </div>
            </div>

            <div className="dc-history">
              <h3>Sharing History</h3>

              {getHistory(selectedRecord).length > 0 ? (
                [...getHistory(selectedRecord)]
                  .reverse()
                  .map((entry, index) => (
                    <div className="dc-history-item" key={entry.id || index}>
                      <strong>{entry.action || "Record updated"}</strong>
                      <span>
                        {entry.department || "Department"} ·{" "}
                        {formatDate(entry.date)}
                      </span>
                    </div>
                  ))
              ) : (
                <p>No additional history recorded.</p>
              )}
            </div>

            <div className="dc-detail-actions">
              <button
                type="button"
                className="dc-primary-btn"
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
