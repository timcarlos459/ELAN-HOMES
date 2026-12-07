import { useEffect, useState } from "react";
import "./WeeklyExpenditure.css";

import {
  readDepartmentBudgets,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

import {
  readWeeklyReportsStrict,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";

const DEPARTMENT_NAME = "Marketing";

const EXPENSE_CATEGORIES = [
  "Advertising",
  "Social Media Promotion",
  "Content Creation",
  "Photography & Videography",
  "Website & SEO",
  "Marketing Events",
  "Printing & Branding",
  "Transport",
  "Communication",
  "Office Supplies",
  "Other",
];

const emptyExpense = {
  id: "",
  purpose: "",
  category: "Advertising",
  date: "",
  amount: "",
  receiptName: "",
};

const createId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `marketing-expense-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
};

const createExpense = () => ({
  ...emptyExpense,
  id: createId(),
  date: new Date().toISOString().slice(0, 10),
});

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const getBudgetAllocation = (budget) =>
  Number(budget?.allocatedBudget ?? budget?.allocation ?? budget?.budget ?? 0);

const getBudgetSpent = (budget) =>
  Number(budget?.spent ?? budget?.totalSpent ?? budget?.expenditure ?? 0);

const safeReadBudgets = () => {
  try {
    const result = readDepartmentBudgets([]);

    return {
      data: Array.isArray(result) ? result : [],
      error: !Array.isArray(result),
    };
  } catch {
    return { data: [], error: true };
  }
};

const safeReadReports = () => {
  try {
    const result = readWeeklyReportsStrict();

    if (!Array.isArray(result)) {
      throw new Error("Weekly report records are not in a valid format.");
    }

    return { data: result, error: false };
  } catch {
    return { data: [], error: true };
  }
};

const formatDateTime = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-KE");
};

export default function WeeklyExpenditure() {
  const [initialBudgets] = useState(() => safeReadBudgets());
  const [initialReports] = useState(() => safeReadReports());

  const [budgets, setBudgets] = useState(initialBudgets.data);
  const [reports, setReports] = useState(initialReports.data);

  const [budgetError, setBudgetError] = useState(initialBudgets.error);
  const [reportError, setReportError] = useState(initialReports.error);

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [expenses, setExpenses] = useState([emptyExpense]);
  const [submittedBy, setSubmittedBy] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let unsubscribeFinance;
    let unsubscribeReports;

    const refreshBudgets = () => {
      const result = safeReadBudgets();

      setBudgets(result.data);
      setBudgetError(result.error);
    };

    const refreshReports = () => {
      const result = safeReadReports();

      setReports(result.data);
      setReportError(result.error);
    };

    try {
      unsubscribeFinance = subscribeToFinanceUpdates(refreshBudgets);
    } catch {
      Promise.resolve().then(() => setBudgetError(true));
    }

    try {
      unsubscribeReports = subscribeToWeeklyReportUpdates(refreshReports);
    } catch {
      Promise.resolve().then(() => setReportError(true));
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

  const departmentBudget = budgets.find(
    (budget) =>
      budget?.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
  );

  const rawAllocation = getBudgetAllocation(departmentBudget);
  const rawSpent = getBudgetSpent(departmentBudget);

  const allocatedBudget =
    Number.isFinite(rawAllocation) && rawAllocation >= 0 ? rawAllocation : 0;

  const budgetSpent = Number.isFinite(rawSpent) && rawSpent >= 0 ? rawSpent : 0;

  const remainingBudget = Math.max(allocatedBudget - budgetSpent, 0);

  const departmentReports = reports
    .filter(
      (report) =>
        report?.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
    )
    .slice()
    .sort(
      (a, b) =>
        new Date(b.submittedAt || 0).getTime() -
        new Date(a.submittedAt || 0).getTime(),
    );

  const totalWeeklyExpenses = expenses.reduce((total, expense) => {
    const amount = Number(expense.amount);
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);

  const updateExpense = (id, field, value) => {
    setExpenses((previous) =>
      previous.map((expense) =>
        expense.id === id ? { ...expense, [field]: value } : expense,
      ),
    );

    setFeedback(null);
  };

  const addExpense = () => {
    setExpenses((previous) => [...previous, createExpense()]);
    setFeedback(null);
  };

  const removeExpense = (id) => {
    setExpenses((previous) => {
      const updated = previous.filter((expense) => expense.id !== id);

      return updated.length > 0 ? updated : [{ ...emptyExpense }];
    });

    setFeedback(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    if (reportError) {
      setFeedback({
        type: "error",
        message:
          "Weekly report records could not be read. No report has been submitted.",
      });
      return;
    }

    if (budgetError) {
      setFeedback({
        type: "error",
        message:
          "Finance budget records could not be read. Please refresh the workspace before submitting.",
      });
      return;
    }

    if (!weekStart || !weekEnd) {
      setFeedback({
        type: "error",
        message: "Please select both reporting week dates.",
      });
      return;
    }

    if (weekEnd < weekStart) {
      setFeedback({
        type: "error",
        message:
          "The week ending date cannot be earlier than the starting date.",
      });
      return;
    }

    if (submittedBy.trim().length > 120) {
      setFeedback({
        type: "error",
        message: "The submitter name must not exceed 120 characters.",
      });
      return;
    }

    if (expenses.length === 0) {
      setFeedback({
        type: "error",
        message: "Add at least one expense before submitting.",
      });
      return;
    }

    const incompleteExpense = expenses.some(
      (expense) => !expense.purpose.trim() || !expense.date || !expense.amount,
    );

    if (incompleteExpense) {
      setFeedback({
        type: "error",
        message:
          "Complete the purpose, date and amount for every expense entry.",
      });
      return;
    }

    const invalidExpense = expenses.some((expense) => {
      const amount = Number(expense.amount);

      return (
        !Number.isFinite(amount) ||
        !Number.isSafeInteger(Math.round(amount * 100)) ||
        amount <= 0 ||
        expense.purpose.trim().length > 250 ||
        expense.receiptName.trim().length > 150 ||
        !EXPENSE_CATEGORIES.includes(expense.category)
      );
    });

    if (invalidExpense) {
      setFeedback({
        type: "error",
        message:
          "Check the expense amounts, descriptions, categories and receipt references.",
      });
      return;
    }

    const datesOutsidePeriod = expenses.some(
      (expense) => expense.date < weekStart || expense.date > weekEnd,
    );

    if (datesOutsidePeriod) {
      setFeedback({
        type: "error",
        message:
          "Every expense date must fall within the selected reporting period.",
      });
      return;
    }

    const expenseRecords = expenses.map((expense) => ({
      id: expense.id,
      purpose: expense.purpose.trim(),
      category: expense.category,
      date: expense.date,
      amount: Math.round(Number(expense.amount) * 100) / 100,
      receiptName: expense.receiptName.trim(),
    }));

    const totalSpent = expenseRecords.reduce(
      (total, expense) => total + expense.amount,
      0,
    );

    if (
      !Number.isFinite(totalSpent) ||
      !Number.isSafeInteger(Math.round(totalSpent * 100))
    ) {
      setFeedback({
        type: "error",
        message: "The total expense amount is outside the permitted range.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      // Read the latest complete report store before making changes.
      const latestReports = readWeeklyReportsStrict();

      if (!Array.isArray(latestReports)) {
        throw new Error("The Finance report store is unavailable.");
      }

      const alreadySubmitted = latestReports.some(
        (report) =>
          report?.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase() &&
          report.weekStart === weekStart &&
          report.weekEnd === weekEnd,
      );

      if (alreadySubmitted) {
        throw new Error(
          "A Marketing report for this exact reporting period already exists.",
        );
      }

      const submittedAt = new Date().toISOString();

      const newReport = {
        id: createId(),
        department: DEPARTMENT_NAME,
        status: "Submitted",
        submittedBy: submittedBy.trim() || "Marketing Department",
        weekStart,
        weekEnd,
        totalSpent,
        allocatedBudget,
        remainingBudget: Math.max(allocatedBudget - totalSpent, 0),
        submittedAt,
        expenses: expenseRecords,
        reviewComment: "",
        reviewedAt: null,
        reviewedBy: "",
      };

      const nextReports = [...latestReports, newReport];

      saveWeeklyReports(nextReports);

      // Verify that the shared store contains the submitted report.
      const savedReports = readWeeklyReportsStrict();

      const savedReport = Array.isArray(savedReports)
        ? savedReports.find(
            (report) => String(report.id) === String(newReport.id),
          )
        : null;

      if (!savedReport) {
        throw new Error(
          "The report could not be verified after saving. Please check the report history.",
        );
      }

      setReports(savedReports);
      setReportError(false);

      setWeekStart("");
      setWeekEnd("");
      setSubmittedBy("");
      setExpenses([{ ...emptyExpense }]);

      setFeedback({
        type: "success",
        message:
          "Marketing weekly expenditure report submitted successfully to Finance.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error?.message || "The report could not be saved. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="we-workspace">
      <div className="we-heading">
        <div>
          <span className="we-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Weekly Expenditure</h1>
          <p>
            Record marketing expenses and submit weekly expenditure reports to
            Finance & Accounts.
          </p>
        </div>
      </div>

      <div className="we-notice">
        <strong>Weekly financial reporting</strong>
        <p>
          Every report is shared with Finance & Accounts for review. Record
          accurate expenses and provide receipt references where available. Do
          not include unnecessary customer personal information.
        </p>
      </div>

      {budgetError && (
        <div className="we-feedback we-error" role="alert">
          Finance budget information could not be read. Budget figures may be
          unavailable until the storage issue is resolved.
        </div>
      )}

      {reportError && (
        <div className="we-feedback we-error" role="alert">
          Weekly report records could not be read. Report submission is disabled
          to protect existing financial records.
        </div>
      )}

      {feedback && (
        <div
          className={`we-feedback we-${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </div>
      )}

      <div className="we-stats">
        <article>
          <span>Approved Allocation</span>
          <strong>{formatMoney(allocatedBudget)}</strong>
        </article>

        <article>
          <span>Recorded Department Spending</span>
          <strong>{formatMoney(budgetSpent)}</strong>
        </article>

        <article>
          <span>Remaining Budget</span>
          <strong>{formatMoney(remainingBudget)}</strong>
        </article>

        <article>
          <span>Submitted Reports</span>
          <strong>{departmentReports.length}</strong>
        </article>
      </div>

      {!departmentBudget && !budgetError && (
        <div className="we-warning">
          No approved Marketing allocation was found in the Finance budget
          records. Actual expenses can still be recorded, but Finance must
          provide the approved allocation.
        </div>
      )}

      <form className="we-form" onSubmit={handleSubmit}>
        <div className="we-section-heading">
          <span>NEW WEEKLY REPORT</span>
          <h2>Expenditure Submission</h2>
        </div>

        <div className="we-form-grid">
          <label>
            Week Starting *
            <input
              type="date"
              value={weekStart}
              onChange={(event) => {
                setWeekStart(event.target.value);
                setFeedback(null);
              }}
              required
              disabled={isSubmitting || reportError}
            />
          </label>

          <label>
            Week Ending *
            <input
              type="date"
              value={weekEnd}
              min={weekStart || undefined}
              onChange={(event) => {
                setWeekEnd(event.target.value);
                setFeedback(null);
              }}
              required
              disabled={isSubmitting || reportError}
            />
          </label>

          <label className="we-full-width">
            Submitted By
            <input
              type="text"
              value={submittedBy}
              onChange={(event) => {
                setSubmittedBy(event.target.value);
                setFeedback(null);
              }}
              placeholder="Enter employee name or department representative"
              maxLength={120}
              disabled={isSubmitting || reportError}
            />
          </label>
        </div>

        <div className="we-expenses-heading">
          <div>
            <span>EXPENSE DETAILS</span>
            <h3>Marketing Expenses</h3>
          </div>

          <button
            type="button"
            className="we-add-button"
            onClick={addExpense}
            disabled={isSubmitting || reportError}
          >
            + ADD EXPENSE
          </button>
        </div>

        <div className="we-expense-list">
          {expenses.map((expense, index) => (
            <article className="we-expense-card" key={expense.id || index}>
              <div className="we-expense-top">
                <strong>Expense {index + 1}</strong>

                <button
                  type="button"
                  onClick={() => removeExpense(expense.id)}
                  disabled={isSubmitting || reportError}
                >
                  REMOVE
                </button>
              </div>

              <div className="we-form-grid">
                <label>
                  Expense Purpose *
                  <input
                    type="text"
                    value={expense.purpose}
                    onChange={(event) =>
                      updateExpense(expense.id, "purpose", event.target.value)
                    }
                    placeholder="Describe the expense"
                    maxLength={250}
                    disabled={isSubmitting || reportError}
                  />
                </label>

                <label>
                  Expense Category
                  <select
                    value={expense.category}
                    onChange={(event) =>
                      updateExpense(expense.id, "category", event.target.value)
                    }
                    disabled={isSubmitting || reportError}
                  >
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Expense Date *
                  <input
                    type="date"
                    value={expense.date}
                    min={weekStart || undefined}
                    max={weekEnd || undefined}
                    onChange={(event) =>
                      updateExpense(expense.id, "date", event.target.value)
                    }
                    disabled={isSubmitting || reportError}
                  />
                </label>

                <label>
                  Amount (KSh) *
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={expense.amount}
                    onChange={(event) =>
                      updateExpense(expense.id, "amount", event.target.value)
                    }
                    placeholder="Enter amount"
                    disabled={isSubmitting || reportError}
                  />
                </label>

                <label className="we-full-width">
                  Receipt Reference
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
                    placeholder="Enter receipt number or file reference"
                    maxLength={150}
                    disabled={isSubmitting || reportError}
                  />
                </label>
              </div>
            </article>
          ))}
        </div>

        <div className="we-total">
          <span>Total Weekly Expenditure</span>
          <strong>{formatMoney(totalWeeklyExpenses)}</strong>
        </div>

        <div className="we-form-actions">
          <button
            type="submit"
            className="we-submit-button"
            disabled={isSubmitting || reportError}
          >
            {isSubmitting ? "SUBMITTING..." : "SUBMIT WEEKLY REPORT TO FINANCE"}
          </button>
        </div>
      </form>

      <section className="we-history-section">
        <div className="we-section-heading">
          <span>SUBMISSION HISTORY</span>
          <h2>Marketing Weekly Reports</h2>
        </div>

        {departmentReports.length === 0 ? (
          <div className="we-empty">
            No weekly expenditure reports have been submitted yet.
          </div>
        ) : (
          <div className="we-report-list">
            {departmentReports.map((report) => (
              <article className="we-report-card" key={report.id}>
                <div className="we-report-top">
                  <div>
                    <span className="we-report-department">MARKETING</span>

                    <h3>
                      {report.weekStart} — {report.weekEnd}
                    </h3>

                    <p>
                      Submitted by:{" "}
                      {report.submittedBy || "Marketing Department"}
                    </p>
                  </div>

                  <span className="we-report-status">
                    {report.status || "Submitted"}
                  </span>
                </div>

                <div className="we-report-details">
                  <div>
                    <span>Total Spent</span>
                    <strong>{formatMoney(report.totalSpent)}</strong>
                  </div>

                  <div>
                    <span>Allocated Budget</span>
                    <strong>{formatMoney(report.allocatedBudget)}</strong>
                  </div>

                  <div>
                    <span>Balance After Report</span>
                    <strong>{formatMoney(report.remainingBudget)}</strong>
                  </div>

                  <div>
                    <span>Expense Entries</span>
                    <strong>
                      {Array.isArray(report.expenses)
                        ? report.expenses.length
                        : 0}
                    </strong>
                  </div>
                </div>

                <div className="we-expense-breakdown">
                  <strong>Expense Breakdown</strong>

                  {Array.isArray(report.expenses) &&
                    report.expenses.map((expense, index) => (
                      <div
                        className="we-breakdown-row"
                        key={expense.id || index}
                      >
                        <span>
                          {expense.purpose} <small>({expense.category})</small>
                        </span>

                        <strong>{formatMoney(expense.amount)}</strong>
                      </div>
                    ))}
                </div>

                {report.reviewComment && (
                  <div className="we-review-comment">
                    <strong>Finance Review Comment</strong>
                    <p>{report.reviewComment}</p>

                    {report.reviewedBy && (
                      <span>Reviewed by: {report.reviewedBy}</span>
                    )}
                  </div>
                )}

                <p className="we-submitted-date">
                  Submitted: {formatDateTime(report.submittedAt)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
