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

export default function DepartmentCoordination() {
  const [records, setRecords] = useState(() =>
    readSharedRecords(DEPARTMENT_NAME),
  );

  const [formData, setFormData] = useState({
    recipient: "",
    recordType: "Marketing Campaign",
    title: "",
    relatedReference: "",
    description: "",
  });

  const [filter, setFilter] = useState("all");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT_NAME));
    };

    const unsubscribe = subscribeToSharedRecords(refreshRecords);

    return unsubscribe;
  }, []);

  const outgoingRecords = records.filter(
    (record) => record.fromDepartment === DEPARTMENT_NAME,
  );

  const incomingRecords = records.filter(
    (record) =>
      record.fromDepartment !== DEPARTMENT_NAME &&
      Array.isArray(record.sharedWith) &&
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
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!formData.recipient) {
      alert("Please select a receiving department.");
      return;
    }

    if (!formData.title.trim() || !formData.description.trim()) {
      alert("Please complete the record title and description.");
      return;
    }

    setSubmitting(true);

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT_NAME,
        sharedWith: [formData.recipient],
        recordType: formData.recordType,
        title: formData.title.trim(),
        description: formData.description.trim(),
        relatedReference: formData.relatedReference.trim(),
        sharedData: {
          originatingDepartment: DEPARTMENT_NAME,
          intendedRecipient: formData.recipient,
        },
      });

      setFormData({
        recipient: "",
        recordType: "Marketing Campaign",
        title: "",
        relatedReference: "",
        description: "",
      });

      setRecords(readSharedRecords(DEPARTMENT_NAME));

      alert("Information shared successfully.");
    } catch (error) {
      alert(
        error.message ||
          "The information could not be shared. Please try again.",
      );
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
          Marketing can only access records deliberately shared with this
          department or created by Marketing for another department. Sharing a
          record does not grant access to the receiving department's private
          records.
        </p>
      </div>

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
              required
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
            />
          </label>

          <label className="mcoord-full-width">
            Information to Share *
            <textarea
              rows="5"
              value={formData.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Describe the information or action required. Include only information authorised for sharing."
              required
            />
          </label>
        </div>

        <div className="mcoord-form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? "SHARING..." : "SHARE WITH DEPARTMENT"}
          </button>
        </div>
      </form>

      <section className="mcoord-records-section">
        <div className="mcoord-section-heading">
          <span>INTERNAL RECORDS</span>
          <h2>Department Communications</h2>
        </div>

        <div className="mcoord-filters">
          <button
            type="button"
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            All Records
          </button>

          <button
            type="button"
            className={filter === "incoming" ? "active" : ""}
            onClick={() => setFilter("incoming")}
          >
            Received
          </button>

          <button
            type="button"
            className={filter === "outgoing" ? "active" : ""}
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

                      <h3>{record.title}</h3>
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
                        {Array.isArray(record.sharedWith)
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

                  <p className="mcoord-description">{record.description}</p>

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
