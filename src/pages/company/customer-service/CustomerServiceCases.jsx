import { useCallback, useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  updateSharedRecord,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import "./CustomerServiceCases.css";

const DEPARTMENT = "Customer Service";

const CLOSED_STATUSES = ["resolved", "closed"];

const safeReadRecords = () => {
  try {
    const result = readSharedRecords(DEPARTMENT);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to load customer service cases:", error);
    return [];
  }
};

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

function CustomerServiceCases() {
  const [records, setRecords] = useState(() => safeReadRecords());
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedCase, setSelectedCase] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const refreshRecords = useCallback(() => {
    setRecords(safeReadRecords());
  }, []);

  useEffect(() => {
    return subscribeToSharedRecords(refreshRecords);
  }, [refreshRecords]);

  useEffect(() => {
    if (!selectedCase) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedCase(null);
        setReviewNote("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCase]);

  const cases = useMemo(() => records.filter(isServiceCase), [records]);

  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cases.filter((record) => {
      const status = String(record.status || "Shared").toLowerCase();

      const matchesFilter =
        filter === "All" ||
        (filter === "Open" && !CLOSED_STATUSES.includes(status)) ||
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
  }, [cases, filter, search]);

  const stats = useMemo(
    () => ({
      total: cases.length,
      open: cases.filter(
        (record) =>
          !CLOSED_STATUSES.includes(
            String(record.status || "Shared").toLowerCase(),
          ),
      ).length,
      inProgress: cases.filter(
        (record) => String(record.status || "").toLowerCase() === "in progress",
      ).length,
      resolved: cases.filter(
        (record) => String(record.status || "").toLowerCase() === "resolved",
      ).length,
    }),
    [cases],
  );

  const openReview = (record) => {
    setSelectedCase(record);
    setReviewNote(record.reviewNote || "");
    setFeedback("");
  };

  const closeReview = () => {
    setSelectedCase(null);
    setReviewNote("");
  };

  const updateCase = (status) => {
    if (!selectedCase?.id) {
      setFeedback("This case does not have a valid record reference.");
      return;
    }

    const latestRecords = safeReadRecords();
    const stillExists = latestRecords.some(
      (record) => record.id === selectedCase.id,
    );

    if (!stillExists) {
      setFeedback(
        "This case is no longer available. Refresh the workspace and try again.",
      );
      setRecords(latestRecords);
      return;
    }

    try {
      const updated = updateSharedRecord(selectedCase.id, {
        status,
        reviewNote: reviewNote.trim(),
        reviewedAt: new Date().toISOString(),
        updatedBy: DEPARTMENT,
      });

      if (!updated) {
        setFeedback("The case could not be updated. Please try again.");
        refreshRecords();
        return;
      }

      setRecords(safeReadRecords());
      closeReview();
      setFeedback("Customer service case updated successfully.");
    } catch (error) {
      console.error("Unable to update customer service case:", error);
      setFeedback("Unable to save the case update. Please try again.");
    }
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

      {feedback && (
        <p className="csc-feedback" role="status">
          {feedback}
        </p>
      )}

      <div className="csc-toolbar">
        <input
          type="search"
          aria-label="Search customer service cases"
          placeholder="Search cases..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter customer service cases"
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
                  <strong>{formatDate(record.createdAt)}</strong>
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
        <div className="csc-modal-backdrop" onClick={closeReview}>
          <div
            className="csc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="csc-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="csc-modal-heading">
              <div>
                <span className="csc-eyebrow">CASE MANAGEMENT</span>
                <h2 id="csc-modal-title">
                  {selectedCase.title || "Customer Service Case"}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeReview}
                aria-label="Close case review"
              >
                ×
              </button>
            </div>

            <div className="csc-review-details">
              <p>
                <strong>Reference:</strong>{" "}
                {selectedCase.reference || "Not available"}
              </p>

              <p>
                <strong>Referred by:</strong>{" "}
                {selectedCase.fromDepartment || "Not specified"}
              </p>

              <p>
                <strong>Description:</strong>{" "}
                {selectedCase.description || "No details provided."}
              </p>

              <p>
                <strong>Related reference:</strong>{" "}
                {selectedCase.relatedReference || "Not provided"}
              </p>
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

      <p className="csc-data-note">
        Case information is read from records explicitly shared with Customer
        Service. Updates currently use browser storage and will be connected to
        secure company records during backend integration.
      </p>
    </section>
  );
}

export default CustomerServiceCases;
