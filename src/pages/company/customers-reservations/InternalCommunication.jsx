import { useEffect, useMemo, useRef, useState } from "react";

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

const INITIAL_FORM = {
  recipient: "",
  recordType: "Customer Information",
  title: "",
  description: "",
  relatedReference: "",
  sharedData: "",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function normalizeText(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function getSharedData(record) {
  const value = record?.sharedData;

  if (!value) return {};

  if (typeof value === "object" && !Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return {};
    }
  }

  return {};
}

function getSharedWith(record) {
  return Array.isArray(record?.sharedWith)
    ? record.sharedWith.filter((department) => typeof department === "string")
    : [];
}

function getRecordKey(record, index) {
  return record?.id || record?.reference || `communication-record-${index}`;
}

function readDepartmentRecords() {
  try {
    const result = readSharedRecords(DEPARTMENT);

    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to read shared department records:", error);

    return null;
  }
}

export default function InternalCommunication() {
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);

  const modalRef = useRef(null);
  const modalCloseRef = useRef(null);
  const shareButtonRef = useRef(null);

  // LOAD AND SUBSCRIBE TO SHARED RECORDS

  useEffect(() => {
    const refreshRecords = () => {
      const latestRecords = readDepartmentRecords();

      if (latestRecords === null) {
        setLoadError(
          "Unable to load shared records. Please refresh the workspace.",
        );
        return;
      }

      setRecords(latestRecords);
      setLoadError("");
    };

    refreshRecords();

    let unsubscribe;

    try {
      unsubscribe = subscribeToSharedRecords(refreshRecords);
    } catch (error) {
      console.error("Unable to subscribe to shared record updates:", error);
    }

    window.addEventListener("storage", refreshRecords);

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }

      window.removeEventListener("storage", refreshRecords);
    };
  }, []);

  // FILTER RECORDS

  const filteredRecords = useMemo(() => {
    const query = normalizeText(search);

    return records.filter((record) => {
      const sharedWith = getSharedWith(record);

      const incoming =
        sharedWith.includes(DEPARTMENT) &&
        record?.fromDepartment !== DEPARTMENT;

      const outgoing = record?.fromDepartment === DEPARTMENT;

      if (activeTab === "incoming" && !incoming) {
        return false;
      }

      if (activeTab === "outgoing" && !outgoing) {
        return false;
      }

      const searchText = [
        record?.reference,
        record?.title,
        record?.description,
        record?.recordType,
        record?.fromDepartment,
        ...sharedWith,
        record?.relatedReference,
      ]
        .filter(Boolean)
        .join(" ");

      return normalizeText(searchText).includes(query);
    });
  }, [records, activeTab, search]);

  const incomingCount = records.filter(
    (record) =>
      getSharedWith(record).includes(DEPARTMENT) &&
      record?.fromDepartment !== DEPARTMENT,
  ).length;

  const outgoingCount = records.filter(
    (record) => record?.fromDepartment === DEPARTMENT,
  ).length;

  // FORM HANDLING

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage("");
    setMessageType("");
  };

  const resetForm = () => {
    setForm({ ...INITIAL_FORM });
    setMessage("");
    setMessageType("");
  };

  const showFeedback = (text, type = "error") => {
    setMessage(text);
    setMessageType(type);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setMessage("");
    setMessageType("");

    const title = form.title.trim();
    const description = form.description.trim();
    const relatedReference = form.relatedReference.trim();

    if (!form.recipient || !title || !description) {
      showFeedback("Please complete the recipient, title and description.");
      return;
    }

    if (!DEPARTMENTS.includes(form.recipient)) {
      showFeedback("Please select a valid receiving department.");
      return;
    }

    if (!RECORD_TYPES.includes(form.recordType)) {
      showFeedback("Please select a valid record type.");
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        showFeedback("Additional information must be valid JSON.");
        return;
      }

      if (
        !sharedData ||
        typeof sharedData !== "object" ||
        Array.isArray(sharedData)
      ) {
        showFeedback("Additional information must be a JSON object.");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: [form.recipient],
        recordType: form.recordType,
        title,
        description,
        relatedReference,
        sharedData,
      });

      const latestRecords = readDepartmentRecords();

      if (latestRecords !== null) {
        setRecords(latestRecords);
      }

      setForm({ ...INITIAL_FORM });
      setShowForm(false);
      setActiveTab("outgoing");

      showFeedback("Record shared successfully.", "success");
    } catch (error) {
      console.error("Unable to create shared record:", error);

      showFeedback(
        error?.message || "Unable to share this record. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ACCESSIBLE RECORD DETAILS MODAL

  useEffect(() => {
    if (!selectedRecord) return;

    const previousFocus = document.activeElement;
    const shareButton = shareButtonRef.current;

    modalCloseRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedRecord(null);
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = modalRef.current?.querySelectorAll(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );

      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      } else if (shareButton?.isConnected) {
        shareButton.focus();
      }
    };
  }, [selectedRecord]);

  const openRecord = (record) => {
    setSelectedRecord(record);
  };

  const closeRecord = () => {
    setSelectedRecord(null);
  };

  return (
    <div className="cr-communication">
      {/* HEADER */}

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
          ref={shareButtonRef}
          type="button"
          className="cr-communication-primary"
          onClick={() => {
            setMessage("");
            setMessageType("");
            setShowForm((previous) => !previous);
          }}
          aria-expanded={showForm}
          aria-controls="cr-communication-share-form"
        >
          {showForm ? "Close Form" : "+ Share a Record"}
        </button>
      </div>

      {/* FEEDBACK */}

      {message && (
        <div
          className={`cr-communication-message ${messageType}`}
          role="status"
          aria-live="polite"
        >
          {message}
        </div>
      )}

      {loadError && (
        <div className="cr-communication-message error" role="alert">
          {loadError}
        </div>
      )}

      {/* SUMMARY */}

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

      {/* CREATE SHARED RECORD */}

      {showForm && (
        <form
          id="cr-communication-share-form"
          className="cr-communication-form"
          onSubmit={handleSubmit}
        >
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
                disabled={isSubmitting}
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
                disabled={isSubmitting}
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
                maxLength={150}
                required
                disabled={isSubmitting}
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
                rows={4}
                maxLength={5000}
                required
                disabled={isSubmitting}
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
                maxLength={100}
                disabled={isSubmitting}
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
                rows={3}
                disabled={isSubmitting}
              />
            </label>
          </div>

          <div className="cr-communication-form-actions">
            <button type="button" onClick={resetForm} disabled={isSubmitting}>
              Clear
            </button>

            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Sharing..." : "Share Record"}
            </button>
          </div>
        </form>
      )}

      {/* RECORD FILTERS AND SEARCH */}

      <div className="cr-communication-toolbar">
        <div
          className="cr-communication-tabs"
          role="group"
          aria-label="Filter shared records"
        >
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
              aria-pressed={activeTab === tab.id}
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
          aria-label="Search shared records"
        />
      </div>

      {/* SHARED RECORDS TABLE */}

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
                <td
                  colSpan={7}
                  className="cr-communication-empty"
                  role="status"
                >
                  No shared records found.
                </td>
              </tr>
            ) : (
              filteredRecords.map((record, index) => (
                <tr key={getRecordKey(record, index)}>
                  <td>{record?.reference || "—"}</td>

                  <td>{record?.title || "Untitled Record"}</td>

                  <td>{record?.recordType || "—"}</td>

                  <td>{record?.fromDepartment || "—"}</td>

                  <td>{getSharedWith(record).join(", ") || "—"}</td>

                  <td>{formatDate(record?.createdAt)}</td>

                  <td>
                    <button
                      type="button"
                      className="cr-communication-view"
                      onClick={() => openRecord(record)}
                      aria-label={`View record ${record?.reference || record?.title || index + 1}`}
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
          className="cr-communication-modal-overlay"
          onClick={closeRecord}
          role="presentation"
        >
          <div
            ref={modalRef}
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
                  {selectedRecord.title || "Untitled Record"}
                </h3>
              </div>

              <button
                ref={modalCloseRef}
                type="button"
                onClick={closeRecord}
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
                {getSharedWith(selectedRecord).join(", ") || "—"}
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

                <p>
                  {selectedRecord.description || "No description provided."}
                </p>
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

                {Array.isArray(selectedRecord.history) &&
                selectedRecord.history.length > 0 ? (
                  selectedRecord.history.map((item, index) => (
                    <div key={`${item?.action || "history"}-${index}`}>
                      <span>{item?.action || "Record updated"}</span>

                      <small>
                        {item?.department || "Department unavailable"}
                        {" · "}
                        {formatDate(item?.date)}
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
