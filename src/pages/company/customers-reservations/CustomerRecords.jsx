import { useEffect, useMemo, useState } from "react";
import "./CustomerRecords.css";
import {
  readCustomers,
  subscribeToCustomerUpdates,
} from "../../../data/customerStore";

const formatDate = (dateValue) => {
  if (!dateValue) return "Not available";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function CustomerRecords() {
  const [customers, setCustomers] = useState(() => readCustomers());
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    const refreshCustomers = () => {
      setCustomers(readCustomers());
    };

    refreshCustomers();

    return subscribeToCustomerUpdates(refreshCustomers);
  }, []);

  const filteredCustomers = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return [...customers]
      .filter((customer) => {
        if (!search) return true;

        return [
          customer.customerId,
          customer.fullName,
          customer.firstName,
          customer.lastName,
          customer.email,
          customer.phone,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(search),
        );
      })
      .sort(
        (a, b) => new Date(b.registeredAt || 0) - new Date(a.registeredAt || 0),
      );
  }, [customers, searchTerm]);

  const activeCustomers = customers.filter(
    (customer) => customer.status === "Active",
  ).length;

  const openCustomer = (customer) => {
    setSelectedCustomer((previous) =>
      previous?.customerId === customer.customerId ? null : customer,
    );
  };

  return (
    <section className="cr-workspace">
      <div className="cr-heading">
        <div>
          <span className="cr-eyebrow">CUSTOMERS & RESERVATIONS</span>
          <h1>Customer Records</h1>
          <p>
            View and manage customer profiles created through the ÉLAN HOMES
            website.
          </p>
        </div>

        <div className="cr-record-indicator">
          <span className="cr-indicator-dot" />
          Registration records
        </div>
      </div>

      <div className="cr-stat-grid">
        <article className="cr-stat-card">
          <span>Total Customers</span>
          <strong>{customers.length}</strong>
          <small>Registered Explorer accounts</small>
        </article>

        <article className="cr-stat-card">
          <span>Active Customers</span>
          <strong>{activeCustomers}</strong>
          <small>Currently marked active</small>
        </article>

        <article className="cr-stat-card">
          <span>Matching Records</span>
          <strong>{filteredCustomers.length}</strong>
          <small>Based on your search</small>
        </article>
      </div>

      <div className="cr-records-panel">
        <div className="cr-panel-heading">
          <div>
            <h2>Registered Customers</h2>
            <p>
              Customer details are collected automatically during Explorer
              registration.
            </p>
          </div>

          <span className="cr-total-label">
            {customers.length} {customers.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div className="cr-search-wrapper">
          <span className="cr-search-icon">⌕</span>

          <input
            type="search"
            placeholder="Search by customer name, email, phone or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search customer records"
          />

          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="cr-clear-search"
            >
              Clear
            </button>
          )}
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="cr-empty-state">
            <div className="cr-empty-icon">♙</div>

            <h3>
              {customers.length === 0
                ? "No customer records yet"
                : "No matching customers"}
            </h3>

            <p>
              {customers.length === 0
                ? "When someone registers as an ÉLAN Explorer on the website, their customer record will appear here automatically."
                : "Try searching with another name, email address, phone number or Customer ID."}
            </p>
          </div>
        ) : (
          <div className="cr-table-wrapper">
            <table className="cr-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Customer ID</th>
                  <th>Contact Details</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th>Profile</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.customerId}>
                    <td>
                      <div className="cr-customer-name">
                        <span className="cr-avatar">
                          {(customer.firstName || customer.fullName || "C")
                            .charAt(0)
                            .toUpperCase()}
                        </span>

                        <div>
                          <strong>
                            {customer.fullName ||
                              `${customer.firstName || ""} ${customer.lastName || ""}`.trim()}
                          </strong>
                          <small>ÉLAN Explorer</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="cr-customer-id">
                        {customer.customerId || "Not assigned"}
                      </span>
                    </td>

                    <td>
                      <div className="cr-contact-details">
                        <span>{customer.email || "No email"}</span>
                        <small>{customer.phone || "No phone number"}</small>
                      </div>
                    </td>

                    <td>{formatDate(customer.registeredAt)}</td>

                    <td>
                      <span
                        className={`cr-status ${
                          customer.status === "Active" ? "active" : "inactive"
                        }`}
                      >
                        {customer.status || "Unspecified"}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="cr-view-button"
                        onClick={() => openCustomer(customer)}
                      >
                        {selectedCustomer?.customerId === customer.customerId
                          ? "Close"
                          : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedCustomer && (
        <div className="cr-profile-panel">
          <div className="cr-profile-heading">
            <div>
              <span className="cr-eyebrow">CUSTOMER PROFILE</span>
              <h2>{selectedCustomer.fullName}</h2>
              <p>{selectedCustomer.customerId}</p>
            </div>

            <button
              type="button"
              className="cr-close-button"
              onClick={() => setSelectedCustomer(null)}
              aria-label="Close customer profile"
            >
              ×
            </button>
          </div>

          <div className="cr-profile-grid">
            <div>
              <span>First Name</span>
              <strong>{selectedCustomer.firstName || "Not available"}</strong>
            </div>

            <div>
              <span>Last Name</span>
              <strong>{selectedCustomer.lastName || "Not available"}</strong>
            </div>

            <div>
              <span>Email Address</span>
              <strong>{selectedCustomer.email || "Not available"}</strong>
            </div>

            <div>
              <span>Phone Number</span>
              <strong>{selectedCustomer.phone || "Not available"}</strong>
            </div>

            <div>
              <span>Account Type</span>
              <strong>ÉLAN Explorer</strong>
            </div>

            <div>
              <span>Registration Date</span>
              <strong>{formatDate(selectedCustomer.registeredAt)}</strong>
            </div>

            <div>
              <span>Account Status</span>
              <strong>{selectedCustomer.status || "Unspecified"}</strong>
            </div>

            <div>
              <span>Registration Source</span>
              <strong>{selectedCustomer.source || "Website"}</strong>
            </div>
          </div>

          <div className="cr-profile-note">
            Viewing requests, stay reservations and customer support history
            will be connected to this customer profile in their respective
            workspaces.
          </div>
        </div>
      )}

      <div className="cr-data-notice">
        <strong>Record source:</strong> Website Explorer registrations. Customer
        records currently use browser storage and will be migrated to the secure
        company database when the backend is implemented.
      </div>
    </section>
  );
}
