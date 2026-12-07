import { useState } from "react";
import "./CustomerChangesWorkspace.css";

import {
  getChangeRequestLabel,
  formatRequestDate,
} from "./customerReservationsUtils";

function normalizeStatus(status) {
  return String(status || "Pending Review")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function formatStatus(status) {
  return String(status || "Pending Review")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusClass(status) {
  return normalizeStatus(status).replace(/[^a-z0-9]+/g, "-");
}

function getValidRequests(requests) {
  if (!Array.isArray(requests)) return [];

  return requests.filter(
    (request) =>
      request && typeof request === "object" && !Array.isArray(request),
  );
}

function getRequestDetails(details) {
  if (!details || typeof details !== "object" || Array.isArray(details)) {
    return {};
  }

  return details;
}

function CustomerChangesWorkspace({ requests = [], onUpdateRequest }) {
  const [reviewNotes, setReviewNotes] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState({});

  const validRequests = getValidRequests(requests);

  const pending = validRequests.filter((request) =>
    ["pending review", "under review"].includes(
      normalizeStatus(request.status),
    ),
  ).length;

  const approved = validRequests.filter(
    (request) => normalizeStatus(request.status) === "approved",
  ).length;

  const declined = validRequests.filter(
    (request) => normalizeStatus(request.status) === "declined",
  ).length;

  const getDetailLabel = (key) => {
    const labels = {
      checkIn: "Original Check-in",
      checkOut: "Original Check-out",
      amount: "Reservation Amount",
      category: "Request Category",
      viewingDate: "Viewing Date",
      viewingTime: "Viewing Time",
      viewingFeePaid: "Viewing Fee Paid",
      originalCheckOut: "Original Check-out",
      noticeArrangement: "Notice Arrangement",
      policyAcknowledged: "Policy Acknowledged",
    };

    return labels[key] || key.replace(/([A-Z])/g, " $1");
  };

  const formatDetail = (key, value) => {
    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }

    if (value === null || value === undefined || value === "") {
      return "Not specified";
    }

    if (
      key.toLowerCase().includes("date") ||
      key.toLowerCase().includes("checkin") ||
      key.toLowerCase().includes("checkout")
    ) {
      return formatRequestDate(value);
    }

    if (
      key === "amount" &&
      typeof value === "number" &&
      Number.isFinite(value)
    ) {
      return `KSh ${value.toLocaleString("en-KE")}`;
    }

    if (typeof value === "object") {
      try {
        return JSON.stringify(value);
      } catch {
        return "Details unavailable";
      }
    }

    return String(value);
  };

  const changeStatus = async (request, nextStatus) => {
    const requestId = request?.id;
    const enquiryId = request?.enquiryId;
    const requestKey = requestId || "unknown";
    const currentStatus = normalizeStatus(request?.status);

    const isTerminal = ["declined", "completed"].includes(currentStatus);

    if (!requestId || !enquiryId) {
      setErrors((previous) => ({
        ...previous,
        [requestKey]:
          "This request is missing its reference information and cannot be updated.",
      }));
      return;
    }

    if (submitting[requestId]) return;

    if (typeof onUpdateRequest !== "function") {
      setErrors((previous) => ({
        ...previous,
        [requestId]: "The request update function is unavailable.",
      }));
      return;
    }

    if (isTerminal) {
      setErrors((previous) => ({
        ...previous,
        [requestId]: "This request has already reached a final status.",
      }));
      return;
    }

    if (currentStatus === "approved" && nextStatus !== "Completed") {
      setErrors((previous) => ({
        ...previous,
        [requestId]:
          "This request has already been approved. It can only be marked as completed.",
      }));
      return;
    }

    if (nextStatus === "Completed" && currentStatus !== "approved") {
      setErrors((previous) => ({
        ...previous,
        [requestId]: "Approve the request before marking it completed.",
      }));
      return;
    }

    const note = (reviewNotes[requestId] || "").trim();

    if (["Approved", "Declined"].includes(nextStatus) && !note) {
      setErrors((previous) => ({
        ...previous,
        [requestId]: "Please enter a review note before making this decision.",
      }));
      return;
    }

    const reviewedAt = new Date().toISOString();

    const reviewEntry = {
      status: nextStatus,
      note: note || `Request marked as ${nextStatus}.`,
      reviewedAt,
      handledBy: "Customers & Reservations",
    };

    const update = {
      status: nextStatus,
      reviewNote: reviewEntry.note,
      reviewedAt,
      handledBy: reviewEntry.handledBy,
      reviewHistory: [
        ...(Array.isArray(request.reviewHistory) ? request.reviewHistory : []),
        reviewEntry,
      ],
    };

    setSubmitting((previous) => ({
      ...previous,
      [requestId]: true,
    }));

    setErrors((previous) => ({
      ...previous,
      [requestId]: "",
    }));

    try {
      const result = await Promise.resolve(
        onUpdateRequest(enquiryId, requestId, update),
      );

      if (result === false) {
        throw new Error("The request update was not completed.");
      }

      setReviewNotes((previous) => ({
        ...previous,
        [requestId]: "",
      }));
    } catch {
      setErrors((previous) => ({
        ...previous,
        [requestId]: "The request could not be updated. Please try again.",
      }));
    } finally {
      setSubmitting((previous) => ({
        ...previous,
        [requestId]: false,
      }));
    }
  };

  return (
    <section className="ccw-section">
      <div className="ccw-heading">
        <div>
          <span className="ccw-eyebrow">CUSTOMER REQUEST MANAGEMENT</span>

          <h2>Changes & Cancellations</h2>

          <p>
            Review customer requests involving stay cancellations, viewing
            cancellations, reservation changes and early check-outs.
          </p>
        </div>
      </div>

      <div className="ccw-stat-grid">
        <StatCard label="Total Requests" value={validRequests.length} />

        <StatCard label="Awaiting Review" value={pending} />

        <StatCard label="Approved Requests" value={approved} />

        <StatCard label="Declined Requests" value={declined} />
      </div>

      {validRequests.length === 0 ? (
        <div className="ccw-empty-state">
          <h3>No Change or Cancellation Requests</h3>

          <p>
            Customer requests submitted through My Bookings will appear here.
          </p>
        </div>
      ) : (
        <div className="ccw-request-list">
          {validRequests.map((request, index) => {
            const status = request.status || "Pending Review";
            const normalizedStatus = normalizeStatus(status);
            const details = getRequestDetails(request.details);

            const isFinal = ["declined", "completed"].includes(
              normalizedStatus,
            );

            const isApproved = normalizedStatus === "approved";

            const canReview = !isFinal && !isApproved;

            const canComplete = isApproved;

            const requestId = request.id;
            const requestKey = requestId || `request-${index}`;

            const enquiryKey = request.enquiryId || "enquiry";

            const errorKey = requestId || "unknown";

            const isSubmitting = Boolean(requestId && submitting[requestId]);

            const noteValue = requestId ? reviewNotes[requestId] || "" : "";

            const errorMessage = errors[errorKey];

            return (
              <article
                className="ccw-request-card"
                key={`${enquiryKey}-${requestKey}`}
              >
                <div className="ccw-card-header">
                  <div className="ccw-card-heading">
                    <span className="ccw-reference">
                      {getChangeRequestLabel(request.type)}
                    </span>

                    <h3>{request.listingTitle || "Listing not specified"}</h3>

                    <p>{request.listingLocation || "Location not provided"}</p>
                  </div>

                  <span
                    className={`ccw-status status-${getStatusClass(status)}`}
                    aria-label={`Request status: ${formatStatus(status)}`}
                  >
                    {formatStatus(status)}
                  </span>
                </div>

                <div className="ccw-details-grid">
                  <Detail label="Customer" value={request.customerName} />

                  <Detail
                    label="Booking Reference"
                    value={request.bookingReference}
                  />

                  <Detail label="Email" value={request.customerEmail} />

                  <Detail label="Phone" value={request.customerPhone} />

                  <Detail
                    label="Request Submitted"
                    value={formatRequestDate(request.requestedAt)}
                  />
                </div>

                <div className="ccw-request-details">
                  <h4>Request Details</h4>

                  {Object.keys(details).length === 0 ? (
                    <p>No additional request details supplied.</p>
                  ) : (
                    Object.entries(details).map(([key, value]) => (
                      <div className="ccw-detail-row" key={key}>
                        <span>{getDetailLabel(key)}</span>

                        <strong>{formatDetail(key, value)}</strong>
                      </div>
                    ))
                  )}
                </div>

                {request.reviewNote && (
                  <div className="ccw-review-message">
                    <span>Latest Review Note</span>
                    <p>{request.reviewNote}</p>
                  </div>
                )}

                {Array.isArray(request.reviewHistory) &&
                  request.reviewHistory.length > 0 && (
                    <div className="ccw-review-history">
                      <h4>Review History</h4>

                      {request.reviewHistory.map((entry, historyIndex) => (
                        <div
                          className="ccw-history-item"
                          key={`${
                            entry?.reviewedAt || entry?.status || "review"
                          }-${historyIndex}`}
                        >
                          <strong>{formatStatus(entry?.status)}</strong>

                          <p>{entry?.note || "No review note supplied."}</p>

                          <small>
                            {entry?.handledBy || "Department"} ·{" "}
                            {formatRequestDate(entry?.reviewedAt)}
                          </small>
                        </div>
                      ))}
                    </div>
                  )}

                {!isFinal && (
                  <>
                    <div className="ccw-review-note">
                      <label htmlFor={`ccw-note-${requestKey}`}>
                        Department Review Note
                      </label>

                      <textarea
                        id={`ccw-note-${requestKey}`}
                        value={noteValue}
                        onChange={(event) => {
                          if (!requestId) return;

                          setReviewNotes((previous) => ({
                            ...previous,
                            [requestId]: event.target.value,
                          }));

                          setErrors((previous) => ({
                            ...previous,
                            [requestId]: "",
                          }));
                        }}
                        placeholder="Explain the reason for your decision..."
                        rows={3}
                        disabled={!requestId || isSubmitting || isApproved}
                      />
                    </div>

                    {errorMessage && (
                      <p className="ccw-error-message" role="alert">
                        {errorMessage}
                      </p>
                    )}

                    <div className="ccw-actions">
                      <span>Review Action</span>

                      <div>
                        {canReview && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                changeStatus(request, "Under Review")
                              }
                              disabled={
                                isSubmitting ||
                                normalizedStatus === "under review"
                              }
                            >
                              Under Review
                            </button>

                            <button
                              type="button"
                              onClick={() => changeStatus(request, "Approved")}
                              disabled={isSubmitting || !requestId}
                            >
                              Approve Request
                            </button>

                            <button
                              type="button"
                              onClick={() => changeStatus(request, "Declined")}
                              disabled={isSubmitting || !requestId}
                            >
                              Decline Request
                            </button>
                          </>
                        )}

                        {canComplete && (
                          <button
                            type="button"
                            onClick={() => changeStatus(request, "Completed")}
                            disabled={isSubmitting || !requestId}
                          >
                            Mark Completed
                          </button>
                        )}

                        {isSubmitting && (
                          <span className="ccw-submitting">
                            Saving decision...
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {isFinal && (
                  <p className="ccw-reviewed">
                    This request is closed and cannot be reviewed again.
                  </p>
                )}

                {isApproved && (
                  <p className="ccw-reviewed">
                    This request has been approved. Mark it completed after the
                    required operational action has been handled.
                  </p>
                )}

                {request.reviewedAt && (
                  <p className="ccw-reviewed">
                    Last reviewed: {formatRequestDate(request.reviewedAt)}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="ccw-notice">
        Approving a customer request records the department's decision. It does
        not automatically cancel a reservation, change stay dates or alter
        property availability. Those operational actions must be completed
        through the appropriate authorised workflow.
      </div>
    </section>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="ccw-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>Customer request records</small>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="ccw-detail">
      <span>{label}</span>
      <strong>{value || "Not provided"}</strong>
    </div>
  );
}

export default CustomerChangesWorkspace;
