import { useEffect, useState } from "react";
import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";
import "./WeeklyExpenditure.css";

const DEPARTMENT = "Legal & Compliance";

const today = () => new Date().toISOString().slice(0, 10);

const INITIAL_DATE = today();

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function WeeklyExpenditure() {
  const [initialReports] = useState(() => readWeeklyReports() || []);
  const [reports, setReports] = useState(initialReports);

  const [weekStart, setWeekStart] = useState(INITIAL_DATE);
  const [weekEnd, setWeekEnd] = useState(INITIAL_DATE);
  const [preparedBy, setPreparedBy] = useState("");
  const [notes, setNotes] = useState("");

  const [expenses, setExpenses] = useState([
    {
      id: "initial-expense",
      description: "",
      category: "Legal Services",
      amount: "",
    },
  ]);

  const [message, setMessage] = useState("");

  // Subscribe to shared Finance weekly report updates.
  useEffect(() => {
    const unsubscribe = subscribeToWeeklyReportUpdates(() => {
      setReports(readWeeklyReports() || []);
    });

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  const departmentReports = reports
    .filter(
      (report) =>
        String(report.department || report.departmentName || "")
          .trim()
          .toLowerCase() === DEPARTMENT.toLowerCase(),
    )
    .sort((a, b) => new Date(b.weekStart || 0) - new Date(a.weekStart || 0));

  const totalSubmitted = departmentReports.reduce(
    (sum, report) => sum + Number(report.totalAmount || 0),
    0,
  );

  const pendingReports = departmentReports.filter(
    (report) => report.status === "Pending",
  ).length;

  const approvedReports = departmentReports.filter(
    (report) => report.status === "Approved",
  ).length;

  const expenseTotal = expenses.reduce(
    (sum, expense) => sum + (Number(expense.amount) || 0),
    0,
  );

  const updateExpense = (id, field, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === id ? { ...expense, [field]: value } : expense,
      ),
    );
  };

  const addExpense = () => {
    setExpenses((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        description: "",
        category: "Other",
        amount: "",
      },
    ]);
  };

  const removeExpense = (id) => {
    setExpenses((current) =>
      current.length > 1
        ? current.filter((expense) => expense.id !== id)
        : current,
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (!preparedBy.trim()) {
      setMessage("Enter the name of the officer preparing this report.");
      return;
    }

    if (weekEnd < weekStart) {
      setMessage("The week ending date cannot be before the start date.");
      return;
    }

    const validExpenses = expenses
      .filter(
        (expense) => expense.description.trim() && Number(expense.amount) > 0,
      )
      .map((expense) => ({
        description: expense.description.trim(),
        category: expense.category,
        amount: Number(expense.amount),
      }));

    if (validExpenses.length === 0) {
      setMessage("Add at least one expense with a description and amount.");
      return;
    }

    const allReports = readWeeklyReports() || [];
    const now = new Date().toISOString();

    const totalAmount = validExpenses.reduce(
      (sum, expense) => sum + expense.amount,
      0,
    );

    const newReport = {
      id: `WEEK-${Date.now()}`,
      department: DEPARTMENT,
      departmentName: DEPARTMENT,
      weekStart,
      weekEnd,
      expenses: validExpenses,
      totalAmount,
      preparedBy: preparedBy.trim(),
      notes: notes.trim(),
      status: "Pending",
      financeComments: "",
      financeDecision: "",
      createdAt: now,
      updatedAt: now,
      submittedAt: now,
      history: [
        {
          action: "Weekly expenditure report submitted to Finance",
          department: DEPARTMENT,
          date: now,
        },
      ],
    };

    const updatedReports = [...allReports, newReport];

    saveWeeklyReports(updatedReports);
    setReports(updatedReports);

    // Reset the form after submission.
    setWeekStart(today());
    setWeekEnd(today());
    setPreparedBy("");
    setNotes("");

    setExpenses([
      {
        id: crypto.randomUUID(),
        description: "",
        category: "Legal Services",
        amount: "",
      },
    ]);

    setMessage("Weekly expenditure report submitted to Finance successfully.");
  };

  return (
    <div className="lwe-page">
      <div className="lwe-header">
        <div>
          <span className="lwe-eyebrow">LEGAL & COMPLIANCE</span>

          <h1>Weekly Expenditure</h1>

          <p>
            Record departmental expenses and submit weekly expenditure reports
            to Finance & Accounts.
          </p>
        </div>

        <span className="lwe-header-tag">Finance-linked workspace</span>
      </div>

      <div className="lwe-notice">
        <strong>Reporting responsibility:</strong> Enter accurate departmental
        expenditure records. Finance & Accounts reviews submitted reports.
        Submitting a report does not mean that the expenses have been approved
        or paid.
      </div>

      <div className="lwe-stats">
        <article className="lwe-stat">
          <span>Reports Submitted</span>
          <strong>{departmentReports.length}</strong>
        </article>

        <article className="lwe-stat">
          <span>Total Reported Expenditure</span>
          <strong>{formatCurrency(totalSubmitted)}</strong>
        </article>

        <article className="lwe-stat">
          <span>Pending Review</span>
          <strong>{pendingReports}</strong>
        </article>

        <article className="lwe-stat">
          <span>Approved Reports</span>
          <strong>{approvedReports}</strong>
        </article>
      </div>

      <section className="lwe-panel">
        <div className="lwe-panel-heading">
          <div>
            <h2>Prepare Weekly Report</h2>
            <p>Record each expense for the reporting period.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="lwe-form-grid">
            <label>
              Week Starting
              <input
                type="date"
                value={weekStart}
                onChange={(event) => setWeekStart(event.target.value)}
                required
              />
            </label>

            <label>
              Week Ending
              <input
                type="date"
                value={weekEnd}
                min={weekStart}
                onChange={(event) => setWeekEnd(event.target.value)}
                required
              />
            </label>

            <label className="lwe-full">
              Prepared By
              <input
                type="text"
                value={preparedBy}
                onChange={(event) => setPreparedBy(event.target.value)}
                placeholder="Name of responsible officer"
                required
              />
            </label>
          </div>

          <div className="lwe-expenses-heading">
            <div>
              <h3>Expense Details</h3>
              <p>Add each expense separately.</p>
            </div>

            <button
              type="button"
              className="lwe-add-button"
              onClick={addExpense}
            >
              + Add Expense
            </button>
          </div>

          <div className="lwe-expense-list">
            {expenses.map((expense, index) => (
              <div className="lwe-expense-row" key={expense.id}>
                <span className="lwe-expense-number">{index + 1}</span>

                <label>
                  Description
                  <input
                    type="text"
                    value={expense.description}
                    onChange={(event) =>
                      updateExpense(
                        expense.id,
                        "description",
                        event.target.value,
                      )
                    }
                    placeholder="Describe the expense"
                  />
                </label>

                <label>
                  Category
                  <select
                    value={expense.category}
                    onChange={(event) =>
                      updateExpense(expense.id, "category", event.target.value)
                    }
                  >
                    <option>Legal Services</option>
                    <option>Regulatory Fees</option>
                    <option>Licences & Permits</option>
                    <option>Documentation</option>
                    <option>Transport</option>
                    <option>Training</option>
                    <option>Office Supplies</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Amount (KSh)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={expense.amount}
                    onChange={(event) =>
                      updateExpense(expense.id, "amount", event.target.value)
                    }
                    placeholder="0"
                  />
                </label>

                <button
                  type="button"
                  className="lwe-remove-button"
                  onClick={() => removeExpense(expense.id)}
                  aria-label={`Remove expense ${index + 1}`}
                  disabled={expenses.length === 1}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="lwe-total">
            <span>Weekly Total</span>
            <strong>{formatCurrency(expenseTotal)}</strong>
          </div>

          <label className="lwe-notes-field">
            Additional Notes
            <textarea
              rows="3"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add explanations or supporting details..."
            />
          </label>

          {message && (
            <p className="lwe-message" role="status">
              {message}
            </p>
          )}

          <button type="submit" className="lwe-submit-button">
            Submit Weekly Report to Finance
          </button>
        </form>
      </section>

      <section className="lwe-panel">
        <div className="lwe-panel-heading">
          <div>
            <h2>Expenditure Report History</h2>
            <p>Previously submitted Legal & Compliance reports.</p>
          </div>

          <span className="lwe-count">{departmentReports.length} reports</span>
        </div>

        {departmentReports.length === 0 ? (
          <div className="lwe-empty">
            <span>▤</span>
            <h3>No reports submitted</h3>
            <p>Your submitted weekly reports will appear here.</p>
          </div>
        ) : (
          <div className="lwe-table-wrap">
            <table className="lwe-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Reporting Period</th>
                  <th>Expenses</th>
                  <th>Total</th>
                  <th>Prepared By</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {departmentReports.map((report) => (
                  <tr key={report.id}>
                    <td>{report.id}</td>

                    <td>
                      {report.weekStart} – {report.weekEnd}
                    </td>

                    <td>{report.expenses?.length || 0}</td>

                    <td>{formatCurrency(report.totalAmount)}</td>

                    <td>{report.preparedBy || "—"}</td>

                    <td>
                      <span
                        className={`lwe-status ${String(
                          report.status || "Pending",
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {report.status || "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default WeeklyExpenditure;
