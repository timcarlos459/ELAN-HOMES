import { useCallback, useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  saveSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./CustomerFollowUps.css";

const DEPARTMENT = "Customer Service";
const COMPLETED_STATUSES = ["completed", "resolved"];
const CLOSED_STATUSES = [...COMPLETED_STATUSES, "cancelled"];

const getFollowUps = (record) =>
  Array.isArray(record?.followUps) ? record.followUps : [];

const getCustomerName = (record) =>
  record?.customerName ||
  record?.customer?.fullName ||
  record?.customer?.name ||
  "Customer name unavailable";

const getCustomerContact = (record) =>
  record?.customerEmail ||
  record?.customer?.email ||
  record?.customerPhone ||
  record?.customer?.phone ||
  "Contact unavailable";

const getFollowUpDate = (followUp) =>
  followUp?.dueAt || followUp?.dueDate || followUp?.scheduledAt || "";

const formatDate = (value) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const isOverdue = (followUp, now = Date.now()) => {
  const dueDate = getFollowUpDate(followUp);
  const dueTime = new Date(dueDate).getTime();
  const status = String(followUp?.status || "Pending").toLowerCase();

  return (
    Boolean(dueDate) &&
    !Number.isNaN(dueTime) &&
    dueTime < now &&
    !CLOSED_STATUSES.includes(status)
  );
};

const safeReadRecords = (department = DEPARTMENT) => {
  try {
    const result = readSharedRecords(department);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to read customer follow-ups:", error);
    return [];
  }
};

function CustomerFollowUps() {
  const [records, setRecords] = useState(() => safeReadRecords());
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedFollowUp, setSelectedFollowUp] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const refreshRecords = useCallback(() => {
    setRecords(safeReadRecords());
  }, []);

  useEffect(() => {
    return subscribeToSharedRecords(refreshRecords);
  }, [refreshRecords]);

  useEffect(() => {
    if (!selectedFollowUp) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedFollowUp(null);
        setReviewNote("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedFollowUp]);

  const followUps = useMemo(
    () =>
      records.flatMap((record) =>
        getFollowUps(record).map((followUp) => ({
          ...followUp,
          parentRecordId: record.id,
          parentReference: record.reference,
          listingTitle: record.title,
          customerName: followUp.customerName || getCustomerName(record),
          customerContact:
            followUp.customerEmail ||
            followUp.customerPhone ||
            getCustomerContact(record),
          fromDepartment: record.fromDepartment,
        })),
      ),
    [records],
  );

  const filteredFollowUps = useMemo(() => {
    const query = search.trim().toLowerCase();

    return followUps.filter((followUp) => {
      const status = String(followUp.status || "Pending").toLowerCase();

      let matchesFilter = true;

      if (filter === "Pending") {
        matchesFilter = !CLOSED_STATUSES.includes(status);
      } else if (filter === "Completed") {
        matchesFilter = COMPLETED_STATUSES.includes(status);
      } else if (filter === "Overdue") {
        matchesFilter = isOverdue(followUp);
      }

      const searchText = [
        followUp.title,
        followUp.description,
        followUp.customerName,
        followUp.customerContact,
        followUp.listingTitle,
        followUp.parentReference,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(query);
    });
  }, [followUps, filter, search]);

  const completedCount = followUps.filter((item) =>
    COMPLETED_STATUSES.includes(String(item.status || "").toLowerCase()),
  ).length;

  const cancelledCount = followUps.filter(
    (item) => String(item.status || "").toLowerCase() === "cancelled",
  ).length;

  const pendingCount = followUps.length - completedCount - cancelledCount;
  const overdueCount = followUps.filter(isOverdue).length;

  const openReview = (followUp) => {
    setSelectedFollowUp(followUp);
    setReviewNote(followUp.reviewNote || "");
    setFeedback("");
  };

  const closeReview = () => {
    setSelectedFollowUp(null);
    setReviewNote("");
  };

  const updateFollowUp = (status) => {
    if (!selectedFollowUp) return;

    try {
      const savedRecords = readSharedRecords();

      if (!Array.isArray(savedRecords)) {
        setFeedback("Unable to retrieve the shared records.");
        return;
      }

      let matchedRecord = false;
      let matchedFollowUp = false;

      const updatedRecords = savedRecords.map((record) => {
        if (record.id !== selectedFollowUp.parentRecordId) {
          return record;
        }

        matchedRecord = true;

        const updatedFollowUps = getFollowUps(record).map((item) => {
          if (item.id !== selectedFollowUp.id) return item;

          matchedFollowUp = true;

          const timestamp = new Date().toISOString();

          return {
            ...item,
            status,
            reviewNote: reviewNote.trim(),
            reviewedAt: timestamp,
            handledBy: DEPARTMENT,
            updatedAt: timestamp,
          };
        });

        return {
          ...record,
          followUps: updatedFollowUps,
        };
      });

      if (!matchedRecord || !matchedFollowUp) {
        setFeedback(
          "This follow-up could not be found. Refresh the workspace and try again.",
        );
        refreshRecords();
        return;
      }

      saveSharedRecords(updatedRecords);
      setRecords(safeReadRecords());
      closeReview();
      setFeedback("Follow-up updated successfully.");
    } catch (error) {
      console.error("Unable to update customer follow-up:", error);
      setFeedback("The follow-up could not be saved. Please try again.");
    }
  };

  const getStatusLabel = (followUp) => followUp.status || "Pending";

  return (
    <section className="csf-workspace">
      <div className="csf-heading">
        <div>
          <span className="csf-eyebrow">CUSTOMER SERVICE DEPARTMENT</span>
          <h2>Customer Follow-ups</h2>
          <p>
            Track customer follow-up commitments and monitor outstanding service
            actions shared with Customer Service.
          </p>
        </div>
      </div>

      <div className="csf-stats">
        <div className="csf-stat">
          <span>Total Follow-ups</span>
          <strong>{followUps.length}</strong>
        </div>

        <div className="csf-stat">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="csf-stat">
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </div>

        <div className="csf-stat">
          <span>Overdue</span>
          <strong>{overdueCount}</strong>
        </div>
      </div>

      {feedback && (
        <p className="csf-feedback" role="status">
          {feedback}
        </p>
      )}

      <div className="csf-toolbar">
        <input
          type="search"
          aria-label="Search customer follow-ups"
          placeholder="Search customer or follow-up..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter follow-ups"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="All">All Follow-ups</option>
          <option value="Pending">Pending</option>
          <option value="Completed">Completed</option>
          <option value="Overdue">Overdue</option>
        </select>
      </div>

      <div className="csf-list">
        {filteredFollowUps.length === 0 ? (
          <div className="csf-empty">
            <span aria-hidden="true">◷</span>
            <h3>No Follow-ups Found</h3>
            <p>
              Follow-up records shared with Customer Service will appear here.
            </p>
          </div>
        ) : (
          filteredFollowUps.map((followUp) => (
            <article
              className="csf-card"
              key={`${followUp.parentRecordId}-${followUp.id}`}
            >
              <div className="csf-card-top">
                <div>
                  <span className="csf-reference">
                    {followUp.parentReference || "Follow-up Record"}
                  </span>

                  <h3>{followUp.title || "Customer Follow-up"}</h3>
                </div>

                <span
                  className={`csf-status ${String(getStatusLabel(followUp))
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {getStatusLabel(followUp)}
                </span>
              </div>

              <p className="csf-description">
                {followUp.description || "No follow-up details provided."}
              </p>

              <div className="csf-details">
                <div>
                  <span>Customer</span>
                  <strong>{followUp.customerName}</strong>
                </div>

                <div>
                  <span>Contact</span>
                  <strong>{followUp.customerContact}</strong>
                </div>

                <div>
                  <span>Related Listing</span>
                  <strong>{followUp.listingTitle || "Not specified"}</strong>
                </div>

                <div>
                  <span>Due Date</span>
                  <strong>{formatDate(getFollowUpDate(followUp))}</strong>
                </div>
              </div>

              {isOverdue(followUp) && (
                <p className="csf-overdue-notice">This follow-up is overdue.</p>
              )}

              {followUp.reviewNote && (
                <div className="csf-review-note">
                  <strong>Latest Review Note</strong>
                  <p>{followUp.reviewNote}</p>
                </div>
              )}

              <div className="csf-card-actions">
                <button type="button" onClick={() => openReview(followUp)}>
                  Update Follow-up
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {selectedFollowUp && (
        <div className="csf-modal-backdrop" onClick={closeReview}>
          <div
            className="csf-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="csf-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="csf-modal-heading">
              <div>
                <span className="csf-eyebrow">FOLLOW-UP REVIEW</span>
                <h3 id="csf-modal-title">
                  {selectedFollowUp.title || "Customer Follow-up"}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeReview}
                aria-label="Close follow-up review"
              >
                ×
              </button>
            </div>

            <label htmlFor="csf-review-note">Review Notes</label>

            <textarea
              id="csf-review-note"
              rows="4"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Record the outcome of this follow-up..."
            />

            <div className="csf-modal-actions">
              <button type="button" onClick={() => updateFollowUp("Pending")}>
                Mark Pending
              </button>

              <button
                type="button"
                className="csf-complete-button"
                onClick={() => updateFollowUp("Completed")}
              >
                Mark Completed
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="csf-data-note">
        Follow-up information is read from the department's shared records.
      </p>
    </section>
  );
}

export default CustomerFollowUps;
