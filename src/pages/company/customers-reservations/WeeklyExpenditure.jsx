import { useEffect, useState } from "react";
import "./WeeklyExpenditure.css";

import {
  readDepartmentBudgets,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";

const DEPARTMENT = "Customers & Reservations";

const EXPENSE_CATEGORIES = [
  "Customer Communication",
  "Transport & Travel",
  "Viewing Coordination",
  "Reservation Support",
  "Office Supplies",
  "Staff Welfare",
  "Marketing & Promotion",
  "Other",
];

const createExpense = () => ({
  id: crypto.randomUUID(),
  purpose: "",
  category: "Customer Communication",
  date: new Date().toISOString().slice(0, 10),
  amount: "",
  receiptName: "",
});

const createInitialExpense = () => ({
  id: "initial-expense",
  purpose: "",
  category: "Customer Communication",
  date: "",
  amount: "",
  receiptName: "",
});

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function StatCard({ label, value, description }) {
  return (
    <div className="we-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}

function WeeklyExpenditure() {
  const [reports, setReports] = useState(() =>
    readWeeklyReports().filter((report) => report.department === DEPARTMENT),
  );

  const [budgets, setBudgets] = useState(() =>
    readDepartmentBudgets().filter(
      (budget) =>
        budget.department === DEPARTMENT && budget.status === "Approved",
    ),
  );

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");

  const [expenses, setExpenses] = useState([createInitialExpense()]);

  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const refreshData = () => {
      setReports(
        readWeeklyReports().filter(
          (report) => report.department === DEPARTMENT,
        ),
      );

      setBudgets(
        readDepartmentBudgets().filter(
          (budget) =>
            budget.department === DEPARTMENT && budget.status === "Approved",
        ),
      );
    };

    const unsubscribeReports = subscribeToWeeklyReportUpdates(refreshData);

    const unsubscribeBudgets = subscribeToFinanceUpdates(refreshData);

    return () => {
      unsubscribeReports();
      unsubscribeBudgets();
    };
  }, []);

  const allocatedBudget = budgets.reduce(
    (total, budget) => total + (Number(budget.amount) || 0),
    0,
  );

  const totalSpent = expenses.reduce(
    (total, expense) => total + (Number(expense.amount) || 0),
    0,
  );

  const remainingBudget = allocatedBudget - totalSpent;

  const updateExpense = (expenseId, field, value) => {
    setExpenses((currentExpenses) =>
      currentExpenses.map((expense) =>
        expense.id === expenseId ? { ...expense, [field]: value } : expense,
      ),
    );
  };

  const addExpense = () => {
    setExpenses((currentExpenses) => [...currentExpenses, createExpense()]);
  };

  const removeExpense = (expenseId) => {
    setExpenses((currentExpenses) =>
      currentExpenses.length === 1
        ? currentExpenses
        : currentExpenses.filter((expense) => expense.id !== expenseId),
    );
  };

  const handleSubmitReport = (event) => {
    event.preventDefault();
    setFeedback("");

    if (!weekStart || !weekEnd) {
      setFeedback("Select the beginning and end of the reporting week.");
      return;
    }

    if (weekEnd < weekStart) {
      setFeedback("The week ending date cannot be before the starting date.");
      return;
    }

    const incompleteExpense = expenses.some(
      (expense) =>
        !expense.purpose.trim() ||
        !expense.category ||
        !expense.date ||
        !Number.isFinite(Number(expense.amount)) ||
        Number(expense.amount) <= 0,
    );

    if (incompleteExpense) {
      setFeedback(
        "Complete the purpose, category, date and valid amount for every expense.",
      );
      return;
    }

    const outsideWeek = expenses.some(
      (expense) => expense.date < weekStart || expense.date > weekEnd,
    );

    if (outsideWeek) {
      setFeedback(
        "Every expense date must fall within the selected reporting week.",
      );
      return;
    }

    const savedReports = readWeeklyReports();

    const duplicateReport = savedReports.some(
      (report) =>
        report.department === DEPARTMENT &&
        report.weekStart === weekStart &&
        report.weekEnd === weekEnd,
    );

    if (duplicateReport) {
      setFeedback(
        "A report for this department and reporting period has already been submitted.",
      );
      return;
    }

    const submittedAt = new Date().toISOString();

    const cleanExpenses = expenses.map((expense) => ({
      ...expense,
      purpose: expense.purpose.trim(),
      amount: Number(expense.amount),
      receiptName: expense.receiptName.trim(),
    }));

    const reportTotal = cleanExpenses.reduce(
      (total, expense) => total + expense.amount,
      0,
    );

    const newReport = {
      id: `WER-${crypto.randomUUID()}`,
      department: DEPARTMENT,
      status: "Submitted",
      submittedBy: DEPARTMENT,
      weekStart,
      weekEnd,
      totalSpent: reportTotal,
      allocatedBudget,
      remainingBudget: allocatedBudget - reportTotal,
      submittedAt,
      expenses: cleanExpenses,
      reviewComment: "",
      reviewedAt: "",
      reviewedBy: "",
    };

    saveWeeklyReports([...savedReports, newReport]);

    setWeekStart("");
    setWeekEnd("");
    setExpenses([createExpense()]);
    setFeedback("Weekly expenditure report submitted to Finance successfully.");
  };

  const pendingReports = reports.filter(
    (report) =>
      !["Approved", "Reviewed", "Completed", "Rejected"].includes(
        report.status,
      ),
  );

  return (
    <section className="we-section">
      <div className="we-heading">
        <div>
          <span className="we-eyebrow">FINANCIAL MANAGEMENT</span>

          <h2>Weekly Expenditure</h2>

          <p>
            Record departmental expenses, prepare weekly expenditure reports and
            submit them to Finance & Accounts for review.
          </p>
        </div>
      </div>

      <div className="we-stat-grid">
        <StatCard
          label="Approved Budget"
          value={formatMoney(allocatedBudget)}
          description="Current approved allocation"
        />

        <StatCard
          label="This Report's Expenses"
          value={formatMoney(totalSpent)}
          description="Expenses currently entered"
        />

        <StatCard
          label="Estimated Balance"
          value={formatMoney(remainingBudget)}
          description="Budget less current entries"
        />

        <StatCard
          label="Pending Reports"
          value={pendingReports.length}
          description="Awaiting Finance review"
        />
      </div>

      <form className="we-panel" onSubmit={handleSubmitReport}>
        <div className="we-panel-heading">
          <div>
            <h3>Prepare Weekly Expenditure Report</h3>
            <p>
              Enter the reporting period and list the expenses incurred by your
              department.
            </p>
          </div>
        </div>

        <div className="we-period-grid">
          <div className="we-form-group">
            <label htmlFor="we-week-start">Week Starting *</label>

            <input
              id="we-week-start"
              type="date"
              value={weekStart}
              onChange={(event) => setWeekStart(event.target.value)}
              required
            />
          </div>

          <div className="we-form-group">
            <label htmlFor="we-week-end">Week Ending *</label>

            <input
              id="we-week-end"
              type="date"
              value={weekEnd}
              min={weekStart || undefined}
              onChange={(event) => setWeekEnd(event.target.value)}
              required
            />
          </div>
        </div>

        <div className="we-expenses-heading">
          <div>
            <h3>Expense Entries</h3>
            <p>Add each expense separately.</p>
          </div>

          <button type="button" className="we-add-button" onClick={addExpense}>
            + Add Expense
          </button>
        </div>

        <div className="we-expense-list">
          {expenses.map((expense, index) => (
            <article className="we-expense-card" key={expense.id}>
              <div className="we-expense-header">
                <h4>Expense {index + 1}</h4>

                <button
                  type="button"
                  className="we-remove-button"
                  onClick={() => removeExpense(expense.id)}
                  disabled={expenses.length === 1}
                >
                  Remove
                </button>
              </div>

              <div className="we-expense-grid">
                <div className="we-form-group we-full-width">
                  <label htmlFor={`we-purpose-${expense.id}`}>
                    Expense Purpose *
                  </label>

                  <input
                    id={`we-purpose-${expense.id}`}
                    type="text"
                    value={expense.purpose}
                    onChange={(event) =>
                      updateExpense(expense.id, "purpose", event.target.value)
                    }
                    placeholder="Describe what the money was spent on"
                    required
                  />
                </div>

                <div className="we-form-group">
                  <label htmlFor={`we-category-${expense.id}`}>
                    Expense Category *
                  </label>

                  <select
                    id={`we-category-${expense.id}`}
                    value={expense.category}
                    onChange={(event) =>
                      updateExpense(expense.id, "category", event.target.value)
                    }
                    required
                  >
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="we-form-group">
                  <label htmlFor={`we-date-${expense.id}`}>
                    Expense Date *
                  </label>

                  <input
                    id={`we-date-${expense.id}`}
                    type="date"
                    value={expense.date}
                    min={weekStart || undefined}
                    max={weekEnd || undefined}
                    onChange={(event) =>
                      updateExpense(expense.id, "date", event.target.value)
                    }
                    required
                  />
                </div>

                <div className="we-form-group">
                  <label htmlFor={`we-amount-${expense.id}`}>
                    Amount (KSh) *
                  </label>

                  <input
                    id={`we-amount-${expense.id}`}
                    type="number"
                    min="1"
                    step="1"
                    value={expense.amount}
                    onChange={(event) =>
                      updateExpense(expense.id, "amount", event.target.value)
                    }
                    placeholder="Enter amount"
                    required
                  />
                </div>

                <div className="we-form-group">
                  <label htmlFor={`we-receipt-${expense.id}`}>
                    Receipt Reference
                  </label>

                  <input
                    id={`we-receipt-${expense.id}`}
                    type="text"
                    value={expense.receiptName}
                    onChange={(event) =>
                      updateExpense(
                        expense.id,
                        "receiptName",
                        event.target.value,
                      )
                    }
                    placeholder="Receipt number or file name"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="we-total-summary">
          <div>
            <span>Total Weekly Expenditure</span>
            <strong>{formatMoney(totalSpent)}</strong>
          </div>

          <div>
            <span>Approved Budget</span>
            <strong>{formatMoney(allocatedBudget)}</strong>
          </div>

          <div>
            <span>Estimated Remaining Balance</span>
            <strong>{formatMoney(remainingBudget)}</strong>
          </div>
        </div>

        {allocatedBudget === 0 && (
          <p className="we-warning">
            No approved budget allocation is currently available for this
            department. Finance must create an allocation before the report can
            be compared against a budget.
          </p>
        )}

        <button type="submit" className="we-submit-button">
          Submit Weekly Report to Finance
        </button>

        {feedback && (
          <p className="we-feedback" role="status">
            {feedback}
          </p>
        )}
      </form>

      <div className="we-panel">
        <div className="we-panel-heading">
          <div>
            <h3>Submitted Weekly Reports</h3>
            <p>
              Review your department's submitted expenditure reports and Finance
              feedback.
            </p>
          </div>
        </div>

        {reports.length === 0 ? (
          <div className="we-empty">
            <h4>No Weekly Reports Yet</h4>
            <p>
              Reports submitted by Customers & Reservations will appear here.
            </p>
          </div>
        ) : (
          <div className="we-report-list">
            {reports
              .slice()
              .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
              .map((report) => (
                <article className="we-report-card" key={report.id}>
                  <div className="we-report-header">
                    <div>
                      <span className="we-reference">{report.id}</span>

                      <h4>
                        {formatDate(report.weekStart)} –{" "}
                        {formatDate(report.weekEnd)}
                      </h4>
                    </div>

                    <span className="we-status">{report.status}</span>
                  </div>

                  <div className="we-report-values">
                    <div>
                      <span>Total Spent</span>
                      <strong>{formatMoney(report.totalSpent)}</strong>
                    </div>

                    <div>
                      <span>Allocated Budget</span>
                      <strong>{formatMoney(report.allocatedBudget)}</strong>
                    </div>

                    <div>
                      <span>Remaining Balance</span>
                      <strong>{formatMoney(report.remainingBudget)}</strong>
                    </div>

                    <div>
                      <span>Expenses Recorded</span>
                      <strong>
                        {Array.isArray(report.expenses)
                          ? report.expenses.length
                          : 0}
                      </strong>
                    </div>
                  </div>

                  {Array.isArray(report.expenses) &&
                    report.expenses.length > 0 && (
                      <div className="we-report-expenses">
                        <strong>Expense Breakdown</strong>

                        {report.expenses.map((expense) => (
                          <div
                            className="we-report-expense-row"
                            key={expense.id}
                          >
                            <div>
                              <strong>{expense.purpose}</strong>

                              <span>
                                {expense.category} · {formatDate(expense.date)}
                              </span>

                              {expense.receiptName && (
                                <small>Receipt: {expense.receiptName}</small>
                              )}
                            </div>

                            <strong>{formatMoney(expense.amount)}</strong>
                          </div>
                        ))}
                      </div>
                    )}

                  <div className="we-submission-date">
                    Submitted: {formatDate(report.submittedAt)}
                  </div>

                  {report.reviewComment && (
                    <div className="we-review-comment">
                      <strong>Finance Feedback</strong>
                      <p>{report.reviewComment}</p>

                      {report.reviewedBy && (
                        <small>Reviewed by: {report.reviewedBy}</small>
                      )}

                      {report.reviewedAt && (
                        <small>
                          Review date: {formatDate(report.reviewedAt)}
                        </small>
                      )}
                    </div>
                  )}
                </article>
              ))}
          </div>
        )}
      </div>

      <div className="we-notice">
        Reports are saved to the shared Finance weekly expenditure records.
        Receipt references are recorded as text only; actual receipt uploads and
        backend access controls will be implemented during the backend stage.
      </div>
    </section>
  );
}

export default WeeklyExpenditure;
