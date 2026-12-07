import { useEffect, useMemo, useState } from "react";
import "./Transactions.css";

import {
  readTransactions,
  addTransaction,
  subscribeToTransactionUpdates,
} from "../../../data/transactionStore";

import {
  readProperties,
  subscribeToPropertyUpdates,
} from "../../../data/propertyStore";

import { readLand, subscribeToLandUpdates } from "../../../data/landStore";

const emptyForm = {
  date: "",
  listingKey: "",
  customer: "",
  grossAmount: "",
};

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const readSalesTransactions = () => {
  const transactions = readTransactions();

  if (!Array.isArray(transactions)) return [];

  return transactions.filter(
    (record) => record.type === "Property Sale" || record.type === "Land Sale",
  );
};

const isSaleListingAvailable = (listing) => {
  if (!listing || typeof listing !== "object") return false;

  const status = String(listing.status || "").toLowerCase();
  const availability = String(
    listing.availabilityStatus || "available",
  ).toLowerCase();
  const approval = String(listing.approvalStatus || "").toLowerCase();

  return (
    approval === "approved" &&
    !["demo", "sold", "removed", "inactive", "rejected"].includes(status) &&
    !["unavailable", "sold", "removed", "inactive"].includes(availability)
  );
};

const createTransactionId = () => {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error(
      "Secure transaction ID generation is unavailable. Please use a supported browser.",
    );
  }

  return globalThis.crypto.randomUUID();
};

