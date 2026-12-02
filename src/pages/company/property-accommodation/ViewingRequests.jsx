import { useEffect, useMemo, useState } from "react";
import "./ViewingRequests.css";

const ENQUIRIES_KEY = "elanEnquiries";

const readEnquiries = () => {
  try {
    const saved = localStorage.getItem(ENQUIRIES_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load viewing requests:", error);
    return [];
  }
};

const saveEnquiries = (records) => {
  localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(records));
  window.dispatchEvent(new Event("elanEnquiriesUpdated"));
};

const getRequestTypeValue = (record) =>
  record?.enquiryType || record?.type || "";

const isViewingRequest = (record) =>
  ["property_viewing", "land_viewing"].includes(getRequestTypeValue(record));

const getRequestType = (record) =>
  getRequestTypeValue(record) === "land_viewing"
    ? "Land Viewing"
    : "Property Viewing";

const getListingName = (record) =>
  record?.listingName ||
  record?.listing?.name ||
  record?.listing?.title ||
  record?.propertyName ||
  record?.landName ||
  record?.listing?.listingName ||
  "Listing name unavailable";

const getLocation = (record) =>
  record?.listingLocation ||
  record?.listing?.location ||
  [record?.listing?.destination, record?.listing?.region]
    .filter(Boolean)
    .join(", ") ||
  record?.location ||
  "Location unavailable";

const getCustomerName = (record) =>
  record?.customerName ||
  record?.name ||
  record?.fullName ||
  record?.customer?.name ||
  "Customer name unavailable";

const getCustomerEmail = (record) =>
  record?.customerEmail || record?.email || record?.customer?.email || "";

const getCustomerPhone = (record) =>
  record?.customerPhone || record?.phone || record?.customer?.phone || "";

const getRequestDate = (record) =>
  record?.viewingDetails?.preferredDate ||
  record?.preferredDate ||
  record?.viewingDate ||
  record?.requestedDate ||
  "";

const getRequestTime = (record) =>
  record?.viewingDetails?.preferredTime ||
  record?.preferredTime ||
  record?.viewingTime ||
  "";

const getViewingStatus = (record) =>
  record?.viewingStatus ||
  record?.viewingDetails?.status ||
  record?.status ||
  "pending";

