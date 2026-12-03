import { useEffect, useMemo, useState } from "react";
import {
  readSharedRecords,
  saveSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./CustomerFollowUps.css";

const DEPARTMENT = "Customer Service";

const getFollowUps = (record) =>
  Array.isArray(record.followUps) ? record.followUps : [];

const getCustomerName = (record) =>
  record.customerName ||
  record.customer?.fullName ||
  record.customer?.name ||
  "Customer name unavailable";

const getCustomerContact = (record) =>
  record.customerEmail ||
  record.customer?.email ||
  record.customerPhone ||
  record.customer?.phone ||
  "Contact unavailable";

const getFollowUpDate = (followUp) =>
  followUp.dueAt || followUp.dueDate || followUp.scheduledAt || "";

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

const CURRENT_TIME = Date.now();

const isOverdue = (followUp) => {
  const dueDate = getFollowUpDate(followUp);

  if (!dueDate) return false;

  const status = String(followUp.status || "").toLowerCase();

  return (
    new Date(dueDate).getTime() < CURRENT_TIME &&
    !["completed", "resolved", "cancelled"].includes(status)
  );
};

function CustomerFollowUps() {
  const [records, setRecords] = useState(() => readSharedRecords(DEPARTMENT));
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedFollowUp, setSelectedFollowUp] = useState(null);
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT));
    };

    return subscribeToSharedRecords(refreshRecords);
  }, []);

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
    return followUps.filter((followUp) => {
      const status = String(followUp.status || "Pending").toLowerCase();

      let matchesFilter = true;

      if (filter === "Pending") {
        matchesFilter = !["completed", "resolved", "cancelled"].includes(
          status,
        );
      } else if (filter === "Completed") {
        matchesFilter = ["completed", "resolved"].includes(status);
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
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(search.toLowerCase());
    });
  }, [followUps, filter, search]);

  const completedCount = followUps.filter((item) =>
    ["completed", "resolved"].includes(String(item.status || "").toLowerCase()),
  ).length;

  const pendingCount = followUps.length - completedCount;

  const overdueCount = followUps.filter(isOverdue).length;

  const openReview = (followUp) => {
    setSelectedFollowUp(followUp);
    setReviewNote(followUp.reviewNote || "");
  };

  const updateFollowUp = (status) => {
    if (!selectedFollowUp) return;

    const savedRecords = readSharedRecords();

    const updatedRecords = savedRecords.map((record) => {
      if (record.id !== selectedFollowUp.parentRecordId) {
        return record;
      }

      const updatedFollowUps = getFollowUps(record).map((item) => {
        if (item.id !== selectedFollowUp.id) return item;

        return {
          ...item,
          status,
          reviewNote: reviewNote.trim(),
          reviewedAt: new Date().toISOString(),
          handledBy: DEPARTMENT,
          updatedAt: new Date().toISOString(),
        };
      });

      return {
        ...record,
        followUps: updatedFollowUps,
      };
    });

    saveSharedRecords(updatedRecords);

    setSelectedFollowUp(null);
    setReviewNote("");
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

      <div className="csf-toolbar">
        <input
          type="search"
          placeholder="Search customer or follow-up..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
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
            <span>◷</span>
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
        <div
          className="csf-modal-backdrop"
          onClick={() => setSelectedFollowUp(null)}
        >
          <div
            className="csf-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="csf-modal-heading">
              <div>
                <span className="csf-eyebrow">FOLLOW-UP REVIEW</span>
                <h3>{selectedFollowUp.title || "Customer Follow-up"}</h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedFollowUp(null)}
                aria-label="Close"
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
    </section>
  );
}

export default CustomerFollowUps;
