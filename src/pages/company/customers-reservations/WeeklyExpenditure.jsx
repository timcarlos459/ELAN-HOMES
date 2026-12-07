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

const createId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const createExpense = () => ({
  id: createId(),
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

const normaliseStatus = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

const formatStatus = (value) => {
  const status = normaliseStatus(value);

  if (!status) return "Submitted";

  return status.replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);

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

const readReportsSafely = () => {
  try {
    const records = readWeeklyReportsStrict();

    if (!Array.isArray(records)) {
      return { success: false, records: [] };
    }

    return {
      success: true,
      records: records.filter(
        (record) =>
          record && typeof record === "object" && !Array.isArray(record),
      ),
    };
  } catch {
    return { success: false, records: [] };
  }
};

const readBudgetsSafely = () => {
  try {
    const records = readDepartmentBudgets();

    if (!Array.isArray(records)) return [];

    return records.filter(
      (record) =>
        record && typeof record === "object" && !Array.isArray(record),
    );
  } catch {
    return [];
  }
};

const getDepartmentReports = (records) =>
  records.filter((report) => report.department === DEPARTMENT);

const getApprovedBudgets = (records) =>
  records.filter(
    (budget) =>
      budget.department === DEPARTMENT &&
      normaliseStatus(budget.status) === "approved",
  );

const getValidAmount = (value) => {
  const amount = Number(value);

  return Number.isFinite(amount) ? amount : 0;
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
  const [initialReportResult] = useState(() => readReportsSafely());

  const [reports, setReports] = useState(() =>
    getDepartmentReports(initialReportResult.records),
  );

  const [budgets, setBudgets] = useState(() =>
    getApprovedBudgets(readBudgetsSafely()),
  );

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");

  const [expenses, setExpenses] = useState([createInitialExpense()]);

  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [dataError, setDataError] = useState(!initialReportResult.success);

  useEffect(() => {
    const refreshData = () => {
      const reportResult = readReportsSafely();

      if (reportResult.success) {
        setReports(getDepartmentReports(reportResult.records));
        setDataError(false);
      } else {
        setDataError(true);
      }

      setBudgets(getApprovedBudgets(readBudgetsSafely()));
    };

    const unsubscribeReports = subscribeToWeeklyReportUpdates(refreshData);
    const unsubscribeBudgets = subscribeToFinanceUpdates(refreshData);

    return () => {
      unsubscribeReports();
      unsubscribeBudgets();
    };
  }, []);

  const allocatedBudget = budgets.reduce(
    (total, budget) => total + getValidAmount(budget.amount),
    0,
  );

  const totalSpent = expenses.reduce(
    (total, expense) => total + getValidAmount(expense.amount),
    0,
  );

  const remainingBudget = allocatedBudget - totalSpent;

  const exceedsBudget = allocatedBudget > 0 && totalSpent > allocatedBudget;

  const updateFeedback = (message, type = "error") => {
    setFeedback(message);
    setFeedbackType(type);
  };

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

    if (isSubmitting) return;

    setFeedback("");
    setFeedbackType("");

    if (!weekStart || !weekEnd) {
      updateFeedback("Select the beginning and end of the reporting week.");
      return;
    }

    if (weekEnd < weekStart) {
      updateFeedback(
        "The week ending date cannot be before the starting date.",
      );
      return;
    }

    if (!Array.isArray(expenses) || expenses.length === 0) {
      updateFeedback("Add at least one expense before submitting.");
      return;
    }

    const incompleteExpense = expenses.some((expense) => {
      if (!expense || typeof expense !== "object") {
        return true;
      }

      const amount = Number(expense.amount);

      return (
        !String(expense.purpose || "").trim() ||
        !EXPENSE_CATEGORIES.includes(expense.category) ||
        !expense.date ||
        !Number.isFinite(amount) ||
        amount <= 0
      );
    });

    if (incompleteExpense) {
      updateFeedback(
        "Complete the purpose, category, date and valid amount for every expense.",
      );
      return;
    }

    const outsideWeek = expenses.some(
      (expense) => expense.date < weekStart || expense.date > weekEnd,
    );

    if (outsideWeek) {
      updateFeedback(
        "Every expense date must fall within the selected reporting week.",
      );
      return;
    }

    const reportResult = readReportsSafely();

    if (!reportResult.success) {
      setDataError(true);

      updateFeedback(
        "Existing Finance reports could not be read. No report was submitted. Please resolve the storage issue before trying again.",
      );

      return;
    }

    const savedReports = reportResult.records;

    const duplicateReport = savedReports.some(
      (report) =>
        report.department === DEPARTMENT &&
        report.weekStart === weekStart &&
        report.weekEnd === weekEnd,
    );

    if (duplicateReport) {
      updateFeedback(
        "A report for this department and reporting period has already been submitted.",
      );
      return;
    }

    const cleanExpenses = expenses.map((expense) => ({
      ...expense,
      id: expense.id || createId(),
      purpose: String(expense.purpose).trim(),
      category: expense.category,
      date: expense.date,
      amount: Number(expense.amount),
      receiptName: String(expense.receiptName || "").trim(),
    }));

    const reportTotal = cleanExpenses.reduce(
      (total, expense) => total + expense.amount,
      0,
    );

    const submittedAt = new Date().toISOString();

    const newReport = {
      id: `WER-${createId()}`,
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

    setIsSubmitting(true);

    try {
      saveWeeklyReports([...savedReports, newReport]);

      const verification = readReportsSafely();

      const savedSuccessfully =
        verification.success &&
        verification.records.some(
          (report) =>
            report.id === newReport.id && report.department === DEPARTMENT,
        );

      if (!savedSuccessfully) {
        throw new Error("The report could not be verified after saving.");
      }

      setReports(getDepartmentReports(verification.records));

      setWeekStart("");
      setWeekEnd("");
      setExpenses([createExpense()]);

      setDataError(false);

      updateFeedback(
        exceedsBudget
          ? "Weekly report submitted successfully. Please note that the reported expenditure exceeds the approved departmental budget."
          : "Weekly expenditure report submitted to Finance successfully.",
        exceedsBudget ? "warning" : "success",
      );
    } catch {
      updateFeedback(
        "The report could not be saved or verified. Please check storage availability before trying again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingReports = reports.filter(
    (report) =>
      !["approved", "reviewed", "completed", "rejected"].includes(
        normaliseStatus(report.status),
      ),
  );

  const sortedReports = reports.slice().sort((a, b) => {
    const dateA = new Date(a.submittedAt || 0).getTime();
    const dateB = new Date(b.submittedAt || 0).getTime();

    return (
      (Number.isNaN(dateB) ? 0 : dateB) - (Number.isNaN(dateA) ? 0 : dateA)
    );
  });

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

      {dataError && (
        <p className="we-feedback error" role="alert">
          Some existing Finance records could not be read. Check the shared
          storage before making further submissions.
        </p>
      )}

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

        {exceedsBudget && (
          <p className="we-warning">
            Current expenses exceed the approved budget by{" "}
            {formatMoney(totalSpent - allocatedBudget)}. The report can still be
            submitted, but Finance should review the overrun.
          </p>
        )}

        <button
          type="submit"
          className="we-submit-button"
          disabled={isSubmitting || dataError}
        >
          {isSubmitting
            ? "Submitting Report..."
            : "Submit Weekly Report to Finance"}
        </button>

        {feedback && (
          <p
            className={`we-feedback ${feedbackType}`}
            role={feedbackType === "error" ? "alert" : "status"}
          >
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
            {sortedReports.map((report, index) => {
              const reportExpenses = Array.isArray(report.expenses)
                ? report.expenses.filter(
                    (expense) =>
                      expense &&
                      typeof expense === "object" &&
                      !Array.isArray(expense),
                  )
                : [];

              return (
                <article
                  className="we-report-card"
                  key={report.id || `report-${index}`}
                >
                  <div className="we-report-header">
                    <div>
                      <span className="we-reference">
                        {report.id || "Report reference unavailable"}
                      </span>

                      <h4>
                        {formatDate(report.weekStart)} –{" "}
                        {formatDate(report.weekEnd)}
                      </h4>
                    </div>

                    <span className="we-status">
                      {formatStatus(report.status)}
                    </span>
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
                      <strong>{reportExpenses.length}</strong>
                    </div>
                  </div>

                  {reportExpenses.length > 0 && (
                    <div className="we-report-expenses">
                      <strong>Expense Breakdown</strong>

                      {reportExpenses.map((expense, expenseIndex) => (
                        <div
                          className="we-report-expense-row"
                          key={expense.id || `expense-${expenseIndex}`}
                        >
                          <div>
                            <strong>
                              {expense.purpose ||
                                "Expense description unavailable"}
                            </strong>

                            <span>
                              {expense.category || "Uncategorised"} ·{" "}
                              {formatDate(expense.date)}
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
              );
            })}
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
