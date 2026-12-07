import { useEffect, useMemo, useState } from "react";
import "./WeeklyExpenditure.css";

import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";

import {
  readDepartmentBudgets,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

const DEPARTMENT = "Property & Accommodation";

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getWeekDates = () => {
  const today = new Date();
  const day = today.getDay();
  const difference = day === 0 ? 6 : day - 1;

  const start = new Date(today);
  start.setDate(today.getDate() - difference);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return {
    weekStart: getLocalDate(start),
    weekEnd: getLocalDate(end),
  };
};

const createSecureId = () => {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error(
      "Secure record creation is unavailable. Please use a supported browser.",
    );
  }

  return globalThis.crypto.randomUUID();
};

const createExpense = () => ({
  id: createSecureId(),
  purpose: "",
  category: "Operations",
  date: getLocalDate(),
  amount: "",
  receiptName: "",
});

const readReports = () => {
  const result = readWeeklyReports([]);
  return Array.isArray(result) ? result : [];
};

const readBudgets = () => {
  const result = readDepartmentBudgets([]);
  return Array.isArray(result) ? result : [];
};

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00`);

  return !Number.isNaN(date.getTime()) && getLocalDate(date) === value;
};

export default function WeeklyExpenditure() {
  const [reports, setReports] = useState(readReports);
  const [budgets, setBudgets] = useState(readBudgets);

  const [week, setWeek] = useState(getWeekDates);
  const [submittedBy, setSubmittedBy] = useState("");
  const [expenses, setExpenses] = useState([createExpense()]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const refreshReports = () => setReports(readReports());
    const refreshBudgets = () => setBudgets(readBudgets());

    const unsubscribeReports = subscribeToWeeklyReportUpdates(refreshReports);

    const unsubscribeBudgets = subscribeToFinanceUpdates(refreshBudgets);

    return () => {
      unsubscribeReports?.();
      unsubscribeBudgets?.();
    };
  }, []);

  const approvedBudgets = useMemo(
    () =>
      budgets.filter(
        (budget) =>
          budget.department === DEPARTMENT && budget.status === "Approved",
      ),
    [budgets],
  );

  const allocatedBudget = useMemo(
    () =>
      approvedBudgets.reduce(
        (total, budget) => total + (Number(budget.amount) || 0),
        0,
      ),
    [approvedBudgets],
  );

  const recordedSpent = useMemo(
    () =>
      approvedBudgets.reduce(
        (total, budget) => total + (Number(budget.spent) || 0),
        0,
      ),
    [approvedBudgets],
  );

  const weeklyTotal = useMemo(
    () =>
      expenses.reduce(
        (total, expense) => total + (Number(expense.amount) || 0),
        0,
      ),
    [expenses],
  );

  const remainingBudget = allocatedBudget - recordedSpent;

  const departmentReports = useMemo(
    () =>
      reports
        .filter((report) => report.department === DEPARTMENT)
        .sort(
          (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0),
        ),
    [reports],
  );

  const updateExpense = (id, field, value) => {
    setExpenses((previous) =>
      previous.map((expense) =>
        expense.id === id ? { ...expense, [field]: value } : expense,
      ),
    );

    setMessage("");
  };

  const addExpense = () => {
    try {
      setExpenses((previous) => [...previous, createExpense()]);
      setMessage("");
    } catch (error) {
      setMessageType("error");
      setMessage(error.message);
    }
  };

  const removeExpense = (id) => {
    setExpenses((previous) =>
      previous.length > 1
        ? previous.filter((expense) => expense.id !== id)
        : previous,
    );

    setMessage("");
  };

  const submitReport = (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    if (!submittedBy.trim()) {
      setMessageType("error");
      setMessage("Enter the name of the person submitting this report.");
      return;
    }

    if (!isValidDate(week.weekStart) || !isValidDate(week.weekEnd)) {
      setMessageType("error");
      setMessage("Select valid reporting week dates.");
      return;
    }

    if (week.weekEnd < week.weekStart) {
      setMessageType("error");
      setMessage("The week ending date cannot be before the starting date.");
      return;
    }

    const invalidExpense = expenses.find(
      (expense) =>
        !expense.purpose.trim() ||
        !isValidDate(expense.date) ||
        expense.date < week.weekStart ||
        expense.date > week.weekEnd ||
        !Number.isFinite(Number(expense.amount)) ||
        Number(expense.amount) <= 0,
    );

    if (invalidExpense) {
      setMessageType("error");
      setMessage(
        "Check every expense. Each must have a description, a valid date within the reporting week, and an amount greater than zero.",
      );
      return;
    }

    const existingReport = reports.find(
      (report) =>
        report.department === DEPARTMENT &&
        report.weekStart === week.weekStart &&
        report.weekEnd === week.weekEnd &&
        report.status !== "Returned for Correction",
    );

    if (existingReport) {
      setMessageType("error");
      setMessage(
        "A report for this department and week has already been submitted. Check its review status below.",
      );
      return;
    }

    let reportId;

    try {
      reportId = createSecureId();
    } catch (error) {
      setMessageType("error");
      setMessage(error.message);
      return;
    }

    const submittedAt = new Date().toISOString();

    const report = {
      id: `PA-WEEK-${reportId}`,
      department: DEPARTMENT,
      status: "Submitted",
      submittedBy: submittedBy.trim(),
      weekStart: week.weekStart,
      weekEnd: week.weekEnd,
      totalSpent: weeklyTotal,
      allocatedBudget,
      remainingBudget: remainingBudget - weeklyTotal,
      exceedsBudget: weeklyTotal > remainingBudget,
      submittedAt,
      expenses: expenses.map((expense) => ({
        ...expense,
        purpose: expense.purpose.trim(),
        receiptName: expense.receiptName.trim(),
        amount: Number(expense.amount),
      })),
      reviewComment: "",
      reviewedAt: null,
      reviewedBy: "",
    };

    const updatedReports = [...reports, report];

    setIsSubmitting(true);

    try {
      saveWeeklyReports(updatedReports);

      setReports(updatedReports);
      setMessageType("success");
      setMessage(
        weeklyTotal > remainingBudget
          ? "Report submitted successfully. Note: reported expenditure exceeds the remaining approved allocation and requires Finance review."
          : "Weekly expenditure report submitted successfully to Finance & Accounts.",
      );

      setExpenses([createExpense()]);
    } catch (error) {
      setMessageType("error");
      setMessage(
        error?.message ||
          "The weekly report could not be saved. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="pa-section">
      <div className="pa-section-heading">
        <div>
          <span className="pa-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h2>Weekly Expenditure Reports</h2>
          <p>
            Record departmental spending and submit weekly reports directly to
            Finance & Accounts.
          </p>
        </div>
      </div>

      <div className="pa-weekly-summary">
        <article>
          <span>Approved Allocation</span>
          <strong>{formatMoney(allocatedBudget)}</strong>
        </article>

        <article>
          <span>Previously Recorded Spending</span>
          <strong>{formatMoney(recordedSpent)}</strong>
        </article>

        <article>
          <span>Available Before This Report</span>
          <strong className={remainingBudget < 0 ? "pa-weekly-negative" : ""}>
            {formatMoney(remainingBudget)}
          </strong>
        </article>

        <article>
          <span>Current Weekly Total</span>
          <strong>{formatMoney(weeklyTotal)}</strong>
        </article>
      </div>

      {message && (
        <div
          className={`pa-weekly-message ${messageType}`}
          role="status"
          aria-live="polite"
        >
          {message}
        </div>
      )}

      <form className="pa-weekly-form" onSubmit={submitReport}>
        <div className="pa-content-card">
          <h3>Reporting Information</h3>

          <div className="pa-weekly-fields">
            <label>
              Submitted by
              <input
                type="text"
                value={submittedBy}
                onChange={(event) => setSubmittedBy(event.target.value)}
                placeholder="Department Head / Authorised Officer"
                maxLength={150}
                required
              />
            </label>

            <label>
              Week starting
              <input
                type="date"
                value={week.weekStart}
                onChange={(event) =>
                  setWeek((previous) => ({
                    ...previous,
                    weekStart: event.target.value,
                  }))
                }
                required
              />
            </label>

            <label>
              Week ending
              <input
                type="date"
                value={week.weekEnd}
                onChange={(event) =>
                  setWeek((previous) => ({
                    ...previous,
                    weekEnd: event.target.value,
                  }))
                }
                required
              />
            </label>
          </div>
        </div>

        <div className="pa-content-card">
          <div className="pa-weekly-expense-heading">
            <div>
              <h3>Expenditure Breakdown</h3>
              <p>
                Enter each expense separately so Finance can review the
                supporting details.
              </p>
            </div>

            <button
              type="button"
              className="pa-weekly-add-button"
              onClick={addExpense}
              disabled={isSubmitting}
            >
              + Add Expense
            </button>
          </div>

          <div className="pa-weekly-expense-list">
            {expenses.map((expense, index) => (
              <div className="pa-weekly-expense-card" key={expense.id}>
                <div className="pa-weekly-expense-card-heading">
                  <strong>Expense {index + 1}</strong>

                  {expenses.length > 1 && (
                    <button
                      type="button"
                      className="pa-weekly-remove-button"
                      onClick={() => removeExpense(expense.id)}
                      disabled={isSubmitting}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="pa-weekly-expense-fields">
                  <label>
                    Purpose / Description
                    <input
                      type="text"
                      value={expense.purpose}
                      onChange={(event) =>
                        updateExpense(expense.id, "purpose", event.target.value)
                      }
                      placeholder="Describe the expense"
                      maxLength={250}
                      required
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
                      <option>Operations</option>
                      <option>Property Maintenance</option>
                      <option>Accommodation Operations</option>
                      <option>Transport</option>
                      <option>Marketing</option>
                      <option>Utilities</option>
                      <option>Supplies</option>
                      <option>Professional Services</option>
                      <option>Other</option>
                    </select>
                  </label>

                  <label>
                    Expense date
                    <input
                      type="date"
                      value={expense.date}
                      min={week.weekStart}
                      max={week.weekEnd}
                      onChange={(event) =>
                        updateExpense(expense.id, "date", event.target.value)
                      }
                      required
                    />
                  </label>

                  <label>
                    Amount (KSh)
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
                  </label>

                  <label className="pa-weekly-receipt-field">
                    Receipt / Document Reference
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
                      placeholder="Enter receipt number or document name"
                      maxLength={150}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="pa-weekly-total-row">
            <span>Total Weekly Expenditure</span>
            <strong>{formatMoney(weeklyTotal)}</strong>
          </div>
        </div>

        <div className="pa-content-card pa-weekly-submission-note">
          <h3>Submission and Review</h3>

          <p>
            Once submitted, this report will appear in Finance & Accounts under
            Weekly Expenditure Reports. Finance can mark it as reviewed or
            return it for correction.
          </p>

          <p>
            This submission does not automatically change the official Finance
            budget expenditure figure. Finance must reconcile and record
            expenditure through its financial controls.
          </p>

          <button
            type="submit"
            className="pa-weekly-submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Submitting..." : "Submit Weekly Report to Finance"}
          </button>
        </div>
      </form>

      <div className="pa-content-card">
        <h3>Previous Weekly Reports</h3>

        {departmentReports.length === 0 ? (
          <p>No weekly reports have been submitted yet.</p>
        ) : (
          <div className="pa-weekly-history">
            {departmentReports.map((report) => {
              const status = String(report.status || "Submitted");

              const statusClass = status.toLowerCase().replace(/\s+/g, "-");

              return (
                <article key={report.id}>
                  <div>
                    <strong>
                      {formatDate(report.weekStart)} –{" "}
                      {formatDate(report.weekEnd)}
                    </strong>

                    <span>{formatMoney(report.totalSpent)}</span>

                    <small>Submitted by {report.submittedBy || "—"}</small>

                    {report.reviewComment && (
                      <small>Finance comment: {report.reviewComment}</small>
                    )}
                  </div>

                  <span className={`pa-weekly-status ${statusClass}`}>
                    {status}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
