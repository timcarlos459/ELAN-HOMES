import { useEffect, useMemo, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./DepartmentCoordination.css";

const DEPARTMENT = "Human Resources";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Legal & Compliance",
];

const recordTypes = [
  "Employee Onboarding",
  "Employee Exit",
  "Training & Development",
  "Attendance & Leave",
  "Staff Welfare",
  "Recruitment Coordination",
  "Department Staffing",
  "Other",
];

const emptyForm = {
  recipient: "",
  recordType: "Employee Onboarding",
  title: "",
  relatedReference: "",
  description: "",
  sharedData: "",
};

const normaliseStatus = (value) =>
  String(value || "Shared")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

const formatStatus = (value) =>
  normaliseStatus(value).replace(/\b\w/g, (letter) => letter.toUpperCase());

const safeText = (value, fallback = "—") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

const isValidObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const safeReadRecords = () => {
  try {
    const result = readSharedRecords(DEPARTMENT);

    if (!Array.isArray(result)) {
      return { records: [], error: true };
    }

    return {
      records: result.filter(isValidObject),
      error: false,
    };
  } catch {
    return { records: [], error: true };
  }
};

const getDateLabel = (value, includeTime = false) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return includeTime ? date.toLocaleString() : date.toLocaleDateString();
};

const getSharedWith = (record) =>
  Array.isArray(record.sharedWith)
    ? record.sharedWith.filter((department) => typeof department === "string")
    : [];

const getHistory = (record) =>
  Array.isArray(record.history) ? record.history.filter(isValidObject) : [];

