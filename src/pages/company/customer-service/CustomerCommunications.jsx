import { useEffect, useMemo, useRef, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./CustomerCommunications.css";

const DEPARTMENT = "Customer Service";

const safeText = (value, fallback = "") =>
  typeof value === "string" ? value : fallback;

const getStatus = (record) =>
  safeText(record?.status, "Shared").trim() || "Shared";

const isCommunicationRecord = (record) => {
  const type = safeText(record?.recordType).toLowerCase();
  const title = safeText(record?.title).toLowerCase();

  return (
    type.includes("communication") ||
    type.includes("message") ||
    title.includes("communication") ||
    title.includes("message")
  );
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

function CustomerCommunications() {
  const [records, setRecords] = useState(() => {
    try {
      return readSharedRecords(DEPARTMENT) || [];
    } catch {
      return [];
    }
  });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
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

  const communications = useMemo(
    () => records.filter(isCommunicationRecord),
    [records],
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return communications.filter((record) => {
      const status = getStatus(record);

      const matchesFilter =
        filter === "All" || status.toLowerCase() === filter.toLowerCase();

      const searchText = [
        record.title,
        record.description,
        record.recordType,
        record.reference,
        record.relatedReference,
        record.fromDepartment,
        record.status,
      ]
        .map((value) => safeText(value))
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(query);
    });
  }, [communications, filter, search]);

  const getCount = (status) =>
    communications.filter(
      (record) => getStatus(record).toLowerCase() === status.toLowerCase(),
    ).length;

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

  const saveReview = () => {
    if (!selectedRecord?.id) {
      setFeedbackType("error");
      setFeedback("This communication has no valid record ID.");
      return;
    }

    try {
      const matchingRecords = records.filter(
        (record) => String(record.id) === String(selectedRecord.id),
      );

      if (matchingRecords.length !== 1) {
        setFeedbackType("error");
        setFeedback(
          "The communication could not be uniquely identified. Refresh the records and try again.",
        );
        return;
      }

      if (!isCommunicationRecord(matchingRecords[0])) {
        setFeedbackType("error");
        setFeedback("This record is no longer classified as a communication.");
        return;
      }

      updateSharedRecord(selectedRecord.id, {
        reviewNote: reviewNote.trim(),
        reviewedAt: new Date().toISOString(),
        updatedBy: DEPARTMENT,
      });

      setFeedbackType("success");
      setFeedback("Communication review saved successfully.");

      closeReview();

      try {
        setRecords(readSharedRecords(DEPARTMENT) || []);
      } catch {
        // The shared-record subscription can refresh the list later.
      }
    } catch {
      setFeedbackType("error");
      setFeedback("Unable to save the communication review. Please try again.");
    }
  };

  return (
    <section className="comm-workspace">
      <div className="comm-heading">
        <div>
          <span className="comm-eyebrow">CUSTOMER SERVICE DEPARTMENT</span>

          <h2>Customer Communications</h2>

          <p>
            Review communication records explicitly shared with Customer Service
            by authorised departments.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`comm-feedback ${feedbackType}`}
          role="status"
          aria-live="polite"
        >
          {feedback}
        </div>
      )}

      <div className="comm-stats">
        <div className="comm-stat-card">
          <span>Total Communications</span>
          <strong>{communications.length}</strong>
        </div>

        <div className="comm-stat-card">
          <span>Shared</span>
          <strong>{getCount("Shared")}</strong>
        </div>

        <div className="comm-stat-card">
          <span>Under Review</span>
          <strong>{getCount("Under Review")}</strong>
        </div>

        <div className="comm-stat-card">
          <span>Resolved</span>
          <strong>{getCount("Resolved")}</strong>
        </div>
      </div>

      <div className="comm-toolbar">
        <input
          type="search"
          aria-label="Search communications"
          placeholder="Search communications..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter communications by status"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="All">All Communications</option>
          <option value="Shared">Shared</option>
          <option value="Under Review">Under Review</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      <div className="comm-list">
        {filteredRecords.length === 0 ? (
          <div className="comm-empty">
            <span>✉</span>
            <h3>No Communication Records</h3>
            <p>
              Communication records shared with Customer Service will appear
              here.
            </p>
          </div>
        ) : (
          filteredRecords.map((record) => {
            const status = getStatus(record);
            const statusClass = status
              .toLowerCase()
              .trim()
              .replace(/\s+/g, "-");

            return (
              <article className="comm-card" key={record.id}>
                <div className="comm-card-top">
                  <div>
                    <span className="comm-reference">
                      {safeText(record.reference, "Communication Record")}
                    </span>

                    <h3>{safeText(record.title, "Customer Communication")}</h3>
                  </div>

                  <span className={`comm-status ${statusClass}`}>{status}</span>
                </div>

                <p className="comm-description">
                  {safeText(record.description, "No description provided.")}
                </p>

                <div className="comm-details">
                  <div>
                    <span>Record Type</span>
                    <strong>
                      {safeText(record.recordType, "Communication")}
                    </strong>
                  </div>

                  <div>
                    <span>Shared By</span>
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
                    <span>Date Shared</span>
                    <strong>{formatDate(record.createdAt)}</strong>
                  </div>
                </div>

                {record.reviewNote && (
                  <div className="comm-review-note">
                    <strong>Latest Review Note</strong>
                    <p>{safeText(record.reviewNote)}</p>
                  </div>
                )}

                <div className="comm-card-actions">
                  <button type="button" onClick={() => openReview(record)}>
                    Review Communication
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {selectedRecord && (
        <div
          className="comm-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeReview();
            }
          }}
        >
          <div
            className="comm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="comm-modal-title"
          >
            <div className="comm-modal-heading">
              <div>
                <span className="comm-eyebrow">COMMUNICATION REVIEW</span>

                <h3 id="comm-modal-title">
                  {safeText(selectedRecord.title, "Customer Communication")}
                </h3>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeReview}
                aria-label="Close communication review"
              >
                ×
              </button>
            </div>

            <label htmlFor="comm-review-note">Review Notes</label>

            <textarea
              id="comm-review-note"
              rows="5"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Enter communication review notes..."
            />

            <div className="comm-modal-actions">
              <button
                type="button"
                className="comm-cancel"
                onClick={closeReview}
              >
                Cancel
              </button>

              <button type="button" className="comm-save" onClick={saveReview}>
                Save Review
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="comm-data-note">
        Communication records are currently managed through the shared
        department records prototype. Backend permissions and permanent audit
        history will be implemented during backend development.
      </p>
    </section>
  );
}

export default CustomerCommunications;
