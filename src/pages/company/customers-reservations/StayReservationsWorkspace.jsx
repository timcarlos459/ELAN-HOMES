import "./StayReservationsWorkspace.css";

import {
  getCustomerName,
  getCustomerEmail,
  getCustomerPhone,
  getListingTitle,
  getListingLocation,
  formatDate,
} from "./customerReservationsUtils";

// NORMALISE STATUS VALUES
function normalizeStatus(value, fallback = "Not available") {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  return normalized || fallback;
}

// FORMAT STATUS LABELS
function formatStatus(value) {
  return String(value ?? "Not available")
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

// FORMAT CURRENCY
function formatMoney(value) {
  if (value === null || value === undefined || value === "") {
    return "Not calculated";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "Not calculated";
  }

  return `KSh ${amount.toLocaleString("en-KE")}`;
}

// BOOKING DETAILS
function getBookingDetails(request) {
  return request?.bookingDetails &&
    typeof request.bookingDetails === "object" &&
    !Array.isArray(request.bookingDetails)
    ? request.bookingDetails
    : {};
}

// ACTUAL RESERVATION STATUS
function getBookingStatus(request) {
  return normalizeStatus(
    request?.bookingStatus || request?.status,
    "awaiting_confirmation",
  );
}

// GUEST COUNT
function getGuestCount(request, details) {
  return (
    request?.guests ?? details?.guests ?? details?.guestCount ?? "Not specified"
  );
}

// PAYMENT STATUS
function getPaymentStatus(request) {
  if (request?.paid === true) return "Paid";

  const status = normalizeStatus(request?.paymentStatus, "not_due");

  return formatStatus(status);
}

// RESERVATION REFERENCE
function getReservationReference(request) {
  return (
    request?.bookingReference ||
    request?.reference ||
    request?.id ||
    "Not assigned"
  );
}

// SAFE RECORD LIST
function getValidRequests(requests) {
  return Array.isArray(requests)
    ? requests.filter(
        (request) =>
          request && typeof request === "object" && !Array.isArray(request),
      )
    : [];
}

// RESERVATION STATISTICS
function getReservationStatistics(requests) {
  return requests.reduce(
    (totals, request) => {
      const status = getBookingStatus(request);

      totals.total += 1;

      if (
        [
          "new",
          "pending",
          "requested",
          "awaiting_review",
          "awaiting_confirmation",
          "under_review",
        ].includes(status)
      ) {
        totals.pending += 1;
      }

      if (status === "confirmed") {
        totals.confirmed += 1;
      }

      if (status === "cancelled") {
        totals.cancelled += 1;
      }

      if (status === "completed") {
        totals.completed += 1;
      }

      return totals;
    },
    {
      total: 0,
      pending: 0,
      confirmed: 0,
      cancelled: 0,
      completed: 0,
    },
  );
}

function StayReservationsWorkspace({ requests = [] }) {
  const reservations = getValidRequests(requests);

  const statistics = getReservationStatistics(reservations);

  return (
    <section className="sr-section">
      {/* HEADER */}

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
        <StatCard label="Total Requests" value={statistics.total} />

        <StatCard label="Pending Requests" value={statistics.pending} />

        <StatCard label="Confirmed Reservations" value={statistics.confirmed} />

        <StatCard label="Completed Reservations" value={statistics.completed} />

        <StatCard label="Cancelled Reservations" value={statistics.cancelled} />
      </div>

      {/* RESERVATION RECORDS */}

      {reservations.length === 0 ? (
        <div className="sr-empty-state" role="status">
          <h3>No Stay Reservations Yet</h3>

          <p>
            Customer BNB and short-stay reservation requests submitted through
            the website will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="sr-reservation-list">
          {reservations.map((request, index) => {
            const details = getBookingDetails(request);

            const status = getBookingStatus(request);

            const reference = getReservationReference(request);

            const estimatedTotal =
              details.estimatedTotal ?? request.invoiceAmount;

            const enquiryStatus = request.enquiryStatus || "Not available";

            const paymentStatus = getPaymentStatus(request);

            const invoiceStatus = request.invoiceStatus || "Not issued";

            const recordKey =
              request.id ||
              request.bookingReference ||
              request.reference ||
              `stay-reservation-${index}`;

            return (
              <article className="sr-reservation-card" key={recordKey}>
                {/* RESERVATION HEADER */}

                <div className="sr-card-header">
                  <div className="sr-card-heading">
                    <span className="sr-reference">STAY RESERVATION</span>

                    <h3>
                      {getListingTitle(request) ||
                        "Accommodation not specified"}
                    </h3>

                    {getListingLocation(request) && (
                      <p>{getListingLocation(request)}</p>
                    )}

                    <small>Reference: {reference}</small>
                  </div>

                  <span
                    className={`sr-status status-${status.replace(
                      /[^a-z0-9]+/g,
                      "-",
                    )}`}
                    aria-label={`Reservation status: ${formatStatus(status)}`}
                  >
                    {formatStatus(status)}
                  </span>
                </div>

                {/* CUSTOMER AND BOOKING DETAILS */}

                <div className="sr-details-grid">
                  <Detail
                    label="Customer"
                    value={getCustomerName(request) || "Not provided"}
                  />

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
                    value={formatMoney(estimatedTotal)}
                  />
                </div>

                {/* RESERVATION AND PAYMENT INFORMATION */}

                <div className="sr-details-grid">
                  <Detail
                    label="Reservation Status"
                    value={formatStatus(status)}
                  />

                  <Detail
                    label="Enquiry Status"
                    value={formatStatus(enquiryStatus)}
                  />

                  <Detail label="Payment Status" value={paymentStatus} />

                  <Detail
                    label="Invoice Reference"
                    value={request.invoiceReference || "Not issued"}
                  />

                  <Detail
                    label="Invoice Status"
                    value={formatStatus(invoiceStatus)}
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
