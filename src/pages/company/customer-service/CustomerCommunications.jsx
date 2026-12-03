import { useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./CustomerCommunications.css";

const DEPARTMENT = "Customer Service";

const isCommunicationRecord = (record) => {
  const type = String(record.recordType || "").toLowerCase();
  const title = String(record.title || "").toLowerCase();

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
  const [records, setRecords] = useState(() => readSharedRecords(DEPARTMENT));
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT));
    };

    return subscribeToSharedRecords(refreshRecords);
  }, []);

  const communications = useMemo(
    () => records.filter(isCommunicationRecord),
    [records],
  );

  const filteredRecords = useMemo(() => {
    return communications.filter((record) => {
      const matchesFilter =
        filter === "All" ||
        String(record.status || "").toLowerCase() === filter.toLowerCase();

      const searchText = [
        record.title,
        record.description,
        record.recordType,
        record.reference,
        record.relatedReference,
        record.fromDepartment,
      ]
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(search.toLowerCase());
    });
  }, [communications, filter, search]);

  const openReview = (record) => {
    setSelectedRecord(record);
    setReviewNote(record.reviewNote || "");
  };

  const saveReview = () => {
    if (!selectedRecord) return;

    updateSharedRecord(selectedRecord.id, {
      reviewNote: reviewNote.trim(),
      reviewedAt: new Date().toISOString(),
      updatedBy: DEPARTMENT,
    });

    setSelectedRecord(null);
    setReviewNote("");
  };

  const getCount = (status) =>
    communications.filter(
      (record) =>
        String(record.status || "").toLowerCase() === status.toLowerCase(),
    ).length;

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
          placeholder="Search communications..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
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
          filteredRecords.map((record) => (
            <article className="comm-card" key={record.id}>
              <div className="comm-card-top">
                <div>
                  <span className="comm-reference">
                    {record.reference || "Communication Record"}
                  </span>
                  <h3>{record.title}</h3>
                </div>

                <span
                  className={`comm-status ${String(record.status || "Shared")
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {record.status || "Shared"}
                </span>
              </div>

              <p className="comm-description">
                {record.description || "No description provided."}
              </p>

              <div className="comm-details">
                <div>
                  <span>Record Type</span>
                  <strong>{record.recordType || "Communication"}</strong>
                </div>

                <div>
                  <span>Shared By</span>
                  <strong>{record.fromDepartment}</strong>
                </div>

                <div>
                  <span>Related Reference</span>
                  <strong>{record.relatedReference || "Not provided"}</strong>
                </div>

                <div>
                  <span>Date Shared</span>
                  <strong>{formatDate(record.createdAt)}</strong>
                </div>
              </div>

              {record.reviewNote && (
                <div className="comm-review-note">
                  <strong>Latest Review Note</strong>
                  <p>{record.reviewNote}</p>
                </div>
              )}

              <div className="comm-card-actions">
                <button type="button" onClick={() => openReview(record)}>
                  Review Communication
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {selectedRecord && (
        <div
          className="comm-modal-backdrop"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="comm-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="comm-modal-heading">
              <div>
                <span className="comm-eyebrow">COMMUNICATION REVIEW</span>
                <h3>{selectedRecord.title}</h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close review"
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
                onClick={() => setSelectedRecord(null)}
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
    </section>
  );
}

export default CustomerCommunications;
