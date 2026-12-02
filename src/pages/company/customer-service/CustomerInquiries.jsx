import { useEffect, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./CustomerInquiries.css";

const DEPARTMENT = "Customer Service";

function CustomerInquiries() {
  const [records, setRecords] = useState(() => readSharedRecords(DEPARTMENT));
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT));
    };

    const unsubscribe = subscribeToSharedRecords(refreshRecords);

    return unsubscribe;
  }, []);

  const handleStatusUpdate = (record, status) => {
    const updated = updateSharedRecord(record.id, {
      status,
      updatedBy: DEPARTMENT,
      reviewNote: reviewNote.trim(),
      reviewedAt: new Date().toISOString(),
    });

    if (updated) {
      setSelectedRecord(updated);
      setReviewNote("");
    }
  };

  const filteredRecords = records.filter((record) => {
    const matchesFilter = filter === "All" || record.status === filter;

    const searchText = [
      record.title,
      record.description,
      record.reference,
      record.relatedReference,
      record.fromDepartment,
    ]
      .join(" ")
      .toLowerCase();

    return matchesFilter && searchText.includes(search.toLowerCase());
  });

  const pendingCount = records.filter(
    (record) => record.status === "Shared" || record.status === "Under Review",
  ).length;

  const resolvedCount = records.filter(
    (record) => record.status === "Resolved",
  ).length;

  return (
    <div className="ci-workspace">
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
          <span>Resolved</span>
          <strong>{resolvedCount}</strong>
        </div>
      </div>

      <div className="ci-toolbar">
        <input
          type="search"
          placeholder="Search inquiries..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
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
                  <span className="ci-reference">{record.reference}</span>
                  <h3>{record.title}</h3>
                </div>

                <span
                  className={`ci-status ${String(record.status)
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}
                >
                  {record.status}
                </span>
              </div>

              <p className="ci-description">
                {record.description || "No description provided."}
              </p>

              <div className="ci-record-meta">
                <span>
                  <strong>Referred by:</strong> {record.fromDepartment}
                </span>

                <span>
                  <strong>Reference:</strong>{" "}
                  {record.relatedReference || "Not provided"}
                </span>

                <span>
                  <strong>Received:</strong>{" "}
                  {record.createdAt
                    ? new Date(record.createdAt).toLocaleDateString("en-KE")
                    : "Date unavailable"}
                </span>
              </div>

              <div className="ci-record-actions">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRecord(record);
                    setReviewNote(record.reviewNote || "");
                  }}
                >
                  Review Record
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {selectedRecord && (
        <div className="ci-modal-overlay">
          <div className="ci-modal">
            <div className="ci-modal-heading">
              <div>
                <span className="ci-eyebrow">RECORD REVIEW</span>
                <h2>{selectedRecord.title}</h2>
              </div>

              <button
                type="button"
                className="ci-close"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <div className="ci-review-details">
              <p>
                <strong>Reference:</strong> {selectedRecord.reference}
              </p>
              <p>
                <strong>Referred by:</strong> {selectedRecord.fromDepartment}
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

            <label htmlFor="ci-review-note">Review note</label>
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
                onClick={() =>
                  handleStatusUpdate(selectedRecord, "Under Review")
                }
              >
                Mark Under Review
              </button>

              <button
                type="button"
                className="ci-resolve-button"
                onClick={() => handleStatusUpdate(selectedRecord, "Resolved")}
              >
                Mark Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerInquiries;