function DepartmentCoordination() {
  const [records, setRecords] = useState([]);
  const [storageError, setStorageError] = useState(false);

  const [direction, setDirection] = useState("All");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const result = safeReadRecords();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setRecords(result.records);
      setStorageError(false);

      setSelectedRecord((previous) => {
        if (!previous) return null;

        const updated = result.records.find(
          (record) => record.id && record.id === previous.id,
        );

        return updated || previous;
      });
    };

    refresh();

    let unsubscribe;

    try {
      unsubscribe = subscribeToSharedRecords(refresh);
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
  }, [showForm, selectedRecord]);

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const sharedWith = getSharedWith(record);
      const outgoing = record.fromDepartment === DEPARTMENT;
      const incoming = sharedWith.includes(DEPARTMENT);

      const matchesDirection =
        direction === "All" ||
        (direction === "Outgoing" && outgoing) ||
        (direction === "Incoming" && incoming);

      const searchFields = [
        record.title,
        record.reference,
        record.description,
        record.relatedReference,
        record.recordType,
        record.fromDepartment,
        ...sharedWith,
      ];

      const matchesSearch =
        !query ||
        searchFields.some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(query),
        );

      const matchesStatus =
        statusFilter === "All" ||
        normaliseStatus(record.status) === normaliseStatus(statusFilter);

      return (
        (outgoing || incoming) &&
        matchesDirection &&
        matchesSearch &&
        matchesStatus
      );
    });
  }, [records, direction, search, statusFilter]);

  const outgoingCount = records.filter(
    (record) => record.fromDepartment === DEPARTMENT,
  ).length;

  const incomingCount = records.filter((record) =>
    getSharedWith(record).includes(DEPARTMENT),
  ).length;

  function showFeedback(message, type = "success") {
    setNotice(message);
    setNoticeType(type);
  }

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function closeForm() {
    setShowForm(false);
    setForm(emptyForm);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    if (storageError) {
      showFeedback(
        "Shared records could not be read. Please contact IT before sharing information.",
        "error",
      );
      return;
    }

    if (!departments.includes(form.recipient)) {
      showFeedback("Select a valid receiving department.", "error");
      return;
    }

    if (!recordTypes.includes(form.recordType)) {
      showFeedback("Select a valid record type.", "error");
      return;
    }

    if (!form.title.trim() || !form.description.trim()) {
      showFeedback(
        "Complete the record title and information to share.",
        "error",
      );
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        showFeedback("The selected information must be valid JSON.", "error");
        return;
      }

      if (!isValidObject(sharedData)) {
        showFeedback("Selected information must be a JSON object.", "error");
        return;
      }
    }

    setSubmitting(true);

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: [form.recipient],
        recordType: form.recordType,
        title: form.title.trim(),
        description: form.description.trim(),
        relatedReference: form.relatedReference.trim(),
        sharedData,
      });

      const latest = safeReadRecords();

      if (latest.error) {
        showFeedback(
          "The record was submitted, but the updated record list could not be refreshed.",
          "error",
        );
      } else {
        setRecords(latest.records);
        setStorageError(false);
        showFeedback("The selected information has been shared.");
      }

      closeForm();
    } catch (error) {
      showFeedback(error?.message || "Unable to share this record.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  const getDirection = (record) =>
    record.fromDepartment === DEPARTMENT ? "Outgoing" : "Incoming";

  const closeSelectedRecord = () => {
    setSelectedRecord(null);
  };

  return (
    <section className="hrc-coordination">
      <div className="hrc-header">
        <div>
          <span className="hrc-eyebrow">HUMAN RESOURCES</span>

          <h1>Department Coordination</h1>

          <p>
            Coordinate authorised staff-related information with other
            departments.
          </p>
        </div>

        <button
          type="button"
          className="hrc-primary-btn"
          onClick={() => {
            setNotice("");
            setShowForm(true);
          }}
          disabled={storageError}
        >
          + Share Information
        </button>
      </div>

      <div className="hrc-notice">
        <strong>Controlled information sharing</strong>

        <p>
          Only information deliberately shared with Human Resources or selected
          by HR for sharing appears here. Do not include passwords,
          identity-document images, private employee files or unnecessary
          personal information in shared records.
        </p>

        <small>
          This workspace uses the existing frontend shared-records store. Secure
          backend permissions and access auditing will be added later.
        </small>
      </div>

      {storageError && (
        <div className="hrc-feedback error" role="alert">
          Shared records could not be loaded. Contact IT if this problem
          continues.
        </div>
      )}

      {notice && (
        <div
          className={`hrc-feedback ${noticeType}`}
          role={noticeType === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {notice}
        </div>
      )}

      <div className="hrc-stats">
        <div className="hrc-stat">
          <span>Total Shared Records</span>
          <strong>{records.length}</strong>
        </div>

        <div className="hrc-stat">
          <span>Outgoing Records</span>
          <strong>{outgoingCount}</strong>
        </div>

        <div className="hrc-stat">
          <span>Incoming Records</span>
          <strong>{incomingCount}</strong>
        </div>

        <div className="hrc-stat">
          <span>Departments Available</span>
          <strong>{departments.length}</strong>
        </div>
      </div>

      <div className="hrc-toolbar">
        <input
          type="search"
          aria-label="Search shared records"
          placeholder="Search title, reference or description..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter record direction"
          value={direction}
          onChange={(event) => setDirection(event.target.value)}
        >
          <option value="All">All Records</option>
          <option value="Incoming">Incoming</option>
          <option value="Outgoing">Outgoing</option>
        </select>

        <select
          aria-label="Filter record status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Shared">Shared</option>
          <option value="Acknowledged">Acknowledged</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <div className="hrc-table-wrap">
        <table className="hrc-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Record Title</th>
              <th>Record Type</th>
              <th>Direction</th>
              <th>Department</th>
              <th>Date Shared</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {visibleRecords.length > 0 ? (
              visibleRecords.map((record, index) => {
                const outgoing = record.fromDepartment === DEPARTMENT;

                const sharedWith = getSharedWith(record);
                const status = normaliseStatus(record.status);

                return (
                  <tr
                    key={
                      record.id || record.reference || `shared-record-${index}`
                    }
                  >
                    <td>{safeText(record.reference)}</td>

                    <td>
                      <strong>{safeText(record.title)}</strong>
                      <small>
                        {safeText(
                          record.relatedReference,
                          "No related reference",
                        )}
                      </small>
                    </td>

                    <td>{safeText(record.recordType)}</td>

                    <td>
                      <span
                        className={`hrc-direction ${
                          outgoing ? "hrc-outgoing" : "hrc-incoming"
                        }`}
                      >
                        {getDirection(record)}
                      </span>
                    </td>

                    <td>
                      {outgoing
                        ? sharedWith.join(", ") || "—"
                        : safeText(record.fromDepartment)}
                    </td>

                    <td>{getDateLabel(record.createdAt)}</td>

                    <td>
                      <span
                        className={`hrc-record-status ${status.replace(
                          /\s+/g,
                          "-",
                        )}`}
                      >
                        {formatStatus(record.status)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="hrc-view-btn"
                        onClick={() => setSelectedRecord(record)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="8" className="hrc-empty">
                  No shared records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div
          className="hrc-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <div
            className="hrc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrc-form-title"
          >
            <div className="hrc-modal-head">
              <div>
                <span className="hrc-eyebrow">INTERNAL COMMUNICATION</span>

                <h2 id="hrc-form-title">Share Selected Information</h2>
              </div>

              <button
                type="button"
                className="hrc-close"
                onClick={closeForm}
                aria-label="Close sharing form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="hrc-form-grid">
                <label>
                  Receiving Department *
                  <select
                    value={form.recipient}
                    onChange={(event) =>
                      updateForm("recipient", event.target.value)
                    }
                    required
                    disabled={submitting}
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
                  Record Type
                  <select
                    value={form.recordType}
                    onChange={(event) =>
                      updateForm("recordType", event.target.value)
                    }
                    disabled={submitting}
                  >
                    {recordTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="hrc-full">
                  Record Title *
                  <input
                    value={form.title}
                    onChange={(event) =>
                      updateForm("title", event.target.value)
                    }
                    placeholder="e.g. New employee onboarding coordination"
                    maxLength={150}
                    required
                    disabled={submitting}
                  />
                </label>

                <label className="hrc-full">
                  Related Reference
                  <input
                    value={form.relatedReference}
                    onChange={(event) =>
                      updateForm("relatedReference", event.target.value)
                    }
                    placeholder="Optional employee or internal reference"
                    maxLength={100}
                    disabled={submitting}
                  />
                </label>

                <label className="hrc-full">
                  Information to Share *
                  <textarea
                    rows="4"
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Describe only the information the receiving department needs."
                    maxLength={3000}
                    required
                    disabled={submitting}
                  />
                </label>

                <label className="hrc-full">
                  Selected Data (Optional JSON)
                  <textarea
                    rows="5"
                    value={form.sharedData}
                    onChange={(event) =>
                      updateForm("sharedData", event.target.value)
                    }
                    placeholder='{"employeeId":"ELAN-001","actionRequired":"Prepare onboarding"}'
                    disabled={submitting}
                  />
                  <small>
                    Include only necessary fields. Do not paste confidential
                    documents or sensitive personal information.
                  </small>
                </label>
              </div>

              <div className="hrc-actions">
                <button
                  type="button"
                  className="hrc-secondary-btn"
                  onClick={closeForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hrc-primary-btn"
                  disabled={submitting}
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
          className="hrc-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeSelectedRecord();
            }
          }}
        >
          <div
            className="hrc-modal hrc-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrc-detail-title"
          >
            <div className="hrc-modal-head">
              <div>
                <span className="hrc-eyebrow">SHARED RECORD</span>

                <h2 id="hrc-detail-title">{safeText(selectedRecord.title)}</h2>

                <small>{safeText(selectedRecord.reference)}</small>
              </div>

              <button
                type="button"
                className="hrc-close"
                onClick={closeSelectedRecord}
                aria-label="Close shared record details"
              >
                ×
              </button>
            </div>

            <div className="hrc-detail-grid">
              <div>
                <span>Sending Department</span>
                <strong>{safeText(selectedRecord.fromDepartment)}</strong>
              </div>

              <div>
                <span>Receiving Department(s)</span>
                <strong>
                  {getSharedWith(selectedRecord).join(", ") || "—"}
                </strong>
              </div>

              <div>
                <span>Record Type</span>
                <strong>{safeText(selectedRecord.recordType)}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{formatStatus(selectedRecord.status)}</strong>
              </div>

              <div className="hrc-full">
                <span>Description</span>
                <p>
                  {safeText(
                    selectedRecord.description,
                    "No description provided.",
                  )}
                </p>
              </div>

              <div>
                <span>Related Reference</span>
                <strong>{safeText(selectedRecord.relatedReference)}</strong>
              </div>

              <div>
                <span>Date Shared</span>
                <strong>{getDateLabel(selectedRecord.createdAt, true)}</strong>
              </div>
            </div>

            {isValidObject(selectedRecord.sharedData) &&
              Object.keys(selectedRecord.sharedData).length > 0 && (
                <div className="hrc-shared-data">
                  <h3>Selected Shared Data</h3>

                  <pre>
                    {JSON.stringify(selectedRecord.sharedData, null, 2)}
                  </pre>
                </div>
              )}

            <div className="hrc-history">
              <h3>Record History</h3>

              {getHistory(selectedRecord).length > 0 ? (
                getHistory(selectedRecord).map((entry, index) => (
                  <div key={`${entry.date || "history"}-${index}`}>
                    <strong>{safeText(entry.action, "Record updated")}</strong>

                    <small>
                      {safeText(entry.department)} ·{" "}
                      {getDateLabel(entry.date, true)}
                    </small>
                  </div>
                ))
              ) : (
                <p>No additional history recorded.</p>
              )}
            </div>

            <div className="hrc-actions">
              <button
                type="button"
                className="hrc-secondary-btn"
                onClick={closeSelectedRecord}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default DepartmentCoordination;