const Transactions = () => {
  const [records, setRecords] = useState(readSalesTransactions);

  const [properties, setProperties] = useState(() => {
    const result = readProperties();
    return Array.isArray(result) ? result : [];
  });

  const [landListings, setLandListings] = useState(() => {
    const result = readLand();
    return Array.isArray(result) ? result : [];
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("error");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSalesTransactions());
    };

    const refreshProperties = () => {
      const result = readProperties();
      setProperties(Array.isArray(result) ? result : []);
    };

    const refreshLand = () => {
      const result = readLand();
      setLandListings(Array.isArray(result) ? result : []);
    };

    const unsubscribeTransactions =
      subscribeToTransactionUpdates(refreshRecords);

    const unsubscribeProperties = subscribeToPropertyUpdates(refreshProperties);

    const unsubscribeLand = subscribeToLandUpdates(refreshLand);

    return () => {
      unsubscribeTransactions?.();
      unsubscribeProperties?.();
      unsubscribeLand?.();
    };
  }, []);

  const availableListings = useMemo(() => {
    const propertyOptions = properties
      .filter(isSaleListingAvailable)
      .filter((property) => property.id != null)
      .map((property) => ({
        key: `property-${property.id}`,
        id: String(property.id),
        name: property.name || property.title || "Property listing",
        location: property.location || property.destination || "",
        price: Number(property.price || 0),
        curator: property.curatorName || "",
        curatorId: property.curatorId || "",
        type: "Property Sale",
      }));

    const landOptions = landListings
      .filter(isSaleListingAvailable)
      .filter((land) => land.id != null)
      .map((land) => ({
        key: `land-${land.id}`,
        id: String(land.id),
        name: land.title || land.name || "Land listing",
        location:
          land.location ||
          [land.destination, land.region].filter(Boolean).join(", "),
        price: Number(land.price || 0),
        curator: land.curatorName || "",
        curatorId: land.curatorId || "",
        type: "Land Sale",
      }));

    return [...propertyOptions, ...landOptions];
  }, [properties, landListings]);

  const selectedListing = availableListings.find(
    (listing) => listing.key === form.listingKey,
  );

  const filteredRecords = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return records.filter((record) => {
      const searchMatch = [
        record.id,
        record.reference,
        record.customer,
        record.curator,
        record.listingName,
        record.listingLocation,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);

      const statusMatch =
        statusFilter === "All" || record.status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [records, search, statusFilter]);

  const totals = useMemo(() => {
    const completed = records.filter((record) => record.status === "Completed");

    const pending = records.filter((record) => record.status === "Pending");

    return {
      count: records.length,
      completed: completed.length,
      pending: pending.length,
      transactionValue: records.reduce(
        (sum, record) => sum + Number(record.grossAmount || 0),
        0,
      ),
    };
  }, [records]);

  const updateForm = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFeedback("");
  };

  const handleListingChange = (event) => {
    const listingKey = event.target.value;

    const listing = availableListings.find((item) => item.key === listingKey);

    setForm((previous) => ({
      ...previous,
      listingKey,
      grossAmount: listing?.price ? String(listing.price) : "",
    }));

    setFeedback("");
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(emptyForm);
    setFeedback("");
  };

  const handleAddTransaction = (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    if (
      !form.date ||
      !form.listingKey ||
      !form.customer.trim() ||
      !form.grossAmount
    ) {
      setFeedbackType("error");
      setFeedback("Please complete all required fields.");
      return;
    }

    const listing = availableListings.find(
      (item) => item.key === form.listingKey,
    );

    if (!listing) {
      setFeedbackType("error");
      setFeedback("The selected listing is no longer available or approved.");
      return;
    }

    const grossAmount = Number(form.grossAmount);

    if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
      setFeedbackType("error");
      setFeedback("Enter a valid agreed sale amount.");
      return;
    }

    const transactionDate = new Date(`${form.date}T00:00:00`);

    if (
      Number.isNaN(transactionDate.getTime()) ||
      transactionDate.toISOString().slice(0, 10) !== form.date
    ) {
      setFeedbackType("error");
      setFeedback("Enter a valid transaction date.");
      return;
    }

    let transactionId;

    try {
      transactionId = createTransactionId();
    } catch (error) {
      setFeedbackType("error");
      setFeedback(error.message);
      return;
    }

    const reference = `SALE-${transactionId.slice(0, 8).toUpperCase()}`;

    const newRecord = {
      id: transactionId,
      date: form.date,
      reference,
      type: listing.type,
      listingId: listing.id,
      listingName: listing.name,
      listingLocation: listing.location,
      customer: form.customer.trim(),
      curator: listing.curator || "Not assigned",
      curatorId: listing.curatorId || null,
      grossAmount,
      companyIncome: 0,
      curatorEarnings: 0,
      status: "Pending",
      paymentStatus: "Pending",
      source: "property-accommodation",
      createdAt: new Date().toISOString(),
    };

    setIsSubmitting(true);

    try {
      addTransaction(newRecord);

      setRecords(readSalesTransactions());
      setForm(emptyForm);
      setShowForm(false);
      setFeedbackType("success");
      setFeedback("Sales transaction sent to Finance successfully.");
    } catch (error) {
      setFeedbackType("error");
      setFeedback(error?.message || "Could not save this transaction.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="property-transactions-page">
      <div className="property-transactions-heading">
        <div>
          <span>PROPERTY & ACCOMMODATION</span>
          <h2>Sales Transactions</h2>
          <p>
            Record property and land sales and send them to Finance & Accounts
            for financial processing.
          </p>
        </div>

        <button
          type="button"
          className="property-transactions-primary"
          onClick={() => {
            setShowForm((previous) => !previous);
            setFeedback("");
          }}
        >
          {showForm ? "Close Form" : "+ New Transaction"}
        </button>
      </div>

      {feedback && (
        <p
          className={`property-transactions-feedback ${feedbackType}`}
          role="status"
        >
          {feedback}
        </p>
      )}

      <div className="property-transactions-stats">
        <div className="property-transactions-stat">
          <span>Total Transactions</span>
          <h3>{totals.count}</h3>
        </div>

        <div className="property-transactions-stat">
          <span>Completed</span>
          <h3>{totals.completed}</h3>
        </div>

        <div className="property-transactions-stat">
          <span>Pending</span>
          <h3>{totals.pending}</h3>
        </div>

        <div className="property-transactions-stat">
          <span>Total Sales Value</span>
          <h3>{formatCurrency(totals.transactionValue)}</h3>
        </div>
      </div>

      {showForm && (
        <form
          className="property-transactions-form"
          onSubmit={handleAddTransaction}
        >
          <div className="property-transactions-form-heading">
            <span>NEW SALES RECORD</span>
            <h3>Create Property or Land Transaction</h3>
            <p>
              Select an approved listing. Its details and assigned curator will
              be brought into the transaction automatically.
            </p>
          </div>

          <div className="property-transactions-form-grid">
            <label>
              Transaction Date
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={updateForm}
                required
              />
            </label>

            <label>
              Property or Land Listing
              <select
                name="listingKey"
                value={form.listingKey}
                onChange={handleListingChange}
                required
              >
                <option value="">Select a listing</option>

                {availableListings.map((listing) => (
                  <option key={listing.key} value={listing.key}>
                    {listing.name} — {listing.location} (
                    {listing.type === "Land Sale" ? "Land" : "Property"})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Customer Name
              <input
                type="text"
                name="customer"
                placeholder="Customer name"
                value={form.customer}
                onChange={updateForm}
                maxLength={150}
                required
              />
            </label>

            <label>
              Agreed Sale Amount (KSh)
              <input
                type="number"
                name="grossAmount"
                min="1"
                step="0.01"
                value={form.grossAmount}
                onChange={updateForm}
                required
              />
            </label>
          </div>

          {selectedListing && (
            <div className="property-transactions-notice">
              <strong>Selected listing details</strong>
              <p>
                Listing: {selectedListing.name}
                <br />
                Location: {selectedListing.location || "Not specified"}
                <br />
                Assigned curator: {selectedListing.curator || "Not assigned"}
                <br />
                Listing price: {formatCurrency(selectedListing.price)}
              </p>
            </div>
          )}

          <div className="property-transactions-form-actions">
            <button
              type="submit"
              className="property-transactions-primary"
              disabled={isSubmitting || availableListings.length === 0}
            >
              {isSubmitting ? "Sending..." : "Send to Finance"}
            </button>

            <button
              type="button"
              className="property-transactions-cancel"
              onClick={closeForm}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>

          {availableListings.length === 0 && (
            <p className="property-transactions-empty">
              There are currently no approved and available property or land
              listings for selection.
            </p>
          )}
        </form>
      )}

      <div className="property-transactions-records">
        <div className="property-transactions-records-heading">
          <div>
            <span>SALES REGISTER</span>
            <h3>Property & Land Transactions</h3>
          </div>
        </div>

        <div className="property-transactions-filters">
          <input
            type="search"
            placeholder="Search reference, listing, customer or curator..."
            aria-label="Search sales transactions"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter transactions by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="property-transactions-table-wrapper">
          <table className="property-transactions-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Listing</th>
                <th>Date</th>
                <th>Type</th>
                <th>Customer</th>
                <th>Curator</th>
                <th>Sale Amount</th>
                <th>Transaction Status</th>
                <th>Payment Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.reference || "No reference"}</strong>
                      <small>{record.id}</small>
                    </td>

                    <td>
                      <strong>
                        {record.listingName || "Listing not linked"}
                      </strong>
                      <small>
                        {record.listingLocation || "Location not recorded"}
                      </small>
                    </td>

                    <td>{record.date || "Not recorded"}</td>
                    <td>{record.type}</td>
                    <td>{record.customer || "Not recorded"}</td>
                    <td>{record.curator || "Not assigned"}</td>
                    <td>{formatCurrency(record.grossAmount)}</td>

                    <td>
                      <span
                        className={`property-transactions-status ${String(
                          record.status || "Pending",
                        ).toLowerCase()}`}
                      >
                        {record.status || "Pending"}
                      </span>
                    </td>

                    <td>{record.paymentStatus || "Pending"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="property-transactions-empty">
                    No property or land sales transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="property-transactions-notice">
        <strong>Finance department connection</strong>
        <p>
          Property & Accommodation records the selected listing, buyer and
          agreed sale amount. Finance manages company income, curator earnings,
          invoices, payment verification and reconciliation. Finance updates
          appear here automatically.
        </p>
      </div>
    </div>
  );
};

export default Transactions;
