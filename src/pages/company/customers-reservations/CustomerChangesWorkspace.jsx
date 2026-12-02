import { useState } from "react";
import "./CustomerChangesWorkspace.css";

import {
  getChangeRequestLabel,
  formatRequestDate,
} from "./customerReservationsUtils";

function CustomerChangesWorkspace({ requests = [], onUpdateRequest }) {
  const [reviewNotes, setReviewNotes] = useState({});

  const pending = requests.filter((request) =>
    ["pending review", "under review"].includes(
      String(request.status || "Pending Review").toLowerCase(),
    ),
  ).length;

  const approved = requests.filter(
    (request) => String(request.status || "").toLowerCase() === "approved",
  ).length;

  const declined = requests.filter(
    (request) => String(request.status || "").toLowerCase() === "declined",
  ).length;

  const getStatusClass = (status) =>
    String(status || "Pending Review")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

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

    if (key.toLowerCase().includes("date")) {
      return formatRequestDate(value);
    }

    if (key === "amount" && typeof value === "number") {
      return `KSh ${value.toLocaleString("en-KE")}`;
    }

    return String(value ?? "Not specified");
  };

  const changeStatus = (request, status) => {
    const note = (reviewNotes[request.id] || "").trim();

    if (["Approved", "Declined"].includes(status) && !note) {
      window.alert("Please enter a review note before making this decision.");
      return;
    }

    const reviewedAt = new Date().toISOString();

    const reviewEntry = {
      status,
      note: note || `Request marked as ${status}.`,
      reviewedAt,
      handledBy: "Customers & Reservations",
    };

    onUpdateRequest(request.enquiryId, request.id, {
      status,
      reviewNote: reviewEntry.note,
      reviewedAt,
      handledBy: reviewEntry.handledBy,
      reviewHistory: [
        ...(Array.isArray(request.reviewHistory) ? request.reviewHistory : []),
        reviewEntry,
      ],
    });

    setReviewNotes((previous) => ({
      ...previous,
      [request.id]: "",
    }));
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
        <StatCard label="Total Requests" value={requests.length} />

        <StatCard label="Awaiting Review" value={pending} />

        <StatCard label="Approved Requests" value={approved} />

        <StatCard label="Declined Requests" value={declined} />
      </div>

      {requests.length === 0 ? (
        <div className="ccw-empty-state">
          <h3>No Change or Cancellation Requests</h3>

          <p>
            Customer requests submitted through My Bookings will appear here.
          </p>
        </div>
      ) : (
        <div className="ccw-request-list">
          {requests.map((request, index) => {
            const status = request.status || "Pending Review";
            const details = request.details || {};

            return (
              <article
                className="ccw-request-card"
                key={`${request.enquiryId}-${request.id || index}`}
              >
                <div className="ccw-card-header">
                  <div>
                    <span className="ccw-reference">
                      {getChangeRequestLabel(request.type)}
                    </span>

                    <h3>{request.listingTitle}</h3>

                    <p>{request.listingLocation}</p>
                  </div>

                  <span
                    className={`ccw-status status-${getStatusClass(status)}`}
                  >
                    {status}
                  </span>
                </div>

                <div className="ccw-details-grid">
                  <Detail label="Customer" value={request.customerName} />

                  <Detail
                    label="Booking Reference"
                    value={request.bookingReference}
                  />

                  <Detail
                    label="Email"
                    value={request.customerEmail || "Not provided"}
                  />

                  <Detail
                    label="Phone"
                    value={request.customerPhone || "Not provided"}
                  />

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
                          key={`${entry.reviewedAt || entry.status}-${historyIndex}`}
                        >
                          <strong>{entry.status}</strong>

                          <p>{entry.note}</p>

                          <small>
                            {entry.handledBy || "Department"} ·{" "}
                            {formatRequestDate(entry.reviewedAt)}
                          </small>
                        </div>
                      ))}
                    </div>
                  )}

                <div className="ccw-review-note">
                  <label htmlFor={`ccw-note-${request.id}`}>
                    Department Review Note
                  </label>

                  <textarea
                    id={`ccw-note-${request.id}`}
                    value={reviewNotes[request.id] || ""}
                    onChange={(event) =>
                      setReviewNotes((previous) => ({
                        ...previous,
                        [request.id]: event.target.value,
                      }))
                    }
                    placeholder="Explain the reason for your decision..."
                    rows={3}
                  />
                </div>

                <div className="ccw-actions">
                  <span>Review Action</span>

                  <div>
                    <button
                      type="button"
                      onClick={() => changeStatus(request, "Under Review")}
                      disabled={status === "Under Review"}
                    >
                      Under Review
                    </button>

                    <button
                      type="button"
                      onClick={() => changeStatus(request, "Approved")}
                      disabled={status === "Approved"}
                    >
                      Approve Request
                    </button>

                    <button
                      type="button"
                      onClick={() => changeStatus(request, "Declined")}
                      disabled={status === "Declined"}
                    >
                      Decline Request
                    </button>

                    <button
                      type="button"
                      onClick={() => changeStatus(request, "Completed")}
                      disabled={status === "Completed"}
                    >
                      Mark Completed
                    </button>
                  </div>
                </div>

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
