import { useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./ComplaintsIssues.css";

const DEPARTMENT = "Customer Service";

const isComplaint = (record) => {
  const type = String(record.recordType || "").toLowerCase();
  const title = String(record.title || "").toLowerCase();

  return (
    type.includes("complaint") ||
    type.includes("issue") ||
    title.includes("complaint") ||
    title.includes("issue")
  );
};

function ComplaintsIssues() {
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

  const complaints = useMemo(() => records.filter(isComplaint), [records]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((record) => {
      const status = String(record.status || "Shared").toLowerCase();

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
      ]
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(search.toLowerCase());
    });
  }, [complaints, filter, search]);

  const updateStatus = (record, status) => {
    updateSharedRecord(record.id, {
      status,
      reviewNote: reviewNote.trim(),
      reviewedAt: new Date().toISOString(),
      updatedBy: DEPARTMENT,
    });

    setSelectedRecord(null);
    setReviewNote("");
  };

  const openReview = (record) => {
    setSelectedRecord(record);
    setReviewNote(record.reviewNote || "");
  };

  const stats = {
    total: complaints.length,
    open: complaints.filter(
      (record) =>
        !["resolved", "closed"].includes(
          String(record.status || "Shared").toLowerCase(),
        ),
    ).length,
    reviewing: complaints.filter(
      (record) => String(record.status || "").toLowerCase() === "under review",
    ).length,
    resolved: complaints.filter(
      (record) => String(record.status || "").toLowerCase() === "resolved",
    ).length,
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
          placeholder="Search complaints..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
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
          filteredComplaints.map((record) => (
            <article className="ciw-card" key={record.id}>
              <div className="ciw-card-top">
                <div>
                  <span className="ciw-reference">
                    {record.reference || "Complaint Record"}
                  </span>
                  <h3>{record.title || "Customer Complaint"}</h3>
                </div>

                <span
                  className={`ciw-status ${String(record.status || "Shared")
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {record.status || "Shared"}
                </span>
              </div>

              <div className="ciw-details">
                <div>
                  <span>Record Type</span>
                  <strong>{record.recordType || "Complaint"}</strong>
                </div>

                <div>
                  <span>Referred By</span>
                  <strong>
                    {record.fromDepartment || "Company Department"}
                  </strong>
                </div>

                <div>
                  <span>Related Reference</span>
                  <strong>{record.relatedReference || "Not provided"}</strong>
                </div>

                <div>
                  <span>Date Received</span>
                  <strong>
                    {record.createdAt
                      ? new Date(record.createdAt).toLocaleDateString("en-KE")
                      : "Not available"}
                  </strong>
                </div>
              </div>

              <div className="ciw-description">
                <span>Complaint Details</span>
                <p>{record.description || "No description provided."}</p>
              </div>

              {record.reviewNote && (
                <div className="ciw-review-note">
                  <span>Latest Review Note</span>
                  <p>{record.reviewNote}</p>
                </div>
              )}

              <div className="ciw-card-actions">
                <button type="button" onClick={() => openReview(record)}>
                  Review Complaint
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {selectedRecord && (
        <div
          className="ciw-modal-backdrop"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="ciw-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ciw-modal-heading">
              <div>
                <span className="ciw-eyebrow">COMPLAINT REVIEW</span>
                <h2>{selectedRecord.title || "Customer Complaint"}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close review"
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
    </section>
  );
}

export default ComplaintsIssues;
