import { useEffect, useState } from "react";
import "./DepartmentCoordination.css";

import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

const DEPARTMENT_NAME = "Marketing";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const RECORD_TYPES = [
  "Marketing Campaign",
  "Advertising Material",
  "Approved Property Information",
  "Promotion Request",
  "Content Approval",
  "Marketing Enquiry",
  "Department Request",
  "General Coordination",
];

const emptyForm = {
  recipient: "",
  recordType: "Marketing Campaign",
  title: "",
  relatedReference: "",
  description: "",
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

function safeReadRecords() {
  try {
    const result = readSharedRecords(DEPARTMENT_NAME);

    if (!Array.isArray(result)) {
      return { records: [], error: true };
    }

    const validRecords = result.filter(
      (record) =>
        record &&
        typeof record === "object" &&
        record.id != null &&
        typeof record.fromDepartment === "string" &&
        Array.isArray(record.sharedWith),
    );

    return {
      records: validRecords,
      error: false,
    };
  } catch {
    return {
      records: [],
      error: true,
    };
  }
}

export default function DepartmentCoordination() {
  const [initialData] = useState(() => safeReadRecords());

  const [records, setRecords] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [formData, setFormData] = useState(emptyForm);
  const [filter, setFilter] = useState("all");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const refreshRecords = () => {
      const result = safeReadRecords();

      setRecords(result.records);
      setStorageError(result.error);
    };

    let unsubscribe;

    try {
      unsubscribe = subscribeToSharedRecords(refreshRecords);
    } catch {
      Promise.resolve().then(() => setStorageError(true));
    }

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  const outgoingRecords = records.filter(
    (record) => record.fromDepartment === DEPARTMENT_NAME,
  );

  const incomingRecords = records.filter(
    (record) =>
      record.fromDepartment !== DEPARTMENT_NAME &&
      record.sharedWith.includes(DEPARTMENT_NAME),
  );

  const visibleRecords =
    filter === "incoming"
      ? incomingRecords
      : filter === "outgoing"
        ? outgoingRecords
        : records;

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFeedback(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (storageError) {
      setFeedback({
        type: "error",
        message:
          "Shared records could not be read. Please resolve the storage issue before sharing information.",
      });
      return;
    }

    const recipient = formData.recipient;
    const recordType = formData.recordType;
    const title = formData.title.trim();
    const relatedReference = formData.relatedReference.trim();
    const description = formData.description.trim();

    if (!DEPARTMENTS.includes(recipient)) {
      setFeedback({
        type: "error",
        message: "Please select a valid receiving department.",
      });
      return;
    }

    if (!RECORD_TYPES.includes(recordType)) {
      setFeedback({
        type: "error",
        message: "Please select a valid record type.",
      });
      return;
    }

    if (!title || !description) {
      setFeedback({
        type: "error",
        message: "Please complete the record title and description.",
      });
      return;
    }

    if (title.length > 150) {
      setFeedback({
        type: "error",
        message: "The record title must not exceed 150 characters.",
      });
      return;
    }

    if (relatedReference.length > 120) {
      setFeedback({
        type: "error",
        message: "The related reference must not exceed 120 characters.",
      });
      return;
    }

    if (description.length > 3000) {
      setFeedback({
        type: "error",
        message: "The description must not exceed 3,000 characters.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT_NAME,
        sharedWith: [recipient],
        recordType,
        title,
        description,
        relatedReference,
        sharedData: {
          originatingDepartment: DEPARTMENT_NAME,
          intendedRecipient: recipient,
        },
      });

      const result = safeReadRecords();

      if (result.error) {
        setStorageError(true);
        setFeedback({
          type: "error",
          message:
            "The communication was submitted, but the updated records could not be reloaded. Please refresh before making another submission.",
        });
        return;
      }

      setRecords(result.records);
      setFormData(emptyForm);

      setFeedback({
        type: "success",
        message: `Information shared with ${recipient} successfully.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error?.message ||
          "The information could not be shared. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mcoord-workspace">
      <div className="mcoord-heading">
        <div>
          <span className="mcoord-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Department Coordination</h1>
          <p>
            Exchange approved marketing information and coordinate work with
            other ÉLAN HOMES departments.
          </p>
        </div>
      </div>

      <div className="mcoord-notice">
        <strong>Controlled internal information sharing</strong>
        <p>
          Marketing can access records deliberately shared with this department
          or created by Marketing for another department. Sharing a record does
          not grant access to the receiving department's private records. Only
          include information authorised for the selected recipient.
        </p>
      </div>

      {storageError && (
        <div className="mcoord-feedback mcoord-error" role="alert">
          Shared records could not be read from browser storage. Existing
          information has been protected from being overwritten.
        </div>
      )}

      {feedback && (
        <div
          className={`mcoord-feedback mcoord-${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </div>
      )}

      <div className="mcoord-stats">
        <article>
          <span>All Shared Records</span>
          <strong>{records.length}</strong>
        </article>

        <article>
          <span>Received by Marketing</span>
          <strong>{incomingRecords.length}</strong>
        </article>

        <article>
          <span>Shared by Marketing</span>
          <strong>{outgoingRecords.length}</strong>
        </article>
      </div>

      <form className="mcoord-form" onSubmit={handleSubmit}>
        <div className="mcoord-section-heading">
          <span>NEW DEPARTMENT COMMUNICATION</span>
          <h2>Share Information</h2>
        </div>

        <div className="mcoord-form-grid">
          <label>
            Receiving Department *
            <select
              value={formData.recipient}
              onChange={(event) => updateField("recipient", event.target.value)}
              required
              disabled={submitting || storageError}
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
              value={formData.recordType}
              onChange={(event) =>
                updateField("recordType", event.target.value)
              }
              disabled={submitting || storageError}
            >
              {RECORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>

          <label className="mcoord-full-width">
            Record Title *
            <input
              type="text"
              value={formData.title}
              onChange={(event) => updateField("title", event.target.value)}
              placeholder="Enter a clear communication title"
              maxLength={150}
              required
              disabled={submitting || storageError}
            />
          </label>

          <label className="mcoord-full-width">
            Related Reference
            <input
              type="text"
              value={formData.relatedReference}
              onChange={(event) =>
                updateField("relatedReference", event.target.value)
              }
              placeholder="Campaign ID, property reference or request number"
              maxLength={120}
              disabled={submitting || storageError}
            />
          </label>

          <label className="mcoord-full-width">
            Information to Share *
            <textarea
              rows={5}
              value={formData.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Describe the information or action required. Include only information authorised for sharing."
              maxLength={3000}
              required
              disabled={submitting || storageError}
            />
          </label>
        </div>

        <div className="mcoord-form-actions">
          <button type="submit" disabled={submitting || storageError}>
            {submitting ? "SHARING..." : "SHARE WITH DEPARTMENT"}
          </button>
        </div>
      </form>

      <section className="mcoord-records-section">
        <div className="mcoord-section-heading">
          <span>INTERNAL RECORDS</span>
          <h2>Department Communications</h2>
        </div>

        <div className="mcoord-filters" aria-label="Filter communications">
          <button
            type="button"
            className={filter === "all" ? "active" : ""}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All Records
          </button>

          <button
            type="button"
            className={filter === "incoming" ? "active" : ""}
            aria-pressed={filter === "incoming"}
            onClick={() => setFilter("incoming")}
          >
            Received
          </button>

          <button
            type="button"
            className={filter === "outgoing" ? "active" : ""}
            aria-pressed={filter === "outgoing"}
            onClick={() => setFilter("outgoing")}
          >
            Shared by Marketing
          </button>
        </div>

        {visibleRecords.length === 0 ? (
          <div className="mcoord-empty">
            No department communications found in this section.
          </div>
        ) : (
          <div className="mcoord-record-list">
            {visibleRecords.map((record) => {
              const isIncoming = record.fromDepartment !== DEPARTMENT_NAME;

              return (
                <article className="mcoord-record-card" key={record.id}>
                  <div className="mcoord-record-top">
                    <div>
                      <span className="mcoord-record-type">
                        {record.recordType || "Department Communication"}
                      </span>

                      <h3>{record.title || "Untitled communication"}</h3>
                    </div>

                    <span
                      className={`mcoord-direction ${
                        isIncoming ? "incoming" : "outgoing"
                      }`}
                    >
                      {isIncoming ? "RECEIVED" : "SENT"}
                    </span>
                  </div>

                  <div className="mcoord-record-details">
                    <div>
                      <span>From Department</span>
                      <strong>{record.fromDepartment}</strong>
                    </div>

                    <div>
                      <span>Shared With</span>
                      <strong>
                        {record.sharedWith.length > 0
                          ? record.sharedWith.join(", ")
                          : "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <span>Reference</span>
                      <strong>
                        {record.relatedReference ||
                          record.reference ||
                          "Not provided"}
                      </strong>
                    </div>

                    <div>
                      <span>Date Shared</span>
                      <strong>{formatDate(record.createdAt)}</strong>
                    </div>
                  </div>

                  <p className="mcoord-description">
                    {record.description || "No description provided."}
                  </p>

                  <div className="mcoord-record-footer">
                    <span>Record status: {record.status || "Shared"}</span>

                    <span>{record.reference || "Internal record"}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="mcoord-demo-note">
        This workspace currently uses shared browser storage. Enforced
        department permissions, secure file sharing and cross-device
        communication will be implemented with the company backend.
      </p>
    </div>
  );
}
