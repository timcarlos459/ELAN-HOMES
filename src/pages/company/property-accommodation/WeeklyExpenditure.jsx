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

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-KE", {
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
    weekStart: start.toISOString().slice(0, 10),
    weekEnd: end.toISOString().slice(0, 10),
  };
};

const createExpense = () => ({
  id: globalThis.crypto?.randomUUID?.() || `EXP-${Date.now()}-${Math.random()}`,
  purpose: "",
  category: "Operations",
  date: new Date().toISOString().slice(0, 10),
  amount: "",
  receiptName: "",
});

export default function WeeklyExpenditure() {
  const [reports, setReports] = useState(() => readWeeklyReports([]));
  const [budgets, setBudgets] = useState(() => readDepartmentBudgets([]));

  const [week, setWeek] = useState(getWeekDates);
  const [submittedBy, setSubmittedBy] = useState("");
  const [expenses, setExpenses] = useState([createExpense()]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refreshReports = () => setReports(readWeeklyReports([]));
    const refreshBudgets = () => setBudgets(readDepartmentBudgets([]));

    const unsubscribeReports = subscribeToWeeklyReportUpdates(refreshReports);

    const unsubscribeBudgets = subscribeToFinanceUpdates(refreshBudgets);

    return () => {
      unsubscribeReports();
      unsubscribeBudgets();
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

  const allocatedBudget = approvedBudgets.reduce(
    (total, budget) => total + (Number(budget.amount) || 0),
    0,
  );

  const recordedSpent = approvedBudgets.reduce(
    (total, budget) => total + (Number(budget.spent) || 0),
    0,
  );

  const weeklyTotal = expenses.reduce(
    (total, expense) => total + (Number(expense.amount) || 0),
    0,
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
  };

  const addExpense = () => {
    setExpenses((previous) => [...previous, createExpense()]);
  };

  const removeExpense = (id) => {
    setExpenses((previous) =>
      previous.length > 1
        ? previous.filter((expense) => expense.id !== id)
        : previous,
    );
  };

  const submitReport = (event) => {
    event.preventDefault();

    if (!submittedBy.trim()) {
      setMessage("Enter the name of the person submitting this report.");
      return;
    }

    if (!week.weekStart || !week.weekEnd) {
      setMessage("Select the reporting week.");
      return;
    }

    if (week.weekEnd < week.weekStart) {
      setMessage("The week ending date cannot be before the starting date.");
      return;
    }

    const invalidExpense = expenses.find(
      (expense) =>
        !expense.purpose.trim() ||
        !expense.date ||
        !Number.isFinite(Number(expense.amount)) ||
        Number(expense.amount) <= 0,
    );

    if (invalidExpense) {
      setMessage("Complete every expense description, date and valid amount.");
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
      setMessage(
        "A report for this department and week has already been submitted. Check its review status below.",
      );
      return;
    }

    const submittedAt = new Date().toISOString();

    const report = {
      id: `PA-WEEK-${globalThis.crypto.randomUUID()}`,
      department: DEPARTMENT,
      status: "Submitted",
      submittedBy: submittedBy.trim(),
      weekStart: week.weekStart,
      weekEnd: week.weekEnd,
      totalSpent: weeklyTotal,
      allocatedBudget,
      remainingBudget: remainingBudget - weeklyTotal,
      submittedAt,
      expenses: expenses.map((expense) => ({
        ...expense,
        amount: Number(expense.amount),
      })),
      reviewComment: "",
      reviewedAt: null,
      reviewedBy: "",
    };

    const updatedReports = [...reports, report];

    saveWeeklyReports(updatedReports);
    setReports(updatedReports);

    setMessage(
      "Weekly expenditure report submitted successfully to Finance & Accounts.",
    );

    setExpenses([createExpense()]);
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
        <div className="pa-weekly-message" role="status">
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
                      min="1"
                      step="1"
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

          <button type="submit" className="pa-weekly-submit-button">
            Submit Weekly Report to Finance
          </button>
        </div>
      </form>

      <div className="pa-content-card">
        <h3>Previous Weekly Reports</h3>

        {departmentReports.length === 0 ? (
          <p>No weekly reports have been submitted yet.</p>
        ) : (
          <div className="pa-weekly-history">
            {departmentReports.map((report) => (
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

                <span
                  className={`pa-weekly-status ${report.status
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}
                >
                  {report.status}
                </span>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
