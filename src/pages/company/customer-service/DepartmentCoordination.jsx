import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./DepartmentCoordination.css";

const DEPARTMENT = "Customer Service";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const RECORD_TYPES = [
  "Customer Complaint",
  "Customer Inquiry",
  "Customer Support Case",
  "Escalation",
  "Customer Follow-up",
  "Service Issue",
  "Resolution Update",
  "Department Request",
  "Other",
];

const EMPTY_FORM = {
  recipient: "",
  recordType: "Customer Support Case",
  title: "",
  description: "",
  relatedReference: "",
  sharedData: "",
};

const safeReadRecords = () => {
  try {
    const result = readSharedRecords(DEPARTMENT);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to load department shared records:", error);
    return [];
  }
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getSharedWith = (record) =>
  Array.isArray(record.sharedWith) ? record.sharedWith : [];

const getSharedData = (record) => {
  const data = record.sharedData;

  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
};

function DepartmentCoordination() {
  const [records, setRecords] = useState(() => safeReadRecords());
  const [view, setView] = useState("incoming");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const refreshRecords = useCallback(() => {
    setRecords(safeReadRecords());
  }, []);

  useEffect(() => {
    return subscribeToSharedRecords(refreshRecords);
  }, [refreshRecords]);

  useEffect(() => {
    if (!selectedRecord) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedRecord(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRecord]);

  const incoming = useMemo(
    () =>
      records.filter(
        (record) =>
          getSharedWith(record).includes(DEPARTMENT) &&
          record.fromDepartment !== DEPARTMENT,
      ),
    [records],
  );

  const outgoing = useMemo(
    () => records.filter((record) => record.fromDepartment === DEPARTMENT),
    [records],
  );

  const visibleRecords = useMemo(() => {
    if (view === "incoming") return incoming;
    if (view === "outgoing") return outgoing;

    return [...incoming, ...outgoing];
  }, [view, incoming, outgoing]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return visibleRecords.filter((record) => {
      const searchValues = [
        record.reference,
        record.id,
        record.title,
        record.description,
        record.recordType,
        record.fromDepartment,
        record.relatedReference,
        ...getSharedWith(record),
      ];

      return searchValues
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [visibleRecords, search]);

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setMessage("");
    setMessageType("success");

    const title = form.title.trim();
    const description = form.description.trim();
    const relatedReference = form.relatedReference.trim();

    if (!form.recipient || !DEPARTMENTS.includes(form.recipient)) {
      setMessageType("error");
      setMessage("Please select a valid recipient department.");
      return;
    }

    if (!title || !description) {
      setMessageType("error");
      setMessage("Please complete the record title and description.");
      return;
    }

    if (title.length > 150 || description.length > 3000) {
      setMessageType("error");
      setMessage("The title or description exceeds the permitted length.");
      return;
    }

    if (!RECORD_TYPES.includes(form.recordType)) {
      setMessageType("error");
      setMessage("Please select a valid record type.");
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        setMessageType("error");
        setMessage("The additional shared information must be valid JSON.");
        return;
      }

      if (
        !sharedData ||
        typeof sharedData !== "object" ||
        Array.isArray(sharedData)
      ) {
        setMessageType("error");
        setMessage("Additional shared information must be a JSON object.");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const createdRecord = createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: [form.recipient],
        recordType: form.recordType,
        title,
        description,
        relatedReference,
        sharedData,
      });

      if (createdRecord === false || createdRecord === null) {
        throw new Error("The record could not be created.");
      }

      setRecords(safeReadRecords());
      setForm(EMPTY_FORM);
      setShowForm(false);
      setMessageType("success");
      setMessage("Record shared successfully.");
    } catch (error) {
      console.error("Unable to share department record:", error);
      setMessageType("error");
      setMessage(
        error.message || "Unable to share this record. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openRecord = (record) => {
    setSelectedRecord(record);
  };

  return (
    <div className="dc-workspace">
      <div className="dc-heading">
        <div>
          <span className="dc-eyebrow">CUSTOMER SERVICE</span>
          <h2>Internal Communication & Shared Records</h2>
          <p>
            Share selected customer service information and requests with
            authorised departments.
          </p>
        </div>

        <button
          type="button"
          className="dc-primary-button"
          onClick={() => {
            setMessage("");
            setShowForm((current) => !current);
          }}
          aria-expanded={showForm}
        >
          {showForm ? "Close Form" : "+ Share a Record"}
        </button>
      </div>

      <div className="dc-stats">
        <div className="dc-stat-card">
          <span>Incoming Records</span>
          <strong>{incoming.length}</strong>
        </div>

        <div className="dc-stat-card">
          <span>Shared by Customer Service</span>
          <strong>{outgoing.length}</strong>
        </div>

        <div className="dc-stat-card">
          <span>All Accessible Records</span>
          <strong>{incoming.length + outgoing.length}</strong>
        </div>
      </div>

      {message && (
        <div
          className={`dc-message ${
            messageType === "error" ? "dc-message-error" : "dc-message-success"
          }`}
          role="status"
        >
          {message}
        </div>
      )}

      {showForm && (
        <form className="dc-form" onSubmit={handleSubmit}>
          <div className="dc-form-heading">
            <h3>Share Department Information</h3>
            <p>
              Only the information entered below will be shared with the
              selected department.
            </p>
          </div>

          <div className="dc-form-grid">
            <label>
              Recipient Department *
              <select
                value={form.recipient}
                onChange={(event) =>
                  updateForm("recipient", event.target.value)
                }
                required
              >
                <option value="">Select department</option>

                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Record Type *
              <select
                value={form.recordType}
                onChange={(event) =>
                  updateForm("recordType", event.target.value)
                }
                required
              >
                {RECORD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="dc-full-width">
              Record Title *
              <input
                type="text"
                maxLength={150}
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                placeholder="Enter a clear record title"
                required
              />
            </label>

            <label className="dc-full-width">
              Description *
              <textarea
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                placeholder="Explain the information or action required"
                rows="4"
                maxLength={3000}
                required
              />
            </label>

            <label className="dc-full-width">
              Related Reference (Optional)
              <input
                type="text"
                maxLength={100}
                value={form.relatedReference}
                onChange={(event) =>
                  updateForm("relatedReference", event.target.value)
                }
                placeholder="Customer, case or enquiry reference"
              />
            </label>

            <label className="dc-full-width">
              Additional Shared Information (Optional JSON)
              <textarea
                value={form.sharedData}
                onChange={(event) =>
                  updateForm("sharedData", event.target.value)
                }
                placeholder='{"status":"Pending","priority":"High"}'
                rows="3"
              />
              <small>
                Include only information necessary for the receiving department.
              </small>
            </label>
          </div>

          <div className="dc-form-actions">
            <button
              type="submit"
              className="dc-primary-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Sharing..." : "Share Record"}
            </button>

            <button
              type="button"
              className="dc-secondary-button"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="dc-records-panel">
        <div className="dc-records-toolbar">
          <div className="dc-tabs" aria-label="Shared record views">
            {[
              ["incoming", "Incoming"],
              ["outgoing", "Outgoing"],
              ["all", "All Records"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={view === id ? "active" : ""}
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search shared records..."
            aria-label="Search shared records"
          />
        </div>

        <div className="dc-table-wrap">
          <table className="dc-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Type</th>
                <th>From</th>
                <th>Shared With</th>
                <th>Date</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>{record.reference || record.id || "—"}</td>
                  <td>{record.title || "Untitled record"}</td>
                  <td>{record.recordType || "Not specified"}</td>
                  <td>{record.fromDepartment || "Not specified"}</td>
                  <td>{getSharedWith(record).join(", ") || "—"}</td>
                  <td>{formatDate(record.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="dc-view-button"
                      onClick={() => openRecord(record)}
                      aria-label={`View ${record.title || "shared record"}`}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="7" className="dc-empty">
                    No shared records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRecord && (
        <div
          className="dc-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="dc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dc-modal-title"
          >
            <div className="dc-modal-header">
              <div>
                <span className="dc-eyebrow">SHARED RECORD DETAILS</span>

                <h3 id="dc-modal-title">
                  {selectedRecord.title || "Shared Record"}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="dc-detail-grid">
              <div>
                <span>Reference</span>
                <strong>
                  {selectedRecord.reference || selectedRecord.id || "—"}
                </strong>
              </div>

              <div>
                <span>Record Type</span>
                <strong>{selectedRecord.recordType || "—"}</strong>
              </div>

              <div>
                <span>From Department</span>
                <strong>{selectedRecord.fromDepartment || "—"}</strong>
              </div>

              <div>
                <span>Shared With</span>
                <strong>
                  {getSharedWith(selectedRecord).join(", ") || "—"}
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
            </div>

            <div className="dc-description">
              <span>Description</span>
              <p>{selectedRecord.description || "No description provided."}</p>
            </div>

            {selectedRecord.relatedReference && (
              <div className="dc-description">
                <span>Related Reference</span>
                <p>{selectedRecord.relatedReference}</p>
              </div>
            )}

            {Object.keys(getSharedData(selectedRecord)).length > 0 && (
              <div className="dc-description">
                <span>Additional Shared Information</span>
                <pre>
                  {JSON.stringify(getSharedData(selectedRecord), null, 2)}
                </pre>
              </div>
            )}

            {Array.isArray(selectedRecord.history) &&
              selectedRecord.history.length > 0 && (
                <div className="dc-description">
                  <span>Sharing History</span>

                  {selectedRecord.history.map((item, index) => (
                    <p key={`${selectedRecord.id}-history-${index}`}>
                      {item.action || "Record update"} —{" "}
                      {item.department || "Department not specified"} —{" "}
                      {formatDate(item.date)}
                    </p>
                  ))}
                </div>
              )}
          </div>
        </div>
      )}

      <div className="dc-notice">
        <strong>Information sharing reminder</strong>
        <p>
          Share only the customer information necessary for the recipient
          department to perform its assigned task. This workspace currently uses
          the frontend shared-record store; secure backend access controls will
          be required before production use.
        </p>
      </div>
    </div>
  );
}

export default DepartmentCoordination;