const formatStatus = (status) =>
  String(status || "pending")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatDate = (date) => {
  if (!date) return "Not specified";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatMoney = (amount, currency = "KES") => {
  if (amount === null || amount === undefined || amount === "") {
    return "Not yet determined";
  }

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) return String(amount);

  try {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${currency} ${numericAmount.toLocaleString("en-KE")}`;
  }
};

function ViewingRequests() {
  const [enquiries, setEnquiries] = useState(() => readEnquiries());
  const [activeFilter, setActiveFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [departmentNotes, setDepartmentNotes] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refreshRequests = () => {
      setEnquiries(readEnquiries());
    };

    window.addEventListener("elanEnquiriesUpdated", refreshRequests);
    window.addEventListener("storage", refreshRequests);

    return () => {
      window.removeEventListener("elanEnquiriesUpdated", refreshRequests);
      window.removeEventListener("storage", refreshRequests);
    };
  }, []);

  const viewingRequests = useMemo(
    () => enquiries.filter(isViewingRequest),
    [enquiries],
  );

  const filteredRequests = useMemo(() => {
    return viewingRequests.filter((record) => {
      const requestType = getRequestTypeValue(record);

      const typeMatches =
        activeFilter === "all" ||
        (activeFilter === "property" && requestType === "property_viewing") ||
        (activeFilter === "land" && requestType === "land_viewing");

      const currentStatus = String(getViewingStatus(record)).toLowerCase();

      const statusMatches =
        statusFilter === "all" || currentStatus === statusFilter;

      const search = searchTerm.trim().toLowerCase();

      const searchableText = [
        getCustomerName(record),
        getCustomerEmail(record),
        getCustomerPhone(record),
        getListingName(record),
        getLocation(record),
        record.id,
        record.invoiceReference,
        record.invoiceId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        typeMatches &&
        statusMatches &&
        (!search || searchableText.includes(search))
      );
    });
  }, [viewingRequests, activeFilter, statusFilter, searchTerm]);

  const pendingCount = viewingRequests.filter((record) => {
    const status = String(getViewingStatus(record)).toLowerCase();

    return ["pending", "requested", "awaiting_review"].includes(status);
  }).length;

  const confirmedCount = viewingRequests.filter((record) => {
    const status = String(getViewingStatus(record)).toLowerCase();

    return ["confirmed", "viewing_confirmed"].includes(status);
  }).length;

  const rescheduledCount = viewingRequests.filter(
    (record) =>
      String(getViewingStatus(record)).toLowerCase() === "rescheduled",
  ).length;

  const updateRequest = (id, changes) => {
    const currentRecords = readEnquiries();

    const updatedRecords = currentRecords.map((record) =>
      String(record.id) === String(id)
        ? {
            ...record,
            ...changes,
            updatedAt: new Date().toISOString(),
          }
        : record,
    );

    saveEnquiries(updatedRecords);
    setEnquiries(updatedRecords);
  };

  const handleConfirm = (record) => {
    const confirmedAt = new Date().toISOString();

    updateRequest(record.id, {
      status: "confirmed",
      viewingStatus: "confirmed",
      viewingDetails: {
        ...record.viewingDetails,
        preferredDate: getRequestDate(record),
        preferredTime: getRequestTime(record),
        status: "confirmed",
      },
      decisionAt: confirmedAt,
      reviewedAt: confirmedAt,
      reviewedBy: "Property & Accommodation Department",
      departmentNote: departmentNotes.trim(),
    });

    setDepartmentNotes("");
    setMessage("Viewing request confirmed.");
  };

  const handleDecline = (record) => {
    const declinedAt = new Date().toISOString();

    const reason = window.prompt(
      "Enter a reason for declining this viewing request (optional):",
    );

    if (reason === null) return;

    updateRequest(record.id, {
      status: "declined",
      viewingStatus: "declined",
      viewingDetails: {
        ...record.viewingDetails,
        preferredDate: getRequestDate(record),
        preferredTime: getRequestTime(record),
        status: "declined",
      },
      decisionAt: declinedAt,
      reviewedAt: declinedAt,
      reviewedBy: "Property & Accommodation Department",
      departmentNote: reason.trim(),
    });

    setMessage("Viewing request declined.");
  };

  const openReschedule = (record) => {
    setEditingId(record.id);
    setRescheduleDate(getRequestDate(record));
    setRescheduleTime(getRequestTime(record));
    setDepartmentNotes(record.departmentNote || "");
    setMessage("");
  };

  const handleReschedule = (record) => {
    if (!rescheduleDate || !rescheduleTime) {
      setMessage("Please select a new viewing date and time.");
      return;
    }

    const rescheduledAt = new Date().toISOString();

    updateRequest(record.id, {
      preferredDate: rescheduleDate,
      preferredTime: rescheduleTime,
      viewingDate: rescheduleDate,
      viewingTime: rescheduleTime,
      status: "rescheduled",
      viewingStatus: "rescheduled",
      viewingDetails: {
        ...record.viewingDetails,
        preferredDate: rescheduleDate,
        preferredTime: rescheduleTime,
        status: "rescheduled",
      },
      decisionAt: rescheduledAt,
      reviewedAt: rescheduledAt,
      reviewedBy: "Property & Accommodation Department",
      departmentNote: departmentNotes.trim(),
    });

    setEditingId(null);
    setRescheduleDate("");
    setRescheduleTime("");
    setDepartmentNotes("");
    setMessage("Viewing request rescheduled.");
  };

  const closeReschedule = () => {
    setEditingId(null);
    setRescheduleDate("");
    setRescheduleTime("");
    setDepartmentNotes("");
  };

  const getPaymentStatus = (record) => {
    if (record.paid === true || record.paymentStatus === "paid") {
      return "Paid";
    }

    if (record.paymentStatus === "pending") {
      return "Payment Pending";
    }

    if (record.paymentStatus === "failed") {
      return "Payment Failed";
    }

    if (record.paymentStatus === "not_due") {
      return "Not Yet Due";
    }

    return formatStatus(record.paymentStatus || "Not Recorded");
  };

  return (
    <div className="viewing-requests">
      <div className="vr-header">
        <div>
          <span className="vr-eyebrow">PROPERTY & ACCOMMODATION</span>

          <h2>Viewing Requests</h2>

          <p>
            Review and manage customer requests to view properties and land.
          </p>
        </div>

        <div className="vr-total">
          <span>Total Requests</span>
          <strong>{viewingRequests.length}</strong>
        </div>
      </div>

      {message && (
        <div className="vr-message" role="status">
          {message}

          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="vr-stat-grid">
        <div className="vr-stat-card">
          <span>Total Requests</span>
          <strong>{viewingRequests.length}</strong>
        </div>

        <div className="vr-stat-card">
          <span>Awaiting Review</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="vr-stat-card">
          <span>Confirmed</span>
          <strong>{confirmedCount}</strong>
        </div>

        <div className="vr-stat-card">
          <span>Rescheduled</span>
          <strong>{rescheduledCount}</strong>
        </div>
      </div>

      <div className="vr-toolbar">
        <div className="vr-tabs">
          <button
            type="button"
            className={activeFilter === "all" ? "active" : ""}
            onClick={() => setActiveFilter("all")}
          >
            All Requests
          </button>

          <button
            type="button"
            className={activeFilter === "property" ? "active" : ""}
            onClick={() => setActiveFilter("property")}
          >
            Property
          </button>

          <button
            type="button"
            className={activeFilter === "land" ? "active" : ""}
            onClick={() => setActiveFilter("land")}
          >
            Land
          </button>
        </div>

        <div className="vr-filters">
          <input
            type="search"
            placeholder="Search customer, listing or reference..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="requested">Requested</option>
            <option value="confirmed">Confirmed</option>
            <option value="rescheduled">Rescheduled</option>
            <option value="declined">Declined</option>
          </select>
        </div>
      </div>

      <div className="vr-list-header">
        <h3>Customer Requests</h3>
        <span>{filteredRequests.length} records found</span>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="vr-empty">
          <div className="vr-empty-icon">⌕</div>

          <h3>No viewing requests found</h3>

          <p>
            Property and land viewing requests will appear here when customers
            submit them through the website.
          </p>
        </div>
      ) : (
        <div className="vr-request-list">
          {filteredRequests.map((record) => {
            const status = String(getViewingStatus(record)).toLowerCase();

            const isEditing = String(editingId) === String(record.id);

            return (
              <article className="vr-request-card" key={record.id}>
                <div className="vr-card-top">
                  <div>
                    <span
                      className={`vr-type ${
                        getRequestTypeValue(record) === "land_viewing"
                          ? "land"
                          : "property"
                      }`}
                    >
                      {getRequestType(record)}
                    </span>

                    <h3>{getListingName(record)}</h3>

                    <p className="vr-location">{getLocation(record)}</p>
                  </div>

                  <span className={`vr-status ${status.replaceAll("_", "-")}`}>
                    {formatStatus(status)}
                  </span>
                </div>

                <div className="vr-card-details">
                  <div>
                    <span>Customer</span>
                    <strong>{getCustomerName(record)}</strong>
                  </div>

                  <div>
                    <span>Phone</span>
                    <strong>
                      {getCustomerPhone(record) || "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>
                      {getCustomerEmail(record) || "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <span>Preferred Date</span>
                    <strong>{formatDate(getRequestDate(record))}</strong>
                  </div>

                  <div>
                    <span>Preferred Time</span>
                    <strong>{getRequestTime(record) || "Not specified"}</strong>
                  </div>

                  <div>
                    <span>Request Submitted</span>
                    <strong>
                      {record.createdAt
                        ? new Date(record.createdAt).toLocaleString("en-KE")
                        : "Not recorded"}
                    </strong>
                  </div>
                </div>

                <div className="vr-finance-details">
                  <div>
                    <span>Viewing Fee</span>
                    <strong>
                      {formatMoney(
                        record.feeAmount,
                        record.feeCurrency || "KES",
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Payment Status</span>
                    <strong>{getPaymentStatus(record)}</strong>
                  </div>

                  <div>
                    <span>Invoice Reference</span>
                    <strong>
                      {record.invoiceReference ||
                        record.invoiceId ||
                        "Not generated"}
                    </strong>
                  </div>

                  <div>
                    <span>Invoice Status</span>
                    <strong>
                      {formatStatus(record.invoiceStatus || "Not recorded")}
                    </strong>
                  </div>
                </div>

                {record.departmentNote && (
                  <div className="vr-existing-note">
                    <span>Department Note</span>
                    <p>{record.departmentNote}</p>
                  </div>
                )}

                {isEditing ? (
                  <div className="vr-reschedule-form">
                    <h4>Reschedule Viewing</h4>

                    <div className="vr-reschedule-fields">
                      <label>
                        New Date
                        <input
                          type="date"
                          value={rescheduleDate}
                          onChange={(event) =>
                            setRescheduleDate(event.target.value)
                          }
                          min={new Date().toISOString().split("T")[0]}
                        />
                      </label>

                      <label>
                        New Time
                        <input
                          type="time"
                          value={rescheduleTime}
                          onChange={(event) =>
                            setRescheduleTime(event.target.value)
                          }
                        />
                      </label>
                    </div>

                    <label className="vr-note-field">
                      Department Note
                      <textarea
                        value={departmentNotes}
                        onChange={(event) =>
                          setDepartmentNotes(event.target.value)
                        }
                        placeholder="Add a note about the new viewing arrangement..."
                        rows={3}
                      />
                    </label>

                    <div className="vr-actions">
                      <button
                        type="button"
                        className="vr-primary-button"
                        onClick={() => handleReschedule(record)}
                      >
                        Save New Schedule
                      </button>

                      <button
                        type="button"
                        className="vr-secondary-button"
                        onClick={closeReschedule}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="vr-card-footer">
                    <div className="vr-record-reference">
                      Request ID: {record.id || "Unavailable"}
                    </div>

                    <div className="vr-actions">
                      {!["confirmed", "viewing_confirmed"].includes(status) &&
                        status !== "declined" && (
                          <button
                            type="button"
                            className="vr-primary-button"
                            onClick={() => handleConfirm(record)}
                          >
                            Confirm Viewing
                          </button>
                        )}

                      {status !== "declined" && (
                        <>
                          <button
                            type="button"
                            className="vr-secondary-button"
                            onClick={() => openReschedule(record)}
                          >
                            Reschedule
                          </button>

                          <button
                            type="button"
                            className="vr-danger-button"
                            onClick={() => handleDecline(record)}
                          >
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="vr-footer-note">
        <strong>Finance record protection:</strong> Confirming, rescheduling or
        declining a viewing does not mark an invoice as paid or change its
        payment status. Finance remains responsible for payment reconciliation.
      </div>
    </div>
  );
}

export default ViewingRequests;
