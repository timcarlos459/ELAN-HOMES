import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./CuratorBookings.css";

const BOOKINGS_KEY = "elanCuratorBookings";
const UPDATES_KEY = "elanCuratorBookingUpdates";
const EARNINGS_KEY = "elanCuratorEarnings";

function readStorage(key) {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed)
      ? parsed.filter(
          (item) =>
            item !== null && typeof item === "object" && !Array.isArray(item),
        )
      : [];
  } catch {
    return [];
  }
}

// Only completed, payment-verified bookings with an explicit
// commission amount can generate an earnings record.
function syncEligibleCommissions(bookings) {
  try {
    const savedEarnings = JSON.parse(
      localStorage.getItem(EARNINGS_KEY) || "null",
    );

    const existingTransactions = Array.isArray(savedEarnings?.transactions)
      ? savedEarnings.transactions.filter(
          (item) =>
            item !== null && typeof item === "object" && !Array.isArray(item),
        )
      : [];

    const existingBookingIds = new Set(
      existingTransactions
        .map((item) => String(item.sourceBookingId || ""))
        .filter(Boolean),
    );

    const newTransactions = bookings
      .filter((booking) => {
        const bookingStatus = String(booking.status || "").toLowerCase();
        const paymentStatus = String(booking.paymentStatus || "").toLowerCase();

        const paymentVerified =
          booking.paymentVerified === true && paymentStatus === "paid";

        const commissionAmount = Number(booking.commissionAmount);

        return (
          booking.id !== undefined &&
          booking.id !== null &&
          bookingStatus === "completed" &&
          paymentVerified &&
          Number.isFinite(commissionAmount) &&
          commissionAmount > 0 &&
          !existingBookingIds.has(String(booking.id))
        );
      })
      .map((booking) => ({
        id: `ELC-${booking.id}`,
        sourceBookingId: String(booking.id),
        reference: booking.reference || `BK-${booking.id}`,
        listingTitle:
          booking.listingTitle ||
          booking.propertyName ||
          "Accommodation / Property",
        category:
          booking.category || booking.listingCategory || "Not specified",
        amount: Number(booking.commissionAmount),
        status: "Confirmed",
        date:
          booking.completedAt || booking.updatedAt || new Date().toISOString(),
        transactionType: booking.bookingType || "Booking",
      }));

    if (newTransactions.length === 0) return false;

    const updatedEarnings = {
      transactions: [...newTransactions, ...existingTransactions],
    };

    localStorage.setItem(EARNINGS_KEY, JSON.stringify(updatedEarnings));

    return true;
  } catch (error) {
    console.error("Commission synchronization failed:", error);
    return false;
  }
}

