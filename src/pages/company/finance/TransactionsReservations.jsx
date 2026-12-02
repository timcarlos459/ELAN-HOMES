import { useEffect, useMemo, useState } from "react";
import "./TransactionsReservations.css";

import {
  readTransactions,
  addTransaction,
  updateTransaction,
  subscribeToTransactionUpdates,
} from "../../../data/transactionStore";

const emptyForm = {
  date: "",
  reference: "",
  type: "Stay Reservation",
  customer: "",
  curator: "",
  grossAmount: "",
  companyIncome: "",
  curatorEarnings: "",
  status: "Pending",
  paymentStatus: "Pending",
};

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const TransactionsReservations = () => {
  const [records, setRecords] = useState(() => readTransactions());
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // Keep Finance updated whenever another department changes a record.
  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readTransactions());
    };

    const unsubscribe = subscribeToTransactionUpdates(refreshRecords);

    return unsubscribe;
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchMatch = [
        record.id,
        record.reference,
        record.listingName,
        record.listingLocation,
        record.customer,
        record.curator,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const typeMatch = typeFilter === "All" || record.type === typeFilter;

      const statusMatch =
        statusFilter === "All" || record.status === statusFilter;

      return searchMatch && typeMatch && statusMatch;
    });
  }, [records, search, typeFilter, statusFilter]);

  const totals = useMemo(() => {
    const completed = records.filter((record) => record.status === "Completed");

    const pending = records.filter((record) => record.status === "Pending");

    const verifiedPayments = records.filter(
      (record) =>
        record.status === "Completed" && record.paymentStatus === "Received",
    );

    return {
      count: records.length,
      completed: completed.length,
      pending: pending.length,

      // Count company income only for completed records with received payment.
      companyIncome: verifiedPayments.reduce(
        (sum, record) => sum + Number(record.companyIncome || 0),
        0,
      ),

      curatorEarnings: records.reduce(
        (sum, record) => sum + Number(record.curatorEarnings || 0),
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

  const addRecord = (event) => {
    event.preventDefault();

    if (
      !form.date ||
      !form.reference.trim() ||
      !form.customer.trim() ||
      !form.curator.trim() ||
      !form.grossAmount ||
      form.companyIncome === "" ||
      form.curatorEarnings === ""
    ) {
      window.alert("Please complete all required fields.");
      return;
    }

    const grossAmount = Number(form.grossAmount);
    const companyIncome = Number(form.companyIncome);
    const curatorEarnings = Number(form.curatorEarnings);

    if (
      !Number.isFinite(grossAmount) ||
      !Number.isFinite(companyIncome) ||
      !Number.isFinite(curatorEarnings) ||
      grossAmount <= 0 ||
      companyIncome < 0 ||
      curatorEarnings < 0 ||
      companyIncome + curatorEarnings > grossAmount
    ) {
      window.alert(
        "Enter valid amounts. Company income and curator earnings cannot exceed the transaction total.",
      );
      return;
    }

    const newRecord = {
      ...form,
      id: `TRX${Date.now()}`,
      reference: form.reference.trim(),
      customer: form.customer.trim(),
      curator: form.curator.trim(),
      grossAmount,
      companyIncome,
      curatorEarnings,
      createdAt: new Date().toISOString(),
      source: "finance",
    };

    try {
      addTransaction(newRecord);

      setRecords(readTransactions());
      setForm(emptyForm);
      setShowForm(false);

      window.alert("Transaction record saved successfully.");
    } catch (error) {
      window.alert(error.message || "Could not save the transaction.");
    }
  };

  const handleRecordUpdate = (record, changes) => {
    try {
      updateTransaction(record.id, changes);
      setRecords(readTransactions());
    } catch (error) {
      window.alert(error.message || "Could not update this record.");
    }
  };

  return (
    <div className="transactions-page">
      <div className="transactions-heading">
        <div>
          <span>BUSINESS FINANCIAL RECORDS</span>
          <h2>Transactions & Reservations</h2>
          <p>
            Manage property transactions, accommodation reservations, company
            earnings and curator commissions.
          </p>
        </div>

        <button
          type="button"
          className="transactions-primary-button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Close Form" : "+ Add Transaction"}
        </button>
      </div>

      <div className="transactions-stat-grid">
        <div className="transactions-stat-card">
          <span>Total Records</span>
          <h3>{totals.count}</h3>
          <small>Shared financial records</small>
        </div>

        <div className="transactions-stat-card">
          <span>Completed</span>
          <h3>{totals.completed}</h3>
          <small>Completed records</small>
        </div>

        <div className="transactions-stat-card">
          <span>Pending</span>
          <h3>{totals.pending}</h3>
          <small>Awaiting completion</small>
        </div>

        <div className="transactions-stat-card">
          <span>Company Income</span>
          <h3>{formatCurrency(totals.companyIncome)}</h3>
          <small>Completed records with received payments</small>
        </div>

        <div className="transactions-stat-card">
          <span>Curator Earnings</span>
          <h3>{formatCurrency(totals.curatorEarnings)}</h3>
          <small>Recorded curator earnings</small>
        </div>
      </div>

      {showForm && (
        <form className="transactions-form" onSubmit={addRecord}>
          <div className="transactions-form-heading">
            <span>NEW FINANCIAL RECORD</span>
            <h3>Add Transaction or Reservation</h3>
            <p>
              Record a financial transaction and separate company income from
              curator earnings.
            </p>
          </div>

          <div className="transactions-form-grid">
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
              Transaction Reference
              <input
                type="text"
                name="reference"
                placeholder="e.g. PROP-003"
                value={form.reference}
                onChange={updateForm}
                required
              />
            </label>

            <label>
              Transaction Type
              <select name="type" value={form.type} onChange={updateForm}>
                <option>Stay Reservation</option>
                <option>Property Sale</option>
                <option>Land Sale</option>
              </select>
            </label>

            <label>
              Customer Name / Reference
              <input
                type="text"
                name="customer"
                placeholder="Customer reference"
                value={form.customer}
                onChange={updateForm}
                required
              />
            </label>

            <label>
              Curator Name / Reference
              <input
                type="text"
                name="curator"
                placeholder="Curator reference"
                value={form.curator}
                onChange={updateForm}
                required
              />
            </label>

            <label>
              Total Transaction Amount (KSh)
              <input
                type="number"
                name="grossAmount"
                min="1"
                value={form.grossAmount}
                onChange={updateForm}
                required
              />
            </label>

            <label>
              Company Earned Income (KSh)
              <input
                type="number"
                name="companyIncome"
                min="0"
                value={form.companyIncome}
                onChange={updateForm}
                required
              />
            </label>

            <label>
              Curator Earnings (KSh)
              <input
                type="number"
                name="curatorEarnings"
                min="0"
                value={form.curatorEarnings}
                onChange={updateForm}
                required
              />
            </label>

            <label>
              Transaction Status
              <select name="status" value={form.status} onChange={updateForm}>
                <option>Pending</option>
                <option>Completed</option>
              </select>
            </label>

            <label>
              Payment Status
              <select
                name="paymentStatus"
                value={form.paymentStatus}
                onChange={updateForm}
              >
                <option>Pending</option>
                <option>Partially Paid</option>
                <option>Received</option>
              </select>
            </label>
          </div>

          <div className="transactions-form-actions">
            <button type="submit" className="transactions-primary-button">
              Save Financial Record
            </button>

            <button
              type="button"
              className="transactions-cancel-button"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="transactions-records-section">
        <div className="transactions-records-heading">
          <div>
            <span>TRANSACTION REGISTER</span>
            <h3>Shared Business Records</h3>
          </div>
        </div>

        <div className="transactions-filters">
          <input
            type="search"
            placeholder="Search reference, listing, customer or curator..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All transaction types</option>
            <option value="Property Sale">Property Sales</option>
            <option value="Stay Reservation">Stay Reservations</option>
            <option value="Land Sale">Land Sales</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="transactions-table-wrapper">
          <table className="transactions-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Listing</th>
                <th>Date</th>
                <th>Type</th>
                <th>Customer</th>
                <th>Curator</th>
                <th>Total Amount</th>
                <th>Company Income</th>
                <th>Curator Earnings</th>
                <th>Status</th>
                <th>Payment</th>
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
                      <strong>{record.listingName || "Not linked"}</strong>
                      <small>{record.listingLocation || "—"}</small>
                    </td>

                    <td>{record.date}</td>
                    <td>{record.type}</td>
                    <td>{record.customer}</td>
                    <td>{record.curator || "Not assigned"}</td>
                    <td>{formatCurrency(record.grossAmount)}</td>
                    <td>{formatCurrency(record.companyIncome)}</td>
                    <td>{formatCurrency(record.curatorEarnings)}</td>

                    <td>
                      <select
                        aria-label={`Transaction status for ${record.reference}`}
                        value={record.status || "Pending"}
                        onChange={(event) =>
                          handleRecordUpdate(record, {
                            status: event.target.value,
                          })
                        }
                      >
                        <option>Pending</option>
                        <option>Completed</option>
                      </select>
                    </td>

                    <td>
                      <select
                        aria-label={`Payment status for ${record.reference}`}
                        value={record.paymentStatus || "Pending"}
                        onChange={(event) =>
                          handleRecordUpdate(record, {
                            paymentStatus: event.target.value,
                          })
                        }
                      >
                        <option>Pending</option>
                        <option>Partially Paid</option>
                        <option>Received</option>
                      </select>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="11" className="transactions-empty">
                    No matching financial records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="transactions-governance">
        <strong>Financial governance</strong>
        <p>
          Property selling prices and customer reservation totals are not
          automatically company income. Only the company's verified earned
          commission or service fee should be recorded as company income.
          Curator earnings must remain separately identifiable. Payment status
          should only be changed after Finance verifies the payment.
        </p>
      </div>

      <div className="transactions-demo-notice">
        <strong>Shared frontend records</strong>
        <p>
          Finance and Property & Accommodation now use the same browser-based
          transaction register. Updates made here are reflected in the other
          department's workspace. This is a frontend demonstration using local
          browser storage, not yet a secure multi-user backend.
        </p>
      </div>
    </div>
  );
};

export default TransactionsReservations;
