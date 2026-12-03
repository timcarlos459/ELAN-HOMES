import { useEffect, useMemo, useState } from "react";

import {
  readDepartmentBudgets,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";

import "./WeeklyExpenditure.css";

const DEPARTMENT = "Customer Service";

const EXPENSE_CATEGORIES = [
  "Customer Communication",
  "Transport",
  "Complaint Resolution",
  "Customer Assistance",
  "Follow-up Activities",
  "Office Supplies",
  "Staff Welfare",
  "Other",
];

const INITIAL_EXPENSE = {
  id: "initial-expense",
  purpose: "",
  category: "Customer Communication",
  date: "",
  amount: "",
  receiptName: "",
};

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getAllocatedBudget = (budget) =>
  Number(budget?.allocatedBudget ?? budget?.allocated ?? budget?.budget ?? 0);

const getSpentBudget = (budget) =>
  Number(budget?.totalSpent ?? budget?.spent ?? budget?.expenditure ?? 0);

function WeeklyExpenditure() {
  const [budgets, setBudgets] = useState(() => readDepartmentBudgets([]));

  const [reports, setReports] = useState(() => readWeeklyReports([]));

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [expenses, setExpenses] = useState([INITIAL_EXPENSE]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refreshBudgets = () => {
      setBudgets(readDepartmentBudgets([]));
    };

    const refreshReports = () => {
      setReports(readWeeklyReports([]));
    };

    const unsubscribeFinance = subscribeToFinanceUpdates(refreshBudgets);

    const unsubscribeReports = subscribeToWeeklyReportUpdates(refreshReports);

    return () => {
      unsubscribeFinance();
      unsubscribeReports();
    };
  }, []);

  const departmentBudget = useMemo(
    () =>
      budgets.find(
        (budget) =>
          String(budget.department || "").toLowerCase() ===
          DEPARTMENT.toLowerCase(),
      ) || null,
    [budgets],
  );

  const departmentReports = useMemo(
    () =>
      reports
        .filter(
          (report) =>
            String(report.department || "").toLowerCase() ===
            DEPARTMENT.toLowerCase(),
        )
        .sort(
          (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0),
        ),
    [reports],
  );

  const allocatedBudget = getAllocatedBudget(departmentBudget);
  const existingExpenditure = getSpentBudget(departmentBudget);

  const currentWeekTotal = expenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0,
  );

  const remainingBudget = Math.max(
    allocatedBudget - existingExpenditure - currentWeekTotal,
    0,
  );

  const addExpense = () => {
    setExpenses((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        purpose: "",
        category: "Customer Communication",
        date: "",
        amount: "",
        receiptName: "",
      },
    ]);
  };

  const updateExpense = (expenseId, field, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === expenseId ? { ...expense, [field]: value } : expense,
      ),
    );
  };

  const removeExpense = (expenseId) => {
    setExpenses((current) =>
      current.length > 1
        ? current.filter((expense) => expense.id !== expenseId)
        : current,
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (!departmentBudget) {
      setMessage(
        "No approved Customer Service budget was found in Finance records.",
      );
      return;
    }

    if (!weekStart || !weekEnd) {
      setMessage("Select the reporting period.");
      return;
    }

    if (new Date(weekStart) > new Date(weekEnd)) {
      setMessage("The week ending date cannot be before the start date.");
      return;
    }

    const invalidExpense = expenses.some(
      (expense) =>
        !expense.purpose.trim() ||
        !expense.date ||
        !Number.isFinite(Number(expense.amount)) ||
        Number(expense.amount) <= 0,
    );

    if (invalidExpense) {
      setMessage(
        "Complete every expense entry with a purpose, date and valid amount.",
      );
      return;
    }

    const datesOutsidePeriod = expenses.some(
      (expense) => expense.date < weekStart || expense.date > weekEnd,
    );

    if (datesOutsidePeriod) {
      setMessage(
        "Every expense date must fall within the selected reporting period.",
      );
      return;
    }

    const latestReports = readWeeklyReports([]);

    const alreadySubmitted = latestReports.some(
      (report) =>
        String(report.department || "").toLowerCase() ===
          DEPARTMENT.toLowerCase() &&
        report.weekStart === weekStart &&
        report.weekEnd === weekEnd,
    );

    if (alreadySubmitted) {
      setMessage(
        "A report for this Customer Service reporting period has already been submitted.",
      );
      return;
    }

    const totalSpent = expenses.reduce(
      (total, expense) => total + Number(expense.amount),
      0,
    );

    const newReport = {
      id: crypto.randomUUID(),
      department: DEPARTMENT,
      status: "Submitted",
      submittedBy: "Customer Service Department",
      weekStart,
      weekEnd,
      totalSpent,
      allocatedBudget,
      remainingBudget: Math.max(
        allocatedBudget - existingExpenditure - totalSpent,
        0,
      ),
      submittedAt: new Date().toISOString(),
      expenses: expenses.map((expense) => ({
        ...expense,
        amount: Number(expense.amount),
      })),
      reviewComment: "",
      reviewedAt: null,
      reviewedBy: "",
    };

    saveWeeklyReports([...latestReports, newReport]);

    setWeekStart("");
    setWeekEnd("");
    setExpenses([INITIAL_EXPENSE]);
    setMessage("Weekly expenditure report submitted to Finance.");
  };

  return (
    <section className="cswe-workspace">
      <div className="cswe-heading">
        <div>
          <span className="cswe-eyebrow">CUSTOMER SERVICE DEPARTMENT</span>
          <h2>Weekly Expenditure</h2>
          <p>
            Record departmental expenses and submit weekly expenditure reports
            to Finance & Accounts.
          </p>
        </div>
      </div>

      <div className="cswe-summary">
        <div className="cswe-summary-card">
          <span>Approved Allocation</span>
          <strong>{formatMoney(allocatedBudget)}</strong>
        </div>

        <div className="cswe-summary-card">
          <span>Recorded Expenditure</span>
          <strong>{formatMoney(existingExpenditure)}</strong>
        </div>

        <div className="cswe-summary-card">
          <span>Current Report Total</span>
          <strong>{formatMoney(currentWeekTotal)}</strong>
        </div>
      </div>

      {!departmentBudget && (
        <div className="cswe-notice">
          The Customer Service approved budget has not yet been added to Finance
          records. You can prepare entries, but cannot submit a report until the
          budget is available.
        </div>
      )}

      <form className="cswe-form" onSubmit={handleSubmit}>
        <div className="cswe-section-heading">
          <div>
            <span className="cswe-eyebrow">REPORT DETAILS</span>
            <h3>Reporting Period</h3>
          </div>
        </div>

        <div className="cswe-period-grid">
          <div className="cswe-field">
            <label htmlFor="cswe-week-start">Week Starting</label>
            <input
              id="cswe-week-start"
              type="date"
              value={weekStart}
              onChange={(event) => setWeekStart(event.target.value)}
              required
            />
          </div>

          <div className="cswe-field">
            <label htmlFor="cswe-week-end">Week Ending</label>
            <input
              id="cswe-week-end"
              type="date"
              value={weekEnd}
              min={weekStart || undefined}
              onChange={(event) => setWeekEnd(event.target.value)}
              required
            />
          </div>
        </div>

        <div className="cswe-section-heading">
          <div>
            <span className="cswe-eyebrow">EXPENSE RECORDS</span>
            <h3>Weekly Expense Entries</h3>
          </div>

          <button
            type="button"
            className="cswe-add-button"
            onClick={addExpense}
          >
            + Add Expense
          </button>
        </div>

        <div className="cswe-expense-list">
          {expenses.map((expense, index) => (
            <article className="cswe-expense-card" key={expense.id}>
              <div className="cswe-expense-heading">
                <h4>Expense {index + 1}</h4>

                {expenses.length > 1 && (
                  <button
                    type="button"
                    className="cswe-remove-button"
                    onClick={() => removeExpense(expense.id)}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="cswe-expense-grid">
                <div className="cswe-field">
                  <label>Purpose / Description</label>
                  <input
                    type="text"
                    value={expense.purpose}
                    onChange={(event) =>
                      updateExpense(expense.id, "purpose", event.target.value)
                    }
                    placeholder="Describe the expense"
                    required
                  />
                </div>

                <div className="cswe-field">
                  <label>Expense Category</label>
                  <select
                    value={expense.category}
                    onChange={(event) =>
                      updateExpense(expense.id, "category", event.target.value)
                    }
                  >
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cswe-field">
                  <label>Expense Date</label>
                  <input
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

                <div className="cswe-field">
                  <label>Amount (KSh)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={expense.amount}
                    onChange={(event) =>
                      updateExpense(expense.id, "amount", event.target.value)
                    }
                    placeholder="Enter amount"
                    required
                  />
                </div>

                <div className="cswe-field cswe-receipt-field">
                  <label>Receipt / Reference</label>
                  <input
                    type="text"
                    value={expense.receiptName}
                    onChange={(event) =>
                      updateExpense(
                        expense.id,
                        "receiptName",
                        event.target.value,
                      )
                    }
                    placeholder="Enter receipt or reference number"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="cswe-total-panel">
          <div>
            <span>Weekly Expenditure Total</span>
            <strong>{formatMoney(currentWeekTotal)}</strong>
          </div>

          <div>
            <span>Estimated Remaining Balance</span>
            <strong>{formatMoney(remainingBudget)}</strong>
          </div>
        </div>

        {message && (
          <p className="cswe-message" role="status">
            {message}
          </p>
        )}

        <button
          type="submit"
          className="cswe-submit-button"
          disabled={!departmentBudget}
        >
          Submit Weekly Report to Finance
        </button>
      </form>

      <div className="cswe-history-section">
        <div className="cswe-section-heading">
          <div>
            <span className="cswe-eyebrow">FINANCE REVIEW</span>
            <h3>Submitted Reports</h3>
          </div>

          <span className="cswe-report-count">
            {departmentReports.length} Reports
          </span>
        </div>

        {departmentReports.length === 0 ? (
          <div className="cswe-empty">
            <h4>No Reports Submitted</h4>
            <p>Your submitted weekly expenditure reports will appear here.</p>
          </div>
        ) : (
          <div className="cswe-report-list">
            {departmentReports.map((report) => (
              <article className="cswe-report-card" key={report.id}>
                <div className="cswe-report-top">
                  <div>
                    <span>Reporting Period</span>
                    <h4>
                      {report.weekStart} — {report.weekEnd}
                    </h4>
                  </div>

                  <strong className="cswe-report-status">
                    {report.status || "Submitted"}
                  </strong>
                </div>

                <div className="cswe-report-amount">
                  <span>Total Expenditure</span>
                  <strong>{formatMoney(report.totalSpent)}</strong>
                </div>

                <div className="cswe-report-meta">
                  <span>
                    Submitted:{" "}
                    {report.submittedAt
                      ? new Date(report.submittedAt).toLocaleDateString("en-KE")
                      : "Date unavailable"}
                  </span>

                  <span>
                    Expenses:{" "}
                    {Array.isArray(report.expenses)
                      ? report.expenses.length
                      : 0}
                  </span>
                </div>

                {report.reviewComment && (
                  <div className="cswe-review-comment">
                    <strong>Finance Review Comment</strong>
                    <p>{report.reviewComment}</p>
                    {report.reviewedBy && (
                      <small>Reviewed by: {report.reviewedBy}</small>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default WeeklyExpenditure;
