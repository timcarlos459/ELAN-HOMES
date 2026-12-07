import { useCallback, useEffect, useMemo, useState } from "react";

import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./Escalations.css";

const DEPARTMENT = "Customer Service";

const PRIORITIES = ["Normal", "Medium", "High", "Urgent", "Critical"];

const REVIEW_STATUSES = ["Under Review", "In Progress", "Resolved"];

const safeReadRecords = () => {
  try {
    const result = readSharedRecords(DEPARTMENT);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to load escalation records:", error);
    return [];
  }
};

const isEscalation = (record) => {
  if (!record || typeof record !== "object") return false;

  const type = String(record.recordType || "").toLowerCase();
  const title = String(record.title || "").toLowerCase();

  return (
    type.includes("escalation") ||
    title.includes("escalation") ||
    record.escalationDetails?.required === true
  );
};

const getStatus = (record) =>
  String(record.status || "Shared")
    .trim()
    .toLowerCase();

const getPriority = (record) => {
  const priority = String(record.escalationDetails?.priority || "High").trim();

  return PRIORITIES.includes(priority) ? priority : "High";
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function Escalations() {
  const [records, setRecords] = useState(() => safeReadRecords());
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [priority, setPriority] = useState("High");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [isSaving, setIsSaving] = useState(false);

  const refreshRecords = useCallback(() => {
    setRecords(safeReadRecords());
  }, []);

  useEffect(() => {
    return subscribeToSharedRecords(refreshRecords);
  }, [refreshRecords]);

  useEffect(() => {
    if (!selectedRecord) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isSaving) {
        setSelectedRecord(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRecord, isSaving]);

  const escalations = useMemo(() => records.filter(isEscalation), [records]);

  const stats = useMemo(() => {
    const openRecords = escalations.filter(
      (record) => !["resolved", "closed"].includes(getStatus(record)),
    );

    const highPriorityRecords = escalations.filter((record) =>
      ["high", "urgent", "critical"].includes(
        getPriority(record).toLowerCase(),
      ),
    );

    const resolvedRecords = escalations.filter(
      (record) => getStatus(record) === "resolved",
    );

    return {
      total: escalations.length,
      open: openRecords.length,
      highPriority: highPriorityRecords.length,
      resolved: resolvedRecords.length,
    };
  }, [escalations]);

  const filteredEscalations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return escalations.filter((record) => {
      const status = getStatus(record);
      const recordPriority = getPriority(record).toLowerCase();

      const matchesFilter =
        filter === "All" ||
        (filter === "Open" && !["resolved", "closed"].includes(status)) ||
        (filter === "Under Review" && status === "under review") ||
        (filter === "Resolved" && status === "resolved") ||
        (filter === "High Priority" &&
          ["high", "urgent", "critical"].includes(recordPriority));

      const searchText = [
        record.reference,
        record.title,
        record.recordType,
        record.description,
        record.relatedReference,
        record.fromDepartment,
        record.escalationDetails?.reason,
        record.reviewNote,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(query);
    });
  }, [escalations, filter, search]);

  const openReview = (record) => {
    setSelectedRecord(record);
    setReviewNote(record.reviewNote || "");
    setPriority(getPriority(record));
    setMessage("");
  };

  const closeReview = () => {
    if (isSaving) return;

    setSelectedRecord(null);
    setReviewNote("");
    setPriority("High");
  };

  const updateEscalation = (status) => {
    if (!selectedRecord || isSaving) return;

    if (!REVIEW_STATUSES.includes(status)) {
      setMessageType("error");
      setMessage("Please select a valid escalation status.");
      return;
    }

    if (!PRIORITIES.includes(priority)) {
      setMessageType("error");
      setMessage("Please select a valid escalation priority.");
      return;
    }

    if (reviewNote.trim().length > 3000) {
      setMessageType("error");
      setMessage("Review notes cannot exceed 3,000 characters.");
      return;
    }

    const currentRecords = safeReadRecords();

    const latestRecord = currentRecords.find(
      (record) => record.id === selectedRecord.id,
    );

    if (!latestRecord || !isEscalation(latestRecord)) {
      setMessageType("error");
      setMessage(
        "This escalation is no longer available. Refresh the workspace.",
      );
      setSelectedRecord(null);
      refreshRecords();
      return;
    }

    setIsSaving(true);
    setMessage("");

    try {
      const result = updateSharedRecord(selectedRecord.id, {
        status,
        reviewNote: reviewNote.trim(),
        reviewedAt: new Date().toISOString(),
        updatedBy: DEPARTMENT,
        escalationDetails: {
          ...(latestRecord.escalationDetails || {}),
          required: true,
          priority,
        },
      });

      if (result === false || result === null) {
        throw new Error("The escalation update was not saved.");
      }

      const updatedRecords = safeReadRecords();

      const savedRecord = updatedRecords.find(
        (record) =>
          record.id === selectedRecord.id &&
          record.status === status &&
          record.reviewNote === reviewNote.trim(),
      );

      if (!savedRecord) {
        throw new Error(
          "The update could not be verified. Please refresh and check the record.",
        );
      }

      setRecords(updatedRecords);
      setSelectedRecord(null);
      setReviewNote("");
      setPriority("High");
      setMessageType("success");
      setMessage("Escalation review updated successfully.");
    } catch (error) {
      console.error("Unable to update escalation:", error);
      setMessageType("error");
      setMessage(error.message || "Unable to update this escalation.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="esc-workspace">
      <div className="esc-heading">
        <div>
          <span className="esc-eyebrow">CUSTOMER SERVICE DEPARTMENT</span>
          <h2>Escalations</h2>
          <p>
            Monitor serious customer issues, priority matters and cases
            requiring additional management attention.
          </p>
        </div>
      </div>

      <div className="esc-notice">
        <strong>Escalation Management</strong>
        <p>
          This workspace displays escalation records explicitly shared with
          Customer Service. Updating a record does not automatically grant
          access to another department&apos;s private records.
        </p>
      </div>

      {message && !selectedRecord && (
        <div
          className={`esc-feedback ${
            messageType === "error"
              ? "esc-feedback-error"
              : "esc-feedback-success"
          }`}
          role="status"
        >
          {message}
        </div>
      )}

      <div className="esc-stats">
        <div className="esc-stat">
          <span>Total Escalations</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="esc-stat">
          <span>Open</span>
          <strong>{stats.open}</strong>
        </div>

        <div className="esc-stat">
          <span>High Priority</span>
          <strong>{stats.highPriority}</strong>
        </div>

        <div className="esc-stat">
          <span>Resolved</span>
          <strong>{stats.resolved}</strong>
        </div>
      </div>

      <div className="esc-toolbar">
        <input
          type="search"
          placeholder="Search escalations..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search escalation records"
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter escalation records"
        >
          <option value="All">All Escalations</option>
          <option value="Open">Open</option>
          <option value="Under Review">Under Review</option>
          <option value="High Priority">High Priority</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      <div className="esc-list">
        {filteredEscalations.length === 0 ? (
          <div className="esc-empty">
            <span>NO ESCALATIONS</span>
            <h3>No escalation records to display</h3>
            <p>
              Escalation records shared with Customer Service will appear here.
            </p>
          </div>
        ) : (
          filteredEscalations.map((record) => {
            const recordPriority = getPriority(record);
            const recordStatus = record.status || "Shared";

            return (
              <article className="esc-card" key={record.id}>
                <div className="esc-card-top">
                  <div>
                    <span className="esc-reference">
                      {record.reference || "Escalation Record"}
                    </span>

                    <h3>{record.title || "Customer Escalation"}</h3>
                  </div>

                  <div className="esc-badges">
                    <span
                      className={`esc-priority ${recordPriority
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {recordPriority} Priority
                    </span>

                    <span
                      className={`esc-status ${String(recordStatus)
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {recordStatus}
                    </span>
                  </div>
                </div>

                <div className="esc-details">
                  <div>
                    <span>Referred By</span>
                    <strong>{record.fromDepartment || "Not specified"}</strong>
                  </div>

                  <div>
                    <span>Related Reference</span>
                    <strong>{record.relatedReference || "Not provided"}</strong>
                  </div>

                  <div>
                    <span>Date Received</span>
                    <strong>{formatDate(record.createdAt)}</strong>
                  </div>
                </div>

                <div className="esc-description">
                  <span>Escalation Details</span>
                  <p>
                    {record.escalationDetails?.reason ||
                      record.description ||
                      "No escalation reason provided."}
                  </p>
                </div>

                {record.reviewNote && (
                  <div className="esc-review-note">
                    <span>Latest Action / Review Note</span>
                    <p>{record.reviewNote}</p>
                  </div>
                )}

                <div className="esc-card-actions">
                  <button
                    type="button"
                    onClick={() => openReview(record)}
                    aria-label={`Review ${record.title || "escalation"}`}
                  >
                    Review Escalation
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {selectedRecord && (
        <div
          className="esc-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              closeReview();
            }
          }}
        >
          <div
            className="esc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="esc-modal-title"
            aria-describedby="esc-modal-description"
          >
            <div className="esc-modal-heading">
              <div>
                <span className="esc-eyebrow">ESCALATION REVIEW</span>

                <h2 id="esc-modal-title">
                  {selectedRecord.title || "Customer Escalation"}
                </h2>

                <p id="esc-modal-description">
                  Update the priority, document your review and record the
                  current escalation status.
                </p>
              </div>

              <button
                type="button"
                onClick={closeReview}
                aria-label="Close review"
                disabled={isSaving}
              >
                ×
              </button>
            </div>

            {message && (
              <div
                className={`esc-feedback ${
                  messageType === "error"
                    ? "esc-feedback-error"
                    : "esc-feedback-success"
                }`}
                role="status"
              >
                {message}
              </div>
            )}

            <label htmlFor="esc-priority">Escalation Priority</label>

            <select
              id="esc-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              disabled={isSaving}
            >
              {PRIORITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <label htmlFor="esc-review-note">Review Notes / Action Taken</label>

            <textarea
              id="esc-review-note"
              rows="5"
              maxLength={3000}
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Record the escalation findings, actions taken or next steps..."
              disabled={isSaving}
            />

            <span className="esc-character-count">
              {reviewNote.length}/3000 characters
            </span>

            <div className="esc-modal-actions">
              {REVIEW_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={status === "Resolved" ? "esc-resolve-button" : ""}
                  onClick={() => updateEscalation(status)}
                  disabled={isSaving}
                >
                  {isSaving
                    ? "Saving..."
                    : status === "Resolved"
                      ? "Resolve Escalation"
                      : status}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="esc-notice">
        <strong>Record Management Reminder</strong>
        <p>
          Review notes and status changes are stored through the department
          shared-record system. Production use will require authenticated
          employee permissions and backend audit controls.
        </p>
      </div>
    </section>
  );
}

export default Escalations;
