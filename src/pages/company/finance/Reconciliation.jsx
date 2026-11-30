import { useMemo, useState } from "react";
import "./Reconciliation.css";

const initialRecords = [
  {
    id: "REC-001",
    date: "2026-11-24",
    source: "M-Pesa",
    reference: "QWE1234567",
    description: "Property service fee",
    relatedParty: "Sample Property Client",
    expected: 25000,
    received: 25000,
    status: "Matched",
    notes: "Demonstration record",
  },
  {
    id: "REC-002",
    date: "2026-11-25",
    source: "Bank",
    reference: "BNK-2026-002",
    description: "Supplier payment",
    relatedParty: "Sample Supplier",
    expected: 18000,
    received: 15000,
    status: "Difference",
    notes: "Demonstration record",
  },
  {
    id: "REC-003",
    date: "2026-11-26",
    source: "M-Pesa",
    reference: "RTY9876543",
    description: "Stay commission",
    relatedParty: "Sample Accommodation Client",
    expected: 12000,
    received: 0,
    status: "Unmatched",
    notes: "Demonstration record",
  },
];

const emptyForm = {
  date: "",
  source: "M-Pesa",
  reference: "",
  description: "",
  relatedParty: "",
  expected: "",
  received: "",
  notes: "",
};

const money = (value) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const calculateStatus = (expected, received) => {
  const expectedAmount = Number(expected);
  const receivedAmount = Number(received);

  if (receivedAmount === expectedAmount) return "Matched";
  if (receivedAmount === 0) return "Unmatched";
  if (receivedAmount > expectedAmount) return "Overpaid";
  return "Difference";
};

