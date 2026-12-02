import "./StayReservationsWorkspace.css";

import {
  getCustomerName,
  getCustomerEmail,
  getCustomerPhone,
  getListingTitle,
  getListingLocation,
  formatDate,
} from "./customerReservationsUtils";

function StayReservationsWorkspace({ requests = [] }) {
  const getBookingDetails = (request) => request.bookingDetails || {};

  const getBookingStatus = (request) => request.status || "New";

  const getGuestCount = (details) =>
    details.guests || details.guestCount || "Not specified";

  const pending = requests.filter((request) =>
    [
      "new",
      "pending",
      "requested",
      "awaiting_review",
      "awaiting_confirmation",
    ].includes(String(getBookingStatus(request)).toLowerCase()),
  ).length;

  const confirmed = requests.filter(
    (request) =>
      String(getBookingStatus(request)).toLowerCase() === "confirmed",
  ).length;

  const cancelled = requests.filter(
    (request) =>
      String(getBookingStatus(request)).toLowerCase() === "cancelled",
  ).length;

  return (
    <section className="sr-section">
      <div className="sr-heading">
        <div>
          <span className="sr-eyebrow">CUSTOMERS & RESERVATIONS</span>

          <h2>Stay Reservations</h2>

          <p>
            Coordinate BNB and short-stay reservation requests, customer
            arrangements and reservation communication.
          </p>
        </div>
      </div>

      <div className="sr-stat-grid">
        <StatCard label="Total Requests" value={requests.length} />

        <StatCard label="Pending Requests" value={pending} />

        <StatCard label="Confirmed Reservations" value={confirmed} />

        <StatCard label="Cancelled Reservations" value={cancelled} />
      </div>

      {requests.length === 0 ? (
        <div className="sr-empty-state">
          <h3>No Stay Reservations Yet</h3>

          <p>
            Customer BNB and short-stay reservation requests submitted through
            the website will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="sr-reservation-list">
          {requests.map((request, index) => {
            const details = getBookingDetails(request);
            const status = getBookingStatus(request);

            return (
              <article
                className="sr-reservation-card"
                key={request.id || request.reference || index}
              >
                <div className="sr-card-header">
                  <div>
                    <span className="sr-reference">RESERVATION REQUEST</span>

                    <h3>{getListingTitle(request)}</h3>

                    {getListingLocation(request) && (
                      <p>{getListingLocation(request)}</p>
                    )}

                    <small>
                      Reference:{" "}
                      {request.bookingReference ||
                        request.reference ||
                        request.id ||
                        "Not assigned"}
                    </small>
                  </div>

                  <span
                    className={`sr-status status-${String(status)
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")}`}
                  >
                    {String(status).replace(/_/g, " ")}
                  </span>
                </div>

                <div className="sr-details-grid">
                  <Detail label="Customer" value={getCustomerName(request)} />

                  <Detail
                    label="Email"
                    value={getCustomerEmail(request) || "Not provided"}
                  />

                  <Detail
                    label="Phone"
                    value={getCustomerPhone(request) || "Not provided"}
                  />

                  <Detail
                    label="Check-in"
                    value={formatDate(details.checkIn)}
                  />

                  <Detail
                    label="Check-out"
                    value={formatDate(details.checkOut)}
                  />

                  <Detail label="Guests" value={getGuestCount(details)} />

                  <Detail
                    label="Nights"
                    value={details.nights || "Not specified"}
                  />

                  <Detail
                    label="Estimated Total"
                    value={
                      details.estimatedTotal != null
                        ? `KSh ${Number(details.estimatedTotal).toLocaleString(
                            "en-KE",
                          )}`
                        : "Not calculated"
                    }
                  />
                </div>

                {request.message && (
                  <div className="sr-message">
                    <span>Customer Message</span>
                    <p>{request.message}</p>
                  </div>
                )}

                <div className="sr-coordination-note">
                  <strong>Department Responsibility</strong>

                  <p>
                    Property & Accommodation manages stay availability and
                    accommodation operations. Customers & Reservations handles
                    customer communication and reservation coordination.
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="sr-notice">
        These reservation requests are read from the central enquiry system.
        This workspace currently displays requests and does not independently
        confirm or cancel reservations.
      </div>
    </section>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="sr-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>Reservation records</small>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="sr-detail">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default StayReservationsWorkspace;
