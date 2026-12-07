import "./ViewingRequestsWorkspace.css";

import {
  getViewingDate,
  getViewingTime,
  getViewingStatus,
  getCustomerName,
  getCustomerEmail,
  getCustomerPhone,
  getListingTitle,
  getListingLocation,
  formatDate,
  formatTime,
} from "./customerReservationsUtils";

function normaliseStatus(value) {
  return String(value || "awaiting_review")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function formatStatus(value) {
  return String(value || "Awaiting review")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusClass(status) {
  return normaliseStatus(status).replace(/[^a-z0-9]+/g, "-");
}

function getRequestKey(request, index) {
  return (
    request.id ||
    request.reference ||
    request.enquiryId ||
    `viewing-request-${index}`
  );
}

function getValidRequests(requests) {
  if (!Array.isArray(requests)) return [];

  return requests.filter(
    (request) =>
      request && typeof request === "object" && !Array.isArray(request),
  );
}

function ViewingRequestsWorkspace({ requests = [] }) {
  const viewingRequests = getValidRequests(requests);

  const awaiting = viewingRequests.filter((request) =>
    [
      "requested",
      "pending",
      "awaiting_review",
      "awaiting_confirmation",
      "under_review",
    ].includes(normaliseStatus(getViewingStatus(request))),
  ).length;

  const confirmed = viewingRequests.filter((request) =>
    ["confirmed", "viewing_confirmed"].includes(
      normaliseStatus(getViewingStatus(request)),
    ),
  ).length;

  const rescheduled = viewingRequests.filter(
    (request) => normaliseStatus(getViewingStatus(request)) === "rescheduled",
  ).length;

  return (
    <section className="vr-section">
      <div className="vr-heading">
        <div>
          <span className="vr-eyebrow">CUSTOMERS & RESERVATIONS</span>

          <h2>Property Viewings</h2>

          <p>
            View customer viewing requests and coordinate customer communication
            with Property & Accommodation.
          </p>
        </div>
      </div>

      <div className="vr-stat-grid">
        <StatCard label="All Viewing Requests" value={viewingRequests.length} />

        <StatCard label="Awaiting Confirmation" value={awaiting} />

        <StatCard label="Confirmed Viewings" value={confirmed} />

        <StatCard label="Rescheduled Viewings" value={rescheduled} />
      </div>

      {viewingRequests.length === 0 ? (
        <div className="vr-empty-state">
          <h3>No Viewing Requests Yet</h3>

          <p>
            Customer requests submitted through the property viewing form will
            appear here automatically.
          </p>
        </div>
      ) : (
        <div className="vr-request-list">
          {viewingRequests.map((request, index) => {
            const rawStatus = getViewingStatus(request);
            const status = normaliseStatus(rawStatus);

            const customerMessage =
              typeof request.message === "string" ? request.message.trim() : "";

            return (
              <article
                className="vr-request-card"
                key={getRequestKey(request, index)}
              >
                <div className="vr-card-header">
                  <div className="vr-card-heading">
                    <span className="vr-reference">
                      VIEWING REQUEST{" "}
                      {request.reference || request.id || `#${index + 1}`}
                    </span>

                    <h3>
                      {getListingTitle(request) || "Property not specified"}
                    </h3>

                    {getListingLocation(request) && (
                      <p>{getListingLocation(request)}</p>
                    )}
                  </div>

                  <span
                    className={`vr-status status-${getStatusClass(status)}`}
                    aria-label={`Viewing status: ${formatStatus(status)}`}
                  >
                    {formatStatus(status)}
                  </span>
                </div>

                <div className="vr-details-grid">
                  <Detail label="Customer" value={getCustomerName(request)} />

                  <Detail
                    label="Preferred Date"
                    value={formatDate(getViewingDate(request))}
                  />

                  <Detail
                    label="Preferred Time"
                    value={formatTime(getViewingTime(request))}
                  />

                  <Detail label="Email" value={getCustomerEmail(request)} />

                  <Detail label="Phone" value={getCustomerPhone(request)} />
                </div>

                {customerMessage && (
                  <div className="vr-message">
                    <span>Customer Message</span>
                    <p>{customerMessage}</p>
                  </div>
                )}

                <div className="vr-coordination-note">
                  <strong>Department Coordination</strong>

                  <p>
                    Scheduling decisions and property access are managed by
                    Property & Accommodation. Customers & Reservations handles
                    customer communication and coordination.
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="vr-notice">
        These are shared viewing enquiry records from the central customer
        enquiry system. Property & Accommodation manages viewing approval,
        scheduling decisions and property access. This workspace displays the
        latest request status for customer coordination.
      </div>
    </section>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="vr-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>Viewing records</small>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="vr-detail">
      <span>{label}</span>
      <strong>{value || "Not provided"}</strong>
    </div>
  );
}

export default ViewingRequestsWorkspace;
