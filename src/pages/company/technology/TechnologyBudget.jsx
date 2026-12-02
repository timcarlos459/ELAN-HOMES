import { useEffect, useMemo, useState } from "react";
import "./TechnologyBudget.css";

import {
  readDepartmentBudgets,
  saveDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";

const DEPARTMENT = "Technology & IT";
const BUDGET_KEY = "elanTechnologyITExpenses";

const INITIAL_BUDGET = [
  {
    id: 6,
    department: DEPARTMENT,
    period: "November 2026",
    amount: 300000,
    spent: 190000,
    status: "Approved",
    changeRequest: null,
  },
];

const readExpenses = () => {
  try {
    return JSON.parse(localStorage.getItem(BUDGET_KEY) || "[]");
  } catch {
    return [];
  }
};

const saveExpenses = (expenses) => {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(expenses));
};

const money = (value) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};
const getWeekRange = (dateValue) => {
  const date = new Date(`${dateValue}T12:00:00`);
  const day = date.getDay();
  const difference = day === 0 ? -6 : 1 - day;

  const monday = new Date(date);
  monday.setDate(date.getDate() + difference);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const format = (item) => {
    const year = item.getFullYear();
    const month = String(item.getMonth() + 1).padStart(2, "0");
    const dayNumber = String(item.getDate()).padStart(2, "0");
    return `${year}-${month}-${dayNumber}`;
  };

  return {
    start: format(monday),
    end: format(sunday),
  };
};

