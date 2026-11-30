import { useMemo, useState } from "react";
import "./Invoices.css";

const initialInvoices = [
  {
    id: "INV-001",
    type: "Receivable",
    party: "Sample Property Client",
    description: "Property service fee",
    issueDate: "2026-11-20",
    dueDate: "2026-12-05",
    amount: 85000,
    paid: 0,
    status: "Unpaid",
    reference: "PROP-001",
  },
  {
    id: "INV-002",
    type: "Receivable",
    party: "Sample Accommodation Client",
    description: "Short-stay service commission",
    issueDate: "2026-11-22",
    dueDate: "2026-12-02",
    amount: 12500,
    paid: 12500,
    status: "Paid",
    reference: "STAY-001",
  },
  {
    id: "BILL-001",
    type: "Payable",
    party: "Sample Internet Provider",
    description: "Monthly internet services",
    issueDate: "2026-11-25",
    dueDate: "2026-12-10",
    amount: 18000,
    paid: 0,
    status: "Unpaid",
    reference: "EXP-001",
  },
];

const emptyForm = {
  type: "Receivable",
  party: "",
  description: "",
  issueDate: "",
  dueDate: "",
  amount: "",
  paid: "0",
  reference: "",
};

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const getStatus = (amount, paid) => {
  if (Number(paid) >= Number(amount)) return "Paid";
  if (Number(paid) > 0) return "Partially Paid";
  return "Unpaid";
};

