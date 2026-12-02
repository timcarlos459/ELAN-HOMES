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

function ViewingRequestsWorkspace({ requests = [] }) {
  const awaiting = requests.filter((request) =>
    ["requested", "pending", "awaiting_review"].includes(
      String(getViewingStatus(request)).toLowerCase(),
    ),
  ).length;

  const confirmed = requests.filter((request) =>
    ["confirmed", "viewing_confirmed"].includes(
      String(getViewingStatus(request)).toLowerCase(),
    ),
  ).length;

  const rescheduled = requests.filter(
    (request) =>
      String(getViewingStatus(request)).toLowerCase() === "rescheduled",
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
        <StatCard label="All Viewing Requests" value={requests.length} />

        <StatCard label="Awaiting Confirmation" value={awaiting} />

        <StatCard label="Confirmed Viewings" value={confirmed} />

        <StatCard label="Rescheduled Viewings" value={rescheduled} />
      </div>

      {requests.length === 0 ? (
        <div className="vr-empty-state">
          <h3>No Viewing Requests Yet</h3>

          <p>
            Customer requests submitted through the property viewing form will
            appear here automatically.
          </p>
        </div>
      ) : (
        <div className="vr-request-list">
          {requests.map((request, index) => {
            const status = getViewingStatus(request);

            return (
              <article
                className="vr-request-card"
                key={request.id || request.reference || index}
              >
                <div className="vr-card-header">
                  <div>
                    <span className="vr-reference">
                      VIEWING REQUEST {request.reference || request.id || ""}
                    </span>

                    <h3>{getListingTitle(request)}</h3>

                    {getListingLocation(request) && (
                      <p>{getListingLocation(request)}</p>
                    )}
                  </div>

                  <span
                    className={`vr-status status-${String(status)
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")}`}
                  >
                    {String(status).replace(/_/g, " ")}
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

                  <Detail
                    label="Email"
                    value={getCustomerEmail(request) || "Not provided"}
                  />

                  <Detail
                    label="Phone"
                    value={getCustomerPhone(request) || "Not provided"}
                  />
                </div>

                {request.message && (
                  <div className="vr-message">
                    <span>Customer Message</span>
                    <p>{request.message}</p>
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
