import { useEffect, useMemo, useRef, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./ComplaintsIssues.css";

const DEPARTMENT = "Customer Service";

const safeText = (value, fallback = "") =>
  typeof value === "string" ? value : fallback;

const getStatus = (record) =>
  safeText(record?.status, "Shared").trim().toLowerCase() || "shared";

const isComplaint = (record) => {
  const type = safeText(record?.recordType).toLowerCase();
  const title = safeText(record?.title).toLowerCase();

  return (
    type.includes("complaint") ||
    type.includes("issue") ||
    title.includes("complaint") ||
    title.includes("issue")
  );
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-KE");
};

function ComplaintsIssues() {
  const [records, setRecords] = useState(() => {
    try {
      return readSharedRecords(DEPARTMENT) || [];
    } catch {
      return [];
    }
  });

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  const closeButtonRef = useRef(null);

  useEffect(() => {
    const refreshRecords = () => {
      try {
        setRecords(readSharedRecords(DEPARTMENT) || []);
      } catch {
        setRecords([]);
      }
    };

    const unsubscribe = subscribeToSharedRecords(refreshRecords);

    return typeof unsubscribe === "function" ? unsubscribe : undefined;
  }, []);

  const complaints = useMemo(() => records.filter(isComplaint), [records]);

  const filteredComplaints = useMemo(() => {
    const query = search.trim().toLowerCase();

    return complaints.filter((record) => {
      const status = getStatus(record);

      const matchesFilter =
        filter === "All" ||
        (filter === "Open" && !["resolved", "closed"].includes(status)) ||
        (filter === "Under Review" && status === "under review") ||
        (filter === "Resolved" && status === "resolved");

      const searchText = [
        record.reference,
        record.title,
        record.recordType,
        record.description,
        record.relatedReference,
        record.fromDepartment,
        record.status,
      ]
        .map((value) => safeText(value))
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(query);
    });
  }, [complaints, filter, search]);

  const stats = useMemo(
    () => ({
      total: complaints.length,

      open: complaints.filter(
        (record) => !["resolved", "closed"].includes(getStatus(record)),
      ).length,

      reviewing: complaints.filter(
        (record) => getStatus(record) === "under review",
      ).length,

      resolved: complaints.filter((record) => getStatus(record) === "resolved")
        .length,
    }),
    [complaints],
  );

  const closeReview = () => {
    setSelectedRecord(null);
    setReviewNote("");
  };

  useEffect(() => {
    if (!selectedRecord) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeReview();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedRecord]);

  const openReview = (record) => {
    setFeedback("");
    setSelectedRecord(record);
    setReviewNote(safeText(record.reviewNote));
  };

  const updateStatus = (record, status) => {
    if (!record?.id) {
      setFeedbackType("error");
      setFeedback("This complaint does not have a valid record ID.");
      return;
    }

    try {
      const matchingRecords = records.filter(
        (item) => String(item.id) === String(record.id),
      );

      if (matchingRecords.length !== 1) {
        setFeedbackType("error");
        setFeedback(
          "The complaint could not be uniquely identified. Refresh the records and try again.",
        );
        return;
      }

      const currentRecord = matchingRecords[0];

      if (!isComplaint(currentRecord)) {
        setFeedbackType("error");
        setFeedback("This record is no longer classified as a complaint.");
        return;
      }

      updateSharedRecord(record.id, {
        status,
        reviewNote: reviewNote.trim(),
        reviewedAt: new Date().toISOString(),
        updatedBy: DEPARTMENT,
      });

      setFeedbackType("success");
      setFeedback(`Complaint marked as ${status}.`);

      closeReview();

      try {
        setRecords(readSharedRecords(DEPARTMENT) || []);
      } catch {
        // The shared-record subscription can refresh the list later.
      }
    } catch {
      setFeedbackType("error");
      setFeedback("Unable to update this complaint. Please try again.");
    }
  };

  return (
    <section className="ciw-workspace">
      <div className="ciw-heading">
        <div>
          <span className="ciw-eyebrow">CUSTOMER SERVICE</span>
          <h2>Complaints & Issues</h2>
          <p>
            Review complaints and service issues formally referred to the
            Customer Service department.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`ciw-feedback ${feedbackType}`}
          role="status"
          aria-live="polite"
        >
          {feedback}
        </div>
      )}

      <div className="ciw-stats">
        <div className="ciw-stat">
          <span>Total Complaints</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="ciw-stat">
          <span>Open</span>
          <strong>{stats.open}</strong>
        </div>

        <div className="ciw-stat">
          <span>Under Review</span>
          <strong>{stats.reviewing}</strong>
        </div>

        <div className="ciw-stat">
          <span>Resolved</span>
          <strong>{stats.resolved}</strong>
        </div>
      </div>

      <div className="ciw-toolbar">
        <input
          type="search"
          aria-label="Search complaints"
          placeholder="Search complaints..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter complaints by status"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="All">All Complaints</option>
          <option value="Open">Open</option>
          <option value="Under Review">Under Review</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      <div className="ciw-list">
        {filteredComplaints.length === 0 ? (
          <div className="ciw-empty">
            <span>NO COMPLAINT RECORDS</span>
            <h3>No complaints to display</h3>
            <p>Complaints shared with Customer Service will appear here.</p>
          </div>
        ) : (
          filteredComplaints.map((record) => {
            const status = safeText(record.status, "Shared");
            const statusClass = status
              .toLowerCase()
              .trim()
              .replace(/\s+/g, "-");

            return (
              <article className="ciw-card" key={record.id}>
                <div className="ciw-card-top">
                  <div>
                    <span className="ciw-reference">
                      {safeText(record.reference, "Complaint Record")}
                    </span>

                    <h3>{safeText(record.title, "Customer Complaint")}</h3>
                  </div>

                  <span className={`ciw-status ${statusClass}`}>{status}</span>
                </div>

                <div className="ciw-details">
                  <div>
                    <span>Record Type</span>
                    <strong>{safeText(record.recordType, "Complaint")}</strong>
                  </div>

                  <div>
                    <span>Referred By</span>
                    <strong>
                      {safeText(record.fromDepartment, "Company Department")}
                    </strong>
                  </div>

                  <div>
                    <span>Related Reference</span>
                    <strong>
                      {safeText(record.relatedReference, "Not provided")}
                    </strong>
                  </div>

                  <div>
                    <span>Date Received</span>
                    <strong>{formatDate(record.createdAt)}</strong>
                  </div>
                </div>

                <div className="ciw-description">
                  <span>Complaint Details</span>
                  <p>
                    {safeText(record.description, "No description provided.")}
                  </p>
                </div>

                {record.reviewNote && (
                  <div className="ciw-review-note">
                    <span>Latest Review Note</span>
                    <p>{safeText(record.reviewNote)}</p>
                  </div>
                )}

                <div className="ciw-card-actions">
                  <button type="button" onClick={() => openReview(record)}>
                    Review Complaint
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {selectedRecord && (
        <div
          className="ciw-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeReview();
            }
          }}
        >
          <div
            className="ciw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ciw-modal-title"
          >
            <div className="ciw-modal-heading">
              <div>
                <span className="ciw-eyebrow">COMPLAINT REVIEW</span>

                <h2 id="ciw-modal-title">
                  {safeText(selectedRecord.title, "Customer Complaint")}
                </h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeReview}
                aria-label="Close complaint review"
              >
                ×
              </button>
            </div>

            <label htmlFor="ciw-review-note">Review Notes</label>

            <textarea
              id="ciw-review-note"
              rows="5"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Record the findings, action taken or next steps..."
            />

            <div className="ciw-modal-actions">
              <button
                type="button"
                onClick={() => updateStatus(selectedRecord, "Under Review")}
              >
                Mark Under Review
              </button>

              <button
                type="button"
                className="ciw-resolve-button"
                onClick={() => updateStatus(selectedRecord, "Resolved")}
              >
                Mark Resolved
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="ciw-data-note">
        Complaint records are currently managed through the shared department
        records prototype. Authoritative access control and permanent record
        history will be enforced by the backend.
      </p>
    </section>
  );
}

export default ComplaintsIssues;