function Invoices() {
  const [invoices, setInvoices] = useState(() => {
    try {
      const saved = localStorage.getItem("elanFinanceInvoices");
      return saved ? JSON.parse(saved) : initialInvoices;
    } catch {
      return initialInvoices;
    }
  });

  const [activeType, setActiveType] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  const persistInvoices = (updated) => {
    setInvoices(updated);
    localStorage.setItem("elanFinanceInvoices", JSON.stringify(updated));
  };

  const receivables = invoices.filter(
    (invoice) => invoice.type === "Receivable",
  );

  const payables = invoices.filter((invoice) => invoice.type === "Payable");

  const totalReceivables = receivables.reduce(
    (sum, invoice) => sum + Number(invoice.amount),
    0,
  );

  const collected = receivables.reduce(
    (sum, invoice) => sum + Number(invoice.paid),
    0,
  );

  const outstandingReceivables = receivables.reduce(
    (sum, invoice) =>
      sum + Math.max(0, Number(invoice.amount) - Number(invoice.paid)),
    0,
  );

  const totalPayables = payables.reduce(
    (sum, invoice) => sum + Number(invoice.amount),
    0,
  );

  const outstandingPayables = payables.reduce(
    (sum, invoice) =>
      sum + Math.max(0, Number(invoice.amount) - Number(invoice.paid)),
    0,
  );

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchesType = activeType === "All" || invoice.type === activeType;

      const matchesStatus =
        statusFilter === "All" || invoice.status === statusFilter;

      const term = search.toLowerCase();

      const matchesSearch = [
        invoice.id,
        invoice.party,
        invoice.description,
        invoice.reference,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);

      return matchesType && matchesStatus && matchesSearch;
    });
  }, [invoices, activeType, statusFilter, search]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleCreateInvoice = (event) => {
    event.preventDefault();

    const amount = Number(form.amount);
    const paid = Number(form.paid);

    if (!form.party.trim() || !form.description.trim()) {
      setMessage("Please complete all required fields.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("Enter a valid invoice amount.");
      return;
    }

    if (!Number.isFinite(paid) || paid < 0 || paid > amount) {
      setMessage(
        "The paid amount must be between zero and the invoice amount.",
      );
      return;
    }

    if (form.dueDate < form.issueDate) {
      setMessage("The due date cannot be earlier than the issue date.");
      return;
    }

    const prefix = form.type === "Receivable" ? "INV" : "BILL";
    const newInvoice = {
      ...form,
      id: `${prefix}-${Date.now()}`,
      amount,
      paid,
      status: getStatus(amount, paid),
    };

    persistInvoices([newInvoice, ...invoices]);
    setForm(emptyForm);
    setShowForm(false);
    setMessage("Invoice record created successfully.");
  };

  const handleRecordPayment = (invoice) => {
    const remaining = Number(invoice.amount) - Number(invoice.paid);

    const entered = window.prompt(
      `Enter payment received (KES). Outstanding balance: ${formatMoney(remaining)}`,
      String(remaining),
    );

    if (entered === null) return;

    const payment = Number(entered);

    if (!Number.isFinite(payment) || payment <= 0 || payment > remaining) {
      window.alert(
        "Enter a valid payment not exceeding the outstanding balance.",
      );
      return;
    }

    const updated = invoices.map((item) => {
      if (item.id !== invoice.id) return item;

      const newPaid = Number(item.paid) + payment;

      return {
        ...item,
        paid: newPaid,
        status: getStatus(item.amount, newPaid),
      };
    });

    persistInvoices(updated);
    setMessage("Payment recorded successfully.");
  };

  const handleDelete = (invoice) => {
    const confirmed = window.confirm(
      `Remove ${invoice.id} from this demonstration invoice register?`,
    );

    if (!confirmed) return;

    persistInvoices(invoices.filter((item) => item.id !== invoice.id));
    setMessage("Invoice removed from the demonstration register.");
  };

  return (
    <div className="finance-invoices">
      <div className="invoices-header">
        <div>
          <span className="finance-eyebrow">FINANCE & ACCOUNTS</span>
          <h2>Invoices & Bills</h2>
          <p>Manage money owed to ÉLAN HOMES and payments owed to suppliers.</p>
        </div>

        <button
          className="invoice-primary-btn"
          onClick={() => {
            setShowForm(!showForm);
            setMessage("");
          }}
        >
          {showForm ? "Close Form" : "+ Create Invoice"}
        </button>
      </div>

      {message && <div className="invoice-message">{message}</div>}

      <div className="invoice-summary-grid">
        <div className="invoice-summary-card">
          <span>Total Receivables</span>
          <h3>{formatMoney(totalReceivables)}</h3>
          <small>Invoices issued to customers</small>
        </div>

        <div className="invoice-summary-card">
          <span>Payments Collected</span>
          <h3>{formatMoney(collected)}</h3>
          <small>Recorded customer payments</small>
        </div>

        <div className="invoice-summary-card">
          <span>Outstanding Receivables</span>
          <h3>{formatMoney(outstandingReceivables)}</h3>
          <small>Money still owed to the company</small>
        </div>

        <div className="invoice-summary-card">
          <span>Outstanding Payables</span>
          <h3>{formatMoney(outstandingPayables)}</h3>
          <small>Unpaid supplier bills</small>
        </div>
      </div>

      <div className="invoice-overview-strip">
        <div>
          <span>Total Payables</span>
          <strong>{formatMoney(totalPayables)}</strong>
        </div>
        <div>
          <span>Receivable Records</span>
          <strong>{receivables.length}</strong>
        </div>
        <div>
          <span>Payable Records</span>
          <strong>{payables.length}</strong>
        </div>
      </div>

      {showForm && (
        <form className="invoice-form" onSubmit={handleCreateInvoice}>
          <div className="invoice-form-heading">
            <div>
              <span className="finance-eyebrow">NEW RECORD</span>
              <h3>Create Invoice or Bill</h3>
            </div>
          </div>

          <div className="invoice-form-grid">
            <label>
              Record Type *
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                required
              >
                <option value="Receivable">
                  Receivable — Customer Invoice
                </option>
                <option value="Payable">Payable — Supplier Bill</option>
              </select>
            </label>

            <label>
              Client / Supplier Name *
              <input
                name="party"
                value={form.party}
                onChange={handleChange}
                placeholder="Enter name"
                required
              />
            </label>

            <label>
              Description *
              <input
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="e.g. Property service fee"
                required
              />
            </label>

            <label>
              Related Reference
              <input
                name="reference"
                value={form.reference}
                onChange={handleChange}
                placeholder="Property, stay or expense reference"
              />
            </label>

            <label>
              Issue Date *
              <input
                type="date"
                name="issueDate"
                value={form.issueDate}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Due Date *
              <input
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
                min={form.issueDate || undefined}
                required
              />
            </label>

            <label>
              Invoice Amount (KES) *
              <input
                type="number"
                name="amount"
                value={form.amount}
                onChange={handleChange}
                min="1"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>

            <label>
              Amount Already Paid (KES)
              <input
                type="number"
                name="paid"
                value={form.paid}
                onChange={handleChange}
                min="0"
                step="0.01"
              />
            </label>
          </div>

          <div className="invoice-form-actions">
            <button type="button" onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button type="submit" className="invoice-primary-btn">
              Save Invoice
            </button>
          </div>
        </form>
      )}

      <div className="invoice-register">
        <div className="invoice-register-heading">
          <div>
            <span className="finance-eyebrow">RECORD MANAGEMENT</span>
            <h3>Invoice Register</h3>
          </div>
          <span className="invoice-record-count">
            {filteredInvoices.length} records
          </span>
        </div>

        <div className="invoice-filters">
          <input
            type="search"
            placeholder="Search invoice, party or reference..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={activeType}
            onChange={(event) => setActiveType(event.target.value)}
          >
            <option value="All">All Records</option>
            <option value="Receivable">Receivables</option>
            <option value="Payable">Payables</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Paid">Paid</option>
          </select>
        </div>

        <div className="invoice-table-wrapper">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>Invoice / Bill</th>
                <th>Party</th>
                <th>Type</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredInvoices.map((invoice) => {
                const balance = Math.max(
                  0,
                  Number(invoice.amount) - Number(invoice.paid),
                );

                return (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.id}</strong>
                      <small>{invoice.description}</small>
                    </td>
                    <td>{invoice.party}</td>
                    <td>
                      <span
                        className={`invoice-type ${invoice.type.toLowerCase()}`}
                      >
                        {invoice.type}
                      </span>
                    </td>
                    <td>{invoice.issueDate}</td>
                    <td>{invoice.dueDate}</td>
                    <td>{formatMoney(invoice.amount)}</td>
                    <td>{formatMoney(invoice.paid)}</td>
                    <td className="invoice-balance">{formatMoney(balance)}</td>
                    <td>
                      <span
                        className={`invoice-status ${invoice.status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {invoice.status}
                      </span>
                    </td>
                    <td>
                      <div className="invoice-row-actions">
                        {balance > 0 && (
                          <button
                            type="button"
                            onClick={() => handleRecordPayment(invoice)}
                          >
                            Record Payment
                          </button>
                        )}
                        <button
                          type="button"
                          className="invoice-delete-btn"
                          onClick={() => handleDelete(invoice)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan="10" className="invoice-empty">
                    No matching invoice records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="invoice-note">
          Demonstration data only. Records are currently stored in this browser.
          Official invoice issuance, tax calculations, document storage, payment
          verification and approval controls will be connected during backend
          development.
        </p>
      </div>
    </div>
  );
}

export default Invoices;
