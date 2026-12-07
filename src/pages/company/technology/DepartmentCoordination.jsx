import { useEffect, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./DepartmentCoordination.css";

const DEPARTMENT = "Technology & IT";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Human Resources",
  "Legal & Compliance",
];

const emptyForm = {
  recipient: "",
  recordType: "IT Support",
  title: "",
  description: "",
  relatedReference: "",
  sharedData: "",
};

function readDepartmentRecords() {
  try {
    const result = readSharedRecords(DEPARTMENT);

    if (!Array.isArray(result)) {
      return { records: [], error: true };
    }

    return { records: result, error: false };
  } catch {
    return { records: [], error: true };
  }
}

function DepartmentCoordination() {
  const [initialData] = useState(() => readDepartmentRecords());
  const [records, setRecords] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    const refreshRecords = () => {
      const result = readDepartmentRecords();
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

  useEffect(() => {
    if (!showForm && !selectedRecord) return;

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;

      if (showForm) {
        setShowForm(false);
        setForm(emptyForm);
      }

      setSelectedRecord(null);
      setMessage("");
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRecord]);

  const showFeedback = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const visibleRecords = records.filter((record) => {
    const outgoing = record.fromDepartment === DEPARTMENT;
    const incoming = record.sharedWith?.includes(DEPARTMENT);

    if (activeTab === "incoming" && !incoming) return false;
    if (activeTab === "outgoing" && !outgoing) return false;

    const query = search.trim().toLowerCase();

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
    setForm(emptyForm);
    setMessage("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    showFeedback("");

    const title = form.title.trim();
    const description = form.description.trim();

    if (!form.recipient || !title || !description) {
      showFeedback("Please complete all required fields.", "error");
      return;
    }

    if (!DEPARTMENTS.includes(form.recipient)) {
      showFeedback("Select a valid recipient department.", "error");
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
          showFeedback(
            "Shared information must be a valid JSON object.",
            "error",
          );
          return;
        }
      } catch {
        showFeedback("Shared information must be valid JSON.", "error");
        return;
      }
    }

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: [form.recipient],
        recordType: form.recordType,
        title,
        description,
        relatedReference: form.relatedReference.trim(),
        sharedData,
      });

      const result = readDepartmentRecords();

      if (result.error) {
        setStorageError(true);
        showFeedback(
          "The record was submitted, but the updated register could not be refreshed.",
          "error",
        );
        return;
      }

      setRecords(result.records);
      setStorageError(false);
      setForm(emptyForm);
      setShowForm(false);
      showFeedback("Record shared successfully.");
    } catch (error) {
      showFeedback(
        error instanceof Error ? error.message : "Unable to share this record.",
        "error",
      );
    }
  };

  const incomingRecords = records.filter((record) =>
    record.sharedWith?.includes(DEPARTMENT),
  );

  const outgoingRecords = records.filter(
    (record) => record.fromDepartment === DEPARTMENT,
  );

  return (
    <div className="tdc-page">
      <div className="tdc-heading">
        <div>
          <span className="tdc-eyebrow">TECHNOLOGY & IT</span>
          <h2>Internal Communication & Shared Records</h2>
          <p>
            Share selected IT information and receive authorised records from
            other departments.
          </p>
        </div>

        <button
          type="button"
          className="tdc-primary"
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
        >
          + Share a Record
        </button>
      </div>

      <div className="tdc-notice">
        <strong>Department privacy</strong>
        <p>
          Only information deliberately shared with Technology & IT is displayed
          here. This workspace does not grant access to another department's
          private records.
        </p>
      </div>

      {storageError && (
        <div className="tdc-message error" role="alert">
          Shared records could not be read correctly. Check the shared-record
          storage before making further changes.
        </div>
      )}

      {!showForm && message && (
        <p
          className={`tdc-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </p>
      )}

      <div className="tdc-stats">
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

      <div className="tdc-toolbar">
        <div className="tdc-tabs" aria-label="Filter shared records">
          {["all", "incoming", "outgoing"].map((tab) => (
            <button
              key={tab}
              type="button"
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

      <div className="tdc-table-wrap">
        <table className="tdc-table">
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
                  <td>{record.title || "Untitled record"}</td>
                  <td>{record.recordType || "—"}</td>
                  <td>{record.fromDepartment || "—"}</td>
                  <td>
                    {Array.isArray(record.sharedWith)
                      ? record.sharedWith.join(", ")
                      : "—"}
                  </td>
                  <td>
                    <span className="tdc-status">
                      {record.status || "Shared"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="tdc-view"
                      onClick={() => setSelectedRecord(record)}
                      aria-label={`View shared record ${record.reference || record.title}`}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="tdc-empty">
                  No shared records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div
          className="tdc-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <form className="tdc-modal" onSubmit={handleSubmit}>
            <div className="tdc-modal-heading">
              <h3>Share a Record</h3>
              <button
                type="button"
                aria-label="Close share record form"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <label htmlFor="tdc-recipient">Recipient Department *</label>
            <select
              id="tdc-recipient"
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

            <label htmlFor="tdc-record-type">Record Type *</label>
            <select
              id="tdc-record-type"
              name="recordType"
              value={form.recordType}
              onChange={updateForm}
              required
            >
              <option>IT Support</option>
              <option>System Access</option>
              <option>Security Notice</option>
              <option>Technical Update</option>
              <option>Account Request</option>
              <option>Other</option>
            </select>

            <label htmlFor="tdc-title">Title *</label>
            <input
              id="tdc-title"
              name="title"
              value={form.title}
              onChange={updateForm}
              maxLength={160}
              required
            />

            <label htmlFor="tdc-description">Description *</label>
            <textarea
              id="tdc-description"
              name="description"
              value={form.description}
              onChange={updateForm}
              rows="4"
              maxLength={2000}
              required
            />

            <label htmlFor="tdc-reference">Related Reference</label>
            <input
              id="tdc-reference"
              name="relatedReference"
              value={form.relatedReference}
              onChange={updateForm}
              placeholder="Optional reference number"
              maxLength={120}
            />

            <label htmlFor="tdc-shared-data">
              Selected Information (JSON, optional)
            </label>
            <textarea
              id="tdc-shared-data"
              name="sharedData"
              value={form.sharedData}
              onChange={updateForm}
              rows="3"
              placeholder='{"request":"Account setup","employeeId":"EMP-001"}'
            />

            {message && (
              <p
                className={`tdc-message ${messageType}`}
                role={messageType === "error" ? "alert" : "status"}
              >
                {message}
              </p>
            )}

            <button className="tdc-primary" type="submit">
              Share Record
            </button>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div
          className="tdc-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="tdc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tdc-detail-title"
          >
            <div className="tdc-modal-heading">
              <h3 id="tdc-detail-title">Shared Record Details</h3>
              <button
                type="button"
                aria-label="Close shared record details"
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
              <strong>Type:</strong> {selectedRecord.recordType || "—"}
            </p>

            <p>
              <strong>From:</strong> {selectedRecord.fromDepartment || "—"}
            </p>

            <p>
              <strong>Shared with:</strong>{" "}
              {Array.isArray(selectedRecord.sharedWith)
                ? selectedRecord.sharedWith.join(", ")
                : "—"}
            </p>

            <p>
              <strong>Description:</strong> {selectedRecord.description || "—"}
            </p>

            <p>
              <strong>Related reference:</strong>{" "}
              {selectedRecord.relatedReference || "—"}
            </p>

            <h4>Shared Information</h4>

            <pre className="tdc-json">
              {JSON.stringify(selectedRecord.sharedData || {}, null, 2)}
            </pre>

            <h4>Record History</h4>

            {Array.isArray(selectedRecord.history) &&
            selectedRecord.history.length > 0 ? (
              selectedRecord.history.map((item, index) => (
                <p key={`${selectedRecord.id}-history-${index}`}>
                  {item.action || "Update"} — {item.department || "—"} —{" "}
                  {item.date ? new Date(item.date).toLocaleString() : ""}
                </p>
              ))
            ) : (
              <p>No history entries are available.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DepartmentCoordination;
