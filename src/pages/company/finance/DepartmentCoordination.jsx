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
  "Finance & Accounts",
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

const emptyForm = {
  recipient: "",
  recordType: "Budget Information",
  title: "",
  description: "",
  relatedReference: "",
  sharedData: "",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

function getSharedData(record) {
  if (
    !record?.sharedData ||
    typeof record.sharedData !== "object" ||
    Array.isArray(record.sharedData)
  ) {
    return {};
  }

  return record.sharedData;
}

function getSharedWith(record) {
  return Array.isArray(record?.sharedWith)
    ? record.sharedWith.filter((item) => typeof item === "string")
    : [];
}

export default function DepartmentCoordination() {
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [storageError, setStorageError] = useState(false);

  const [form, setForm] = useState(emptyForm);

  // LOAD AND REFRESH SHARED RECORDS

  useEffect(() => {
    let mounted = true;

    const loadRecords = () => {
      try {
        const saved = readSharedRecords(DEPARTMENT);

        if (!Array.isArray(saved)) {
          throw new Error("Invalid shared-record data.");
        }

        if (!mounted) return;

        setRecords(saved);
        setStorageError(false);
      } catch {
        if (!mounted) return;

        setStorageError(true);
        setMessage(
          "Shared records could not be loaded. Check browser storage before continuing.",
        );
      }
    };

    loadRecords();

    let unsubscribe;

    try {
      unsubscribe = subscribeToSharedRecords(loadRecords);
    } catch {
      // Keep the page running if the subscription is unavailable.
      // Initial records can still be loaded manually.
      console.error("Shared-record update subscription could not start.");
    }

    window.addEventListener("storage", loadRecords);

    return () => {
      mounted = false;

      if (typeof unsubscribe === "function") {
        unsubscribe();
      }

      window.removeEventListener("storage", loadRecords);
    };
  }, []);

  // CLOSE DETAILS MODAL WITH ESCAPE

  useEffect(() => {
    if (!selectedRecord) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedRecord(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedRecord]);

  // FILTER RECORDS

  const filteredRecords = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return records.filter((record) => {
      const sharedWith = getSharedWith(record);

      const isIncoming =
        sharedWith.includes(DEPARTMENT) && record.fromDepartment !== DEPARTMENT;

      const isOutgoing = record.fromDepartment === DEPARTMENT;

      if (activeTab === "incoming" && !isIncoming) return false;
      if (activeTab === "outgoing" && !isOutgoing) return false;

      const searchText = [
        record.reference,
        record.title,
        record.description,
        record.recordType,
        record.fromDepartment,
        ...sharedWith,
        record.relatedReference,
      ]
        .map((value) => String(value ?? ""))
        .join(" ")
        .toLowerCase();

      return searchText.includes(searchTerm);
    });
  }, [records, activeTab, search]);

  const incomingCount = records.filter(
    (record) =>
      getSharedWith(record).includes(DEPARTMENT) &&
      record.fromDepartment !== DEPARTMENT,
  ).length;

  const outgoingCount = records.filter(
    (record) => record.fromDepartment === DEPARTMENT,
  ).length;

  // FORM HELPERS

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setMessage("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      setMessage(
        "Resolve the shared-record storage issue before creating another record.",
      );
      return;
    }

    if (
      !DEPARTMENTS.includes(form.recipient) ||
      form.recipient === DEPARTMENT
    ) {
      setMessage("Select a valid receiving department.");
      return;
    }

    if (!RECORD_TYPES.includes(form.recordType)) {
      setMessage("Select a valid record type.");
      return;
    }

    if (!form.title.trim() || !form.description.trim()) {
      setMessage("Please complete the title and description.");
      return;
    }

    if (form.title.trim().length > 150) {
      setMessage("The record title cannot exceed 150 characters.");
      return;
    }

    if (form.description.trim().length > 3000) {
      setMessage("The description cannot exceed 3,000 characters.");
      return;
    }

    if (form.relatedReference.trim().length > 100) {
      setMessage("The related reference cannot exceed 100 characters.");
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        setMessage("Additional shared information must be valid JSON.");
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

      const updatedRecords = readSharedRecords(DEPARTMENT);

      if (!Array.isArray(updatedRecords)) {
        throw new Error("The saved records could not be reloaded.");
      }

      setRecords(updatedRecords);
      setStorageError(false);
      setForm(emptyForm);
      setShowForm(false);
      setActiveTab("outgoing");
      setMessage("Shared record created successfully.");
    } catch (error) {
      setMessage(
        error?.message ||
          "Unable to create the shared record. Please try again.",
      );
    }
  }

  // WORKSPACE DISPLAY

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

      {message && (
        <div
          className="finance-coordination-message"
          role="status"
          aria-live="polite"
        >
          {message}
        </div>
      )}

      {storageError && (
        <div className="finance-coordination-message" role="alert">
          Shared-record storage is currently unavailable. New records cannot be
          created until the issue is resolved.
        </div>
      )}

      {/* SUMMARY */}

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

      {/* CREATE SHARED RECORD */}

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
            <label htmlFor="finance-recipient">
              Receiving Department
              <select
                id="finance-recipient"
                value={form.recipient}
                onChange={(event) =>
                  updateForm("recipient", event.target.value)
                }
                required
              >
                <option value="">Select department</option>

                {DEPARTMENTS.map((department) => (
                  <option
                    key={department}
                    value={department}
                    disabled={department === DEPARTMENT}
                  >
                    {department === DEPARTMENT
                      ? `${department} (Current Department)`
                      : department}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="finance-record-type">
              Record Type
              <select
                id="finance-record-type"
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

            <label
              className="finance-coordination-full"
              htmlFor="finance-record-title"
            >
              Record Title
              <input
                id="finance-record-title"
                type="text"
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                placeholder="Enter a clear record title"
                maxLength={150}
                required
              />
            </label>

            <label
              className="finance-coordination-full"
              htmlFor="finance-record-description"
            >
              Description
              <textarea
                id="finance-record-description"
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                placeholder="Explain the information or request being shared"
                rows="4"
                maxLength={3000}
                required
              />
            </label>

            <label
              className="finance-coordination-full"
              htmlFor="finance-related-reference"
            >
              Related Reference (Optional)
              <input
                id="finance-related-reference"
                type="text"
                value={form.relatedReference}
                onChange={(event) =>
                  updateForm("relatedReference", event.target.value)
                }
                placeholder="Invoice, budget or transaction reference"
                maxLength={100}
              />
            </label>

            <label
              className="finance-coordination-full"
              htmlFor="finance-shared-data"
            >
              Additional Shared Information (Optional JSON)
              <textarea
                id="finance-shared-data"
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

            <button type="submit" disabled={storageError}>
              Share Record
            </button>
          </div>
        </form>
      )}

      {/* RECORD FILTERS */}

      <div className="finance-coordination-toolbar">
        <div
          className="finance-coordination-tabs"
          role="tablist"
          aria-label="Shared record filters"
        >
          {[
            { id: "all", label: "All Records" },
            { id: "incoming", label: "Incoming" },
            { id: "outgoing", label: "Outgoing" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? "active" : ""}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          aria-label="Search shared records"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search shared records..."
        />
      </div>

      {/* RECORD TABLE */}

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
                  {storageError
                    ? "Records cannot be displayed because storage could not be read."
                    : "No shared records found."}
                </td>
              </tr>
            ) : (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>{record.reference || "—"}</td>
                  <td>{record.title || "—"}</td>
                  <td>{record.recordType || "—"}</td>
                  <td>{record.fromDepartment || "—"}</td>
                  <td>{getSharedWith(record).join(", ") || "—"}</td>
                  <td>{formatDate(record.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="finance-coordination-view"
                      onClick={() => setSelectedRecord(record)}
                      aria-label={`View shared record ${record.title || record.reference || ""}`}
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

      {/* RECORD DETAILS MODAL */}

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
                autoFocus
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
                {getSharedWith(selectedRecord).join(", ") || "—"}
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
                <p>
                  {selectedRecord.description || "No description provided."}
                </p>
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

                {Array.isArray(selectedRecord.history) &&
                selectedRecord.history.length > 0 ? (
                  selectedRecord.history.map((item, index) => (
                    <div key={`${item.action || "history"}-${index}`}>
                      <span>{item.action || "Update"}</span>

                      <small>
                        {item.department || "Department"} ·{" "}
                        {formatDate(item.date)}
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
