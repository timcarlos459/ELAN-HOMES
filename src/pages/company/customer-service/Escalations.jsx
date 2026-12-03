import { useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./Escalations.css";

const DEPARTMENT = "Customer Service";

const isEscalation = (record) => {
  const type = String(record.recordType || "").toLowerCase();
  const title = String(record.title || "").toLowerCase();

  return (
    type.includes("escalation") ||
    title.includes("escalation") ||
    record.escalationDetails?.required === true
  );
};

function Escalations() {
  const [records, setRecords] = useState(() => readSharedRecords(DEPARTMENT));
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [priority, setPriority] = useState("High");

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT));
    };

    return subscribeToSharedRecords(refreshRecords);
  }, []);

  const escalations = useMemo(() => records.filter(isEscalation), [records]);

  const filteredEscalations = useMemo(() => {
    return escalations.filter((record) => {
      const status = String(record.status || "Shared").toLowerCase();
      const recordPriority = String(
        record.escalationDetails?.priority || "High",
      ).toLowerCase();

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
      ]
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(search.toLowerCase());
    });
  }, [escalations, filter, search]);

  const stats = {
    total: escalations.length,
    open: escalations.filter(
      (record) =>
        !["resolved", "closed"].includes(
          String(record.status || "Shared").toLowerCase(),
        ),
    ).length,
    highPriority: escalations.filter((record) =>
      ["high", "urgent", "critical"].includes(
        String(record.escalationDetails?.priority || "High").toLowerCase(),
      ),
    ).length,
    resolved: escalations.filter(
      (record) => String(record.status || "").toLowerCase() === "resolved",
    ).length,
  };

  const openReview = (record) => {
    setSelectedRecord(record);
    setReviewNote(record.reviewNote || "");
    setPriority(record.escalationDetails?.priority || "High");
  };

  const updateEscalation = (status) => {
    if (!selectedRecord) return;

    updateSharedRecord(selectedRecord.id, {
      status,
      reviewNote: reviewNote.trim(),
      reviewedAt: new Date().toISOString(),
      updatedBy: DEPARTMENT,
      escalationDetails: {
        ...(selectedRecord.escalationDetails || {}),
        required: true,
        priority,
      },
    });

    setSelectedRecord(null);
    setReviewNote("");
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
          access to another department's private records.
        </p>
      </div>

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
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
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
            const recordPriority = record.escalationDetails?.priority || "High";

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
                      className={`esc-priority ${String(recordPriority)
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {recordPriority} Priority
                    </span>

                    <span
                      className={`esc-status ${String(record.status || "Shared")
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {record.status || "Shared"}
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
                    <strong>
                      {record.createdAt
                        ? new Date(record.createdAt).toLocaleDateString("en-KE")
                        : "Not available"}
                    </strong>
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
                  <button type="button" onClick={() => openReview(record)}>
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
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="esc-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="esc-modal-heading">
              <div>
                <span className="esc-eyebrow">ESCALATION REVIEW</span>
                <h2>{selectedRecord.title || "Customer Escalation"}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <label htmlFor="esc-priority">Escalation Priority</label>

            <select
              id="esc-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              <option value="Normal">Normal</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
              <option value="Critical">Critical</option>
            </select>

            <label htmlFor="esc-review-note">Review Notes / Action Taken</label>

            <textarea
              id="esc-review-note"
              rows="5"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Record the escalation findings, actions taken or next steps..."
            />

            <div className="esc-modal-actions">
              <button
                type="button"
                onClick={() => updateEscalation("Under Review")}
              >
                Under Review
              </button>

              <button
                type="button"
                onClick={() => updateEscalation("In Progress")}
              >
                In Progress
              </button>

              <button
                type="button"
                className="esc-resolve-button"
                onClick={() => updateEscalation("Resolved")}
              >
                Resolve Escalation
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Escalations;
