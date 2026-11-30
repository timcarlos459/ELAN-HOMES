import { useMemo, useState } from "react";
import "./TransactionsReservations.css";

const initialRecords = [
  {
    id: "TRX001",
    date: "2026-11-05",
    reference: "PROP-001",
    type: "Property Sale",
    customer: "Demo Customer One",
    curator: "Demo Curator One",
    grossAmount: 45000000,
    companyIncome: 450000,
    curatorEarnings: 225000,
    status: "Completed",
    paymentStatus: "Received",
  },
  {
    id: "TRX002",
    date: "2026-11-12",
    reference: "STAY-001",
    type: "Stay Reservation",
    customer: "Demo Customer Two",
    curator: "Demo Curator Two",
    grossAmount: 54000,
    companyIncome: 10800,
    curatorEarnings: 5400,
    status: "Completed",
    paymentStatus: "Received",
  },
  {
    id: "TRX003",
    date: "2026-11-18",
    reference: "STAY-002",
    type: "Stay Reservation",
    customer: "Demo Customer Three",
    curator: "Demo Curator One",
    grossAmount: 36000,
    companyIncome: 7200,
    curatorEarnings: 3600,
    status: "Pending",
    paymentStatus: "Pending",
  },
  {
    id: "TRX004",
    date: "2026-11-22",
    reference: "PROP-002",
    type: "Property Sale",
    customer: "Demo Customer Four",
    curator: "Demo Curator Three",
    grossAmount: 28000000,
    companyIncome: 280000,
    curatorEarnings: 140000,
    status: "Pending",
    paymentStatus: "Pending",
  },
];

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
  const [records, setRecords] = useState(initialRecords);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchMatch = [
        record.id,
        record.reference,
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

    return {
      count: records.length,
      completed: completed.length,
      pending: pending.length,
      companyIncome: completed.reduce(
        (sum, record) => sum + Number(record.companyIncome),
        0,
      ),
      curatorEarnings: records.reduce(
        (sum, record) => sum + Number(record.curatorEarnings),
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
      !form.companyIncome ||
      !form.curatorEarnings
    ) {
      window.alert("Please complete all required fields.");
      return;
    }

    const duplicate = records.some(
      (record) =>
        record.reference.toLowerCase() === form.reference.trim().toLowerCase(),
    );

    if (duplicate) {
      window.alert("This transaction reference already exists.");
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
      id: `TRX${String(Date.now()).slice(-6)}`,
      reference: form.reference.trim(),
      customer: form.customer.trim(),
      curator: form.curator.trim(),
      grossAmount,
      companyIncome,
      curatorEarnings,
    };

    setRecords((previous) => [newRecord, ...previous]);
    setForm(emptyForm);
    setShowForm(false);

    window.alert("Demonstration transaction record added.");
  };

  return (
    <div className="transactions-page">
      <div className="transactions-heading">
        <div>
          <span>BUSINESS FINANCIAL RECORDS</span>
          <h2>Transactions & Reservations</h2>
          <p>
            Track property transactions, accommodation reservations, company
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
          <small>Recorded transactions</small>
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
          <small>From completed records only</small>
        </div>

        <div className="transactions-stat-card">
          <span>Curator Earnings</span>
          <h3>{formatCurrency(totals.curatorEarnings)}</h3>
          <small>Recorded earnings</small>
        </div>
      </div>

      {showForm && (
        <form className="transactions-form" onSubmit={addRecord}>
          <div className="transactions-form-heading">
            <span>NEW FINANCIAL RECORD</span>
            <h3>Add Transaction or Reservation</h3>
            <p>
              Enter the transaction details and separate the company and curator
              earnings.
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
              Save Demonstration Record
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
            <h3>Business Records</h3>
          </div>
        </div>

        <div className="transactions-filters">
          <input
            type="search"
            placeholder="Search reference, customer or curator..."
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
                    <td>{record.date}</td>
                    <td>{record.type}</td>
                    <td>{record.customer}</td>
                    <td>{record.curator}</td>
                    <td>{formatCurrency(record.grossAmount)}</td>
                    <td>{formatCurrency(record.companyIncome)}</td>
                    <td>{formatCurrency(record.curatorEarnings)}</td>
                    <td>
                      <span
                        className={`transactions-status ${record.status.toLowerCase()}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>{record.paymentStatus}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10" className="transactions-empty">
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
          Curator earnings must remain separately identifiable.
        </p>
      </div>

      <div className="transactions-demo-notice">
        <strong>Demonstration module</strong>
        <p>
          These sample records and newly added entries exist only in temporary
          frontend state. They are not connected to real customer accounts,
          property records, reservations, payments or curator statements.
          Backend integration will establish verified records and permissions.
        </p>
      </div>
    </div>
  );
};

export default TransactionsReservations;
