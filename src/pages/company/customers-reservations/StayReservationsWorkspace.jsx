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
  // BOOKING DETAILS
  const getBookingDetails = (request) => request.bookingDetails || {};

  // ACTUAL RESERVATION STATUS
  const getBookingStatus = (request) =>
    request.bookingStatus || request.status || "awaiting_confirmation";

  // GUEST COUNT
  const getGuestCount = (request, details) =>
    request.guests ?? details.guests ?? details.guestCount ?? "Not specified";

  // PAYMENT STATUS
  const getPaymentStatus = (request) => {
    if (request.paid === true) return "Paid";

    const status = String(request.paymentStatus || "not_due")
      .toLowerCase()
      .replace(/_/g, " ");

    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // RESERVATION STATISTICS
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

  const completed = requests.filter(
    (request) =>
      String(getBookingStatus(request)).toLowerCase() === "completed",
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

      {/* RESERVATION STATISTICS */}
      <div className="sr-stat-grid">
        <StatCard label="Total Requests" value={requests.length} />

        <StatCard label="Pending Requests" value={pending} />

        <StatCard label="Completed Reservations" value={completed} />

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

            const reference =
              request.bookingReference ||
              request.reference ||
              request.id ||
              "Not assigned";

            const estimatedTotal =
              details.estimatedTotal ?? request.invoiceAmount;

            const enquiryStatus = request.enquiryStatus || "Not available";

            return (
              <article
                className="sr-reservation-card"
                key={request.id || request.reference || index}
              >
                {/* RESERVATION HEADER */}
                <div className="sr-card-header">
                  <div>
                    <span className="sr-reference">STAY RESERVATION</span>

                    <h3>{getListingTitle(request)}</h3>

                    {getListingLocation(request) && (
                      <p>{getListingLocation(request)}</p>
                    )}

                    <small>Reference: {reference}</small>
                  </div>

                  <span
                    className={`sr-status status-${String(status)
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")}`}
                  >
                    {String(status).replace(/_/g, " ")}
                  </span>
                </div>

                {/* CUSTOMER AND BOOKING DETAILS */}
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
                    value={formatDate(request.checkIn || details.checkIn)}
                  />

                  <Detail
                    label="Check-out"
                    value={formatDate(request.checkOut || details.checkOut)}
                  />

                  <Detail
                    label="Guests"
                    value={getGuestCount(request, details)}
                  />

                  <Detail
                    label="Nights"
                    value={details.nights ?? request.nights ?? "Not specified"}
                  />

                  <Detail
                    label="Estimated Total"
                    value={
                      estimatedTotal != null
                        ? `KSh ${Number(estimatedTotal).toLocaleString(
                            "en-KE",
                          )}`
                        : "Not calculated"
                    }
                  />
                </div>

                {/* RESERVATION AND PAYMENT INFORMATION */}
                <div className="sr-details-grid">
                  <Detail
                    label="Reservation Status"
                    value={String(status).replace(/_/g, " ")}
                  />

                  <Detail
                    label="Enquiry Status"
                    value={String(enquiryStatus).replace(/_/g, " ")}
                  />

                  <Detail
                    label="Payment Status"
                    value={getPaymentStatus(request)}
                  />

                  <Detail
                    label="Invoice Reference"
                    value={request.invoiceReference || "Not issued"}
                  />

                  <Detail
                    label="Invoice Status"
                    value={String(
                      request.invoiceStatus || "Not issued",
                    ).replace(/_/g, " ")}
                  />
                </div>

                {/* CUSTOMER MESSAGE */}
                {request.message && (
                  <div className="sr-message">
                    <span>Customer Message</span>
                    <p>{request.message}</p>
                  </div>
                )}

                {/* DEPARTMENT RESPONSIBILITY */}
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

      {/* WORKSPACE NOTICE */}
      <div className="sr-notice">
        Reservation information is read from the central enquiry and booking
        records. Enquiry progress and reservation status are maintained
        separately. This workspace currently displays records and does not
        independently confirm or cancel reservations.
      </div>
    </section>
  );
}

// STATISTICS CARD
function StatCard({ label, value }) {
  return (
    <div className="sr-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>Reservation records</small>
    </div>
  );
}

// DETAIL ITEM
function Detail({ label, value }) {
  return (
    <div className="sr-detail">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default StayReservationsWorkspace;
