import { useEffect, useMemo, useState } from "react";
import "./CompanyIncome.css";

const STORAGE_KEY = "elanCompanyIncomeRecords";
const UPDATE_EVENT = "elanCompanyIncomeUpdated";

const emptyForm = {
  date: "",
  reference: "",
  source: "",
  description: "",
  category: "Property",
  amount: "",
  status: "Pending",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(amount);

const readIncomeRecords = () => {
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
        typeof item.source === "string" &&
        Number.isFinite(Number(item.amount)) &&
        Number(item.amount) > 0 &&
        ["Pending", "Received"].includes(item.status),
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

const saveIncomeRecords = (records) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));

  window.dispatchEvent(new Event(UPDATE_EVENT));
};

function CompanyIncome() {
  const [initialData] = useState(readIncomeRecords);

  const [incomeRecords, setIncomeRecords] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState("");

  const [formData, setFormData] = useState(emptyForm);

  // Keep records updated when another browser tab changes the register.
  useEffect(() => {
    const refreshRecords = () => {
      const result = readIncomeRecords();

      setIncomeRecords(result.records);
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
    const received = incomeRecords
      .filter((item) => item.status === "Received")
      .reduce((sum, item) => sum + item.amount, 0);

    const pending = incomeRecords
      .filter((item) => item.status === "Pending")
      .reduce((sum, item) => sum + item.amount, 0);

    return {
      received,
      pending,
      total: received + pending,
      records: incomeRecords.length,
    };
  }, [incomeRecords]);

  const filteredRecords = useMemo(() => {
    return incomeRecords.filter((item) => {
      const searchText = [
        item.reference,
        item.source,
        item.description,
        item.category,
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
  }, [incomeRecords, search, categoryFilter, statusFilter]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    const amount = Number(formData.amount);
    const reference = formData.reference.trim();

    if (
      !formData.date ||
      !reference ||
      !formData.source.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setFeedback("Please complete all required fields with valid details.");
      return;
    }

    const duplicateReference = incomeRecords.some(
      (item) => item.reference.toLowerCase() === reference.toLowerCase(),
    );

    if (duplicateReference) {
      setFeedback("This transaction reference already exists.");
      return;
    }

    const newRecord = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `INC-${Date.now()}`,
      date: formData.date,
      reference,
      source: formData.source.trim(),
      description: formData.description.trim(),
      category: formData.category,
      amount,
      status: formData.status,
      createdAt: new Date().toISOString(),
    };

    const updatedRecords = [newRecord, ...incomeRecords];

    try {
      saveIncomeRecords(updatedRecords);

      setIncomeRecords(updatedRecords);
      setStorageError(false);
      setFormData(emptyForm);
      setShowForm(false);

      setFeedback("Income record saved successfully.");
    } catch {
      setStorageError(true);
      setFeedback(
        "The record could not be saved. Check your browser storage and try again.",
      );
    }
  };

  const handleToggleForm = () => {
    setShowForm((previous) => !previous);
    setFeedback("");
  };

  return (
    <div className="company-income">
      <div className="company-income-heading">
        <div>
          <span className="finance-eyebrow">FINANCE & ACCOUNTS</span>
          <h2>Company Income</h2>
          <p>
            Monitor company earnings from property transactions, accommodation
            commissions and other approved income.
          </p>
        </div>

        <button
          type="button"
          className="income-add-button"
          onClick={handleToggleForm}
        >
          {showForm ? "Close Form" : "+ Record Income"}
        </button>
      </div>

      {storageError && (
        <div className="income-demo-notice" role="alert">
          There is a problem reading the income register. The figures may be
          incomplete. Check your browser storage before relying on this data.
        </div>
      )}

      {feedback && (
        <div className="income-feedback" role="status">
          {feedback}
        </div>
      )}

      <div className="income-summary-grid">
        <div className="income-summary-card">
          <span>Total Income Recorded</span>
          <h3>{formatCurrency(totals.total)}</h3>
          <small>Received and pending entries</small>
        </div>

        <div className="income-summary-card received">
          <span>Income Received</span>
          <h3>{formatCurrency(totals.received)}</h3>
          <small>Entries marked as received</small>
        </div>

        <div className="income-summary-card pending">
          <span>Pending Income</span>
          <h3>{formatCurrency(totals.pending)}</h3>
          <small>Awaiting payment confirmation</small>
        </div>

        <div className="income-summary-card">
          <span>Income Records</span>
          <h3>{totals.records}</h3>
          <small>Saved income entries</small>
        </div>
      </div>

      {showForm && (
        <form className="income-form" onSubmit={handleSubmit}>
          <div className="income-form-heading">
            <h3>Record Company Income</h3>
            <p>
              Enter only the amount earned by ÉLAN HOMES, not the full property
              selling price or customer reservation payment.
            </p>
          </div>

          <div className="income-form-grid">
            <label>
              Date *
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </label>

            <label>
              Transaction Reference *
              <input
                type="text"
                name="reference"
                placeholder="e.g. PROP-003"
                value={formData.reference}
                onChange={handleInputChange}
                required
              />
            </label>

            <label>
              Income Category *
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
              >
                <option value="Property">Property</option>
                <option value="Stays">Stays</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label>
              Income Source *
              <input
                type="text"
                name="source"
                placeholder="e.g. Property service fee"
                value={formData.source}
                onChange={handleInputChange}
                required
              />
            </label>

            <label>
              Company Earned Amount (KES) *
              <input
                type="number"
                name="amount"
                min="0.01"
                step="0.01"
                placeholder="Enter amount earned"
                value={formData.amount}
                onChange={handleInputChange}
                required
              />
            </label>

            <label>
              Income Status
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                <option value="Pending">Pending</option>
                <option value="Received">Received</option>
              </select>
              <small>Mark as received only after confirming the payment.</small>
            </label>

            <label className="income-description-field">
              Description
              <textarea
                name="description"
                rows="3"
                placeholder="Add transaction details..."
                value={formData.description}
                onChange={handleInputChange}
              />
            </label>
          </div>

          <button type="submit" className="income-save-button">
            Save Income Record
          </button>
        </form>
      )}

      <div className="income-records-section">
        <div className="income-records-heading">
          <div>
            <h3>Income Records</h3>
            <p>Review and filter recorded company earnings.</p>
          </div>
        </div>

        <div className="income-filters">
          <input
            type="search"
            placeholder="Search reference or income source..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search income records"
          />

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by income category"
          >
            <option value="All">All Categories</option>
            <option value="Property">Property</option>
            <option value="Stays">Stays</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by income status"
          >
            <option value="All">All Statuses</option>
            <option value="Received">Received</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="income-table-wrapper">
          <table className="income-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Reference</th>
                <th>Income Source</th>
                <th>Category</th>
                <th>Company Earnings</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.length > 0 ? (
                filteredRecords.map((item) => (
                  <tr key={item.id}>
                    <td>{item.date}</td>
                    <td>{item.reference}</td>
                    <td>
                      <strong>{item.source}</strong>
                      <small>{item.description || "—"}</small>
                    </td>
                    <td>{item.category}</td>
                    <td className="income-amount">
                      {formatCurrency(item.amount)}
                    </td>
                    <td>
                      <span
                        className={`income-status ${item.status.toLowerCase()}`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="income-empty">
                    {incomeRecords.length === 0
                      ? "No income records have been added yet."
                      : "No income records match your search."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="income-governance-note">
        <strong>Financial control:</strong>
        <p>
          Property selling prices and full customer reservation payments are not
          company income. Only the verified company fee or commission is
          recognised as income. Received entries should be supported by
          transaction evidence and reconciled payments.
        </p>
      </div>

      <div className="income-demo-notice">
        Demonstration mode: records are stored in this browser only. They are
        not connected to a company database, bank account or payment provider.
        This register is not yet an authoritative accounting record.
      </div>
    </div>
  );
}

export default CompanyIncome;
