import { useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./CustomerServiceCases.css";

const DEPARTMENT = "Customer Service";

const isServiceCase = (record) => {
  const type = String(record.recordType || "").toLowerCase();
  const title = String(record.title || "").toLowerCase();

  return (
    type.includes("case") ||
    title.includes("case") ||
    type.includes("service request") ||
    title.includes("service request")
  );
};

function CustomerServiceCases() {
  const [records, setRecords] = useState(() => readSharedRecords(DEPARTMENT));
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedCase, setSelectedCase] = useState(null);
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT));
    };

    return subscribeToSharedRecords(refreshRecords);
  }, []);

  const cases = useMemo(() => records.filter(isServiceCase), [records]);

  const filteredCases = useMemo(() => {
    return cases.filter((record) => {
      const status = String(record.status || "Shared").toLowerCase();

      const matchesFilter =
        filter === "All" ||
        (filter === "Open" && !["resolved", "closed"].includes(status)) ||
        (filter === "Under Review" && status === "under review") ||
        (filter === "In Progress" && status === "in progress") ||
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
  }, [cases, filter, search]);

  const stats = {
    total: cases.length,
    open: cases.filter(
      (record) =>
        !["resolved", "closed"].includes(
          String(record.status || "Shared").toLowerCase(),
        ),
    ).length,
    inProgress: cases.filter(
      (record) => String(record.status || "").toLowerCase() === "in progress",
    ).length,
    resolved: cases.filter(
      (record) => String(record.status || "").toLowerCase() === "resolved",
    ).length,
  };

  const openReview = (record) => {
    setSelectedCase(record);
    setReviewNote(record.reviewNote || "");
  };

  const updateCase = (status) => {
    if (!selectedCase) return;

    updateSharedRecord(selectedCase.id, {
      status,
      reviewNote: reviewNote.trim(),
      reviewedAt: new Date().toISOString(),
      updatedBy: DEPARTMENT,
    });

    setSelectedCase(null);
    setReviewNote("");
  };

  return (
    <section className="csc-workspace">
      <div className="csc-heading">
        <div>
          <span className="csc-eyebrow">CUSTOMER SERVICE DEPARTMENT</span>
          <h2>Customer Service Cases</h2>
          <p>
            Track referred customer service cases, actions taken, progress and
            resolution.
          </p>
        </div>
      </div>

      <div className="csc-stats">
        <div className="csc-stat">
          <span>Total Cases</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="csc-stat">
          <span>Open Cases</span>
          <strong>{stats.open}</strong>
        </div>

        <div className="csc-stat">
          <span>In Progress</span>
          <strong>{stats.inProgress}</strong>
        </div>

        <div className="csc-stat">
          <span>Resolved</span>
          <strong>{stats.resolved}</strong>
        </div>
      </div>

      <div className="csc-toolbar">
        <input
          type="search"
          placeholder="Search cases..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="All">All Cases</option>
          <option value="Open">Open</option>
          <option value="Under Review">Under Review</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      <div className="csc-list">
        {filteredCases.length === 0 ? (
          <div className="csc-empty">
            <span>NO SERVICE CASES</span>
            <h3>No cases to display</h3>
            <p>
              Cases explicitly shared with Customer Service will appear here.
            </p>
          </div>
        ) : (
          filteredCases.map((record) => (
            <article className="csc-card" key={record.id}>
              <div className="csc-card-top">
                <div>
                  <span className="csc-reference">
                    {record.reference || "Service Case"}
                  </span>
                  <h3>{record.title || "Customer Service Case"}</h3>
                </div>

                <span
                  className={`csc-status ${String(record.status || "Shared")
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {record.status || "Shared"}
                </span>
              </div>

              <div className="csc-details">
                <div>
                  <span>Case Type</span>
                  <strong>{record.recordType || "Service Case"}</strong>
                </div>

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

              <div className="csc-description">
                <span>Case Details</span>
                <p>{record.description || "No details provided."}</p>
              </div>

              {record.reviewNote && (
                <div className="csc-review-note">
                  <span>Latest Action / Review Note</span>
                  <p>{record.reviewNote}</p>
                </div>
              )}

              <div className="csc-card-actions">
                <button type="button" onClick={() => openReview(record)}>
                  Update Case
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {selectedCase && (
        <div
          className="csc-modal-backdrop"
          onClick={() => setSelectedCase(null)}
        >
          <div
            className="csc-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="csc-modal-heading">
              <div>
                <span className="csc-eyebrow">CASE MANAGEMENT</span>
                <h2>{selectedCase.title || "Customer Service Case"}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCase(null)}
                aria-label="Close case"
              >
                ×
              </button>
            </div>

            <label htmlFor="csc-review-note">Actions Taken / Case Notes</label>

            <textarea
              id="csc-review-note"
              rows="5"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Describe the action taken, findings or next steps..."
            />

            <div className="csc-modal-actions">
              <button type="button" onClick={() => updateCase("Under Review")}>
                Under Review
              </button>

              <button type="button" onClick={() => updateCase("In Progress")}>
                In Progress
              </button>

              <button
                type="button"
                className="csc-resolve-button"
                onClick={() => updateCase("Resolved")}
              >
                Resolve Case
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default CustomerServiceCases;
