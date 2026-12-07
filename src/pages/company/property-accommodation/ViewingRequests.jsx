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
  record?.customer?.fullName ||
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

// VIEWING STATUS IS SEPARATE FROM GENERAL ENQUIRY STATUS
const getViewingStatus = (record) => {
  const viewingStatus = record?.viewingStatus || record?.viewingDetails?.status;

  if (viewingStatus) {
    return String(viewingStatus).toLowerCase();
  }

  // Support older records that stored viewing decisions
  // in the general status field.
  const legacyStatus = String(record?.status || "").toLowerCase();

  if (
    ["confirmed", "viewing_confirmed", "rescheduled", "declined"].includes(
      legacyStatus,
    )
  ) {
    return legacyStatus;
  }

  return "pending";
};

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

// USE THE USER'S LOCAL CALENDAR DATE
const getLocalDateString = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatMoney = (amount, currency = "KES") => {
  if (amount === null || amount === undefined || amount === "") {
    return "Not yet determined";
  }

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return String(amount);
  }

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
  const [processingId, setProcessingId] = useState("");

  // REFRESH REQUESTS WHEN OTHER WORKSPACES UPDATE THEM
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

  // FILTER REQUESTS
  const filteredRequests = useMemo(() => {
    return viewingRequests.filter((record) => {
      const requestType = getRequestTypeValue(record);

      const typeMatches =
        activeFilter === "all" ||
        (activeFilter === "property" && requestType === "property_viewing") ||
        (activeFilter === "land" && requestType === "land_viewing");

      const currentStatus = getViewingStatus(record);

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

  // REQUEST STATISTICS
  const pendingCount = viewingRequests.filter((record) =>
    [
      "pending",
      "requested",
      "awaiting_review",
      "awaiting_confirmation",
    ].includes(getViewingStatus(record)),
  ).length;

  const confirmedCount = viewingRequests.filter((record) =>
    ["confirmed", "viewing_confirmed"].includes(getViewingStatus(record)),
  ).length;

  const rescheduledCount = viewingRequests.filter(
    (record) => getViewingStatus(record) === "rescheduled",
  ).length;

  const declinedCount = viewingRequests.filter(
    (record) => getViewingStatus(record) === "declined",
  ).length;

  // UPDATE VIEWING FIELDS WITHOUT CHANGING ENQUIRY STATUS
  const updateRequest = (id, changes) => {
    try {
      const currentRecords = readEnquiries();

      const recordExists = currentRecords.some(
        (record) => String(record.id) === String(id),
      );

      if (!recordExists) {
        throw new Error(
          "The viewing request could not be found. Refresh the page and try again.",
        );
      }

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

      return true;
    } catch (error) {
      console.error("Could not update viewing request:", error);

      setMessage(error.message || "Could not update the viewing request.");

      return false;
    }
  };

  // CONFIRM VIEWING
  const handleConfirm = (record) => {
    const id = String(record.id);

    if (!id || id === "undefined") {
      setMessage("This viewing request has no valid ID.");
      return;
    }

    if (!getRequestDate(record) || !getRequestTime(record)) {
      setMessage(
        "A viewing date and time must be available before confirming.",
      );
      return;
    }

    setProcessingId(id);
    setMessage("");

    const confirmedAt = new Date().toISOString();

    const updated = updateRequest(record.id, {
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

    if (updated) {
      setDepartmentNotes("");
      setMessage("Viewing request confirmed.");
    }

    setProcessingId("");
  };

  // DECLINE VIEWING
  const handleDecline = (record) => {
    const reason = window.prompt(
      "Enter a reason for declining this viewing request (optional):",
    );

    if (reason === null) return;

    const id = String(record.id);

    setProcessingId(id);
    setMessage("");

    const declinedAt = new Date().toISOString();

    const updated = updateRequest(record.id, {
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

    if (updated) {
      setDepartmentNotes("");
      setMessage("Viewing request declined.");
    }

    setProcessingId("");
  };

  // OPEN RESCHEDULE FORM
  const openReschedule = (record) => {
    setEditingId(record.id);
    setRescheduleDate(getRequestDate(record));
    setRescheduleTime(getRequestTime(record));
    setDepartmentNotes(record.departmentNote || "");
    setMessage("");
  };

  // RESCHEDULE VIEWING
  const handleReschedule = (record) => {
    if (!rescheduleDate || !rescheduleTime) {
      setMessage("Please select a new viewing date and time.");
      return;
    }

    if (rescheduleDate < getLocalDateString()) {
      setMessage("The viewing date cannot be in the past.");
      return;
    }

    const id = String(record.id);

    setProcessingId(id);
    setMessage("");

    const rescheduledAt = new Date().toISOString();

    const updated = updateRequest(record.id, {
      preferredDate: rescheduleDate,
      preferredTime: rescheduleTime,
      viewingDate: rescheduleDate,
      viewingTime: rescheduleTime,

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

    if (updated) {
      setEditingId(null);
      setRescheduleDate("");
      setRescheduleTime("");
      setDepartmentNotes("");
      setMessage("Viewing request rescheduled.");
    }

    setProcessingId("");
  };

  const closeReschedule = () => {
    setEditingId(null);
    setRescheduleDate("");
    setRescheduleTime("");
    setDepartmentNotes("");
  };

  // PAYMENT INFORMATION IS READ-ONLY IN THIS WORKSPACE
  const getPaymentStatus = (record) => {
    if (
      record.paid === true ||
      String(record.paymentStatus || "").toLowerCase() === "paid"
    ) {
      return "Paid";
    }

    const status = String(record.paymentStatus || "").toLowerCase();

    if (status === "pending" || status === "unpaid") {
      return "Payment Pending";
    }

    if (status === "failed") {
      return "Payment Failed";
    }

    if (status === "not_due") {
      return "Not Yet Due";
    }

    if (status === "awaiting_payment") {
      return "Awaiting Payment";
    }

    return formatStatus(status || "Not Recorded");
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

      {/* VIEWING STATISTICS */}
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

        <div className="vr-stat-card">
          <span>Declined</span>
          <strong>{declinedCount}</strong>
        </div>
      </div>

      {/* FILTERS */}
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
            <option value="all">All viewing statuses</option>
            <option value="pending">Pending</option>
            <option value="requested">Requested</option>
            <option value="awaiting_review">Awaiting Review</option>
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
            const status = getViewingStatus(record);

            const isEditing = String(editingId) === String(record.id);

            const isProcessing = processingId === String(record.id);

            const canManage = !["declined"].includes(status);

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

                {/* CUSTOMER AND VIEWING DETAILS */}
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

                {/* FINANCE INFORMATION */}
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

                {/* RESCHEDULE FORM */}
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
                          min={getLocalDateString()}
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
                        disabled={isProcessing}
                        onClick={() => handleReschedule(record)}
                      >
                        {isProcessing ? "Saving..." : "Save New Schedule"}
                      </button>

                      <button
                        type="button"
                        className="vr-secondary-button"
                        onClick={closeReschedule}
                        disabled={isProcessing}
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
                      {canManage &&
                        !["confirmed", "viewing_confirmed"].includes(
                          status,
                        ) && (
                          <button
                            type="button"
                            className="vr-primary-button"
                            disabled={isProcessing}
                            onClick={() => handleConfirm(record)}
                          >
                            {isProcessing ? "Updating..." : "Confirm Viewing"}
                          </button>
                        )}

                      {canManage && (
                        <>
                          <button
                            type="button"
                            className="vr-secondary-button"
                            disabled={isProcessing}
                            onClick={() => openReschedule(record)}
                          >
                            Reschedule
                          </button>

                          <button
                            type="button"
                            className="vr-danger-button"
                            disabled={isProcessing}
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
        <br />
        <br />
        <strong>Scheduling note:</strong> This frontend workspace records
        appointment decisions but does not yet verify conflicts against other
        viewing appointments. Authoritative availability checks and appointment
        coordination will be connected through the backend.
      </div>
    </div>
  );
}

export default ViewingRequests;
