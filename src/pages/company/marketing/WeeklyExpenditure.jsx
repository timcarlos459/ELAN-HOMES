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

const createExpense = () => ({
  id: crypto.randomUUID(),
  purpose: "",
  category: "Advertising",
  date: new Date().toISOString().slice(0, 10),
  amount: "",
  receiptName: "",
});

const createInitialExpense = () => ({
  id: "initial-expense",
  purpose: "",
  category: "Advertising",
  date: "",
  amount: "",
  receiptName: "",
});

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const getBudgetAllocation = (budget) =>
  Number(budget?.allocatedBudget ?? budget?.allocation ?? budget?.budget ?? 0);

const getBudgetSpent = (budget) =>
  Number(budget?.spent ?? budget?.totalSpent ?? budget?.expenditure ?? 0);

export default function WeeklyExpenditure() {
  const [budgets, setBudgets] = useState(() => readDepartmentBudgets([]));

  const [reports, setReports] = useState(() => readWeeklyReports([]));

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [expenses, setExpenses] = useState([createInitialExpense()]);
  const [submittedBy, setSubmittedBy] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const departmentBudget = budgets.find(
    (budget) =>
      budget.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
  );

  const allocatedBudget = getBudgetAllocation(departmentBudget);
  const budgetSpent = getBudgetSpent(departmentBudget);
  const remainingBudget = Math.max(allocatedBudget - budgetSpent, 0);

  const departmentReports = reports
    .filter(
      (report) =>
        report.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
    )
    .slice()
    .sort(
      (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0),
    );

  const totalWeeklyExpenses = expenses.reduce(
    (total, expense) => total + (Number(expense.amount) || 0),
    0,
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
    setExpenses((previous) => {
      const updated = previous.filter((expense) => expense.id !== id);

      return updated.length > 0 ? updated : [createInitialExpense()];
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!weekStart || !weekEnd) {
      alert("Please select the reporting week.");
      return;
    }

    if (new Date(weekEnd) < new Date(weekStart)) {
      alert("The week ending date cannot be earlier than the starting date.");
      return;
    }

    const validExpenses = expenses.filter(
      (expense) =>
        expense.purpose.trim() && expense.date && Number(expense.amount) > 0,
    );

    if (validExpenses.length === 0) {
      alert("Please enter at least one complete expense.");
      return;
    }

    const datesOutsidePeriod = validExpenses.some(
      (expense) => expense.date < weekStart || expense.date > weekEnd,
    );

    if (datesOutsidePeriod) {
      alert("Every expense date must fall within the selected reporting week.");
      return;
    }

    const latestReports = readWeeklyReports([]);

    const alreadySubmitted = latestReports.some(
      (report) =>
        report.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase() &&
        report.weekStart === weekStart &&
        report.weekEnd === weekEnd,
    );

    if (alreadySubmitted) {
      alert("A report for this Marketing reporting period already exists.");
      return;
    }

    const expenseRecords = validExpenses.map((expense) => ({
      id: expense.id,
      purpose: expense.purpose.trim(),
      category: expense.category,
      date: expense.date,
      amount: Number(expense.amount),
      receiptName: expense.receiptName.trim(),
    }));

    const totalSpent = expenseRecords.reduce(
      (total, expense) => total + expense.amount,
      0,
    );

    const newReport = {
      id: crypto.randomUUID(),
      department: DEPARTMENT_NAME,
      status: "Submitted",
      submittedBy: submittedBy.trim() || "Marketing Department",
      weekStart,
      weekEnd,
      totalSpent,
      allocatedBudget,
      remainingBudget: Math.max(allocatedBudget - totalSpent, 0),
      submittedAt: new Date().toISOString(),
      expenses: expenseRecords,
      reviewComment: "",
      reviewedAt: null,
      reviewedBy: "",
    };

    setIsSubmitting(true);

    try {
      saveWeeklyReports([...latestReports, newReport]);

      setReports((previous) => [...previous, newReport]);

      setWeekStart("");
      setWeekEnd("");
      setSubmittedBy("");
      setExpenses([createInitialExpense()]);

      alert("Marketing weekly expenditure report submitted to Finance.");
    } catch (error) {
      alert(
        error.message || "The report could not be saved. Please try again.",
      );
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

      {!departmentBudget && (
        <div className="we-warning">
          No approved Marketing allocation was found in the Finance budget
          records. You can still record actual expenses, but Finance must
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
              onChange={(event) => setWeekStart(event.target.value)}
              required
            />
          </label>

          <label>
            Week Ending *
            <input
              type="date"
              value={weekEnd}
              min={weekStart || undefined}
              onChange={(event) => setWeekEnd(event.target.value)}
              required
            />
          </label>

          <label className="we-full-width">
            Submitted By
            <input
              type="text"
              value={submittedBy}
              onChange={(event) => setSubmittedBy(event.target.value)}
              placeholder="Enter employee name or department representative"
            />
          </label>
        </div>

        <div className="we-expenses-heading">
          <div>
            <span>EXPENSE DETAILS</span>
            <h3>Marketing Expenses</h3>
          </div>

          <button type="button" className="we-add-button" onClick={addExpense}>
            + ADD EXPENSE
          </button>
        </div>

        <div className="we-expense-list">
          {expenses.map((expense, index) => (
            <article className="we-expense-card" key={expense.id}>
              <div className="we-expense-top">
                <strong>Expense {index + 1}</strong>

                <button type="button" onClick={() => removeExpense(expense.id)}>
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
                  />
                </label>

                <label>
                  Expense Category
                  <select
                    value={expense.category}
                    onChange={(event) =>
                      updateExpense(expense.id, "category", event.target.value)
                    }
                  >
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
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
            disabled={isSubmitting}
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
                    report.expenses.map((expense) => (
                      <div className="we-breakdown-row" key={expense.id}>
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
                  Submitted:{" "}
                  {report.submittedAt
                    ? new Date(report.submittedAt).toLocaleString("en-KE")
                    : "Date unavailable"}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="we-demo-note">
        This frontend currently stores reports in browser storage. Finance can
        access the same shared reports in this browser. Secure cross-device
        submission and receipt uploads will be implemented with the backend.
      </p>
    </div>
  );
}
