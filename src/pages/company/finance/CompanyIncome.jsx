import { useMemo, useState } from "react";
import "./CompanyIncome.css";

const demoIncome = [
  {
    id: "INC001",
    date: "2026-11-25",
    reference: "PROP-001",
    source: "Property Sale Service Fee",
    description: "Service fee from a completed property transaction",
    category: "Property",
    amount: 150000,
    status: "Received",
  },
  {
    id: "INC002",
    date: "2026-11-26",
    reference: "STAY-001",
    source: "Accommodation Commission",
    description: "Company commission from a short-stay reservation",
    category: "Stays",
    amount: 12000,
    status: "Received",
  },
  {
    id: "INC003",
    date: "2026-11-27",
    reference: "PROP-002",
    source: "Property Connection Fee",
    description: "Company fee earned from connecting a buyer and seller",
    category: "Property",
    amount: 85000,
    status: "Pending",
  },
  {
    id: "INC004",
    date: "2026-11-28",
    reference: "STAY-002",
    source: "Accommodation Commission",
    description: "Commission awaiting confirmation",
    category: "Stays",
    amount: 8500,
    status: "Pending",
  },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);

function CompanyIncome() {
  const [incomeRecords, setIncomeRecords] = useState(demoIncome);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    date: "",
    reference: "",
    source: "",
    description: "",
    category: "Property",
    amount: "",
    status: "Pending",
  });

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
      const matchesSearch = [item.reference, item.source, item.description]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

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

    if (
      !formData.date ||
      !formData.reference.trim() ||
      !formData.source.trim() ||
      !formData.amount ||
      Number(formData.amount) <= 0
    ) {
      window.alert("Please complete all required income details.");
      return;
    }

    const duplicateReference = incomeRecords.some(
      (item) =>
        item.reference.toLowerCase() ===
        formData.reference.trim().toLowerCase(),
    );

    if (duplicateReference) {
      window.alert("This reference already exists.");
      return;
    }

    const newRecord = {
      ...formData,
      id: `INC${Date.now()}`,
      reference: formData.reference.trim(),
      source: formData.source.trim(),
      description: formData.description.trim(),
      amount: Number(formData.amount),
    };

    setIncomeRecords((previous) => [newRecord, ...previous]);

    setFormData({
      date: "",
      reference: "",
      source: "",
      description: "",
      category: "Property",
      amount: "",
      status: "Pending",
    });

    setShowForm(false);
    window.alert("Demonstration income record added.");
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
          className="income-add-button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Close Form" : "+ Record Income"}
        </button>
      </div>

      <div className="income-summary-grid">
        <div className="income-summary-card">
          <span>Total Income Recorded</span>
          <h3>{formatCurrency(totals.total)}</h3>
          <small>Received and pending records</small>
        </div>

        <div className="income-summary-card received">
          <span>Income Received</span>
          <h3>{formatCurrency(totals.received)}</h3>
          <small>Confirmed company earnings</small>
        </div>

        <div className="income-summary-card pending">
          <span>Pending Income</span>
          <h3>{formatCurrency(totals.pending)}</h3>
          <small>Awaiting confirmation</small>
        </div>

        <div className="income-summary-card">
          <span>Income Records</span>
          <h3>{totals.records}</h3>
          <small>Recorded income entries</small>
        </div>
      </div>

      {showForm && (
        <form className="income-form" onSubmit={handleSubmit}>
          <div className="income-form-heading">
            <h3>Record Company Income</h3>
            <p>Enter only the amount earned by ÉLAN HOMES.</p>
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
                min="1"
                step="1"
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
          />

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Property">Property</option>
            <option value="Stays">Stays</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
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
                      <small>{item.description}</small>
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
                    No income records match your search.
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
          recognised as income. Actual accounting records must be supported by
          transaction evidence and reconciled payments.
        </p>
      </div>

      <div className="income-demo-notice">
        Demonstration mode: these sample records and form actions are temporary
        frontend data. They do not represent verified company earnings or actual
        payments.
      </div>
    </div>
  );
}

export default CompanyIncome;
