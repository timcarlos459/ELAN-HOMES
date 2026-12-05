import { useEffect, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./DepartmentCoordination.css";

const DEPARTMENT = "Property & Accommodation";

const DEPARTMENTS = [
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const EMPTY_FORM = {
  recipient: "",
  recordType: "Property Information",
  title: "",
  description: "",
  relatedReference: "",
  sharedData: "",
};

function DepartmentCoordination() {
  const [records, setRecords] = useState(
    () => readSharedRecords(DEPARTMENT) || [],
  );
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToSharedRecords(() => {
      setRecords(readSharedRecords(DEPARTMENT) || []);
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const visibleRecords = records.filter((record) => {
    const outgoing = record.fromDepartment === DEPARTMENT;
    const incoming = record.sharedWith?.includes(DEPARTMENT);

    if (activeTab === "incoming" && !incoming) return false;
    if (activeTab === "outgoing" && !outgoing) return false;

    const query = search.toLowerCase();

    return [
      record.title,
      record.reference,
      record.recordType,
      record.fromDepartment,
      record.description,
      ...(record.sharedWith || []),
    ].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(query),
    );
  });

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (!form.recipient || !form.title.trim() || !form.description.trim()) {
      setMessage("Please complete all required fields.");
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        setMessage("Selected information must be valid JSON.");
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

      setForm(EMPTY_FORM);
      setShowForm(false);
      setMessage("Record shared successfully.");
      setRecords(readSharedRecords(DEPARTMENT) || []);
    } catch (error) {
      setMessage(error.message || "Unable to share this record.");
    }
  };

  return (
    <div className="pa-coordination">
      <div className="pa-coordination-heading">
        <div>
          <span>PROPERTY & ACCOMMODATION</span>
          <h2>Internal Communication & Shared Records</h2>
          <p>
            Coordinate property, accommodation, curator and departmental
            information through authorised record sharing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
        >
          + Share a Record
        </button>
      </div>

      <div className="pa-coordination-notice">
        <strong>Department privacy</strong>
        <p>
          Only records deliberately shared with Property & Accommodation appear
          here. Sharing selected information does not grant access to another
          department's private records.
        </p>
      </div>

      <div className="pa-coordination-stats">
        <div>
          <span>Total Records</span>
          <strong>{records.length}</strong>
        </div>
        <div>
          <span>Incoming</span>
          <strong>
            {
              records.filter((record) =>
                record.sharedWith?.includes(DEPARTMENT),
              ).length
            }
          </strong>
        </div>
        <div>
          <span>Outgoing</span>
          <strong>
            {
              records.filter((record) => record.fromDepartment === DEPARTMENT)
                .length
            }
          </strong>
        </div>
      </div>

      <div className="pa-coordination-toolbar">
        <div className="pa-coordination-tabs">
          {["all", "incoming", "outgoing"].map((tab) => (
            <button
              type="button"
              key={tab}
              className={activeTab === tab ? "active" : ""}
              onClick={() => setActiveTab(tab)}
            >
              {tab === "all"
                ? "All Records"
                : tab === "incoming"
                  ? "Incoming"
                  : "Outgoing"}
            </button>
          ))}
        </div>

        <input
          type="search"
          placeholder="Search shared records..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {message && <p className="pa-coordination-message">{message}</p>}

      <div className="pa-coordination-table-wrap">
        <table className="pa-coordination-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Title</th>
              <th>Record Type</th>
              <th>From</th>
              <th>Shared With</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {visibleRecords.length > 0 ? (
              visibleRecords.map((record) => (
                <tr key={record.id}>
                  <td>{record.reference || "—"}</td>
                  <td>{record.title}</td>
                  <td>{record.recordType}</td>
                  <td>{record.fromDepartment}</td>
                  <td>{record.sharedWith?.join(", ") || "—"}</td>
                  <td>
                    <span className="pa-coordination-status">
                      {record.status || "Shared"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="pa-coordination-view"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="pa-coordination-empty">
                  No shared records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="pa-coordination-overlay">
          <form className="pa-coordination-modal" onSubmit={handleSubmit}>
            <div className="pa-coordination-modal-heading">
              <h3>Share a Department Record</h3>
              <button type="button" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <label>Recipient Department *</label>
            <select
              name="recipient"
              value={form.recipient}
              onChange={updateForm}
              required
            >
              <option value="">Select department</option>
              {DEPARTMENTS.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>

            <label>Record Type *</label>
            <select
              name="recordType"
              value={form.recordType}
              onChange={updateForm}
            >
              <option>Property Information</option>
              <option>Stay Reservation</option>
              <option>Viewing Request</option>
              <option>Curator Information</option>
              <option>Transaction Information</option>
              <option>Availability Update</option>
              <option>Department Request</option>
              <option>Other</option>
            </select>

            <label>Title *</label>
            <input
              name="title"
              value={form.title}
              onChange={updateForm}
              required
            />

            <label>Description *</label>
            <textarea
              name="description"
              value={form.description}
              onChange={updateForm}
              rows="4"
              required
            />

            <label>Related Reference</label>
            <input
              name="relatedReference"
              value={form.relatedReference}
              onChange={updateForm}
              placeholder="Optional property, reservation or transaction reference"
            />

            <label>Selected Information (JSON, optional)</label>
            <textarea
              name="sharedData"
              value={form.sharedData}
              onChange={updateForm}
              rows="3"
              placeholder='{"propertyReference":"PROP-001"}'
            />

            {message && <p className="pa-coordination-message">{message}</p>}

            <button type="submit">Share Record</button>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div className="pa-coordination-overlay">
          <div className="pa-coordination-modal">
            <div className="pa-coordination-modal-heading">
              <h3>Shared Record Details</h3>
              <button type="button" onClick={() => setSelectedRecord(null)}>
                ×
              </button>
            </div>

            <p>
              <strong>Reference:</strong> {selectedRecord.reference}
            </p>
            <p>
              <strong>Title:</strong> {selectedRecord.title}
            </p>
            <p>
              <strong>Record Type:</strong> {selectedRecord.recordType}
            </p>
            <p>
              <strong>From:</strong> {selectedRecord.fromDepartment}
            </p>
            <p>
              <strong>Shared With:</strong>{" "}
              {selectedRecord.sharedWith?.join(", ")}
            </p>
            <p>
              <strong>Description:</strong> {selectedRecord.description}
            </p>
            <p>
              <strong>Related Reference:</strong>{" "}
              {selectedRecord.relatedReference || "—"}
            </p>

            <h4>Selected Information</h4>
            <pre>
              {JSON.stringify(selectedRecord.sharedData || {}, null, 2)}
            </pre>

            <h4>Record History</h4>
            {(selectedRecord.history || []).map((item, index) => (
              <p key={`${item.date}-${index}`}>
                {item.action} — {item.department} —{" "}
                {item.date ? new Date(item.date).toLocaleString() : ""}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default DepartmentCoordination;
