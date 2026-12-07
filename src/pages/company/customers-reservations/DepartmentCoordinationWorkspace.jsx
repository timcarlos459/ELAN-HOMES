import { useState } from "react";
import "./DepartmentCoordinationWorkspace.css";

import { formatRequestDate } from "./customerReservationsUtils";

const DEPARTMENTS = ["Property & Accommodation", "Customer Service"];

const INITIAL_FORM = {
  title: "",
  recordType: "Viewing Coordination",
  recipient: "",
  relatedReference: "",
  description: "",
};

const RECORD_TYPES = [
  "Viewing Coordination",
  "Stay Reservation Coordination",
  "Customer Support Referral",
  "Property Availability Update",
  "General Coordination",
];

const getRecordKey = (record, index) =>
  record?.id || record?.reference || `shared-record-${index}`;

function DepartmentCoordinationWorkspace({ records = [], onCreateRecord }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const safeRecords = Array.isArray(records) ? records : [];

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFeedback("");
    setFeedbackType("");
  };

  const showFeedback = (message, type = "error") => {
    setFeedback(message);
    setFeedbackType(type);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setFeedback("");
    setFeedbackType("");

    const title = formData.title.trim();
    const description = formData.description.trim();
    const relatedReference = formData.relatedReference.trim();

    if (!title || !formData.recipient || !description) {
      showFeedback("Please complete all required fields.");
      return;
    }

    if (!DEPARTMENTS.includes(formData.recipient)) {
      showFeedback("Select a valid receiving department.");
      return;
    }

    if (!RECORD_TYPES.includes(formData.recordType)) {
      showFeedback("Select a valid record type.");
      return;
    }

    if (typeof onCreateRecord !== "function") {
      showFeedback("The department sharing service is currently unavailable.");
      return;
    }

    const sharedRecord = {
      fromDepartment: "Customers & Reservations",
      sharedWith: [formData.recipient],
      recordType: formData.recordType,
      title,
      description,
      relatedReference,
      sharedData: {},
    };

    setIsSubmitting(true);

    try {
      await onCreateRecord(sharedRecord);

      setFormData({ ...INITIAL_FORM });

      showFeedback("Record shared successfully.", "success");
    } catch (error) {
      console.error("Unable to share department record:", error);

      showFeedback(
        error?.message || "Unable to share this record. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="dcw-section">
      <div className="dcw-heading">
        <div>
          <span className="dcw-eyebrow">INTERNAL DEPARTMENT COMMUNICATION</span>

          <h2>Department Coordination</h2>

          <p>
            Share selected customer and reservation information with authorised
            departments when coordination is required.
          </p>
        </div>
      </div>

      <div className="dcw-information">
        <strong>Controlled Information Sharing</strong>

        <p>
          Only the information entered into a shared record is sent to the
          selected department. Other customer records and private departmental
          information remain separate.
        </p>
      </div>

      {/* CREATE SHARED RECORD */}

      <div className="dcw-panel">
        <h3>Share a Department Record</h3>

        <form className="dcw-form" onSubmit={handleSubmit}>
          <div className="dcw-form-group">
            <label htmlFor="dcw-title">Record Title *</label>

            <input
              id="dcw-title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter record title"
              maxLength={150}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="dcw-form-grid">
            <div className="dcw-form-group">
              <label htmlFor="dcw-type">Record Type</label>

              <select
                id="dcw-type"
                name="recordType"
                value={formData.recordType}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                {RECORD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="dcw-form-group">
              <label htmlFor="dcw-recipient">Receiving Department *</label>

              <select
                id="dcw-recipient"
                name="recipient"
                value={formData.recipient}
                onChange={handleChange}
                required
                disabled={isSubmitting}
              >
                <option value="">Select department</option>

                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="dcw-form-group">
            <label htmlFor="dcw-reference">Related Reference (Optional)</label>

            <input
              id="dcw-reference"
              name="relatedReference"
              value={formData.relatedReference}
              onChange={handleChange}
              placeholder="Customer, enquiry or reservation reference"
              maxLength={100}
              disabled={isSubmitting}
            />
          </div>

          <div className="dcw-form-group">
            <label htmlFor="dcw-description">Information to Share *</label>

            <textarea
              id="dcw-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter only the information the receiving department needs..."
              rows={5}
              maxLength={5000}
              required
              disabled={isSubmitting}
            />
          </div>

          <button className="dcw-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sharing Record..." : "Share Record"}
          </button>

          {feedback && (
            <p
              className={`dcw-feedback ${feedbackType}`}
              role="status"
              aria-live="polite"
            >
              {feedback}
            </p>
          )}
        </form>
      </div>

      {/* SHARED RECORDS */}

      <div className="dcw-panel">
        <h3>Shared Department Records</h3>

        {safeRecords.length === 0 ? (
          <div className="dcw-empty" role="status">
            <h4>No Shared Records Yet</h4>

            <p>
              Records shared by or with Customers & Reservations will appear
              here.
            </p>
          </div>
        ) : (
          <div className="dcw-record-list">
            {safeRecords.map((record, index) => {
              const sharedWith = Array.isArray(record?.sharedWith)
                ? record.sharedWith
                : [];

              return (
                <article
                  className="dcw-record-card"
                  key={getRecordKey(record, index)}
                >
                  <div className="dcw-record-header">
                    <div>
                      <span className="dcw-reference">
                        {record?.reference ||
                          record?.id ||
                          "Reference unavailable"}
                      </span>

                      <h4>{record?.title || "Untitled Shared Record"}</h4>
                    </div>

                    <span className="dcw-status">
                      {record?.status || "Recorded"}
                    </span>
                  </div>

                  <p className="dcw-description">
                    {record?.description || "No description provided."}
                  </p>

                  <div className="dcw-record-meta">
                    <span>Type: {record?.recordType || "Not specified"}</span>

                    <span>
                      From: {record?.fromDepartment || "Not specified"}
                    </span>

                    <span>
                      Shared with: {sharedWith.join(", ") || "Not specified"}
                    </span>

                    <span>Reference: {record?.relatedReference || "—"}</span>

                    <span>Created: {formatRequestDate(record?.createdAt)}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="dcw-notice">
        This is the frontend coordination workflow. Final department-level
        access restrictions and secure sharing will be enforced by the backend.
      </div>
    </section>
  );
}

export default DepartmentCoordinationWorkspace;