const formatDate = (value) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const TechnologyBudget = () => {
  const [budgets, setBudgets] = useState(() =>
    readDepartmentBudgets(INITIAL_BUDGET),
  );

  const [expenses, setExpenses] = useState(readExpenses);
  const [weeklyReports, setWeeklyReports] = useState(() =>
    readWeeklyReports([]),
  );

  const [activeView, setActiveView] = useState("overview");
  const [staffRole, setStaffRole] = useState("Department Head");
  const [message, setMessage] = useState("");

  const [expenseForm, setExpenseForm] = useState({
    date: today(),
    purpose: "",
    category: "Software & Subscriptions",
    amount: "",
    receiptReference: "",
    receiptName: "",
  });

  const [receiptFile, setReceiptFile] = useState(null);

  const [weekDate, setWeekDate] = useState(today());

  const [changeForm, setChangeForm] = useState({
    proposedAmount: "",
    reason: "",
  });

  const [showExpenseForm, setShowExpenseForm] = useState(false);

  useEffect(() => {
    const refreshBudgets = () => {
      setBudgets(readDepartmentBudgets(INITIAL_BUDGET));
    };

    const refreshReports = () => {
      setWeeklyReports(readWeeklyReports([]));
    };

    const unsubscribeFinance = subscribeToFinanceUpdates(refreshBudgets);
    const unsubscribeReports = subscribeToWeeklyReportUpdates(refreshReports);

    return () => {
      unsubscribeFinance();
      unsubscribeReports();
    };
  }, []);

  const departmentBudgets = budgets.filter(
    (item) => item.department === DEPARTMENT && item.status === "Approved",
  );

  const currentBudget = departmentBudgets.length
    ? [...departmentBudgets].sort((a, b) => {
        const dateA = new Date(`1 ${a.period}`);
        const dateB = new Date(`1 ${b.period}`);

        return dateB - dateA;
      })[0]
    : null;

  const totalSpent = currentBudget ? Number(currentBudget.spent) || 0 : 0;
  const allocation = currentBudget ? Number(currentBudget.amount) || 0 : 0;
  const balance = allocation - totalSpent;

  const percentage =
    allocation > 0 ? Math.min((totalSpent / allocation) * 100, 100) : 0;

  const departmentExpenses = useMemo(
    () =>
      expenses
        .filter((item) => item.department === DEPARTMENT)
        .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [expenses],
  );

  const week = getWeekRange(weekDate);

  const weeklyExpenses = departmentExpenses.filter(
    (item) => item.date >= week.start && item.date <= week.end,
  );

  const weeklyTotal = weeklyExpenses.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0,
  );

  const existingWeeklyReport = weeklyReports.find(
    (report) =>
      report.department === DEPARTMENT &&
      report.weekStart === week.start &&
      report.weekEnd === week.end,
  );

  const openChangeStatuses = [
    "Pending Finance Review",
    "Under Director Review",
    "Awaiting CEO Approval",
    "Approved - Awaiting Finance Update",
  ];

  const hasOpenChangeRequest = Boolean(
    currentBudget?.changeRequest?.status &&
    openChangeStatuses.includes(currentBudget.changeRequest.status),
  );

  const updateExpenseField = (event) => {
    const { name, value } = event.target;

    setExpenseForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  const handleReceiptChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setReceiptFile(null);
      return;
    }

    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowed.includes(file.type)) {
      setMessage("Please select a PDF, JPG, PNG or WEBP receipt.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Receipt must not exceed 5MB.");
      event.target.value = "";
      return;
    }

    setReceiptFile(file);

    setExpenseForm((previous) => ({
      ...previous,
      receiptName: file.name,
    }));

    setMessage("");
  };

  const handleAddExpense = (event) => {
    event.preventDefault();

    if (staffRole !== "Department Head") {
      setMessage(
        "Only the Department Head can record departmental expenditure.",
      );
      return;
    }

    if (!currentBudget) {
      setMessage(
        "There is no approved Technology & IT budget for this period.",
      );
      return;
    }

    const amount = Number(expenseForm.amount);

    if (
      !expenseForm.purpose.trim() ||
      !expenseForm.date ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setMessage("Enter a valid date, expense description and amount.");
      return;
    }

    const newExpense = {
      id: `TIT-EXP-${Date.now()}`,
      department: DEPARTMENT,
      date: expenseForm.date,
      purpose: expenseForm.purpose.trim(),
      category: expenseForm.category,
      amount,
      receiptReference: expenseForm.receiptReference.trim(),
      receiptName: receiptFile?.name || expenseForm.receiptName || "",
      recordedBy: "Department Head",
      recordedAt: new Date().toISOString(),
    };

    const nextExpenses = [...expenses, newExpense];
    const nextBudgets = budgets.map((item) =>
      item.id === currentBudget.id
        ? {
            ...item,
            spent: (Number(item.spent) || 0) + amount,
          }
        : item,
    );

    saveExpenses(nextExpenses);
    saveDepartmentBudgets(nextBudgets);

    setExpenses(nextExpenses);
    setBudgets(nextBudgets);

    setExpenseForm({
      date: today(),
      purpose: "",
      category: "Software & Subscriptions",
      amount: "",
      receiptReference: "",
      receiptName: "",
    });

    setReceiptFile(null);
    setShowExpenseForm(false);
    setMessage("Expenditure recorded and the shared Finance budget updated.");
  };

  const handleSubmitWeeklyReport = () => {
    if (staffRole !== "Department Head") {
      setMessage("Only the Department Head can submit the weekly report.");
      return;
    }

    if (!currentBudget) {
      setMessage("No approved budget was found for Technology & IT.");
      return;
    }

    if (weeklyExpenses.length === 0) {
      setMessage("There are no recorded expenses for this reporting week.");
      return;
    }

    if (existingWeeklyReport) {
      setMessage(
        `A report for ${week.start} to ${week.end} has already been submitted.`,
      );
      return;
    }

    const submittedAt = new Date().toISOString();

    const report = {
      id: `TIT-WEEK-${crypto.randomUUID()}`,
      department: DEPARTMENT,
      status: "Submitted",
      submittedBy: "Department Head",
      weekStart: week.start,
      weekEnd: week.end,
      totalSpent: weeklyTotal,
      allocatedBudget: allocation,
      remainingBudget: balance,
      submittedAt,
      expenses: weeklyExpenses.map((item) => ({
        id: item.id,
        purpose: item.purpose,
        category: item.category,
        date: item.date,
        amount: Number(item.amount),
        receiptName: item.receiptName || item.receiptReference || "",
      })),
      reviewComment: "",
      reviewedAt: "",
      reviewedBy: "",
    };

    saveWeeklyReports([...weeklyReports, report]);
    setWeeklyReports((previous) => [...previous, report]);
    setMessage("Weekly expenditure report submitted to Finance successfully.");
  };

  const handleBudgetChangeRequest = (event) => {
    event.preventDefault();

    if (staffRole !== "Department Head") {
      setMessage("Only the Department Head can request a budget adjustment.");
      return;
    }

    if (!currentBudget) {
      setMessage("There is no approved budget to adjust.");
      return;
    }

    if (hasOpenChangeRequest) {
      setMessage("There is already a budget adjustment awaiting a decision.");
      return;
    }

    const proposedAmount = Number(changeForm.proposedAmount);
    const reason = changeForm.reason.trim();

    if (!Number.isFinite(proposedAmount) || proposedAmount <= 0 || !reason) {
      setMessage("Enter a valid proposed amount and explain the reason.");
      return;
    }

    if (proposedAmount === allocation) {
      setMessage("The proposed amount is the same as the current allocation.");
      return;
    }

    const requests = readBudgetChangeRequests([]);
    const requestId = `BCR-${crypto.randomUUID()}`;
    const submittedAt = new Date().toISOString();
    const difference = proposedAmount - allocation;

    const request = {
      id: requestId,
      budgetId: currentBudget.id,
      department: DEPARTMENT,
      period: currentBudget.period,
      requestedBy: "Department Head",
      requestType:
        difference > 0
          ? "Budget Increase"
          : difference < 0
            ? "Budget Reduction"
            : "Budget Adjustment",
      currentAmount: allocation,
      proposedAmount,
      difference,
      reason,
      submittedAt,
      status: "Pending Finance Review",
      financeComment: "",
      directorComment: "",
      ceoComment: "",
      history: [
        {
          action: "Change request submitted",
          by: "Department Head",
          date: submittedAt,
          comment: reason,
        },
      ],
    };

    saveBudgetChangeRequests([...requests, request]);

    const nextBudgets = budgets.map((item) =>
      item.id === currentBudget.id
        ? {
            ...item,
            changeRequest: {
              id: requestId,
              proposedAmount,
              reason,
              status: "Pending Finance Review",
              requestedAt: submittedAt,
            },
          }
        : item,
    );

    saveDepartmentBudgets(nextBudgets);
    setBudgets(nextBudgets);

    setChangeForm({ proposedAmount: "", reason: "" });

    setMessage("Budget adjustment request submitted to Finance for review.");
  };

  const reportStatusLabel = existingWeeklyReport
    ? existingWeeklyReport.status
    : "Not submitted";

  if (staffRole !== "Department Head") {
    return (
      <section className="technology-budget">
        <div className="technology-budget-heading">
          <div>
            <span>TECHNOLOGY & IT</span>
            <h2>Budget & Weekly Expenditure</h2>
            <p>Departmental financial records and expenditure reporting.</p>
          </div>
        </div>

        <div className="technology-budget-access">
          <h3>Restricted Department Head Access</h3>
          <p>
            Budget allocation details, expenditure records, adjustment requests
            and weekly financial submissions are restricted to the Technology &
            IT Department Head.
          </p>

          <label>
            Demonstration role selector
            <select
              value={staffRole}
              onChange={(event) => setStaffRole(event.target.value)}
            >
              <option>Department Officer</option>
              <option>Department Assistant</option>
              <option>Department Head</option>
            </select>
          </label>

          <small>
            This is a frontend demonstration. Verified role permissions will be
            enforced by the backend.
          </small>
        </div>
      </section>
    );
  }

  return (
    <section className="technology-budget">
      <div className="technology-budget-heading">
        <div>
          <span>TECHNOLOGY & IT · FINANCIAL CONTROL</span>
          <h2>Budget & Weekly Expenditure</h2>
          <p>
            Monitor the approved departmental allocation, record expenditure and
            submit weekly reports to Finance & Accounts.
          </p>
        </div>

        <label className="technology-budget-role">
          Demonstration role
          <select
            value={staffRole}
            onChange={(event) => setStaffRole(event.target.value)}
          >
            <option>Department Head</option>
            <option>Department Officer</option>
            <option>Department Assistant</option>
          </select>
        </label>
      </div>

      {message && (
        <div className="technology-budget-message" role="status">
          {message}
        </div>
      )}

      <nav className="technology-budget-tabs">
        {[
          ["overview", "Overview"],
          ["expenses", "Expenditure Records"],
          ["reports", "Weekly Reports"],
          ["adjustments", "Budget Adjustment"],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={activeView === value ? "active" : ""}
            onClick={() => {
              setActiveView(value);
              setMessage("");
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {!currentBudget && (
        <div className="technology-budget-alert">
          <strong>No approved budget allocation found.</strong>
          <p>
            Contact Finance & Accounts to confirm the Technology & IT budget for
            the current reporting period.
          </p>
        </div>
      )}

      {activeView === "overview" && (
        <>
          <div className="technology-budget-summary">
            <article>
              <span>Approved Allocation</span>
              <strong>{money(allocation)}</strong>
              <small>{currentBudget?.period || "No approved period"}</small>
            </article>

            <article>
              <span>Total Expenditure</span>
              <strong>{money(totalSpent)}</strong>
              <small>Recorded against the approved allocation</small>
            </article>

            <article>
              <span>Remaining Balance</span>
              <strong className={balance < 0 ? "negative" : ""}>
                {money(balance)}
              </strong>
              <small>Allocation less recorded expenditure</small>
            </article>

            <article>
              <span>Recorded Expense Entries</span>
              <strong>{departmentExpenses.length}</strong>
              <small>Technology & IT records</small>
            </article>
          </div>

          <div className="technology-budget-panel">
            <div className="technology-budget-panel-heading">
              <div>
                <span>ALLOCATION PERFORMANCE</span>
                <h3>Budget utilisation</h3>
              </div>
              <strong>{percentage.toFixed(1)}%</strong>
            </div>

            <div className="technology-budget-progress">
              <div
                className={balance < 0 ? "over" : ""}
                style={{ width: `${percentage}%` }}
              />
            </div>

            <div className="technology-budget-progress-labels">
              <span>Spent: {money(totalSpent)}</span>
              <span>Remaining: {money(balance)}</span>
            </div>

            {balance < 0 && (
              <p className="technology-budget-warning">
                Expenditure has exceeded the approved allocation. Review
                spending and submit an adjustment request if necessary.
              </p>
            )}
          </div>

          <div className="technology-budget-quick-actions">
            <button
              type="button"
              onClick={() => {
                setActiveView("expenses");
                setShowExpenseForm(true);
              }}
            >
              + Record Expenditure
            </button>

            <button type="button" onClick={() => setActiveView("reports")}>
              Prepare Weekly Report
            </button>

            <button type="button" onClick={() => setActiveView("adjustments")}>
              Request Budget Adjustment
            </button>
          </div>

          <div className="technology-budget-panel">
            <span>FINANCIAL RESPONSIBILITY</span>
            <h3>Department Head accountability</h3>
            <p>
              The Department Head is responsible for departmental expenditure
              records, supporting receipts, weekly financial reporting and
              explaining any missing funds or unusual expenditure. Finance
              reviews submissions, the Director provides oversight and the CEO
              retains final authority over budget adjustment decisions.
            </p>
          </div>
        </>
      )}

      {activeView === "expenses" && (
        <>
          <div className="technology-budget-section-heading">
            <div>
              <span>DEPARTMENT SPENDING</span>
              <h3>Expenditure Records</h3>
              <p>
                Record each departmental expense against the approved budget.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowExpenseForm((previous) => !previous)}
            >
              {showExpenseForm ? "Close Form" : "+ Record Expense"}
            </button>
          </div>

          {showExpenseForm && (
            <form
              className="technology-budget-form"
              onSubmit={handleAddExpense}
            >
              <h3>New Expenditure Entry</h3>

              <div className="technology-budget-form-grid">
                <label>
                  Expense date
                  <input
                    type="date"
                    name="date"
                    value={expenseForm.date}
                    onChange={updateExpenseField}
                    required
                  />
                </label>

                <label>
                  Expense category
                  <select
                    name="category"
                    value={expenseForm.category}
                    onChange={updateExpenseField}
                  >
                    <option>Software & Subscriptions</option>
                    <option>Hardware & Equipment</option>
                    <option>Website & Hosting</option>
                    <option>Internet & Communication</option>
                    <option>Repairs & Maintenance</option>
                    <option>Cybersecurity</option>
                    <option>IT Support & Services</option>
                    <option>Other</option>
                  </select>
                </label>

                <label className="full">
                  Purpose / description
                  <input
                    type="text"
                    name="purpose"
                    placeholder="Describe what the company paid for"
                    value={expenseForm.purpose}
                    onChange={updateExpenseField}
                    required
                  />
                </label>

                <label>
                  Amount (KSh)
                  <input
                    type="number"
                    name="amount"
                    min="1"
                    step="1"
                    placeholder="Enter amount"
                    value={expenseForm.amount}
                    onChange={updateExpenseField}
                    required
                  />
                </label>

                <label>
                  Receipt reference
                  <input
                    type="text"
                    name="receiptReference"
                    placeholder="e.g. IT-REC-001"
                    value={expenseForm.receiptReference}
                    onChange={updateExpenseField}
                  />
                </label>

                <label className="full">
                  Receipt file (PDF or image, maximum 5MB)
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={handleReceiptChange}
                  />
                  <small>
                    {receiptFile
                      ? `Selected: ${receiptFile.name}`
                      : "The filename is recorded in this demonstration. File storage will be added with the backend."}
                  </small>
                </label>
              </div>

              <div className="technology-budget-form-actions">
                <button type="submit">Save Expenditure</button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowExpenseForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="technology-budget-table-wrap">
            <table className="technology-budget-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Purpose</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Receipt</th>
                </tr>
              </thead>

              <tbody>
                {departmentExpenses.length ? (
                  departmentExpenses.map((item) => (
                    <tr key={item.id}>
                      <td>{formatDate(item.date)}</td>
                      <td>{item.purpose}</td>
                      <td>{item.category}</td>
                      <td>{money(item.amount)}</td>
                      <td>
                        {item.receiptName ||
                          item.receiptReference ||
                          "Not supplied"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty">
                      No Technology & IT expenditure entries have been recorded
                      yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeView === "reports" && (
        <>
          <div className="technology-budget-section-heading">
            <div>
              <span>FINANCE REPORTING</span>
              <h3>Weekly Expenditure Report</h3>
              <p>
                Select a week, review its recorded expenses and submit the
                report to Finance & Accounts.
              </p>
            </div>
          </div>

          <div className="technology-budget-report-panel">
            <label>
              Select a date within the reporting week
              <input
                type="date"
                value={weekDate}
                onChange={(event) => setWeekDate(event.target.value)}
              />
            </label>

            <div className="technology-budget-week-range">
              <div>
                <small>Week begins</small>
                <strong>{formatDate(week.start)}</strong>
              </div>
              <div>
                <small>Week ends</small>
                <strong>{formatDate(week.end)}</strong>
              </div>
            </div>

            <div className="technology-budget-report-totals">
              <div>
                <span>Weekly expenditure</span>
                <strong>{money(weeklyTotal)}</strong>
              </div>
              <div>
                <span>Number of expenses</span>
                <strong>{weeklyExpenses.length}</strong>
              </div>
              <div>
                <span>Budget remaining</span>
                <strong className={balance < 0 ? "negative" : ""}>
                  {money(balance)}
                </strong>
              </div>
            </div>

            <div className="technology-budget-table-wrap">
              <table className="technology-budget-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklyExpenses.length ? (
                    weeklyExpenses.map((item) => (
                      <tr key={item.id}>
                        <td>{formatDate(item.date)}</td>
                        <td>{item.purpose}</td>
                        <td>{item.category}</td>
                        <td>{money(item.amount)}</td>
                        <td>
                          {item.receiptName ||
                            item.receiptReference ||
                            "Not supplied"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="empty">
                        No expenditure recorded for this week.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="technology-budget-submit-report">
              <div>
                <span>REPORT STATUS</span>
                <strong>{reportStatusLabel}</strong>
                {existingWeeklyReport?.reviewComment && (
                  <p>Finance comment: {existingWeeklyReport.reviewComment}</p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSubmitWeeklyReport}
                disabled={
                  Boolean(existingWeeklyReport) || weeklyExpenses.length === 0
                }
              >
                {existingWeeklyReport
                  ? "Report Already Submitted"
                  : "Submit Report to Finance"}
              </button>
            </div>
          </div>

          <div className="technology-budget-panel">
            <span>SUBMISSION HISTORY</span>
            <h3>Previous weekly reports</h3>

            {weeklyReports.filter((item) => item.department === DEPARTMENT)
              .length ? (
              <div className="technology-budget-history">
                {weeklyReports
                  .filter((item) => item.department === DEPARTMENT)
                  .sort((a, b) =>
                    String(b.submittedAt).localeCompare(String(a.submittedAt)),
                  )
                  .map((report) => (
                    <div key={report.id}>
                      <div>
                        <strong>
                          {formatDate(report.weekStart)} –{" "}
                          {formatDate(report.weekEnd)}
                        </strong>
                        <small>{report.id}</small>
                      </div>
                      <strong>{money(report.totalSpent)}</strong>
                      <span className="technology-budget-report-status">
                        {report.status}
                      </span>
                    </div>
                  ))}
              </div>
            ) : (
              <p>No weekly reports have been submitted yet.</p>
            )}
          </div>
        </>
      )}

      {activeView === "adjustments" && (
        <>
          <div className="technology-budget-section-heading">
            <div>
              <span>FINANCE APPROVAL WORKFLOW</span>
              <h3>Budget Adjustment Request</h3>
              <p>
                Submit a request if the current allocation needs to increase or
                decrease.
              </p>
            </div>
          </div>

          <div className="technology-budget-adjustment-panel">
            <div className="technology-budget-report-totals">
              <div>
                <span>Current approved allocation</span>
                <strong>{money(allocation)}</strong>
              </div>
              <div>
                <span>Expenditure to date</span>
                <strong>{money(totalSpent)}</strong>
              </div>
              <div>
                <span>Current balance</span>
                <strong className={balance < 0 ? "negative" : ""}>
                  {money(balance)}
                </strong>
              </div>
            </div>

            {hasOpenChangeRequest ? (
              <div className="technology-budget-alert">
                <strong>Adjustment request already in progress</strong>
                <p>
                  Current request status: {currentBudget.changeRequest.status}.
                  The original approved allocation remains unchanged until
                  Finance processes an approved request.
                </p>
              </div>
            ) : (
              <form
                className="technology-budget-form"
                onSubmit={handleBudgetChangeRequest}
              >
                <h3>Request a change to the approved allocation</h3>

                <label>
                  Proposed new budget (KSh)
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={changeForm.proposedAmount}
                    onChange={(event) =>
                      setChangeForm((previous) => ({
                        ...previous,
                        proposedAmount: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Reason for adjustment
                  <textarea
                    rows="4"
                    value={changeForm.reason}
                    onChange={(event) =>
                      setChangeForm((previous) => ({
                        ...previous,
                        reason: event.target.value,
                      }))
                    }
                    placeholder="Explain why the department needs this budget adjustment..."
                    required
                  />
                </label>

                <button type="submit">Submit Adjustment Request</button>
              </form>
            )}

            <div className="technology-budget-approval-flow">
              <h3>Approval process</h3>
              <ol>
                <li>Department Head submits the adjustment request.</li>
                <li>Finance & Accounts reviews the request.</li>
                <li>Company Director reviews and forwards it.</li>
                <li>CEO makes the final approval decision.</li>
                <li>Finance updates the official allocation after approval.</li>
              </ol>
            </div>
          </div>
        </>
      )}

      <div className="technology-budget-demo-note">
        <strong>Demonstration mode</strong>
        <p>
          Technology & IT expenditure is recorded and reported through the
          company's shared Finance system. The Department Head is responsible
          for maintaining accurate expense records, supporting documentation,
          weekly reports and budget accountability. Finance reviews submitted
          reports and adjustment requests, while the Company Director provides
          oversight and the CEO retains final approval authority.
        </p>
      </div>
    </section>
  );
};

export default TechnologyBudget;
