import { useEffect, useMemo, useState } from "react";
import {
  readWeeklyReportsStrict,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";
import "./WeeklyExpenditure.css";

const DEPARTMENT = "Legal & Compliance";
const STORAGE_ERROR =
  "Weekly reports could not be read or saved. Please try again before submitting.";

const today = () => new Date().toISOString().slice(0, 10);

const createId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `expense-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const createExpense = (category = "Legal Services") => ({
  id: createId(),
  description: "",
  category,
  amount: "",
});

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);

const normaliseStatus = (status) => {
  const value = String(status || "Pending")
    .trim()
    .toLowerCase();

  if (value === "approved") return "Approved";
  if (value === "rejected") return "Rejected";
  if (value === "declined") return "Declined";

  return "Pending";
};

const readReports = () => {
  try {
    const records = readWeeklyReportsStrict();

    if (!Array.isArray(records)) {
      throw new Error("Invalid weekly report data.");
    }

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
};

const isLegalReport = (report) =>
  String(report?.department || report?.departmentName || "")
    .trim()
    .toLowerCase() === DEPARTMENT.toLowerCase();

function WeeklyExpenditure() {
  const [initialData] = useState(readReports);
  const [reports, setReports] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [weekStart, setWeekStart] = useState(today());
  const [weekEnd, setWeekEnd] = useState(today());
  const [preparedBy, setPreparedBy] = useState("");
  const [notes, setNotes] = useState("");

  const [expenses, setExpenses] = useState([createExpense()]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToWeeklyReportUpdates(() => {
      const result = readReports();

      setReports(result.records);
      setStorageError(result.error);
    });

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  const departmentReports = useMemo(
    () =>
      reports
        .filter(isLegalReport)
        .sort(
          (a, b) =>
            new Date(b.weekStart || 0).getTime() -
            new Date(a.weekStart || 0).getTime(),
        ),
    [reports],
  );

  const totalSubmitted = useMemo(
    () =>
      departmentReports.reduce(
        (sum, report) => sum + (Number(report.totalAmount) || 0),
        0,
      ),
    [departmentReports],
  );

  const pendingReports = departmentReports.filter(
    (report) => normaliseStatus(report.status) === "Pending",
  ).length;

  const approvedReports = departmentReports.filter(
    (report) => normaliseStatus(report.status) === "Approved",
  ).length;

  const expenseTotal = expenses.reduce(
    (sum, expense) => sum + (Number(expense.amount) || 0),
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
    setExpenses((current) => [...current, createExpense("Other")]);
  };

  const removeExpense = (id) => {
    setExpenses((current) =>
      current.length > 1
        ? current.filter((expense) => expense.id !== id)
        : current,
    );
  };

  const showMessage = (text, type = "error") => {
    setMessage(text);
    setMessageType(type);
  };

  const resetForm = () => {
    setWeekStart(today());
    setWeekEnd(today());
    setPreparedBy("");
    setNotes("");
    setExpenses([createExpense()]);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (submitting) return;

    setMessage("");

    if (storageError) {
      showMessage(STORAGE_ERROR);
      return;
    }

    if (!preparedBy.trim()) {
      showMessage("Enter the name of the officer preparing this report.");
      return;
    }

    if (!weekStart || !weekEnd || weekEnd < weekStart) {
      showMessage("The week ending date cannot be before the start date.");
      return;
    }

    const validExpenses = [];

    for (const expense of expenses) {
      const description = String(expense.description || "").trim();
      const amountText = String(expense.amount ?? "").trim();
      const amount = Number(amountText);

      if (!description || !amountText) {
        showMessage(
          "Complete the description and amount for every expense row, or remove the unused row.",
        );
        return;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        showMessage("Each expense amount must be greater than zero.");
        return;
      }

      validExpenses.push({
        description,
        category: expense.category,
        amount,
      });
    }

    if (validExpenses.length === 0) {
      showMessage("Add at least one expense before submitting.");
      return;
    }

    let latestReports;

    try {
      latestReports = readWeeklyReportsStrict();

      if (!Array.isArray(latestReports)) {
        throw new Error("Invalid weekly report data.");
      }
    } catch {
      setStorageError(true);
      showMessage(STORAGE_ERROR);
      return;
    }

    const duplicate = latestReports.some(
      (report) =>
        isLegalReport(report) &&
        report.weekStart === weekStart &&
        report.weekEnd === weekEnd,
    );

    if (duplicate) {
      showMessage(
        "A Legal & Compliance report already exists for this reporting period.",
      );
      return;
    }

    const now = new Date().toISOString();
    const totalAmount = validExpenses.reduce(
      (sum, expense) => sum + expense.amount,
      0,
    );

    const newReport = {
      id: `WEEK-${createId()}`,
      department: DEPARTMENT,
      departmentName: DEPARTMENT,
      weekStart,
      weekEnd,
      expenses: validExpenses,
      totalAmount,
      preparedBy: preparedBy.trim(),
      notes: notes.trim(),
      status: "Pending",
      financeComments: "",
      financeDecision: "",
      createdAt: now,
      updatedAt: now,
      submittedAt: now,
      history: [
        {
          action: "Weekly expenditure report submitted to Finance",
          department: DEPARTMENT,
          date: now,
        },
      ],
    };

    setSubmitting(true);

    try {
      const updatedReports = [...latestReports, newReport];

      saveWeeklyReports(updatedReports);

      const savedReports = readWeeklyReportsStrict();

      if (
        !Array.isArray(savedReports) ||
        !savedReports.some((report) => report.id === newReport.id)
      ) {
        throw new Error("Report could not be verified after saving.");
      }

      setReports(savedReports);
      setStorageError(false);
      resetForm();

      showMessage(
        "Weekly expenditure report submitted to Finance successfully.",
        "success",
      );
    } catch {
      setStorageError(true);
      showMessage(STORAGE_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lwe-page">
      <div className="lwe-header">
        <div>
          <span className="lwe-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Weekly Expenditure</h1>
          <p>
            Record departmental expenses and submit weekly expenditure reports
            to Finance & Accounts.
          </p>
        </div>

        <span className="lwe-header-tag">Finance-linked workspace</span>
      </div>

      <div className="lwe-notice">
        <strong>Reporting responsibility:</strong> Enter accurate departmental
        expenditure records. Finance & Accounts reviews submitted reports.
        Submitting a report does not mean that the expenses have been approved
        or paid.
      </div>

      {storageError && (
        <div className="lwe-message error" role="alert">
          {STORAGE_ERROR}
        </div>
      )}

      <div className="lwe-stats">
        <article className="lwe-stat">
          <span>Reports Submitted</span>
          <strong>{departmentReports.length}</strong>
        </article>

        <article className="lwe-stat">
          <span>Total Reported Expenditure</span>
          <strong>{formatCurrency(totalSubmitted)}</strong>
        </article>

        <article className="lwe-stat">
          <span>Pending Review</span>
          <strong>{pendingReports}</strong>
        </article>

        <article className="lwe-stat">
          <span>Approved Reports</span>
          <strong>{approvedReports}</strong>
        </article>
      </div>

      <section className="lwe-panel">
        <div className="lwe-panel-heading">
          <div>
            <h2>Prepare Weekly Report</h2>
            <p>Record each expense for the reporting period.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="lwe-form-grid">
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
                min={weekStart}
                onChange={(event) => setWeekEnd(event.target.value)}
                required
              />
            </label>

            <label className="lwe-full">
              Prepared By
              <input
                type="text"
                value={preparedBy}
                onChange={(event) => setPreparedBy(event.target.value)}
                placeholder="Name of responsible officer"
                maxLength={120}
                required
              />
            </label>
          </div>

          <div className="lwe-expenses-heading">
            <div>
              <h3>Expense Details</h3>
              <p>Add each expense separately.</p>
            </div>

            <button
              type="button"
              className="lwe-add-button"
              onClick={addExpense}
              disabled={submitting}
            >
              + Add Expense
            </button>
          </div>

          <div className="lwe-expense-list">
            {expenses.map((expense, index) => (
              <div className="lwe-expense-row" key={expense.id}>
                <span className="lwe-expense-number">{index + 1}</span>

                <label>
                  Description
                  <input
                    type="text"
                    value={expense.description}
                    onChange={(event) =>
                      updateExpense(
                        expense.id,
                        "description",
                        event.target.value,
                      )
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
                      updateExpense(expense.id, "category", event.target.value)
                    }
                  >
                    <option>Legal Services</option>
                    <option>Regulatory Fees</option>
                    <option>Licences & Permits</option>
                    <option>Documentation</option>
                    <option>Transport</option>
                    <option>Training</option>
                    <option>Office Supplies</option>
                    <option>Other</option>
                  </select>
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
                    placeholder="0"
                    required
                  />
                </label>

                <button
                  type="button"
                  className="lwe-remove-button"
                  onClick={() => removeExpense(expense.id)}
                  aria-label={`Remove expense ${index + 1}`}
                  disabled={expenses.length === 1 || submitting}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="lwe-total">
            <span>Weekly Total</span>
            <strong>{formatCurrency(expenseTotal)}</strong>
          </div>

          <label className="lwe-notes-field">
            Additional Notes
            <textarea
              rows="3"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add explanations or supporting details..."
              maxLength={2000}
            />
          </label>

          {message && (
            <p
              className={`lwe-message ${messageType}`}
              role={messageType === "error" ? "alert" : "status"}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="lwe-submit-button"
            disabled={submitting || storageError}
          >
            {submitting ? "Submitting..." : "Submit Weekly Report to Finance"}
          </button>
        </form>
      </section>

      <section className="lwe-panel">
        <div className="lwe-panel-heading">
          <div>
            <h2>Expenditure Report History</h2>
            <p>Previously submitted Legal & Compliance reports.</p>
          </div>

          <span className="lwe-count">{departmentReports.length} reports</span>
        </div>

        {departmentReports.length === 0 ? (
          <div className="lwe-empty">
            <span aria-hidden="true">▤</span>
            <h3>No reports submitted</h3>
            <p>Your submitted weekly reports will appear here.</p>
          </div>
        ) : (
          <div className="lwe-table-wrap">
            <table className="lwe-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Reporting Period</th>
                  <th>Expenses</th>
                  <th>Total</th>
                  <th>Prepared By</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {departmentReports.map((report) => {
                  const status = normaliseStatus(report.status);

                  return (
                    <tr key={report.id}>
                      <td>{report.id || "—"}</td>
                      <td>
                        {report.weekStart || "—"} – {report.weekEnd || "—"}
                      </td>
                      <td>
                        {Array.isArray(report.expenses)
                          ? report.expenses.length
                          : 0}
                      </td>
                      <td>{formatCurrency(report.totalAmount)}</td>
                      <td>{report.preparedBy || "—"}</td>
                      <td>
                        <span
                          className={`lwe-status ${status.toLowerCase()}`}
                          aria-label={`Report status: ${status}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default WeeklyExpenditure;
