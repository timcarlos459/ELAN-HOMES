import { useEffect, useState } from "react";
import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";
import "./WeeklyExpenditure.css";

const DEPARTMENT_NAME = "Curator Relations";

const createExpense = () => ({
  id: `EXP-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  date: "",
  category: "",
  purpose: "",
  amount: "",
  receiptReference: "",
});

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

function WeeklyExpenditure() {
  const [, setRefreshKey] = useState(0);
  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [expenses, setExpenses] = useState([createExpense()]);
  const [reportNotes, setReportNotes] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToWeeklyReportUpdates(() => {
      setRefreshKey((current) => current + 1);
    });

    return unsubscribe;
  }, []);

  const allReports = readWeeklyReports([]);

  const reports = allReports
    .filter(
      (report) =>
        report.department === DEPARTMENT_NAME ||
        report.departmentName === DEPARTMENT_NAME,
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.submittedAt || 0) -
        new Date(a.createdAt || a.submittedAt || 0),
    );

  const totalExpenditure = expenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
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
    setExpenses((current) => [...current, createExpense()]);
  };

  const removeExpense = (id) => {
    setExpenses((current) =>
      current.length > 1
        ? current.filter((expense) => expense.id !== id)
        : current,
    );
  };

  const resetForm = () => {
    setWeekStart("");
    setWeekEnd("");
    setExpenses([createExpense()]);
    setReportNotes("");
  };

  const handleSaveReport = (event, status) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!weekStart || !weekEnd) {
      setError(
        "Select both the beginning and ending dates of the reporting week.",
      );
      return;
    }

    if (weekEnd < weekStart) {
      setError("The ending date cannot be earlier than the starting date.");
      return;
    }

    const validExpenses = expenses.filter(
      (expense) =>
        expense.date &&
        expense.category.trim() &&
        expense.purpose.trim() &&
        Number(expense.amount) > 0,
    );

    if (status === "Submitted" && validExpenses.length === 0) {
      setError(
        "Add at least one complete expense before submitting the report.",
      );
      return;
    }

    const incompleteExpense = expenses.some(
      (expense) =>
        expense.date ||
        expense.category ||
        expense.purpose ||
        expense.amount ||
        expense.receiptReference,
    );

    if (incompleteExpense && validExpenses.length !== expenses.length) {
      setError("Complete or remove any unfinished expense entries.");
      return;
    }

    const now = new Date().toISOString();

    const report = {
      id: `CUR-WEEK-${Date.now()}`,
      department: DEPARTMENT_NAME,
      departmentName: DEPARTMENT_NAME,
      weekStart,
      weekEnd,
      expenses: validExpenses.map((expense) => ({
        ...expense,
        amount: Number(expense.amount),
      })),
      totalAmount: validExpenses.reduce(
        (total, expense) => total + Number(expense.amount),
        0,
      ),
      notes: reportNotes.trim(),
      status,
      financeComments: "",
      financeDecision: "",
      createdAt: now,
      updatedAt: now,
      submittedAt: status === "Submitted" ? now : null,
      history: [
        {
          action:
            status === "Submitted"
              ? "Weekly expenditure report submitted to Finance"
              : "Weekly expenditure report saved as draft",
          date: now,
        },
      ],
    };

    const currentReports = readWeeklyReports([]);
    saveWeeklyReports([...currentReports, report]);

    resetForm();

    setSuccess(
      status === "Submitted"
        ? "Weekly expenditure report submitted to Finance & Accounts."
        : "Weekly expenditure report saved as a draft.",
    );

    setRefreshKey((current) => current + 1);
  };

  return (
    <div className="crw-workspace">
      <div className="crw-heading">
        <div>
          <h2>Weekly Expenditure</h2>
          <p>
            Record departmental expenditure and submit weekly financial reports
            to Finance &amp; Accounts.
          </p>
        </div>
      </div>

      <div className="crw-notice">
        <strong>Finance reporting and review</strong>
        <p>
          Curator Relations records its expenditure here. Submitted reports are
          shared with Finance &amp; Accounts for review. Finance decisions and
          comments can be viewed in the report history.
        </p>
      </div>

      <div className="crw-summary">
        <div className="crw-summary-card">
          <span>Total Reports</span>
          <strong>{reports.length}</strong>
        </div>

        <div className="crw-summary-card">
          <span>Submitted Reports</span>
          <strong>
            {reports.filter((report) => report.status === "Submitted").length}
          </strong>
        </div>

        <div className="crw-summary-card">
          <span>Draft Reports</span>
          <strong>
            {reports.filter((report) => report.status === "Draft").length}
          </strong>
        </div>

        <div className="crw-summary-card">
          <span>Recorded Expenditure</span>
          <strong>
            {formatCurrency(
              reports.reduce(
                (total, report) => total + Number(report.totalAmount || 0),
                0,
              ),
            )}
          </strong>
        </div>
      </div>

      <section className="crw-panel">
        <div className="crw-panel-heading">
          <div>
            <h3>Prepare Weekly Report</h3>
            <p>Enter the reporting period and its expenditure records.</p>
          </div>
        </div>

        {success && <div className="crw-success">{success}</div>}
        {error && <div className="crw-error">{error}</div>}

        <form onSubmit={(event) => handleSaveReport(event, "Submitted")}>
          <div className="crw-period-fields">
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
                min={weekStart || undefined}
                onChange={(event) => setWeekEnd(event.target.value)}
                required
              />
            </label>
          </div>

          <div className="crw-expenses-heading">
            <h3>Expenditure Records</h3>
            <button type="button" className="crw-add-btn" onClick={addExpense}>
              + Add Expense
            </button>
          </div>

          <div className="crw-expense-list">
            {expenses.map((expense, index) => (
              <div className="crw-expense-card" key={expense.id}>
                <div className="crw-expense-card-heading">
                  <h4>Expense {index + 1}</h4>

                  {expenses.length > 1 && (
                    <button
                      type="button"
                      className="crw-remove-btn"
                      onClick={() => removeExpense(expense.id)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="crw-expense-fields">
                  <label>
                    Expense Date
                    <input
                      type="date"
                      value={expense.date}
                      min={weekStart || undefined}
                      max={weekEnd || undefined}
                      onChange={(event) =>
                        updateExpense(expense.id, "date", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Category
                    <select
                      value={expense.category}
                      onChange={(event) =>
                        updateExpense(
                          expense.id,
                          "category",
                          event.target.value,
                        )
                      }
                    >
                      <option value="">Select category</option>
                      <option value="Transport">Transport</option>
                      <option value="Communication">Communication</option>
                      <option value="Meetings">Meetings</option>
                      <option value="Curator Engagement">
                        Curator Engagement
                      </option>
                      <option value="Training">Training</option>
                      <option value="Office Supplies">Office Supplies</option>
                      <option value="Professional Services">
                        Professional Services
                      </option>
                      <option value="Other">Other</option>
                    </select>
                  </label>

                  <label className="crw-full-width">
                    Purpose / Description
                    <input
                      type="text"
                      value={expense.purpose}
                      onChange={(event) =>
                        updateExpense(expense.id, "purpose", event.target.value)
                      }
                      placeholder="Describe what the expenditure was for"
                    />
                  </label>

                  <label>
                    Amount (KSh)
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={expense.amount}
                      onChange={(event) =>
                        updateExpense(expense.id, "amount", event.target.value)
                      }
                      placeholder="Enter amount"
                    />
                  </label>

                  <label>
                    Receipt Reference
                    <input
                      type="text"
                      value={expense.receiptReference}
                      onChange={(event) =>
                        updateExpense(
                          expense.id,
                          "receiptReference",
                          event.target.value,
                        )
                      }
                      placeholder="Receipt or voucher number"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="crw-total">
            <span>Weekly Expenditure Total</span>
            <strong>{formatCurrency(totalExpenditure)}</strong>
          </div>

          <label className="crw-notes-field">
            Additional Report Notes
            <textarea
              rows="4"
              value={reportNotes}
              onChange={(event) => setReportNotes(event.target.value)}
              placeholder="Add explanations or other relevant weekly financial information..."
            />
          </label>

          <div className="crw-form-actions">
            <button
              type="button"
              className="crw-secondary-btn"
              onClick={(event) => handleSaveReport(event, "Draft")}
            >
              Save Draft
            </button>

            <button type="submit" className="crw-primary-btn">
              Submit to Finance
            </button>
          </div>
        </form>
      </section>

      <section className="crw-panel">
        <div className="crw-panel-heading">
          <div>
            <h3>Previous Weekly Reports</h3>
            <p>Review your saved and submitted expenditure reports.</p>
          </div>
        </div>

        {reports.length === 0 ? (
          <div className="crw-empty">
            No weekly expenditure reports have been recorded yet.
          </div>
        ) : (
          <div className="crw-table-wrap">
            <table className="crw-table">
              <thead>
                <tr>
                  <th>Reporting Period</th>
                  <th>Total Expenditure</th>
                  <th>Expenses</th>
                  <th>Status</th>
                  <th>Finance Decision</th>
                  <th>Finance Comments</th>
                </tr>
              </thead>

              <tbody>
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      {report.weekStart || "—"} to {report.weekEnd || "—"}
                    </td>

                    <td>{formatCurrency(report.totalAmount)}</td>

                    <td>{report.expenses?.length || 0}</td>

                    <td>
                      <span
                        className={`crw-status ${String(
                          report.status || "Draft",
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {report.status || "Draft"}
                      </span>
                    </td>

                    <td>{report.financeDecision || "Awaiting review"}</td>

                    <td>{report.financeComments || "No comments yet"}</td>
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
