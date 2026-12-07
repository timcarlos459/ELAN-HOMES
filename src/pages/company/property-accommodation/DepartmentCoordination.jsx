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

const RECORD_TYPES = [
  "Property Information",
  "Stay Reservation",
  "Viewing Request",
  "Curator Information",
  "Transaction Information",
  "Availability Update",
  "Department Request",
  "Other",
];

const EMPTY_FORM = {
  recipient: "",
  recordType: "Property Information",
  title: "",
  description: "",
  relatedReference: "",
  sharedData: "",
};

const readDepartmentRecords = () => {
  const result = readSharedRecords(DEPARTMENT);
  return Array.isArray(result) ? result : [];
};

function DepartmentCoordination() {
  const [records, setRecords] = useState(readDepartmentRecords);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToSharedRecords(() => {
      setRecords(readDepartmentRecords());
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  // Close open modals using Escape.
  useEffect(() => {
    if (!showForm && !selectedRecord) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedRecord(null);
        setMessage("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showForm, selectedRecord]);

  const incomingRecords = records.filter(
    (record) =>
      Array.isArray(record.sharedWith) &&
      record.sharedWith.includes(DEPARTMENT),
  );

  const outgoingRecords = records.filter(
    (record) => record.fromDepartment === DEPARTMENT,
  );

  const visibleRecords = records.filter((record) => {
    if (!record || typeof record !== "object") return false;

    const outgoing = record.fromDepartment === DEPARTMENT;
    const incoming =
      Array.isArray(record.sharedWith) &&
      record.sharedWith.includes(DEPARTMENT);

    if (activeTab === "incoming" && !incoming) return false;
    if (activeTab === "outgoing" && !outgoing) return false;

    const query = search.trim().toLowerCase();

    if (!query) return true;

    return [
      record.title,
      record.reference,
      record.recordType,
      record.fromDepartment,
      record.description,
      ...(Array.isArray(record.sharedWith) ? record.sharedWith : []),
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

  const closeForm = () => {
    setShowForm(false);
    setForm(EMPTY_FORM);
    setMessage("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    const recipient = form.recipient.trim();
    const title = form.title.trim();
    const description = form.description.trim();

    if (!recipient || !title || !description) {
      setMessage("Please complete all required fields.");
      return;
    }

    if (!DEPARTMENTS.includes(recipient)) {
      setMessage("Please select a valid recipient department.");
      return;
    }

    if (!RECORD_TYPES.includes(form.recordType)) {
      setMessage("Please select a valid record type.");
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);

        if (
          sharedData === null ||
          typeof sharedData !== "object" ||
          Array.isArray(sharedData)
        ) {
          setMessage("Selected information must be a valid JSON object.");
          return;
        }
      } catch {
        setMessage("Selected information must be valid JSON.");
        return;
      }
    }

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: [recipient],
        recordType: form.recordType,
        title,
        description,
        relatedReference: form.relatedReference.trim(),
        sharedData,
      });

      setRecords(readDepartmentRecords());
      setForm(EMPTY_FORM);
      setShowForm(false);
      setMessage("Record shared successfully.");
    } catch (error) {
      setMessage(error.message || "Unable to share this record.");
    }
  };

  const openShareForm = () => {
    setMessage("");
    setForm(EMPTY_FORM);
    setShowForm(true);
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

        <button type="button" onClick={openShareForm}>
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
          <strong>{incomingRecords.length}</strong>
        </div>

        <div>
          <span>Outgoing</span>
          <strong>{outgoingRecords.length}</strong>
        </div>
      </div>

      <div className="pa-coordination-toolbar">
        <div className="pa-coordination-tabs">
          {["all", "incoming", "outgoing"].map((tab) => (
            <button
              type="button"
              key={tab}
              className={activeTab === tab ? "active" : ""}
              aria-pressed={activeTab === tab}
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
          aria-label="Search shared records"
          placeholder="Search shared records..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {message && !showForm && (
        <p className="pa-coordination-message" role="status">
          {message}
        </p>
      )}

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
                  <td>{record.title || "—"}</td>
                  <td>{record.recordType || "—"}</td>
                  <td>{record.fromDepartment || "—"}</td>
                  <td>
                    {Array.isArray(record.sharedWith)
                      ? record.sharedWith.join(", ") || "—"
                      : "—"}
                  </td>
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
          <form
            className="pa-coordination-modal"
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pa-share-heading"
          >
            <div className="pa-coordination-modal-heading">
              <h3 id="pa-share-heading">Share a Department Record</h3>

              <button
                type="button"
                aria-label="Close sharing form"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <label htmlFor="pa-recipient">Recipient Department *</label>
            <select
              id="pa-recipient"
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

            <label htmlFor="pa-record-type">Record Type *</label>
            <select
              id="pa-record-type"
              name="recordType"
              value={form.recordType}
              onChange={updateForm}
              required
            >
              {RECORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <label htmlFor="pa-record-title">Title *</label>
            <input
              id="pa-record-title"
              name="title"
              value={form.title}
              onChange={updateForm}
              maxLength={150}
              required
            />

            <label htmlFor="pa-record-description">Description *</label>
            <textarea
              id="pa-record-description"
              name="description"
              value={form.description}
              onChange={updateForm}
              rows="4"
              maxLength={3000}
              required
            />

            <label htmlFor="pa-related-reference">Related Reference</label>
            <input
              id="pa-related-reference"
              name="relatedReference"
              value={form.relatedReference}
              onChange={updateForm}
              maxLength={100}
              placeholder="Optional property, reservation or transaction reference"
            />

            <label htmlFor="pa-shared-data">
              Selected Information (JSON, optional)
            </label>
            <textarea
              id="pa-shared-data"
              name="sharedData"
              value={form.sharedData}
              onChange={updateForm}
              rows="3"
              placeholder='{"propertyReference":"PROP-001"}'
            />

            {message && (
              <p className="pa-coordination-message" role="alert">
                {message}
              </p>
            )}

            <button type="submit">Share Record</button>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div className="pa-coordination-overlay">
          <div
            className="pa-coordination-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pa-record-details-heading"
          >
            <div className="pa-coordination-modal-heading">
              <h3 id="pa-record-details-heading">Shared Record Details</h3>

              <button
                type="button"
                aria-label="Close record details"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <p>
              <strong>Reference:</strong> {selectedRecord.reference || "—"}
            </p>

            <p>
              <strong>Title:</strong> {selectedRecord.title || "—"}
            </p>

            <p>
              <strong>Record Type:</strong> {selectedRecord.recordType || "—"}
            </p>

            <p>
              <strong>From:</strong> {selectedRecord.fromDepartment || "—"}
            </p>

            <p>
              <strong>Shared With:</strong>{" "}
              {Array.isArray(selectedRecord.sharedWith)
                ? selectedRecord.sharedWith.join(", ") || "—"
                : "—"}
            </p>

            <p>
              <strong>Description:</strong> {selectedRecord.description || "—"}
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

            {Array.isArray(selectedRecord.history) &&
            selectedRecord.history.length > 0 ? (
              selectedRecord.history.map((item, index) => (
                <p key={`${item.date || "history"}-${index}`}>
                  {item.action || "Update"} — {item.department || "Department"}{" "}
                  —{" "}
                  {item.date
                    ? new Date(item.date).toLocaleString()
                    : "Date unavailable"}
                </p>
              ))
            ) : (
              <p>No record history available.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DepartmentCoordination;
