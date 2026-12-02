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
  listingId: "",
  type: "Property Sale",
  customer: "",
  grossAmount: "",
};

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const isSaleListingAvailable = (listing) => {
  const status = String(listing.status || "").toLowerCase();
  const availability = String(
    listing.availabilityStatus || "available",
  ).toLowerCase();
  const approval = String(listing.approvalStatus || "approved").toLowerCase();

  return (
    !["demo", "sold", "removed", "inactive"].includes(status) &&
    !["unavailable", "sold", "removed"].includes(availability) &&
    !["pending", "rejected"].includes(approval)
  );
};

const Transactions = () => {
  const [records, setRecords] = useState(() =>
    readTransactions().filter(
      (record) =>
        record.type === "Property Sale" || record.type === "Land Sale",
    ),
  );

  const [properties, setProperties] = useState(() => readProperties());

  const [landListings, setLandListings] = useState(() => readLand());

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(
        readTransactions().filter(
          (record) =>
            record.type === "Property Sale" || record.type === "Land Sale",
        ),
      );
    };

    const refreshProperties = () => setProperties(readProperties());
    const refreshLand = () => setLandListings(readLand());

    const unsubscribeTransactions =
      subscribeToTransactionUpdates(refreshRecords);

    const unsubscribeProperties = subscribeToPropertyUpdates(refreshProperties);

    const unsubscribeLand = subscribeToLandUpdates(refreshLand);

    return () => {
      unsubscribeTransactions();
      unsubscribeProperties();
      unsubscribeLand();
    };
  }, []);

  const availableListings = useMemo(() => {
    const propertyOptions = properties
      .filter(isSaleListingAvailable)
      .map((property) => ({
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
      .map((land) => ({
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
    (listing) => listing.id === form.listingId,
  );

  const filteredRecords = useMemo(() => {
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
        .includes(search.toLowerCase());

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
  };

  const handleListingChange = (event) => {
    const listingId = event.target.value;

    const listing = availableListings.find((item) => item.id === listingId);

    setForm((previous) => ({
      ...previous,
      listingId,
      type: listing?.type || "Property Sale",
      grossAmount: listing?.price ? String(listing.price) : "",
    }));
  };

  const handleAddTransaction = (event) => {
    event.preventDefault();

    if (
      !form.date ||
      !form.listingId ||
      !form.customer.trim() ||
      !form.grossAmount
    ) {
      window.alert("Please complete all required fields.");
      return;
    }

    const listing = availableListings.find(
      (item) => item.id === form.listingId,
    );

    if (!listing) {
      window.alert("Please select an available property or land listing.");
      return;
    }

    const grossAmount = Number(form.grossAmount);

    if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
      window.alert("Enter a valid agreed sale amount.");
      return;
    }

    const reference = `SALE-${Date.now()}`;

    const newRecord = {
      id: `TRX${Date.now()}`,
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

    try {
      addTransaction(newRecord);

      setRecords(
        readTransactions().filter(
          (record) =>
            record.type === "Property Sale" || record.type === "Land Sale",
        ),
      );

      setForm(emptyForm);
      setShowForm(false);

      window.alert("Sales transaction sent to Finance successfully.");
    } catch (error) {
      window.alert(error.message || "Could not save this transaction.");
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
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Close Form" : "+ New Transaction"}
        </button>
      </div>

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
              Select an existing listing. Its details and assigned curator will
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
                name="listingId"
                value={form.listingId}
                onChange={handleListingChange}
                required
              >
                <option value="">Select a listing</option>

                {availableListings.map((listing) => (
                  <option
                    key={`${listing.type}-${listing.id}`}
                    value={listing.id}
                  >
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
                required
              />
            </label>

            <label>
              Agreed Sale Amount (KSh)
              <input
                type="number"
                name="grossAmount"
                min="1"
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
            <button type="submit" className="property-transactions-primary">
              Send to Finance
            </button>

            <button
              type="button"
              className="property-transactions-cancel"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm);
              }}
            >
              Cancel
            </button>
          </div>

          {availableListings.length === 0 && (
            <p className="property-transactions-empty">
              There are currently no eligible property or land listings
              available for selection.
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
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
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
                      <strong>{record.reference}</strong>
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
                    <td>{record.date}</td>
                    <td>{record.type}</td>
                    <td>{record.customer}</td>
                    <td>{record.curator || "Not assigned"}</td>
                    <td>{formatCurrency(record.grossAmount)}</td>
                    <td>
                      <span
                        className={`property-transactions-status ${(
                          record.status || "Pending"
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
