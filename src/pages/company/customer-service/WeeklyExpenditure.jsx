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

const createExpense = () => ({
  id:
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `expense-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  purpose: "",
  category: "Customer Communication",
  date: "",
  amount: "",
  receiptName: "",
});

const safeReadBudgets = () => {
  try {
    const result = readDepartmentBudgets([]);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to read department budgets:", error);
    return [];
  }
};

const safeReadReports = () => {
  try {
    const result = readWeeklyReports([]);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to read weekly reports:", error);
    return [];
  }
};

const createId = (prefix) =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getAllocatedBudget = (budget) =>
  Number(budget?.allocatedBudget ?? budget?.allocated ?? budget?.budget ?? 0);

const getSpentBudget = (budget) =>
  Number(budget?.totalSpent ?? budget?.spent ?? budget?.expenditure ?? 0);

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Date unavailable"
    : parsed.toLocaleDateString("en-KE");
};

function WeeklyExpenditure() {
  const [budgets, setBudgets] = useState(safeReadBudgets);
  const [reports, setReports] = useState(safeReadReports);

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [expenses, setExpenses] = useState([createExpense()]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  useEffect(() => {
    const refreshBudgets = () => {
      setBudgets(safeReadBudgets());
    };

    const refreshReports = () => {
      setReports(safeReadReports());
    };

    let unsubscribeFinance;
    let unsubscribeReports;

    try {
      unsubscribeFinance = subscribeToFinanceUpdates(refreshBudgets);
    } catch (error) {
      console.error("Finance subscription failed:", error);
    }

    try {
      unsubscribeReports = subscribeToWeeklyReportUpdates(refreshReports);
    } catch (error) {
      console.error("Weekly report subscription failed:", error);
    }

    return () => {
      if (typeof unsubscribeFinance === "function") {
        unsubscribeFinance();
      }

      if (typeof unsubscribeReports === "function") {
        unsubscribeReports();
      }
    };
  }, []);

  const departmentBudget = useMemo(
    () =>
      budgets.find(
        (budget) =>
          String(budget?.department || "").toLowerCase() ===
          DEPARTMENT.toLowerCase(),
      ) || null,
    [budgets],
  );

  const departmentReports = useMemo(
    () =>
      reports
        .filter(
          (report) =>
            String(report?.department || "").toLowerCase() ===
            DEPARTMENT.toLowerCase(),
        )
        .sort(
          (a, b) =>
            new Date(b.submittedAt || 0).getTime() -
            new Date(a.submittedAt || 0).getTime(),
        ),
    [reports],
  );

  const allocatedBudget = getAllocatedBudget(departmentBudget);
  const existingExpenditure = getSpentBudget(departmentBudget);

  const currentWeekTotal = expenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0,
  );

  const availableBeforeReport = Math.max(
    allocatedBudget - existingExpenditure,
    0,
  );

  const remainingBudget = Math.max(availableBeforeReport - currentWeekTotal, 0);

  const exceedsBudget = currentWeekTotal > availableBeforeReport;

  const setFeedback = (text, type = "info") => {
    setMessage(text);
    setMessageType(type);
  };

  const addExpense = () => {
    setExpenses((current) => [...current, createExpense()]);
    setMessage("");
  };

  const updateExpense = (expenseId, field, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === expenseId ? { ...expense, [field]: value } : expense,
      ),
    );

    setMessage("");
  };

  const removeExpense = (expenseId) => {
    setExpenses((current) =>
      current.length > 1
        ? current.filter((expense) => expense.id !== expenseId)
        : current,
    );

    setMessage("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    if (!departmentBudget) {
      setFeedback(
        "No approved Customer Service budget was found in Finance records.",
        "error",
      );
      return;
    }

    if (
      !Number.isFinite(allocatedBudget) ||
      allocatedBudget < 0 ||
      !Number.isFinite(existingExpenditure) ||
      existingExpenditure < 0
    ) {
      setFeedback(
        "The department budget contains invalid financial values. Contact Finance.",
        "error",
      );
      return;
    }

    if (!weekStart || !weekEnd) {
      setFeedback("Select the reporting period.", "error");
      return;
    }

    if (weekStart > weekEnd) {
      setFeedback(
        "The week ending date cannot be before the start date.",
        "error",
      );
      return;
    }

    const invalidExpense = expenses.some((expense) => {
      const amount = Number(expense.amount);

      return (
        !expense.purpose.trim() ||
        !expense.date ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !EXPENSE_CATEGORIES.includes(expense.category)
      );
    });

    if (invalidExpense) {
      setFeedback(
        "Complete every expense entry with a purpose, category, date and valid amount.",
        "error",
      );
      return;
    }

    const datesOutsidePeriod = expenses.some(
      (expense) => expense.date < weekStart || expense.date > weekEnd,
    );

    if (datesOutsidePeriod) {
      setFeedback(
        "Every expense date must fall within the selected reporting period.",
        "error",
      );
      return;
    }

    const latestReports = safeReadReports();

    const alreadySubmitted = latestReports.some(
      (report) =>
        String(report?.department || "").toLowerCase() ===
          DEPARTMENT.toLowerCase() &&
        report.weekStart === weekStart &&
        report.weekEnd === weekEnd,
    );

    if (alreadySubmitted) {
      setFeedback(
        "A report for this Customer Service reporting period has already been submitted.",
        "error",
      );
      return;
    }

    const totalSpent = expenses.reduce(
      (total, expense) => total + Number(expense.amount),
      0,
    );

    const newReport = {
      id: createId("weekly-report"),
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

    try {
      saveWeeklyReports([...latestReports, newReport]);

      setReports(safeReadReports());
      setWeekStart("");
      setWeekEnd("");
      setExpenses([createExpense()]);

      setFeedback(
        totalSpent > availableBeforeReport
          ? "Report submitted. Please note that the reported expenditure exceeds the available departmental budget and requires Finance review."
          : "Weekly expenditure report submitted to Finance.",
        totalSpent > availableBeforeReport ? "warning" : "success",
      );
    } catch (error) {
      console.error("Unable to submit weekly report:", error);

      setFeedback("The report could not be saved. Please try again.", "error");
    }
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
        <div className="cswe-notice" role="status">
          The Customer Service approved budget has not yet been added to Finance
          records. You can prepare entries, but cannot submit a report until the
          budget is available.
        </div>
      )}

      {departmentBudget && exceedsBudget && (
        <div className="cswe-notice" role="status">
          The current report exceeds the remaining departmental allocation. You
          can still submit the actual expenditure for Finance review.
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
                    aria-label={`Remove expense ${index + 1}`}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="cswe-expense-grid">
                <div className="cswe-field">
                  <label htmlFor={`cswe-purpose-${expense.id}`}>
                    Purpose / Description
                  </label>

                  <input
                    id={`cswe-purpose-${expense.id}`}
                    type="text"
                    value={expense.purpose}
                    onChange={(event) =>
                      updateExpense(expense.id, "purpose", event.target.value)
                    }
                    placeholder="Describe the expense"
                    maxLength={200}
                    required
                  />
                </div>

                <div className="cswe-field">
                  <label htmlFor={`cswe-category-${expense.id}`}>
                    Expense Category
                  </label>

                  <select
                    id={`cswe-category-${expense.id}`}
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
                  <label htmlFor={`cswe-date-${expense.id}`}>
                    Expense Date
                  </label>

                  <input
                    id={`cswe-date-${expense.id}`}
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
                  <label htmlFor={`cswe-amount-${expense.id}`}>
                    Amount (KSh)
                  </label>

                  <input
                    id={`cswe-amount-${expense.id}`}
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
                  <label htmlFor={`cswe-receipt-${expense.id}`}>
                    Receipt / Reference
                  </label>

                  <input
                    id={`cswe-receipt-${expense.id}`}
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
                    maxLength={100}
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
          <p
            className={`cswe-message cswe-message-${messageType}`}
            role="status"
            aria-live="polite"
          >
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
                  <span>Submitted: {formatDate(report.submittedAt)}</span>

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

                    {report.reviewedAt && (
                      <small>Reviewed: {formatDate(report.reviewedAt)}</small>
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
