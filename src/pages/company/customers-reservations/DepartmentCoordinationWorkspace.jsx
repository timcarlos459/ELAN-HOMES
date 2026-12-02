import { useState } from "react";
import "./DepartmentCoordinationWorkspace.css";
import { formatRequestDate } from "./customerReservationsUtils";

const DEPARTMENTS = ["Property & Accommodation", "Customer Service"];

function DepartmentCoordinationWorkspace({ records = [], onCreateRecord }) {
  const [formData, setFormData] = useState({
    title: "",
    recordType: "Viewing Coordination",
    recipient: "",
    relatedReference: "",
    description: "",
  });

  const [feedback, setFeedback] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    if (
      !formData.title.trim() ||
      !formData.recipient ||
      !formData.description.trim()
    ) {
      setFeedback("Please complete all required fields.");
      return;
    }

    try {
      onCreateRecord({
        fromDepartment: "Customers & Reservations",
        sharedWith: [formData.recipient],
        recordType: formData.recordType,
        title: formData.title.trim(),
        description: formData.description.trim(),
        relatedReference: formData.relatedReference.trim(),
        sharedData: {},
      });

      setFormData({
        title: "",
        recordType: "Viewing Coordination",
        recipient: "",
        relatedReference: "",
        description: "",
      });

      setFeedback("Record shared successfully.");
    } catch (error) {
      setFeedback(error.message || "Unable to share this record.");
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
        <strong>Controlled information sharing</strong>
        <p>
          Only the information entered into a shared record is sent to the
          selected department. Other customer records and private departmental
          information remain separate.
        </p>
      </div>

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
              required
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
              >
                <option value="Viewing Coordination">
                  Viewing Coordination
                </option>
                <option value="Stay Reservation Coordination">
                  Stay Reservation Coordination
                </option>
                <option value="Customer Support Referral">
                  Customer Support Referral
                </option>
                <option value="Property Availability Update">
                  Property Availability Update
                </option>
                <option value="General Coordination">
                  General Coordination
                </option>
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
              required
            />
          </div>

          <button className="dcw-submit" type="submit">
            Share Record
          </button>

          {feedback && (
            <p className="dcw-feedback" role="status">
              {feedback}
            </p>
          )}
        </form>
      </div>

      <div className="dcw-panel">
        <h3>Shared Department Records</h3>

        {records.length === 0 ? (
          <div className="dcw-empty">
            <h4>No Shared Records Yet</h4>
            <p>
              Records shared by or with Customers & Reservations will appear
              here.
            </p>
          </div>
        ) : (
          <div className="dcw-record-list">
            {records.map((record) => (
              <article className="dcw-record-card" key={record.id}>
                <div className="dcw-record-header">
                  <div>
                    <span className="dcw-reference">{record.reference}</span>
                    <h4>{record.title}</h4>
                  </div>

                  <span className="dcw-status">{record.status}</span>
                </div>

                <p className="dcw-description">{record.description}</p>

                <div className="dcw-record-meta">
                  <span>Type: {record.recordType}</span>
                  <span>From: {record.fromDepartment}</span>
                  <span>
                    Shared with: {(record.sharedWith || []).join(", ")}
                  </span>
                  <span>Reference: {record.relatedReference || "—"}</span>
                  <span>Created: {formatRequestDate(record.createdAt)}</span>
                </div>
              </article>
            ))}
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
