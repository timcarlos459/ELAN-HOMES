import { useEffect, useMemo, useState } from "react";
import {
  ENQUIRY_STATUSES,
  getEnquiryStatusLabel,
  getNextEnquiryStatuses,
  updateEnquiryRecordStatus,
} from "../../../utils/enquiryStatus";
import generateEnquiryReference from "../../../utils/enquiryReference";
import "./Enquiries.css";

const ENQUIRIES_KEY = "elanEnquiries";
const BOOKINGS_KEY = "elanBookings";

const isViewingRequest = (record) => {
  const types = [record?.enquiryType, record?.type].map((value) =>
    String(value || "").toLowerCase(),
  );

  return types.some(
    (type) =>
      type === "property_viewing" ||
      type === "land_viewing" ||
      type.includes("viewing"),
  );
};

const readEnquiries = () => {
  try {
    const saved = localStorage.getItem(ENQUIRIES_KEY);
    const records = saved ? JSON.parse(saved) : [];

    return Array.isArray(records) ? records : [];
  } catch (error) {
    console.error("Could not read enquiry records:", error);
    return [];
  }
};

const saveEnquiries = (records) => {
  try {
    localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(records));
    window.dispatchEvent(new Event("elanEnquiriesUpdated"));
    return true;
  } catch (error) {
    console.error("Could not save enquiry records:", error);
    return false;
  }
};

// Synchronise stay status with the customer's booking record.
// Payment, invoice and financial information are deliberately preserved.
const syncStayBookingStatus = (updatedRecord) => {
  if (String(updatedRecord?.category || "").toLowerCase() !== "stay") {
    return true;
  }

  try {
    const saved = localStorage.getItem(BOOKINGS_KEY);
    const bookings = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(bookings)) {
      console.error("Invalid stay booking records.");
      return false;
    }

    let matched = false;

    const updatedBookings = bookings.map((booking) => {
      if (booking.id !== updatedRecord.id) {
        return booking;
      }

      matched = true;

      return {
        ...booking,
        status: updatedRecord.status,
        bookingStatus: updatedRecord.status,
        statusHistory: updatedRecord.statusHistory,
        updatedAt: updatedRecord.updatedAt,
      };
    });

    if (matched) {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updatedBookings));

      window.dispatchEvent(new Event("elanBookingsUpdated"));
    }

    return true;
  } catch (error) {
    console.error("Could not synchronise stay booking status:", error);
    return false;
  }
};

