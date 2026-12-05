import { useEffect, useMemo, useState } from "react";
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

function DepartmentCoordination() {
  const [records, setRecords] = useState([]);
  const [view, setView] = useState("incoming");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    recipient: "",
    recordType: "Customer Support Case",
    title: "",
    description: "",
    relatedReference: "",
    sharedData: "",
  });
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => {
      setRecords(readSharedRecords(DEPARTMENT) || []);
    };

    refresh();

    const unsubscribe = subscribeToSharedRecords(refresh);

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const incoming = useMemo(
    () =>
      records.filter(
        (record) =>
          record.sharedWith?.includes(DEPARTMENT) &&
          record.fromDepartment !== DEPARTMENT,
      ),
    [records],
  );

  const outgoing = useMemo(
    () => records.filter((record) => record.fromDepartment === DEPARTMENT),
    [records],
  );

  const visibleRecords =
    view === "incoming"
      ? incoming
      : view === "outgoing"
        ? outgoing
        : [...incoming, ...outgoing];

  const filteredRecords = visibleRecords.filter((record) => {
    const query = search.toLowerCase();

    return [
      record.reference,
      record.title,
      record.description,
      record.recordType,
      record.fromDepartment,
      ...(record.sharedWith || []),
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (!form.recipient || !form.title.trim() || !form.description.trim()) {
      setMessage("Please complete the recipient, title and description.");
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        setMessage("The additional shared information must be valid JSON.");
        return;
      }

      if (
        !sharedData ||
        typeof sharedData !== "object" ||
        Array.isArray(sharedData)
      ) {
        setMessage("Additional shared information must be a JSON object.");
        return;
      }
    }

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

      setForm({
        recipient: "",
        recordType: "Customer Support Case",
        title: "",
        description: "",
        relatedReference: "",
        sharedData: "",
      });

      setShowForm(false);
      setMessage("Record shared successfully.");
      setRecords(readSharedRecords(DEPARTMENT) || []);
    } catch (error) {
      setMessage(error.message || "Unable to share this record.");
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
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
        <div className="dc-message" role="status">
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
                required
              />
            </label>

            <label className="dc-full-width">
              Related Reference (Optional)
              <input
                type="text"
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
            </label>
          </div>

          <div className="dc-form-actions">
            <button type="submit" className="dc-primary-button">
              Share Record
            </button>

            <button
              type="button"
              className="dc-secondary-button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="dc-records-panel">
        <div className="dc-records-toolbar">
          <div className="dc-tabs">
            {[
              ["incoming", "Incoming"],
              ["outgoing", "Outgoing"],
              ["all", "All Records"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={view === id ? "active" : ""}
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
                  <td>{record.reference || record.id}</td>
                  <td>{record.title}</td>
                  <td>{record.recordType}</td>
                  <td>{record.fromDepartment}</td>
                  <td>{(record.sharedWith || []).join(", ")}</td>
                  <td>{formatDate(record.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="dc-view-button"
                      onClick={() => setSelectedRecord(record)}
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
                <h3 id="dc-modal-title">{selectedRecord.title}</h3>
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
                <strong>{selectedRecord.reference || selectedRecord.id}</strong>
              </div>

              <div>
                <span>Record Type</span>
                <strong>{selectedRecord.recordType}</strong>
              </div>

              <div>
                <span>From Department</span>
                <strong>{selectedRecord.fromDepartment}</strong>
              </div>

              <div>
                <span>Shared With</span>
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

            <div className="dc-description">
              <span>Description</span>
              <p>{selectedRecord.description}</p>
            </div>

            {selectedRecord.relatedReference && (
              <div className="dc-description">
                <span>Related Reference</span>
                <p>{selectedRecord.relatedReference}</p>
              </div>
            )}

            {selectedRecord.sharedData &&
              Object.keys(selectedRecord.sharedData).length > 0 && (
                <div className="dc-description">
                  <span>Additional Shared Information</span>
                  <pre>
                    {JSON.stringify(selectedRecord.sharedData, null, 2)}
                  </pre>
                </div>
              )}

            {selectedRecord.history?.length > 0 && (
              <div className="dc-description">
                <span>Sharing History</span>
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

      <div className="dc-notice">
        <strong>Information sharing reminder</strong>
        <p>
          Share only the customer information necessary for the recipient
          department to perform its assigned task. This workspace currently uses
          the frontend shared-record store; backend access controls will be
          required before production use.
        </p>
      </div>
    </div>
  );
}

export default DepartmentCoordination;
