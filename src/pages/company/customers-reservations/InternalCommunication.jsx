import { useEffect, useMemo, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./InternalCommunication.css";

const DEPARTMENT = "Customers & Reservations";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const RECORD_TYPES = [
  "Customer Information",
  "Property Viewing Request",
  "Stay Reservation",
  "Booking Change",
  "Cancellation Request",
  "Customer Referral",
  "Reservation Update",
  "Department Request",
  "Other",
];

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function getSharedData(record) {
  if (!record.sharedData) return {};

  if (typeof record.sharedData === "object") {
    return record.sharedData;
  }

  try {
    return JSON.parse(record.sharedData);
  } catch {
    return {};
  }
}

export default function InternalCommunication() {
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    recipient: "",
    recordType: "Customer Information",
    title: "",
    description: "",
    relatedReference: "",
    sharedData: "",
  });

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT) || []);
    };

    refreshRecords();

    const unsubscribe = subscribeToSharedRecords(refreshRecords);
    window.addEventListener("storage", refreshRecords);

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
      window.removeEventListener("storage", refreshRecords);
    };
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const incoming =
        record.sharedWith?.includes(DEPARTMENT) &&
        record.fromDepartment !== DEPARTMENT;

      const outgoing = record.fromDepartment === DEPARTMENT;

      if (activeTab === "incoming" && !incoming) return false;
      if (activeTab === "outgoing" && !outgoing) return false;

      const searchText = [
        record.reference,
        record.title,
        record.description,
        record.recordType,
        record.fromDepartment,
        ...(record.sharedWith || []),
        record.relatedReference,
      ]
        .join(" ")
        .toLowerCase();

      return searchText.includes(search.toLowerCase());
    });
  }, [records, activeTab, search]);

  const incomingCount = records.filter(
    (record) =>
      record.sharedWith?.includes(DEPARTMENT) &&
      record.fromDepartment !== DEPARTMENT,
  ).length;

  const outgoingCount = records.filter(
    (record) => record.fromDepartment === DEPARTMENT,
  ).length;

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm({
      recipient: "",
      recordType: "Customer Information",
      title: "",
      description: "",
      relatedReference: "",
      sharedData: "",
    });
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
        setMessage("Additional information must be valid JSON.");
        return;
      }

      if (
        !sharedData ||
        typeof sharedData !== "object" ||
        Array.isArray(sharedData)
      ) {
        setMessage("Additional information must be a JSON object.");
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

      setRecords(readSharedRecords(DEPARTMENT) || []);
      setMessage("Record shared successfully.");
      resetForm();
      setShowForm(false);
      setActiveTab("outgoing");
    } catch (error) {
      setMessage(
        error?.message || "Unable to share this record. Please try again.",
      );
    }
  };

  return (
    <div className="cr-communication">
      <div className="cr-communication-header">
        <div>
          <span className="cr-communication-eyebrow">
            CUSTOMERS & RESERVATIONS
          </span>
          <h2>Internal Communication & Shared Records</h2>
          <p>
            Coordinate customer-related information and reservation updates with
            authorised departments.
          </p>
        </div>

        <button
          type="button"
          className="cr-communication-primary"
          onClick={() => {
            setMessage("");
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "Close Form" : "+ Share a Record"}
        </button>
      </div>

      {message && <div className="cr-communication-message">{message}</div>}

      <div className="cr-communication-stats">
        <div>
          <span>Total Records</span>
          <strong>{records.length}</strong>
        </div>

        <div>
          <span>Incoming Records</span>
          <strong>{incomingCount}</strong>
        </div>

        <div>
          <span>Outgoing Records</span>
          <strong>{outgoingCount}</strong>
        </div>
      </div>

      {showForm && (
        <form className="cr-communication-form" onSubmit={handleSubmit}>
          <div className="cr-communication-form-heading">
            <h3>Create a Shared Customer Record</h3>
            <p>
              Share only the customer information required by the receiving
              department. Avoid unnecessary personal information.
            </p>
          </div>

          <div className="cr-communication-form-grid">
            <label>
              Receiving Department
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
              Record Type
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

            <label className="cr-communication-full">
              Record Title
              <input
                type="text"
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                placeholder="Enter a clear record title"
                required
              />
            </label>

            <label className="cr-communication-full">
              Description
              <textarea
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                placeholder="Describe the information or request"
                rows="4"
                required
              />
            </label>

            <label className="cr-communication-full">
              Related Reference (Optional)
              <input
                type="text"
                value={form.relatedReference}
                onChange={(event) =>
                  updateForm("relatedReference", event.target.value)
                }
                placeholder="Booking, viewing or customer reference"
              />
            </label>

            <label className="cr-communication-full">
              Additional Shared Information (Optional JSON)
              <textarea
                value={form.sharedData}
                onChange={(event) =>
                  updateForm("sharedData", event.target.value)
                }
                placeholder={'{"bookingStatus": "Pending"}'}
                rows="3"
              />
            </label>
          </div>

          <div className="cr-communication-form-actions">
            <button type="button" onClick={resetForm}>
              Clear
            </button>
            <button type="submit">Share Record</button>
          </div>
        </form>
      )}

      <div className="cr-communication-toolbar">
        <div className="cr-communication-tabs">
          {[
            { id: "all", label: "All Records" },
            { id: "incoming", label: "Incoming" },
            { id: "outgoing", label: "Outgoing" },
          ].map((tab) => (
            <button
              type="button"
              key={tab.id}
              className={activeTab === tab.id ? "active" : ""}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search shared records..."
        />
      </div>

      <div className="cr-communication-table-wrap">
        <table className="cr-communication-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Title</th>
              <th>Record Type</th>
              <th>From</th>
              <th>Shared With</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan="7" className="cr-communication-empty">
                  No shared records found.
                </td>
              </tr>
            ) : (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>{record.reference || "—"}</td>
                  <td>{record.title}</td>
                  <td>{record.recordType || "—"}</td>
                  <td>{record.fromDepartment || "—"}</td>
                  <td>{record.sharedWith?.join(", ") || "—"}</td>
                  <td>{formatDate(record.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="cr-communication-view"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedRecord && (
        <div
          className="cr-communication-modal-overlay"
          onClick={() => setSelectedRecord(null)}
          role="presentation"
        >
          <div
            className="cr-communication-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cr-communication-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cr-communication-modal-header">
              <div>
                <span>SHARED RECORD</span>
                <h3 id="cr-communication-modal-title">
                  {selectedRecord.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close record details"
              >
                ×
              </button>
            </div>

            <div className="cr-communication-details">
              <p>
                <strong>Reference:</strong> {selectedRecord.reference || "—"}
              </p>
              <p>
                <strong>Record Type:</strong> {selectedRecord.recordType || "—"}
              </p>
              <p>
                <strong>From:</strong> {selectedRecord.fromDepartment || "—"}
              </p>
              <p>
                <strong>Shared With:</strong>{" "}
                {selectedRecord.sharedWith?.join(", ") || "—"}
              </p>
              <p>
                <strong>Related Reference:</strong>{" "}
                {selectedRecord.relatedReference || "—"}
              </p>
              <p>
                <strong>Date:</strong> {formatDate(selectedRecord.createdAt)}
              </p>

              <div className="cr-communication-description">
                <strong>Description</strong>
                <p>{selectedRecord.description}</p>
              </div>

              {Object.keys(getSharedData(selectedRecord)).length > 0 && (
                <div className="cr-communication-shared-data">
                  <strong>Additional Shared Information</strong>
                  <pre>
                    {JSON.stringify(getSharedData(selectedRecord), null, 2)}
                  </pre>
                </div>
              )}

              <div className="cr-communication-history">
                <strong>Record History</strong>

                {selectedRecord.history?.length ? (
                  selectedRecord.history.map((item, index) => (
                    <div key={`${item.action}-${index}`}>
                      <span>{item.action}</span>
                      <small>
                        {item.department} · {formatDate(item.date)}
                      </small>
                    </div>
                  ))
                ) : (
                  <p>No additional history recorded.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
