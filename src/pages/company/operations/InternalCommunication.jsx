import { useEffect, useMemo, useState } from "react";
import {
  COMPANY_DEPARTMENTS,
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./InternalCommunication.css";

const RECORD_TYPES = [
  "Company Announcement",
  "Department Update",
  "Management Instruction",
  "Approval Notification",
  "Operational Information",
  "Department Request",
  "Other",
];

function InternalCommunication() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    recipients: [],
    recordType: "Company Announcement",
    title: "",
    description: "",
    relatedReference: "",
    sharedData: "",
  });

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords());
    };

    refreshRecords();

    const unsubscribe = subscribeToSharedRecords(refreshRecords);

    return unsubscribe;
  }, []);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const isCompanyRecord = record.fromDepartment === "Company Management";

      const matchesFilter =
        filter === "all" ||
        (filter === "incoming" && isCompanyRecord) ||
        (filter === "department" &&
          COMPANY_DEPARTMENTS.includes(record.fromDepartment));

      const searchable = [
        record.reference,
        record.title,
        record.description,
        record.recordType,
        record.fromDepartment,
        ...(record.sharedWith || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchable.includes(query);
    });
  }, [records, search, filter]);

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const toggleRecipient = (department) => {
    setForm((current) => ({
      ...current,
      recipients: current.recipients.includes(department)
        ? current.recipients.filter((item) => item !== department)
        : [...current.recipients, department],
    }));
  };

  const resetForm = () => {
    setForm({
      recipients: [],
      recordType: "Company Announcement",
      title: "",
      description: "",
      relatedReference: "",
      sharedData: "",
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (
      form.recipients.length === 0 ||
      !form.title.trim() ||
      !form.description.trim()
    ) {
      setMessage(
        "Select at least one recipient and complete the title and description.",
      );
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);

        if (
          !sharedData ||
          typeof sharedData !== "object" ||
          Array.isArray(sharedData)
        ) {
          setMessage("Additional information must be a valid JSON object.");
          return;
        }
      } catch {
        setMessage("Please enter valid JSON in the additional information.");
        return;
      }
    }

    try {
      createSharedRecord({
        fromDepartment: "Company Management",
        sharedWith: form.recipients,
        recordType: form.recordType,
        title: form.title.trim(),
        description: form.description.trim(),
        relatedReference: form.relatedReference.trim(),
        sharedData,
      });

      resetForm();
      setShowForm(false);
      setMessage("Company communication shared successfully.");
      setRecords(readSharedRecords());
    } catch (error) {
      setMessage(error.message || "The communication could not be shared.");
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
  };

  return (
    <div className="ic-workspace">
      <div className="ic-heading">
        <div>
          <span className="ic-eyebrow">COMPANY OPERATIONS</span>
          <h2>Internal Communication</h2>
          <p>
            Coordinate approved information sharing across all nine departments.
          </p>
        </div>

        <button
          type="button"
          className="ic-primary-button"
          onClick={() => {
            setMessage("");
            setShowForm((current) => !current);
          }}
        >
          {showForm ? "Close Form" : "+ New Communication"}
        </button>
      </div>

      <div className="ic-stats">
        <article className="ic-stat-card">
          <span>All Shared Records</span>
          <strong>{records.length}</strong>
        </article>

        <article className="ic-stat-card">
          <span>Department-originated Records</span>
          <strong>
            {
              records.filter((record) =>
                COMPANY_DEPARTMENTS.includes(record.fromDepartment),
              ).length
            }
          </strong>
        </article>

        <article className="ic-stat-card">
          <span>Company-originated Records</span>
          <strong>
            {
              records.filter(
                (record) => record.fromDepartment === "Company Management",
              ).length
            }
          </strong>
        </article>
      </div>

      {message && (
        <div className="ic-message" role="status">
          {message}
        </div>
      )}

      {showForm && (
        <form className="ic-form" onSubmit={handleSubmit}>
          <div className="ic-form-heading">
            <h3>Create Company Communication</h3>
            <p>
              Select the departments that should receive this communication.
              Only the information entered here will be shared.
            </p>
          </div>

          <div className="ic-recipient-section">
            <strong>Recipient Departments *</strong>

            <div className="ic-recipient-grid">
              {COMPANY_DEPARTMENTS.map((department) => (
                <label key={department} className="ic-recipient-option">
                  <input
                    type="checkbox"
                    checked={form.recipients.includes(department)}
                    onChange={() => toggleRecipient(department)}
                  />
                  <span>{department}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              className="ic-select-all"
              onClick={() =>
                updateForm(
                  "recipients",
                  form.recipients.length === COMPANY_DEPARTMENTS.length
                    ? []
                    : [...COMPANY_DEPARTMENTS],
                )
              }
            >
              {form.recipients.length === COMPANY_DEPARTMENTS.length
                ? "Clear All Departments"
                : "Select All Departments"}
            </button>
          </div>

          <div className="ic-form-grid">
            <label>
              Communication Type *
              <select
                value={form.recordType}
                onChange={(event) =>
                  updateForm("recordType", event.target.value)
                }
              >
                {RECORD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Related Reference
              <input
                value={form.relatedReference}
                onChange={(event) =>
                  updateForm("relatedReference", event.target.value)
                }
                placeholder="Optional reference"
              />
            </label>

            <label className="ic-full-width">
              Title *
              <input
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                placeholder="Enter communication title"
                required
              />
            </label>

            <label className="ic-full-width">
              Message *
              <textarea
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                placeholder="Write the information or instruction to share"
                rows="5"
                required
              />
            </label>

            <label className="ic-full-width">
              Additional Information (Optional JSON)
              <textarea
                value={form.sharedData}
                onChange={(event) =>
                  updateForm("sharedData", event.target.value)
                }
                placeholder='{"priority":"High","status":"For Action"}'
                rows="3"
              />
            </label>
          </div>

          <div className="ic-form-actions">
            <button type="submit" className="ic-primary-button">
              Share Communication
            </button>

            <button
              type="button"
              className="ic-secondary-button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="ic-records-panel">
        <div className="ic-records-heading">
          <div>
            <h3>Shared Company Records</h3>
            <p>View information shared through the departmental system.</p>
          </div>
        </div>

        <div className="ic-toolbar">
          <div className="ic-tabs">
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
              Company-originated
            </button>

            <button
              type="button"
              className={filter === "department" ? "active" : ""}
              onClick={() => setFilter("department")}
            >
              Department Records
            </button>
          </div>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search records..."
            aria-label="Search shared company records"
          />
        </div>

        <div className="ic-table-wrap">
          <table className="ic-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Type</th>
                <th>From</th>
                <th>Recipients</th>
                <th>Date</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>{record.reference || record.id}</td>
                  <td>{record.title}</td>
                  <td>{record.recordType}</td>
                  <td>{record.fromDepartment}</td>
                  <td>{(record.sharedWith || []).join(", ")}</td>
                  <td>{formatDate(record.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="ic-view-button"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="7" className="ic-empty">
                    No shared records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedRecord && (
        <div
          className="ic-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="ic-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ic-modal-title"
          >
            <div className="ic-modal-header">
              <div>
                <span className="ic-eyebrow">COMMUNICATION DETAILS</span>
                <h3 id="ic-modal-title">{selectedRecord.title}</h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="ic-detail-grid">
              <div>
                <span>Reference</span>
                <strong>{selectedRecord.reference || selectedRecord.id}</strong>
              </div>

              <div>
                <span>Type</span>
                <strong>{selectedRecord.recordType}</strong>
              </div>

              <div>
                <span>From</span>
                <strong>{selectedRecord.fromDepartment}</strong>
              </div>

              <div>
                <span>Recipients</span>
                <strong>{(selectedRecord.sharedWith || []).join(", ")}</strong>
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

            <div className="ic-description">
              <span>Message</span>
              <p>{selectedRecord.description}</p>
            </div>

            {selectedRecord.relatedReference && (
              <div className="ic-description">
                <span>Related Reference</span>
                <p>{selectedRecord.relatedReference}</p>
              </div>
            )}

            {selectedRecord.sharedData &&
              Object.keys(selectedRecord.sharedData).length > 0 && (
                <div className="ic-description">
                  <span>Additional Information</span>
                  <pre>
                    {JSON.stringify(selectedRecord.sharedData, null, 2)}
                  </pre>
                </div>
              )}

            {selectedRecord.history?.length > 0 && (
              <div className="ic-description">
                <span>Record History</span>
                {selectedRecord.history.map((item, index) => (
                  <p key={`${item.date}-${index}`}>
                    {item.action} — {item.department} — {formatDate(item.date)}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="ic-notice">
        <strong>Company information governance</strong>
        <p>
          Use this workspace to share approved information only. Department
          records remain subject to their access permissions. This frontend
          workspace is not a substitute for backend authorisation, audit
          controls or secure authentication.
        </p>
      </div>
    </div>
  );
}

export default InternalCommunication;