function CuratorBookings() {
  const [bookings, setBookings] = useState(() => readStorage(BOOKINGS_KEY));

  const [updates, setUpdates] = useState(() => readStorage(UPDATES_KEY));

  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [updateText, setUpdateText] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    document.title = "Curator Bookings | ÉLAN HOMES";

    // Check existing bookings when this page opens.
    syncEligibleCommissions(readStorage(BOOKINGS_KEY));

    // Refresh when booking records change in another browser tab.
    const refreshBookings = () => {
      const latestBookings = readStorage(BOOKINGS_KEY);

      setBookings(latestBookings);
      setUpdates(readStorage(UPDATES_KEY));
      syncEligibleCommissions(latestBookings);
    };

    window.addEventListener("storage", refreshBookings);

    return () => {
      window.removeEventListener("storage", refreshBookings);
      document.title = "ÉLAN HOMES";
    };
  }, []);

  const filters = ["All", "Upcoming", "Confirmed", "Completed", "Cancelled"];

  const filteredBookings =
    activeFilter === "All"
      ? bookings
      : bookings.filter(
          (booking) =>
            String(booking.status || "Pending").toLowerCase() ===
            activeFilter.toLowerCase(),
        );

  function getUpdate(bookingId) {
    return updates.find((item) => String(item.bookingId) === String(bookingId));
  }

  function formatDate(value) {
    if (!value) return "Not provided";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not provided";
    }

    return date.toLocaleDateString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function submitUpdate(event) {
    event.preventDefault();

    if (!selectedBooking || !updateText.trim()) return;

    const bookingId = selectedBooking.id;

    if (bookingId === undefined || bookingId === null) {
      setSuccessMessage("This booking does not have a valid reference.");
      return;
    }

    const newUpdate = {
      id: `CBU-${crypto.randomUUID()}`,
      bookingId,
      message: updateText.trim(),
      submittedAt: new Date().toISOString(),
      status: "Submitted to ÉLAN HOMES",
    };

    const updatedRecords = [
      ...updates.filter((item) => String(item.bookingId) !== String(bookingId)),
      newUpdate,
    ];

    try {
      localStorage.setItem(UPDATES_KEY, JSON.stringify(updatedRecords));

      setUpdates(updatedRecords);
      setSelectedBooking(null);
      setUpdateText("");
      setSuccessMessage(
        "Your booking update has been saved in this browser's demo records.",
      );

      window.setTimeout(() => setSuccessMessage(""), 4000);
    } catch {
      setSuccessMessage(
        "The update could not be saved. Please check browser storage.",
      );
    }
  }

  return (
    <main className="curator-bookings-page">
      <header className="curator-bookings-header">
        <Link to="/curator" className="curator-bookings-back">
          ← Back to Dashboard
        </Link>

        <span>ÉLAN HOMES</span>
      </header>

      <div className="curator-bookings-container">
        <section className="curator-bookings-hero">
          <p className="curator-bookings-eyebrow">CURATOR WORKSPACE</p>

          <h1>Bookings</h1>

          <p>
            Review reservation records associated with your listings and provide
            booking-related updates to the ÉLAN HOMES team.
          </p>
        </section>

        <div className="curator-bookings-notice">
          <strong>Booking and communication policy</strong>

          <p>
            ÉLAN HOMES manages client communication, reservation confirmations
            and payments. Curators are responsible for providing accurate
            availability, access and property readiness information to the ÉLAN
            HOMES team.
          </p>
        </div>

        {successMessage && (
          <div
            className="curator-bookings-success"
            role="status"
            aria-live="polite"
          >
            {successMessage}
          </div>
        )}

        <section className="curator-bookings-summary">
          <div>
            <span>Total Bookings</span>
            <strong>{bookings.length}</strong>
          </div>

          <div>
            <span>Upcoming</span>
            <strong>
              {
                bookings.filter(
                  (booking) =>
                    String(booking.status || "").toLowerCase() === "upcoming",
                ).length
              }
            </strong>
          </div>

          <div>
            <span>Completed</span>
            <strong>
              {
                bookings.filter(
                  (booking) =>
                    String(booking.status || "").toLowerCase() === "completed",
                ).length
              }
            </strong>
          </div>
        </section>

        <section className="curator-bookings-section">
          <div className="curator-bookings-title">
            <div>
              <h2>Booking Records</h2>
              <p>Reservation information assigned to your account.</p>
            </div>
          </div>

          <div className="curator-bookings-filters">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                className={activeFilter === filter ? "active" : ""}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="curator-bookings-empty">
              <div className="curator-bookings-empty-icon">▣</div>

              <h3>No booking records available</h3>

              <p>
                {bookings.length === 0
                  ? "There are currently no bookings assigned to your account. Booking records will appear here when they are made available."
                  : "There are no bookings under this status."}
              </p>
            </div>
          ) : (
            <div className="curator-bookings-list">
              {filteredBookings.map((booking, index) => {
                const update = getUpdate(booking.id);

                return (
                  <article
                    className="curator-booking-card"
                    key={booking.id || booking.reference || `booking-${index}`}
                  >
                    <div className="curator-booking-top">
                      <span className="curator-booking-reference">
                        {booking.reference || booking.id || "No reference"}
                      </span>

                      <span
                        className={`curator-booking-status ${String(
                          booking.status || "Pending",
                        )
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {booking.status || "Pending"}
                      </span>
                    </div>

                    <h3>
                      {booking.listingTitle ||
                        booking.propertyName ||
                        "Accommodation / Property"}
                    </h3>

                    <p className="curator-booking-location">
                      {booking.location || "Location not provided"}
                    </p>

                    <div className="curator-booking-details">
                      <div>
                        <span>Check-in / Start Date</span>
                        <strong>
                          {formatDate(booking.checkIn || booking.startDate)}
                        </strong>
                      </div>

                      <div>
                        <span>Check-out / End Date</span>
                        <strong>
                          {formatDate(booking.checkOut || booking.endDate)}
                        </strong>
                      </div>

                      <div>
                        <span>Booking Type</span>
                        <strong>
                          {booking.bookingType || "Stay reservation"}
                        </strong>
                      </div>

                      <div>
                        <span>Guests / Occupants</span>
                        <strong>{booking.guests ?? "Not provided"}</strong>
                      </div>
                    </div>

                    {update && (
                      <p className="curator-booking-update-status">
                        <strong>Latest update recorded:</strong>{" "}
                        {formatDate(update.submittedAt)}
                      </p>
                    )}

                    <button
                      type="button"
                      className="curator-booking-action"
                      onClick={() => {
                        setSelectedBooking(booking);
                        setUpdateText(update?.message || "");
                      }}
                    >
                      {update
                        ? "View / Update Information"
                        : "Provide Booking Update"}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="curator-bookings-footer">
          <p>
            For booking assistance, contact the ÉLAN HOMES team through your
            official support channel.
          </p>

          <Link to="/curator">Return to Dashboard</Link>

          <p className="curator-bookings-demo">
            Demonstration workspace — records are stored locally in this browser
            and are not transmitted to ÉLAN HOMES.
          </p>
        </footer>
      </div>

      {selectedBooking && (
        <div
          className="curator-booking-modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedBooking(null);
            }
          }}
        >
          <section
            className="curator-booking-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="curator-booking-modal-title"
          >
            <button
              type="button"
              className="curator-booking-modal-close"
              onClick={() => setSelectedBooking(null)}
              aria-label="Close"
            >
              ×
            </button>

            <p className="curator-bookings-eyebrow">INTERNAL BOOKING UPDATE</p>

            <h2 id="curator-booking-modal-title">
              Provide Booking Information
            </h2>

            <p>
              Share relevant availability, property readiness, access
              arrangements or reservation information with the ÉLAN HOMES team.
            </p>

            <form onSubmit={submitUpdate}>
              <label htmlFor="curator-booking-update">
                Your booking update
              </label>

              <textarea
                id="curator-booking-update"
                value={updateText}
                onChange={(event) => setUpdateText(event.target.value)}
                placeholder="Enter your booking-related information..."
                required
                rows={6}
              />

              <button type="submit" className="curator-booking-submit">
                SUBMIT UPDATE TO ÉLAN HOMES
              </button>
            </form>

            <p className="curator-booking-modal-note">
              This demonstration saves updates locally. It does not notify the
              ÉLAN HOMES team or contact clients.
            </p>
          </section>
        </div>
      )}
    </main>
  );
}

export default CuratorBookings;
