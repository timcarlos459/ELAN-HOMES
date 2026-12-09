import { useMemo, useState } from "react";
import "./GeneralEnquiriesWorkspace.css";

import {
  getCustomerName,
  getCustomerEmail,
  getCustomerPhone,
  getListingTitle,
  getListingLocation,
  formatDate,
} from "./customerReservationsUtils";

import {
  ENQUIRY_STATUSES,
  getEnquiryStatusLabel,
  getNextEnquiryStatuses,
  updateEnquiryRecordStatus,
} from "../../../utils/enquiryStatus";

function GeneralEnquiriesWorkspace({ enquiries = [], onEnquiriesUpdated }) {
  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [notes, setNotes] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const totalEnquiries = enquiries.length;

  const newEnquiries = enquiries.filter(
    (record) => record.status === ENQUIRY_STATUSES.NEW,
  ).length;

  const activeEnquiries = enquiries.filter(
    (record) =>
      ![
        ENQUIRY_STATUSES.NEW,
        ENQUIRY_STATUSES.COMPLETED,
        ENQUIRY_STATUSES.CANCELLED,
      ].includes(record.status),
  ).length;

  const completedEnquiries = enquiries.filter(
    (record) => record.status === ENQUIRY_STATUSES.COMPLETED,
  ).length;

  const cancelledEnquiries = enquiries.filter(
    (record) => record.status === ENQUIRY_STATUSES.CANCELLED,
  ).length;

  // SEARCH AND FILTER ENQUIRIES
  const filteredEnquiries = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return enquiries.filter((record) => {
      const searchableValues = [
        record.reference,
        record.id,
        getCustomerName(record),
        getCustomerEmail(record),
        getCustomerPhone(record),
        getListingTitle(record),
        getListingLocation(record),
        record.message,
      ];

      const matchesSearch =
        !search ||
        searchableValues.some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(search),
        );

      const matchesStatus =
        statusFilter === "all" ||
        (record.status || ENQUIRY_STATUSES.NEW) === statusFilter;

      const matchesCategory =
        categoryFilter === "all" ||
        String(record.category || "").toLowerCase() === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [enquiries, searchTerm, statusFilter, categoryFilter]);

  const handleStatusChange = (id, value) => {
    setSelectedStatuses((previous) => ({
      ...previous,
      [id]: value,
    }));

    setError("");
    setNotice("");
  };

  const handleNoteChange = (id, value) => {
    setNotes((previous) => ({
      ...previous,
      [id]: value,
    }));
  };

  // SAVE STATUS AND INTERNAL NOTE
  const handleSaveStatus = (record) => {
    const nextStatus = selectedStatuses[record.id];

    if (!nextStatus) {
      setError("Please select a new enquiry status.");
      return;
    }

    setSavingId(record.id);
    setError("");
    setNotice("");

    try {
      const savedRecords = JSON.parse(
        localStorage.getItem("elanEnquiries") || "[]",
      );

      if (!Array.isArray(savedRecords)) {
        throw new Error("The enquiry records could not be read.");
      }

      const recordExists = savedRecords.some((item) => item.id === record.id);

      if (!recordExists) {
        throw new Error(
          "This enquiry could not be found in the central records.",
        );
      }

      const updatedRecords = savedRecords.map((item) => {
        if (item.id !== record.id) {
          return item;
        }

        return updateEnquiryRecordStatus(
          item,
          nextStatus,
          notes[record.id] || "",
        );
      });

      localStorage.setItem("elanEnquiries", JSON.stringify(updatedRecords));

      window.dispatchEvent(new Event("elanEnquiriesUpdated"));

      if (onEnquiriesUpdated) {
        onEnquiriesUpdated(updatedRecords);
      }

      setSelectedStatuses((previous) => ({
        ...previous,
        [record.id]: "",
      }));

      setNotes((previous) => ({
        ...previous,
        [record.id]: "",
      }));

      setNotice("Enquiry status updated successfully.");
    } catch (err) {
      setError(
        err.message || "Unable to update this enquiry. Please try again.",
      );
    } finally {
      setSavingId(null);
    }
  };

  // RESET FILTERS
  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setError("");
    setNotice("");
  };

  return (
    <section className="ge-workspace">
      <div className="ge-heading">
        <div>
          <span className="ge-eyebrow">CUSTOMER MANAGEMENT</span>
          <h2>General Enquiries</h2>

          <p>
            Review property and land enquiries, coordinate responses,
            communicate with relevant departments and keep customers informed.
          </p>
        </div>
      </div>

      {/* ENQUIRY STATISTICS */}
      <div className="ge-stats">
        <div className="ge-stat">
          <span>Total Enquiries</span>
          <strong>{totalEnquiries}</strong>
        </div>

        <div className="ge-stat">
          <span>New Enquiries</span>
          <strong>{newEnquiries}</strong>
        </div>

        <div className="ge-stat">
          <span>Active Enquiries</span>
          <strong>{activeEnquiries}</strong>
        </div>

        <div className="ge-stat">
          <span>Completed</span>
          <strong>{completedEnquiries}</strong>
        </div>

        <div className="ge-stat">
          <span>Cancelled</span>
          <strong>{cancelledEnquiries}</strong>
        </div>
      </div>

      {error && (
        <div className="ge-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="ge-notice" role="status">
          {notice}
        </div>
      )}

      {/* SEARCH AND FILTERS */}
      <div className="ge-filters">
        <div className="ge-list-heading">
          <div>
            <h3>Enquiry Records</h3>
            <p>Search, filter and manage customer enquiries.</p>
          </div>

          <span className="ge-count">
            {filteredEnquiries.length} of {totalEnquiries} enquiries
          </span>
        </div>

        <div className="ge-filter-fields">
          <label>
            <span>Search Enquiries</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search customer, reference, property..."
            />
          </label>

          <label>
            <span>Filter by Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All Statuses</option>

              {Object.values(ENQUIRY_STATUSES).map((status) => (
                <option key={status} value={status}>
                  {getEnquiryStatusLabel(status)}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Filter by Category</span>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="property">Properties</option>
              <option value="land">Land</option>
            </select>
          </label>

          <button
            type="button"
            className="ge-reset-button"
            onClick={handleResetFilters}
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* ENQUIRY RECORDS */}
      {filteredEnquiries.length === 0 ? (
        <div className="ge-empty">
          <h3>
            {enquiries.length === 0
              ? "No General Enquiries Yet"
              : "No Matching Enquiries"}
          </h3>

          <p>
            {enquiries.length === 0
              ? "Property and land enquiries submitted through the website will appear here."
              : "Try changing your search or filter settings."}
          </p>
        </div>
      ) : (
        <div className="ge-records">
          {filteredEnquiries.map((record) => {
            const currentStatus = record.status || ENQUIRY_STATUSES.NEW;

            const nextStatuses = getNextEnquiryStatuses(currentStatus);

            const customerName = getCustomerName(record);
            const customerEmail = getCustomerEmail(record);
            const customerPhone = getCustomerPhone(record);

            return (
              <article className="ge-card" key={record.id}>
                {/* CARD HEADER */}
                <div className="ge-card-header">
                  <div>
                    <span className="ge-reference">
                      ENQUIRY REF: {record.reference || record.id}
                    </span>

                    <h3>{getListingTitle(record)}</h3>

                    <p>{getListingLocation(record)}</p>
                  </div>

                  <span className={`ge-status ge-status-${currentStatus}`}>
                    {getEnquiryStatusLabel(currentStatus)}
                  </span>
                </div>

                {/* CUSTOMER DETAILS */}
                <div className="ge-details">
                  <div>
                    <span>Customer</span>
                    <strong>{customerName}</strong>
                  </div>

                  <div>
                    <span>Email Address</span>
                    <strong>{customerEmail || "Not provided"}</strong>
                  </div>

                  <div>
                    <span>Phone Number</span>
                    <strong>{customerPhone || "Not provided"}</strong>
                  </div>

                  <div>
                    <span>Category</span>
                    <strong>
                      {record.category
                        ? record.category.toUpperCase()
                        : "GENERAL"}
                    </strong>
                  </div>

                  <div>
                    <span>Date Received</span>
                    <strong>
                      {record.createdAt
                        ? formatDate(record.createdAt)
                        : "Date unavailable"}
                    </strong>
                  </div>
                </div>

                {/* CUSTOMER MESSAGE */}
                <div className="ge-message">
                  <h4>Customer Message</h4>
                  <p>{record.message || "No additional message provided."}</p>
                </div>

                {/* CUSTOMER CONTACT ACTIONS */}
                <div className="ge-contact-actions">
                  {customerEmail && (
                    <a href={`mailto:${customerEmail}`}>Email Customer</a>
                  )}

                  {customerPhone && (
                    <a href={`tel:${customerPhone.replace(/\s/g, "")}`}>
                      Call Customer
                    </a>
                  )}
                </div>

                {/* STATUS HISTORY */}
                {Array.isArray(record.statusHistory) &&
                  record.statusHistory.length > 0 && (
                    <div className="ge-history">
                      <h4>Status History</h4>

                      <div className="ge-history-list">
                        {record.statusHistory.map((entry, index) => (
                          <div
                            className="ge-history-item"
                            key={`${record.id}-${index}`}
                          >
                            <strong>
                              {getEnquiryStatusLabel(entry.status)}
                            </strong>

                            <span>
                              {entry.timestamp
                                ? formatDate(entry.timestamp)
                                : "Date unavailable"}
                            </span>

                            {entry.note && <p>{entry.note}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* STATUS UPDATE */}
                <div className="ge-update">
                  <h4>Update Enquiry</h4>

                  {nextStatuses.length > 0 ? (
                    <>
                      <div className="ge-update-fields">
                        <label>
                          <span>New Status</span>

                          <select
                            value={selectedStatuses[record.id] || ""}
                            onChange={(event) =>
                              handleStatusChange(record.id, event.target.value)
                            }
                          >
                            <option value="">Select a status</option>

                            {nextStatuses.map((status) => (
                              <option value={status} key={status}>
                                {getEnquiryStatusLabel(status)}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label>
                          <span>Internal Note</span>

                          <textarea
                            value={notes[record.id] || ""}
                            onChange={(event) =>
                              handleNoteChange(record.id, event.target.value)
                            }
                            placeholder="Add an internal update or communication note..."
                            rows={3}
                          />
                        </label>
                      </div>

                      <button
                        type="button"
                        className="ge-save-button"
                        disabled={
                          !selectedStatuses[record.id] || savingId === record.id
                        }
                        onClick={() => handleSaveStatus(record)}
                      >
                        {savingId === record.id
                          ? "Saving..."
                          : "Save Status Update"}
                      </button>
                    </>
                  ) : (
                    <p className="ge-final-status">
                      This enquiry has reached its final status and cannot be
                      updated further.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default GeneralEnquiriesWorkspace;
