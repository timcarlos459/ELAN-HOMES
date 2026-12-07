import { useEffect, useMemo, useState } from "react";
import "./Expenses.css";

const STORAGE_KEY = "elanCompanyExpenseRecords";
const UPDATE_EVENT = "elanCompanyExpensesUpdated";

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

const emptyForm = {
  date: "",
  reference: "",
  category: "Office & Administration",
  description: "",
  supplier: "",
  amount: "",
  status: "Pending",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(amount);

const readExpenseRecords = () => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    const validRecords = parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.reference === "string" &&
        typeof item.description === "string" &&
        typeof item.supplier === "string" &&
        expenseCategories.includes(item.category) &&
        Number.isFinite(Number(item.amount)) &&
        Number(item.amount) > 0 &&
        ["Paid", "Pending"].includes(item.status),
    );

    return {
      records: validRecords.map((item) => ({
        ...item,
        amount: Number(item.amount),
      })),
      error: false,
    };
  } catch {
    return { records: [], error: true };
  }
};

const saveExpenseRecords = (records) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  window.dispatchEvent(new Event(UPDATE_EVENT));
};

const Expenses = () => {
  const [initialData] = useState(readExpenseRecords);

  const [records, setRecords] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState("");

  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    const refreshRecords = () => {
      const result = readExpenseRecords();
      setRecords(result.records);
      setStorageError(result.error);
    };

    window.addEventListener("storage", refreshRecords);
    window.addEventListener(UPDATE_EVENT, refreshRecords);

    return () => {
      window.removeEventListener("storage", refreshRecords);
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
    };
  }, []);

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

  const handleToggleForm = () => {
    setShowForm((previous) => !previous);
    setFeedback("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    const reference = formData.reference.trim();
    const amount = Number(formData.amount);

    if (
      !formData.date ||
      !reference ||
      !formData.description.trim() ||
      !formData.supplier.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setFeedback("Please complete all required fields with valid details.");
      return;
    }

    const duplicate = records.some(
      (item) => item.reference.toLowerCase() === reference.toLowerCase(),
    );

    if (duplicate) {
      setFeedback("This expense reference already exists.");
      return;
    }

    const newExpense = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `EXP-${Date.now()}`,
      date: formData.date,
      reference,
      category: formData.category,
      description: formData.description.trim(),
      supplier: formData.supplier.trim(),
      amount,
      status: formData.status,
      createdAt: new Date().toISOString(),
    };

    const updatedRecords = [newExpense, ...records];

    try {
      saveExpenseRecords(updatedRecords);

      setRecords(updatedRecords);
      setStorageError(false);
      setFormData(emptyForm);
      setShowForm(false);
      setFeedback("Expense record saved successfully.");
    } catch {
      setStorageError(true);
      setFeedback(
        "The expense could not be saved. Check your browser storage and try again.",
      );
    }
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
          onClick={handleToggleForm}
        >
          {showForm ? "Close Form" : "+ Record Expense"}
        </button>
      </div>

      {storageError && (
        <div className="expenses-demo-notice" role="alert">
          There is a problem reading the expense register. The figures may be
          incomplete. Check your browser storage before relying on this data.
        </div>
      )}

      {feedback && (
        <div className="expenses-feedback" role="status">
          {feedback}
        </div>
      )}

      <div className="expenses-summary-grid">
        <div className="expenses-summary-card">
          <span>Total Expenses Recorded</span>
          <h3>{formatCurrency(totals.total)}</h3>
          <small>Paid and pending entries</small>
        </div>

        <div className="expenses-summary-card paid">
          <span>Expenses Paid</span>
          <h3>{formatCurrency(totals.paid)}</h3>
          <small>Entries marked as paid</small>
        </div>

        <div className="expenses-summary-card pending">
          <span>Pending Payments</span>
          <h3>{formatCurrency(totals.pending)}</h3>
          <small>Awaiting payment</small>
        </div>

        <div className="expenses-summary-card">
          <span>Expense Records</span>
          <h3>{totals.count}</h3>
          <small>Saved expenditure entries</small>
        </div>
      </div>

      {showForm && (
        <form className="expenses-form" onSubmit={handleSubmit}>
          <div className="expenses-form-heading">
            <h3>Record Company Expense</h3>
            <p>
              Enter the expense details and its supporting transaction
              reference.
            </p>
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
                required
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
                min="0.01"
                step="0.01"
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
              <small>
                Only mark as paid after confirming the payment and its evidence.
              </small>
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
            aria-label="Search expense records"
          />

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by expense category"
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
            aria-label="Filter by payment status"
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
                    {records.length === 0
                      ? "No expense records have been added yet."
                      : "No expense records match your search."}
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
          Expense records should include supporting receipts or invoices, a
          responsible employee and the relevant approval. Paid records should
          not be permanently deleted. Corrections must preserve the original
          record and its audit history.
        </p>
      </div>

      <div className="expenses-demo-notice">
        Demonstration mode: records are stored in this browser only. They are
        not connected to a company database, bank account or payment provider.
        Payment approval and verification are not yet enforced.
      </div>
    </div>
  );
};

export default Expenses;