const formatDate = (value) => {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not recorded";

  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getCustomerName = (record) =>
  record?.customer?.fullName ||
  record?.customerName ||
  "Customer name unavailable";

const getCustomerEmail = (record) =>
  record?.customer?.email || record?.customerEmail || "No email provided";

const getCustomerPhone = (record) =>
  record?.customer?.phone || record?.customerPhone || "No phone provided";

const getListingTitle = (record) =>
  record?.listing?.title ||
  record?.listingTitle ||
  record?.stayName ||
  "Listing unavailable";

const getListingLocation = (record) =>
  record?.listing?.location || record?.location || "Location unavailable";

const getReference = (record) => {
  if (record?.reference) return record.reference;
  if (record?.enquiryReference) return record.enquiryReference;

  try {
    return generateEnquiryReference(record.id);
  } catch {
    return record?.id || "Reference unavailable";
  }
};

const getCategoryLabel = (record) => {
  const category = String(record?.category || "").toLowerCase();

  if (category === "property") return "Property";
  if (category === "land") return "Land";
  if (category === "stay") return "Stay";

  return "Other";
};

const getInitialAssignment = (record) => ({
  name: record?.assignedToName || "",
  id: record?.assignedToId || "",
});

function Enquiries() {
  const [enquiries, setEnquiries] = useState(readEnquiries);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const [assignmentDrafts, setAssignmentDrafts] = useState({});
  const [noteDrafts, setNoteDrafts] = useState({});
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const refreshEnquiries = () => {
      setEnquiries(readEnquiries());
    };

    window.addEventListener("elanEnquiriesUpdated", refreshEnquiries);
    window.addEventListener("storage", refreshEnquiries);

    return () => {
      window.removeEventListener("elanEnquiriesUpdated", refreshEnquiries);
      window.removeEventListener("storage", refreshEnquiries);
    };
  }, []);

  const clientEnquiries = useMemo(
    () => enquiries.filter((record) => record?.id && !isViewingRequest(record)),
    [enquiries],
  );

  const filteredEnquiries = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return clientEnquiries.filter((record) => {
      const matchesSearch =
        !search ||
        [
          getCustomerName(record),
          getCustomerEmail(record),
          getCustomerPhone(record),
          getListingTitle(record),
          getListingLocation(record),
          getReference(record),
          record?.id,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search);

      const matchesCategory =
        categoryFilter === "all" ||
        String(record.category || "").toLowerCase() === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (record.status || ENQUIRY_STATUSES.NEW) === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [clientEnquiries, searchTerm, categoryFilter, statusFilter]);

  const counts = useMemo(() => {
    const total = clientEnquiries.length;

    const newCount = clientEnquiries.filter(
      (record) =>
        (record.status || ENQUIRY_STATUSES.NEW) === ENQUIRY_STATUSES.NEW,
    ).length;

    const activeCount = clientEnquiries.filter(
      (record) =>
        ![ENQUIRY_STATUSES.COMPLETED, ENQUIRY_STATUSES.CANCELLED].includes(
          record.status || ENQUIRY_STATUSES.NEW,
        ),
    ).length;

    const completedCount = clientEnquiries.filter(
      (record) => record.status === ENQUIRY_STATUSES.COMPLETED,
    ).length;

    return { total, newCount, activeCount, completedCount };
  }, [clientEnquiries]);

  const updateRecord = (recordId, updater) => {
    const currentRecords = readEnquiries();

    const updatedRecords = currentRecords.map((record) =>
      record.id === recordId ? updater(record) : record,
    );

    const saved = saveEnquiries(updatedRecords);

    if (saved) {
      setEnquiries(updatedRecords);
    }

    return saved;
  };

  const handleAssignmentChange = (recordId, field, value) => {
    setAssignmentDrafts((previous) => ({
      ...previous,
      [recordId]: {
        ...(previous[recordId] || {}),
        [field]: value,
      },
    }));
  };

  const handleAssignEmployee = (record) => {
    const draft = assignmentDrafts[record.id] || getInitialAssignment(record);
    const employeeName = String(draft.name || "").trim();
    const employeeId = String(draft.id || "").trim();

    if (!employeeName || !employeeId) {
      setFeedback("Enter both the employee's name and employee ID.");
      return;
    }

    const timestamp = new Date().toISOString();

    const saved = updateRecord(record.id, (current) => ({
      ...current,
      assignedToName: employeeName,
      assignedToId: employeeId,
      assignedAt: timestamp,
      assignedDepartment: "Property & Accommodation",
      activityHistory: [
        ...(Array.isArray(current.activityHistory)
          ? current.activityHistory
          : []),
        {
          type: "assignment",
          message: `Assigned to ${employeeName} (${employeeId}).`,
          timestamp,
        },
      ],
      updatedAt: timestamp,
    }));

    setFeedback(
      saved
        ? `Enquiry assigned to ${employeeName}.`
        : "Could not save the employee assignment.",
    );
  };

  const handleStatusChange = (record, nextStatus) => {
    if (!nextStatus) return;

    try {
      // Always use the latest saved record before validating a transition.
      const currentRecord = readEnquiries().find(
        (item) => item.id === record.id,
      );

      if (!currentRecord) {
        setFeedback("This enquiry could not be found. Refresh and try again.");
        return;
      }

      const updatedRecord = updateEnquiryRecordStatus(
        {
          ...currentRecord,
          status: currentRecord.status || ENQUIRY_STATUSES.NEW,
        },
        nextStatus,
        "Status updated by Property & Accommodation.",
      );

      const saved = updateRecord(record.id, (current) => ({
        ...current,
        ...updatedRecord,
      }));

      if (!saved) {
        setFeedback("Could not save the enquiry status.");
        return;
      }

      const bookingSynced = syncStayBookingStatus(updatedRecord);

      if (!bookingSynced && updatedRecord.category === "stay") {
        setFeedback(
          `Enquiry status updated to ${getEnquiryStatusLabel(nextStatus)}, but the matching booking could not be synchronised.`,
        );
        return;
      }

      setFeedback(
        `Enquiry status changed to ${getEnquiryStatusLabel(nextStatus)}.`,
      );
    } catch (error) {
      setFeedback(error.message || "This status change is not allowed.");
    }
  };

  const handleAddNote = (record) => {
    const note = String(noteDrafts[record.id] || "").trim();

    if (!note) {
      setFeedback("Write an internal note before saving.");
      return;
    }

    const timestamp = new Date().toISOString();

    const saved = updateRecord(record.id, (current) => ({
      ...current,
      internalNotes: [
        ...(Array.isArray(current.internalNotes) ? current.internalNotes : []),
        {
          id: globalThis.crypto?.randomUUID?.() || `${Date.now()}`,
          note,
          createdAt: timestamp,
          department: "Property & Accommodation",
        },
      ],
      activityHistory: [
        ...(Array.isArray(current.activityHistory)
          ? current.activityHistory
          : []),
        {
          type: "note",
          message: "An internal follow-up note was added.",
          timestamp,
        },
      ],
      updatedAt: timestamp,
    }));

    if (!saved) {
      setFeedback("Could not save the internal note.");
      return;
    }

    setNoteDrafts((previous) => ({
      ...previous,
      [record.id]: "",
    }));

    setFeedback("Internal note saved.");
  };

  const toggleExpanded = (recordId) => {
    setExpandedId((current) => (current === recordId ? null : recordId));
    setFeedback("");
  };

  return (
    <div className="pa-enquiries">
      <div className="pa-enquiries-heading">
        <div>
          <span className="pa-enquiries-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h2>Client Enquiries</h2>
          <p>
            Review customer enquiries, coordinate responses and manage
            follow-ups for properties, land and stays.
          </p>
        </div>
      </div>

      <div className="pa-enquiries-stats">
        <div className="pa-enquiry-stat">
          <span>Total Enquiries</span>
          <strong>{counts.total}</strong>
        </div>

        <div className="pa-enquiry-stat">
          <span>New Enquiries</span>
          <strong>{counts.newCount}</strong>
        </div>

        <div className="pa-enquiry-stat">
          <span>Active Enquiries</span>
          <strong>{counts.activeCount}</strong>
        </div>

        <div className="pa-enquiry-stat">
          <span>Completed</span>
          <strong>{counts.completedCount}</strong>
        </div>
      </div>

      <div className="pa-enquiries-toolbar">
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search customer, listing or reference..."
          aria-label="Search enquiries"
        />

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          aria-label="Filter by enquiry category"
        >
          <option value="all">All Categories</option>
          <option value="property">Properties</option>
          <option value="land">Land</option>
          <option value="stay">Stays</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by enquiry status"
        >
          <option value="all">All Statuses</option>
          {Object.values(ENQUIRY_STATUSES).map((status) => (
            <option key={status} value={status}>
              {getEnquiryStatusLabel(status)}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div className="pa-enquiries-feedback" role="status">
          {feedback}
          <button type="button" onClick={() => setFeedback("")}>
            Dismiss
          </button>
        </div>
      )}

      <div className="pa-enquiries-list">
        {filteredEnquiries.length === 0 ? (
          <div className="pa-enquiries-empty">
            <h3>No enquiries found</h3>
            <p>
              New customer enquiries will appear here when submitted through the
              ÉLAN HOMES website.
            </p>
          </div>
        ) : (
          filteredEnquiries.map((record) => {
            const status = record.status || ENQUIRY_STATUSES.NEW;
            const nextStatuses = getNextEnquiryStatuses(status);
            const assignment =
              assignmentDrafts[record.id] || getInitialAssignment(record);
            const notes = Array.isArray(record.internalNotes)
              ? record.internalNotes
              : [];
            const history = Array.isArray(record.statusHistory)
              ? record.statusHistory
              : [];
            const activity = Array.isArray(record.activityHistory)
              ? record.activityHistory
              : [];
            const isExpanded = expandedId === record.id;

            return (
              <article className="pa-enquiry-card" key={record.id}>
                <div className="pa-enquiry-card-top">
                  <div>
                    <span className="pa-enquiry-reference">
                      {getReference(record)}
                    </span>
                    <h3>{getCustomerName(record)}</h3>
                    <p className="pa-enquiry-listing">
                      {getListingTitle(record)}
                    </p>
                    <span className="pa-enquiry-location">
                      {getListingLocation(record)}
                    </span>
                  </div>

                  <div className="pa-enquiry-card-badges">
                    <span
                      className={`pa-enquiry-category pa-category-${getCategoryLabel(
                        record,
                      ).toLowerCase()}`}
                    >
                      {getCategoryLabel(record)}
                    </span>
                    <span className={`pa-enquiry-status pa-status-${status}`}>
                      {getEnquiryStatusLabel(status)}
                    </span>
                  </div>
                </div>

                <div className="pa-enquiry-summary">
                  <div>
                    <span>Submitted</span>
                    <strong>{formatDate(record.createdAt)}</strong>
                  </div>

                  <div>
                    <span>Assigned Employee</span>
                    <strong>{record.assignedToName || "Not assigned"}</strong>
                  </div>

                  <div>
                    <span>Enquiry Type</span>
                    <strong>
                      {record.enquiryType === "booking"
                        ? "Stay booking request"
                        : "General enquiry"}
                    </strong>
                  </div>
                </div>

                <div className="pa-enquiry-card-actions">
                  <button
                    type="button"
                    className="pa-enquiry-expand-button"
                    onClick={() => toggleExpanded(record.id)}
                  >
                    {isExpanded ? "Hide Details" : "Manage Enquiry"}
                  </button>
                </div>

                {isExpanded && (
                  <div className="pa-enquiry-details">
                    <section className="pa-enquiry-detail-section">
                      <h4>Customer Details</h4>
                      <p>
                        <strong>Email:</strong> {getCustomerEmail(record)}
                      </p>
                      <p>
                        <strong>Phone:</strong> {getCustomerPhone(record)}
                      </p>
                      <p>
                        <strong>Customer Message:</strong>{" "}
                        {record.message || "No message provided."}
                      </p>
                    </section>

                    {record.category === "stay" && record.bookingDetails && (
                      <section className="pa-enquiry-detail-section">
                        <h4>Stay Request Details</h4>
                        <p>
                          <strong>Check-in:</strong>{" "}
                          {record.bookingDetails.checkIn || "Not provided"}
                        </p>
                        <p>
                          <strong>Check-out:</strong>{" "}
                          {record.bookingDetails.checkOut || "Not provided"}
                        </p>
                        <p>
                          <strong>Guests:</strong>{" "}
                          {record.bookingDetails.guests ?? "Not provided"}
                        </p>
                        <p>
                          <strong>Nights:</strong>{" "}
                          {record.bookingDetails.nights ?? "Not provided"}
                        </p>
                        <p>
                          <strong>Estimated Total:</strong>{" "}
                          {record.bookingDetails.estimatedTotal != null
                            ? `KSh ${new Intl.NumberFormat("en-KE").format(
                                record.bookingDetails.estimatedTotal,
                              )}`
                            : "Not provided"}
                        </p>
                        <p className="pa-enquiry-important-note">
                          This is a booking request. It does not confirm
                          availability, a reservation or payment.
                        </p>
                      </section>
                    )}

                    <section className="pa-enquiry-detail-section">
                      <h4>Assign Department Employee</h4>
                      <p>
                        Assign this enquiry to an employee in Property &
                        Accommodation. Do not assign employees from other
                        departments.
                      </p>

                      <div className="pa-enquiry-assignment-fields">
                        <input
                          type="text"
                          value={assignment.name}
                          onChange={(event) =>
                            handleAssignmentChange(
                              record.id,
                              "name",
                              event.target.value,
                            )
                          }
                          placeholder="Employee full name"
                          aria-label="Employee full name"
                        />

                        <input
                          type="text"
                          value={assignment.id}
                          onChange={(event) =>
                            handleAssignmentChange(
                              record.id,
                              "id",
                              event.target.value,
                            )
                          }
                          placeholder="Employee ID"
                          aria-label="Employee ID"
                        />

                        <button
                          type="button"
                          onClick={() => handleAssignEmployee(record)}
                        >
                          Save Assignment
                        </button>
                      </div>

                      {record.assignedToName && (
                        <p className="pa-enquiry-assigned-info">
                          Currently assigned to:{" "}
                          <strong>{record.assignedToName}</strong>
                          {record.assignedToId
                            ? ` (${record.assignedToId})`
                            : ""}
                        </p>
                      )}
                    </section>

                    <section className="pa-enquiry-detail-section">
                      <h4>Update Enquiry Status</h4>

                      {nextStatuses.length > 0 ? (
                        <select
                          value=""
                          onChange={(event) =>
                            handleStatusChange(record, event.target.value)
                          }
                          aria-label="Choose next enquiry status"
                        >
                          <option value="">Select next status</option>
                          {nextStatuses.map((nextStatus) => (
                            <option key={nextStatus} value={nextStatus}>
                              {getEnquiryStatusLabel(nextStatus)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p>This enquiry has reached a final status.</p>
                      )}
                    </section>

                    <section className="pa-enquiry-detail-section">
                      <h4>Internal Follow-up Notes</h4>
                      <textarea
                        value={noteDrafts[record.id] || ""}
                        onChange={(event) =>
                          setNoteDrafts((previous) => ({
                            ...previous,
                            [record.id]: event.target.value,
                          }))
                        }
                        placeholder="Add an internal note for the department..."
                        rows={3}
                      />
                      <button
                        type="button"
                        className="pa-enquiry-save-note"
                        onClick={() => handleAddNote(record)}
                      >
                        Save Internal Note
                      </button>

                      {notes.length > 0 && (
                        <div className="pa-enquiry-history-list">
                          {notes
                            .slice()
                            .reverse()
                            .map((note) => (
                              <div
                                className="pa-enquiry-history-item"
                                key={note.id || note.createdAt}
                              >
                                <p>{note.note}</p>
                                <small>{formatDate(note.createdAt)}</small>
                              </div>
                            ))}
                        </div>
                      )}
                    </section>

                    <section className="pa-enquiry-detail-section">
                      <h4>Status History</h4>
                      {history.length === 0 ? (
                        <p>No status history recorded.</p>
                      ) : (
                        <div className="pa-enquiry-history-list">
                          {history
                            .slice()
                            .reverse()
                            .map((item, index) => (
                              <div
                                className="pa-enquiry-history-item"
                                key={`${item.timestamp}-${index}`}
                              >
                                <strong>
                                  {getEnquiryStatusLabel(item.status)}
                                </strong>
                                <small>{formatDate(item.timestamp)}</small>
                                {item.note && <p>{item.note}</p>}
                              </div>
                            ))}
                        </div>
                      )}
                    </section>

                    {activity.length > 0 && (
                      <section className="pa-enquiry-detail-section">
                        <h4>Department Activity</h4>
                        <div className="pa-enquiry-history-list">
                          {activity
                            .slice()
                            .reverse()
                            .map((item, index) => (
                              <div
                                className="pa-enquiry-history-item"
                                key={`${item.timestamp}-${index}`}
                              >
                                <p>{item.message}</p>
                                <small>{formatDate(item.timestamp)}</small>
                              </div>
                            ))}
                        </div>
                      </section>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

export default Enquiries;
