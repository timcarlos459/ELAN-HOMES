
import { useMemo, useState } from "react";
import "./Expenses.css";

const demoExpenses = [
  {
    id: "EXP001",
    date: "2026-11-20",
    reference: "OFF-001",
    category: "Office & Administration",
    description: "Office supplies and stationery",
    supplier: "Demo Office Supplier",
    amount: 8500,
    status: "Paid",
  },
  {
    id: "EXP002",
    date: "2026-11-22",
    reference: "MKT-001",
    category: "Marketing",
    description: "Property advertising campaign",
    supplier: "Demo Marketing Provider",
    amount: 25000,
    status: "Pending",
  },
  {
    id: "EXP003",
    date: "2026-11-24",
    reference: "TECH-001",
    category: "Technology",
    description: "Company software subscription",
    supplier: "Demo Software Provider",
    amount: 12000,
    status: "Paid",
  },
  {
    id: "EXP004",
    date: "2026-11-27",
    reference: "OPS-001",
    category: "Operations & Transport",
    description: "Approved operational transport costs",
    supplier: "Demo Transport Provider",
    amount: 6500,
    status: "Pending",
  },
];

const expenseCategories = [
  "Office & Administration",
  "Marketing",
  "Technology",
  "Operations & Transport",
  "Staff & Welfare",
  "Professional & Legal",
  "Utilities",
  "Other",
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);

const Expenses = () => {
  const [records, setRecords] = useState(demoExpenses);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    date: "",
    reference: "",
    category: "Office & Administration",
    description: "",
    supplier: "",
    amount: "",
    status: "Pending",
  });

  const totals = useMemo(() => {
    const paid = records
      .filter((item) => item.status === "Paid")
      .reduce((sum, item) => sum + item.amount, 0);

    const pending = records
      .filter((item) => item.status === "Pending")
      .reduce((sum, item) => sum + item.amount, 0);

    return {
      total: paid + pending,
      paid,
      pending,
      count: records.length,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const searchText = [
        item.reference,
        item.category,
        item.description,
        item.supplier,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());
      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [records, search, categoryFilter, statusFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !formData.date ||
      !formData.reference.trim() ||
      !formData.description.trim() ||
      !formData.supplier.trim() ||
      !formData.amount ||
      Number(formData.amount) <= 0
    ) {
      window.alert("Please complete all required expense details.");
      return;
    }

    const duplicate = records.some(
      (item) =>
        item.reference.toLowerCase() ===
        formData.reference.trim().toLowerCase()
    );

    if (duplicate) {
      window.alert("This expense reference already exists.");
      return;
    }

    const newExpense = {
      ...formData,
      id: `EXP${Date.now()}`,
      reference: formData.reference.trim(),
      description: formData.description.trim(),
      supplier: formData.supplier.trim(),
      amount: Number(formData.amount),
    };

    setRecords((previous) => [newExpense, ...previous]);

    setFormData({
      date: "",
      reference: "",
      category: "Office & Administration",
      description: "",
      supplier: "",
      amount: "",
      status: "Pending",
    });

    setShowForm(false);
    window.alert("Demonstration expense record added.");
  };

  return (
    <div className="company-expenses">
      <div className="expenses-heading">
        <div>
          <span className="finance-eyebrow">FINANCE & ACCOUNTS</span>
          <h2>Company Expenses</h2>
          <p>
            Record, monitor and review company expenditure, supplier payments
            and supporting financial evidence.
          </p>
        </div>

        <button
          type="button"
          className="expenses-add-button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Close Form" : "+ Record Expense"}
        </button>
      </div>

      <div className="expenses-summary-grid">
        <div className="expenses-summary-card">
          <span>Total Expenses Recorded</span>
          <h3>{formatCurrency(totals.total)}</h3>
          <small>Paid and pending records</small>
        </div>

        <div className="expenses-summary-card paid">
          <span>Expenses Paid</span>
          <h3>{formatCurrency(totals.paid)}</h3>
          <small>Recorded as paid</small>
        </div>

        <div className="expenses-summary-card pending">
          <span>Pending Payments</span>
          <h3>{formatCurrency(totals.pending)}</h3>
          <small>Awaiting payment</small>
        </div>

        <div className="expenses-summary-card">
          <span>Expense Records</span>
          <h3>{totals.count}</h3>
          <small>Recorded expenditure entries</small>
        </div>
      </div>

      {showForm && (
        <form className="expenses-form" onSubmit={handleSubmit}>
          <div className="expenses-form-heading">
            <h3>Record Company Expense</h3>
            <p>Enter the expense details and its supporting reference.</p>
          </div>

          <div className="expenses-form-grid">
            <label>
              Expense Date *
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Expense Reference *
              <input
                type="text"
                name="reference"
                placeholder="e.g. EXP-005"
                value={formData.reference}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Expense Category *
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
              >
                {expenseCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Supplier / Payee *
              <input
                type="text"
                name="supplier"
                placeholder="Enter supplier or payee"
                value={formData.supplier}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Expense Amount (KES) *
              <input
                type="number"
                name="amount"
                min="1"
                step="1"
                placeholder="Enter amount"
                value={formData.amount}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Payment Status
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </label>

            <label className="expenses-description-field">
              Expense Description *
              <textarea
                name="description"
                rows="3"
                placeholder="Explain what the company paid for..."
                value={formData.description}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <button type="submit" className="expenses-save-button">
            Save Expense Record
          </button>
        </form>
      )}

      <div className="expenses-records-section">
        <div className="expenses-records-heading">
          <div>
            <h3>Company Expense Records</h3>
            <p>Review recorded expenditure and payment status.</p>
          </div>
        </div>

        <div className="expenses-filters">
          <input
            type="search"
            placeholder="Search reference, supplier or description..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="All">All Categories</option>
            {expenseCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="expenses-table-wrapper">
          <table className="expenses-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Reference</th>
                <th>Category</th>
                <th>Description</th>
                <th>Supplier / Payee</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.length > 0 ? (
                filteredRecords.map((item) => (
                  <tr key={item.id}>
                    <td>{item.date}</td>
                    <td>{item.reference}</td>
                    <td>{item.category}</td>
                    <td>{item.description}</td>
                    <td>{item.supplier}</td>
                    <td className="expenses-amount">
                      {formatCurrency(item.amount)}
                    </td>
                    <td>
                      <span
                        className={`expenses-status ${item.status.toLowerCase()}`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="expenses-empty">
                    No expense records match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="expenses-control-note">
        <strong>Expense approval and record protection</strong>
        <p>
          Expense records should include supporting receipts or invoices,
          a responsible employee and the relevant approval. Paid records
          should not be permanently deleted. Corrections must preserve the
          original record and its audit history.
        </p>
      </div>

      <div className="expenses-demo-notice">
        Demonstration mode: these sample expenses and form actions are
        temporary frontend data. They are not verified company expenses
        or actual supplier payments.
      </div>
    </div>
  );
};

export default Expenses;
