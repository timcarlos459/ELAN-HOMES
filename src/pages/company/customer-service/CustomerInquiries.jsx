import { useCallback, useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./CustomerInquiries.css";

const DEPARTMENT = "Customer Service";

const safeReadRecords = () => {
  try {
    const result = readSharedRecords(DEPARTMENT);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to load customer inquiries:", error);
    return [];
  }
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function CustomerInquiries() {
  const [records, setRecords] = useState(() => safeReadRecords());
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const refreshRecords = useCallback(() => {
    setRecords(safeReadRecords());
  }, []);

  useEffect(() => {
    return subscribeToSharedRecords(refreshRecords);
  }, [refreshRecords]);

  useEffect(() => {
    if (!selectedRecord) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedRecord(null);
        setReviewNote("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRecord]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const status = String(record.status || "Shared");

      const matchesFilter = filter === "All" || status === filter;

      const searchText = [
        record.title,
        record.description,
        record.reference,
        record.relatedReference,
        record.fromDepartment,
        record.customerName,
        record.customer?.fullName,
        record.customer?.name,
        record.customerEmail,
        record.customerPhone,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(query);
    });
  }, [records, filter, search]);

  const pendingCount = records.filter((record) =>
    ["Shared", "Under Review"].includes(String(record.status || "Shared")),
  ).length;

  const resolvedCount = records.filter(
    (record) => record.status === "Resolved",
  ).length;

  const sharedCount = records.filter(
    (record) => !record.status || record.status === "Shared",
  ).length;

  const openReview = (record) => {
    setSelectedRecord(record);
    setReviewNote(record.reviewNote || "");
    setFeedback("");
  };

  const closeReview = () => {
    setSelectedRecord(null);
    setReviewNote("");
  };

  const handleStatusUpdate = (status) => {
    if (!selectedRecord?.id) {
      setFeedback("This record does not have a valid reference.");
      return;
    }

    const latestRecords = safeReadRecords();
    const stillExists = latestRecords.some(
      (record) => record.id === selectedRecord.id,
    );

    if (!stillExists) {
      setFeedback(
        "This record is no longer available. Refresh the workspace and try again.",
      );
      setRecords(latestRecords);
      return;
    }

    try {
      const updated = updateSharedRecord(selectedRecord.id, {
        status,
        updatedBy: DEPARTMENT,
        reviewNote: reviewNote.trim(),
        reviewedAt: new Date().toISOString(),
      });

      if (!updated) {
        setFeedback("The record could not be updated. Please try again.");
        refreshRecords();
        return;
      }

      setRecords(safeReadRecords());
      closeReview();
      setFeedback("Inquiry record updated successfully.");
    } catch (error) {
      console.error("Unable to update inquiry:", error);
      setFeedback("Unable to save the review. Please try again.");
    }
  };

  return (
    <section className="ci-workspace">
      <div className="ci-intro">
        <div>
          <span className="ci-eyebrow">CUSTOMER SERVICE</span>
          <h2>Customer Inquiries</h2>
          <p>
            Review and manage customer-related matters explicitly referred to
            Customer Service by authorised departments.
          </p>
        </div>
      </div>

      <div className="ci-stats">
        <div className="ci-stat-card">
          <span>Total Referred Records</span>
          <strong>{records.length}</strong>
        </div>

        <div className="ci-stat-card">
          <span>Awaiting Attention</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="ci-stat-card">
          <span>Newly Shared</span>
          <strong>{sharedCount}</strong>
        </div>

        <div className="ci-stat-card">
          <span>Resolved</span>
          <strong>{resolvedCount}</strong>
        </div>
      </div>

      {feedback && (
        <p className="ci-feedback" role="status">
          {feedback}
        </p>
      )}

      <div className="ci-toolbar">
        <input
          type="search"
          aria-label="Search customer inquiries"
          placeholder="Search inquiries..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter inquiry records"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="All">All Records</option>
          <option value="Shared">Newly Shared</option>
          <option value="Under Review">Under Review</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      <div className="ci-record-list">
        {filteredRecords.length === 0 ? (
          <div className="ci-empty">
            <h3>No referred inquiries found</h3>
            <p>Records shared with Customer Service will appear here.</p>
          </div>
        ) : (
          filteredRecords.map((record) => (
            <article className="ci-record-card" key={record.id}>
              <div className="ci-record-top">
                <div>
                  <span className="ci-reference">
                    {record.reference || "Reference unavailable"}
                  </span>

                  <h3>{record.title || "Untitled inquiry"}</h3>
                </div>

                <span
                  className={`ci-status ${String(record.status || "Shared")
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {record.status || "Shared"}
                </span>
              </div>

              <p className="ci-description">
                {record.description || "No description provided."}
              </p>

              <div className="ci-record-meta">
                <span>
                  <strong>Referred by:</strong>{" "}
                  {record.fromDepartment || "Department unavailable"}
                </span>

                <span>
                  <strong>Reference:</strong>{" "}
                  {record.relatedReference || "Not provided"}
                </span>

                <span>
                  <strong>Received:</strong> {formatDate(record.createdAt)}
                </span>
              </div>

              {record.reviewNote && (
                <div className="ci-existing-note">
                  <strong>Latest Review Note</strong>
                  <p>{record.reviewNote}</p>
                </div>
              )}

              <div className="ci-record-actions">
                <button type="button" onClick={() => openReview(record)}>
                  Review Record
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {selectedRecord && (
        <div className="ci-modal-overlay" onClick={closeReview}>
          <div
            className="ci-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ci-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ci-modal-heading">
              <div>
                <span className="ci-eyebrow">RECORD REVIEW</span>
                <h2 id="ci-modal-title">
                  {selectedRecord.title || "Customer Inquiry"}
                </h2>
              </div>

              <button
                type="button"
                className="ci-close"
                onClick={closeReview}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <div className="ci-review-details">
              <p>
                <strong>Reference:</strong>{" "}
                {selectedRecord.reference || "Unavailable"}
              </p>

              <p>
                <strong>Referred by:</strong>{" "}
                {selectedRecord.fromDepartment || "Unavailable"}
              </p>

              <p>
                <strong>Description:</strong>{" "}
                {selectedRecord.description || "Not provided"}
              </p>

              <p>
                <strong>Related reference:</strong>{" "}
                {selectedRecord.relatedReference || "Not provided"}
              </p>
            </div>

            <label htmlFor="ci-review-note">Review Note</label>

            <textarea
              id="ci-review-note"
              rows="4"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Record your findings or action taken..."
            />

            <div className="ci-modal-actions">
              <button
                type="button"
                onClick={() => handleStatusUpdate("Under Review")}
              >
                Mark Under Review
              </button>

              <button
                type="button"
                className="ci-resolve-button"
                onClick={() => handleStatusUpdate("Resolved")}
              >
                Mark Resolved
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="ci-data-note">
        These records are shared with Customer Service through the department
        records system. Updates currently use browser storage and will be
        connected to secure company records during backend integration.
      </p>
    </section>
  );
}

export default CustomerInquiries;