function Reconciliation() {
  const [records, setRecords] = useState(() => {
    try {
      const saved = localStorage.getItem("elanFinanceReconciliation");
      return saved ? JSON.parse(saved) : initialRecords;
    } catch {
      return initialRecords;
    }
  });

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [message, setMessage] = useState("");

  const saveRecords = (updated) => {
    setRecords(updated);
    localStorage.setItem("elanFinanceReconciliation", JSON.stringify(updated));
  };

  const summary = useMemo(() => {
    const matched = records.filter((record) => record.status === "Matched");

    const unmatched = records.filter((record) => record.status === "Unmatched");

    const differences = records.filter(
      (record) =>
        record.status === "Difference" || record.status === "Overpaid",
    );

    const expected = records.reduce(
      (sum, record) => sum + Number(record.expected || 0),
      0,
    );

    const received = records.reduce(
      (sum, record) => sum + Number(record.received || 0),
      0,
    );

    return {
      matched: matched.length,
      unmatched: unmatched.length,
      differences: differences.length,
      expected,
      received,
      variance: received - expected,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const term = search.toLowerCase();

    return records.filter((record) => {
      const matchesSearch = [
        record.id,
        record.reference,
        record.description,
        record.relatedParty,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);

      const matchesSource =
        sourceFilter === "All" || record.source === sourceFilter;

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesSource && matchesStatus;
    });
  }, [records, search, sourceFilter, statusFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAddRecord = (event) => {
    event.preventDefault();

    const expected = Number(form.expected);
    const received = Number(form.received);

    if (!form.reference.trim() || !form.description.trim()) {
      setMessage("Please enter a transaction reference and description.");
      return;
    }

    if (
      !Number.isFinite(expected) ||
      !Number.isFinite(received) ||
      expected < 0 ||
      received < 0 ||
      (expected === 0 && received === 0)
    ) {
      setMessage("Enter valid expected and received amounts.");
      return;
    }

    const newRecord = {
      ...form,
      id: `REC-${Date.now()}`,
      expected,
      received,
      status: calculateStatus(expected, received),
    };

    saveRecords([newRecord, ...records]);
    setForm(emptyForm);
    setShowForm(false);
    setMessage("Reconciliation record added successfully.");
  };

  const handleUpdateReceived = (record) => {
    const entered = window.prompt(
      `Enter the verified amount received for ${record.reference}:`,
      String(record.received),
    );

    if (entered === null) return;

    const received = Number(entered);

    if (!Number.isFinite(received) || received < 0) {
      window.alert("Enter a valid amount.");
      return;
    }

    const updated = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            received,
            status: calculateStatus(item.expected, received),
          }
        : item,
    );

    saveRecords(updated);
    setMessage(
      "Received amount updated. Verify the evidence before confirming.",
    );
  };

  const handleConfirmMatch = (record) => {
    if (record.status !== "Matched") {
      window.alert("Only records with matching amounts can be confirmed.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm that ${record.reference} has been checked against the supporting bank or M-Pesa evidence?`,
    );

    if (!confirmed) return;

    const updated = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            notes: `${item.notes || ""} | Reconciliation confirmation recorded`,
          }
        : item,
    );

    saveRecords(updated);
    setMessage("Confirmation noted in this demonstration register.");
  };

  const handleExport = () => {
    const headings = [
      "Record ID",
      "Date",
      "Source",
      "Reference",
      "Description",
      "Related Party",
      "Expected",
      "Received",
      "Status",
      "Notes",
    ];

    const rows = filteredRecords.map((record) =>
      [
        record.id,
        record.date,
        record.source,
        record.reference,
        record.description,
        record.relatedParty,
        record.expected,
        record.received,
        record.status,
        record.notes,
      ]
        .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
        .join(","),
    );

    const csv = [headings.join(","), ...rows].join("\n");
    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "elan-reconciliation-register.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="finance-reconciliation">
      <div className="reconciliation-header">
        <div>
          <span className="finance-eyebrow">FINANCIAL VERIFICATION</span>
          <h2>Payment Reconciliation</h2>
          <p>
            Compare expected payments with actual bank and M-Pesa transaction
            records.
          </p>
        </div>

        <button
          className="reconciliation-primary-btn"
          type="button"
          onClick={() => {
            setShowForm(!showForm);
            setMessage("");
          }}
        >
          {showForm ? "Close Form" : "+ Add Transaction"}
        </button>
      </div>

      {message && <div className="reconciliation-message">{message}</div>}

      <div className="reconciliation-summary-grid">
        <div className="reconciliation-summary-card">
          <span>Expected Payments</span>
          <h3>{money(summary.expected)}</h3>
          <small>Total recorded expected amounts</small>
        </div>

        <div className="reconciliation-summary-card">
          <span>Actual Payments</span>
          <h3>{money(summary.received)}</h3>
          <small>Amounts entered as received</small>
        </div>

        <div className="reconciliation-summary-card">
          <span>Matched Records</span>
          <h3>{summary.matched}</h3>
          <small>Amounts currently matching</small>
        </div>

        <div className="reconciliation-summary-card">
          <span>Unmatched Records</span>
          <h3>{summary.unmatched + summary.differences}</h3>
          <small>Require further investigation</small>
        </div>
      </div>

      <div className="reconciliation-variance">
        <div>
          <span>Overall Payment Variance</span>
          <strong>{money(summary.variance)}</strong>
        </div>

        <p>
          Positive amounts indicate recorded receipts above expected amounts.
          Negative amounts indicate a shortfall.
        </p>
      </div>

      {showForm && (
        <form className="reconciliation-form" onSubmit={handleAddRecord}>
          <div className="reconciliation-form-heading">
            <div>
              <span className="finance-eyebrow">NEW RECORD</span>
              <h3>Add Transaction for Reconciliation</h3>
            </div>
          </div>

          <div className="reconciliation-form-grid">
            <label>
              Transaction Date *
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Payment Source *
              <select name="source" value={form.source} onChange={handleChange}>
                <option value="M-Pesa">M-Pesa</option>
                <option value="Bank">Bank</option>
                <option value="Cash">Cash</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label>
              Transaction Reference *
              <input
                name="reference"
                value={form.reference}
                onChange={handleChange}
                placeholder="Enter bank or M-Pesa reference"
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
              Related Client / Supplier
              <input
                name="relatedParty"
                value={form.relatedParty}
                onChange={handleChange}
                placeholder="Enter party name"
              />
            </label>

            <label>
              Expected Amount (KES) *
              <input
                type="number"
                name="expected"
                value={form.expected}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />
            </label>

            <label>
              Actual Amount Received (KES) *
              <input
                type="number"
                name="received"
                value={form.received}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />
            </label>

            <label>
              Notes
              <input
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Supporting document or explanation"
              />
            </label>
          </div>

          <div className="reconciliation-form-actions">
            <button type="button" onClick={() => setShowForm(false)}>
              Cancel
            </button>

            <button type="submit" className="reconciliation-primary-btn">
              Save Record
            </button>
          </div>
        </form>
      )}

      <div className="reconciliation-register">
        <div className="reconciliation-register-heading">
          <div>
            <span className="finance-eyebrow">TRANSACTION REGISTER</span>
            <h3>Reconciliation Records</h3>
          </div>

          <button
            type="button"
            className="reconciliation-export-btn"
            onClick={handleExport}
          >
            Export CSV
          </button>
        </div>

        <div className="reconciliation-filters">
          <input
            type="search"
            placeholder="Search reference, party or description..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value)}
          >
            <option value="All">All Sources</option>
            <option value="M-Pesa">M-Pesa</option>
            <option value="Bank">Bank</option>
            <option value="Cash">Cash</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Matched">Matched</option>
            <option value="Unmatched">Unmatched</option>
            <option value="Difference">Difference</option>
            <option value="Overpaid">Overpaid</option>
          </select>
        </div>

        <div className="reconciliation-table-wrapper">
          <table className="reconciliation-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Date</th>
                <th>Source</th>
                <th>Description</th>
                <th>Expected</th>
                <th>Received</th>
                <th>Variance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => {
                const variance =
                  Number(record.received) - Number(record.expected);

                return (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.reference}</strong>
                      <small>{record.id}</small>
                    </td>

                    <td>{record.date}</td>
                    <td>{record.source}</td>

                    <td>
                      <strong>{record.description}</strong>
                      <small>{record.relatedParty}</small>
                    </td>

                    <td>{money(record.expected)}</td>
                    <td>{money(record.received)}</td>

                    <td
                      className={
                        variance === 0
                          ? "reconciliation-zero"
                          : variance > 0
                            ? "reconciliation-positive"
                            : "reconciliation-negative"
                      }
                    >
                      {money(variance)}
                    </td>

                    <td>
                      <span
                        className={`reconciliation-status ${record.status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {record.status}
                      </span>
                    </td>

                    <td>
                      <div className="reconciliation-actions">
                        <button
                          type="button"
                          onClick={() => handleUpdateReceived(record)}
                        >
                          Update
                        </button>

                        <button
                          type="button"
                          onClick={() => handleConfirmMatch(record)}
                          disabled={record.status !== "Matched"}
                        >
                          Confirm
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="9" className="reconciliation-empty">
                    No matching reconciliation records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="reconciliation-note">
          This is a frontend demonstration register. Amounts entered here are
          not independently verified against a bank or M-Pesa account. Actual
          statement imports, payment verification, evidence uploads and approval
          controls will be implemented during backend development.
        </p>
      </div>
    </div>
  );
}

export default Reconciliation;
