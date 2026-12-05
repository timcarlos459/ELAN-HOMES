import { useEffect, useMemo, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./DepartmentCoordination.css";

const DEPARTMENT = "Finance & Accounts";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const RECORD_TYPES = [
  "Budget Information",
  "Payment Status",
  "Invoice Reference",
  "Expense Record",
  "Reconciliation Query",
  "Approval Request",
  "Financial Record Request",
  "Department Request",
  "Other",
];

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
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

export default function DepartmentCoordination() {
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    recipient: "",
    recordType: "Budget Information",
    title: "",
    description: "",
    relatedReference: "",
    sharedData: "",
  });

  useEffect(() => {
    const loadRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT) || []);
    };

    loadRecords();

    const unsubscribe = subscribeToSharedRecords(loadRecords);

    window.addEventListener("storage", loadRecords);

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
      window.removeEventListener("storage", loadRecords);
    };
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const isIncoming =
        Array.isArray(record.sharedWith) &&
        record.sharedWith.includes(DEPARTMENT);

      const isOutgoing = record.fromDepartment === DEPARTMENT;

      if (activeTab === "incoming" && !isIncoming) return false;
      if (activeTab === "outgoing" && !isOutgoing) return false;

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

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function resetForm() {
    setForm({
      recipient: "",
      recordType: "Budget Information",
      title: "",
      description: "",
      relatedReference: "",
      sharedData: "",
    });
    setMessage("");
  }

  function handleSubmit(event) {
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

      setMessage("Shared record created successfully.");
      resetForm();
      setShowForm(false);
      setActiveTab("outgoing");
      setRecords(readSharedRecords(DEPARTMENT) || []);
    } catch (error) {
      setMessage(
        error?.message ||
          "Unable to create the shared record. Please try again.",
      );
    }
  }

  return (
    <div className="finance-coordination">
      <div className="finance-coordination-header">
        <div>
          <span className="finance-coordination-eyebrow">
            FINANCE & ACCOUNTS
          </span>
          <h2>Internal Communication & Shared Records</h2>
          <p>
            Share selected financial information, requests and updates with
            authorised departments.
          </p>
        </div>

        <button
          type="button"
          className="finance-coordination-primary"
          onClick={() => {
            setMessage("");
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "Close Form" : "+ Share a Record"}
        </button>
      </div>

      {message && <div className="finance-coordination-message">{message}</div>}

      <div className="finance-coordination-stats">
        <div className="finance-coordination-stat">
          <span>Total Records</span>
          <strong>{records.length}</strong>
        </div>

        <div className="finance-coordination-stat">
          <span>Incoming Records</span>
          <strong>{incomingCount}</strong>
        </div>

        <div className="finance-coordination-stat">
          <span>Outgoing Records</span>
          <strong>{outgoingCount}</strong>
        </div>
      </div>

      {showForm && (
        <form className="finance-coordination-form" onSubmit={handleSubmit}>
          <div className="finance-coordination-form-heading">
            <h3>Create a Shared Financial Record</h3>
            <p>
              Only include information that the receiving department is
              authorised to access.
            </p>
          </div>

          <div className="finance-coordination-form-grid">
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

            <label className="finance-coordination-full">
              Record Title
              <input
                type="text"
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                placeholder="Enter a clear record title"
                required
              />
            </label>

            <label className="finance-coordination-full">
              Description
              <textarea
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                placeholder="Explain the information or request being shared"
                rows="4"
                required
              />
            </label>

            <label className="finance-coordination-full">
              Related Reference (Optional)
              <input
                type="text"
                value={form.relatedReference}
                onChange={(event) =>
                  updateForm("relatedReference", event.target.value)
                }
                placeholder="Invoice, budget or transaction reference"
              />
            </label>

            <label className="finance-coordination-full">
              Additional Shared Information (Optional JSON)
              <textarea
                value={form.sharedData}
                onChange={(event) =>
                  updateForm("sharedData", event.target.value)
                }
                placeholder={'{"amount": 25000, "status": "Pending"}'}
                rows="3"
              />
            </label>
          </div>

          <div className="finance-coordination-form-actions">
            <button type="button" onClick={resetForm}>
              Clear
            </button>
            <button type="submit">Share Record</button>
          </div>
        </form>
      )}

      <div className="finance-coordination-toolbar">
        <div className="finance-coordination-tabs">
          {[
            { id: "all", label: "All Records" },
            { id: "incoming", label: "Incoming" },
            { id: "outgoing", label: "Outgoing" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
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

      <div className="finance-coordination-table-wrap">
        <table className="finance-coordination-table">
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
                <td colSpan="7" className="finance-coordination-empty">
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
                      className="finance-coordination-view"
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
          className="finance-coordination-modal-overlay"
          onClick={() => setSelectedRecord(null)}
          role="presentation"
        >
          <div
            className="finance-coordination-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="finance-coordination-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="finance-coordination-modal-header">
              <div>
                <span>SHARED RECORD</span>
                <h3 id="finance-coordination-modal-title">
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

            <div className="finance-coordination-details">
              <p>
                <strong>Reference:</strong> {selectedRecord.reference || "—"}
              </p>
              <p>
                <strong>Type:</strong> {selectedRecord.recordType || "—"}
              </p>
              <p>
                <strong>From:</strong> {selectedRecord.fromDepartment || "—"}
              </p>
              <p>
                <strong>Shared with:</strong>{" "}
                {selectedRecord.sharedWith?.join(", ") || "—"}
              </p>
              <p>
                <strong>Related reference:</strong>{" "}
                {selectedRecord.relatedReference || "—"}
              </p>
              <p>
                <strong>Date:</strong> {formatDate(selectedRecord.createdAt)}
              </p>

              <div className="finance-coordination-description">
                <strong>Description</strong>
                <p>{selectedRecord.description}</p>
              </div>

              {Object.keys(getSharedData(selectedRecord)).length > 0 && (
                <div className="finance-coordination-shared-data">
                  <strong>Additional Shared Information</strong>
                  <pre>
                    {JSON.stringify(getSharedData(selectedRecord), null, 2)}
                  </pre>
                </div>
              )}

              <div className="finance-coordination-history">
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
