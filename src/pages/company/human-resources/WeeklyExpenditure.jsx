import { useEffect, useMemo, useState } from "react";
import {
  readWeeklyReportsStrict,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";
import "./WeeklyExpenditure.css";

const DEPARTMENT = "Human Resources";

const expenseCategories = [
  "Office Supplies",
  "Recruitment",
  "Training",
  "Staff Welfare",
  "Travel & Transport",
  "Employee Relations",
  "Documentation",
  "Other",
];

const reportStatuses = ["All", "Pending", "Approved", "Rejected"];

const createId = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `HR-WEEK-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const getToday = () => new Date().toISOString().slice(0, 10);

const formatCurrency = (amount) => {
  const value = Number(amount);

  return `KSh ${(Number.isFinite(value) ? value : 0).toLocaleString("en-KE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

function readInitialReports() {
  try {
    const result = readWeeklyReportsStrict();

    if (!Array.isArray(result)) {
      throw new Error("Invalid weekly expenditure records.");
    }

    return {
      reports: result,
      error: false,
    };
  } catch {
    return {
      reports: [],
      error: true,
    };
  }
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function normaliseStatus(status) {
  const value = String(status || "Pending")
    .trim()
    .toLowerCase();

  if (value === "approved") return "Approved";
  if (value === "rejected") return "Rejected";

  return "Pending";
}

function normaliseReport(report) {
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    return null;
  }

  const expenses = Array.isArray(report.expenses)
    ? report.expenses
        .filter(
          (expense) =>
            expense && typeof expense === "object" && !Array.isArray(expense),
        )
        .map((expense) => ({
          description: String(expense.description || ""),
          category: expenseCategories.includes(expense.category)
            ? expense.category
            : "Other",
          amount: Number.isFinite(Number(expense.amount))
            ? Number(expense.amount)
            : 0,
        }))
    : [];

  const history = Array.isArray(report.history)
    ? report.history.filter(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      )
    : [];

  return {
    ...report,
    id: String(report.id || report.reference || createId()),
    reference: String(report.reference || "Unreferenced report"),
    department: String(report.department || report.departmentName || ""),
    departmentName: String(report.departmentName || report.department || ""),
    weekStart: String(report.weekStart || ""),
    weekEnd: String(report.weekEnd || ""),
    expenses,
    totalAmount: Number.isFinite(Number(report.totalAmount))
      ? Number(report.totalAmount)
      : 0,
    notes: String(report.notes || ""),
    status: normaliseStatus(report.status),
    financeComments: String(report.financeComments || ""),
    financeDecision: String(report.financeDecision || ""),
    history,
    createdAt: report.createdAt || null,
    submittedAt: report.submittedAt || null,
    updatedAt: report.updatedAt || null,
  };
}

function WeeklyExpenditure() {
  const [initialData] = useState(() => readInitialReports());

  const [reports, setReports] = useState(initialData.reports);
  const [storageError, setStorageError] = useState(initialData.error);

  const [showForm, setShowForm] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [notes, setNotes] = useState("");

  const [expenses, setExpenses] = useState([
    {
      id: createId(),
      description: "",
      category: "Office Supplies",
      amount: "",
    },
  ]);

  // Keep this department connected to the shared Finance report store.
  useEffect(() => {
    const refreshReports = () => {
      try {
        const latest = readWeeklyReportsStrict();

        if (!Array.isArray(latest)) {
          throw new Error("Invalid weekly expenditure records.");
        }

        setReports(latest);
        setStorageError(false);
      } catch {
        // Preserve the last successfully loaded records.
        setStorageError(true);
      }
    };

    const unsubscribe = subscribeToWeeklyReportUpdates(refreshReports);

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  // Close the report details dialog with Escape.
  useEffect(() => {
    if (!selectedReport) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedReport(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedReport]);

  const departmentReports = useMemo(() => {
    return reports
      .map(normaliseReport)
      .filter(
        (report) =>
          report &&
          (report.department === DEPARTMENT ||
            report.departmentName === DEPARTMENT),
      )
      .sort(
        (a, b) =>
          new Date(b.weekStart || b.createdAt || 0) -
          new Date(a.weekStart || a.createdAt || 0),
      );
  }, [reports]);

  const totalExpenditure = departmentReports.reduce(
    (total, report) => total + report.totalAmount,
    0,
  );

  const pendingReports = departmentReports.filter(
    (report) => report.status === "Pending",
  ).length;

  const approvedReports = departmentReports.filter(
    (report) => report.status === "Approved",
  ).length;

  const filteredReports = useMemo(() => {
    const term = search.trim().toLowerCase();

    return departmentReports.filter((report) => {
      const matchesFilter = filter === "All" || report.status === filter;

      const searchText = [
        report.reference,
        report.weekStart,
        report.weekEnd,
        report.notes,
        report.status,
        ...report.expenses.map((expense) => expense.description),
      ]
        .join(" ")
        .toLowerCase();

      return matchesFilter && searchText.includes(term);
    });
  }, [departmentReports, filter, search]);

  const formTotal = expenses.reduce((total, expense) => {
    const amount = Number(expense.amount);

    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);

  function showFeedback(message, type = "success") {
    setNotice(message);
    setNoticeType(type);
  }

  function resetForm() {
    setWeekStart("");
    setWeekEnd("");
    setNotes("");

    setExpenses([
      {
        id: createId(),
        description: "",
        category: "Office Supplies",
        amount: "",
      },
    ]);
  }

  function openForm() {
    setNotice("");
    resetForm();
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    resetForm();
  }

  function updateExpense(id, field, value) {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === id ? { ...expense, [field]: value } : expense,
      ),
    );
  }

  function addExpense() {
    setExpenses((current) => [
      ...current,
      {
        id: createId(),
        description: "",
        category: "Office Supplies",
        amount: "",
      },
    ]);
  }

  function removeExpense(id) {
    setExpenses((current) =>
      current.length > 1
        ? current.filter((expense) => expense.id !== id)
        : current,
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    setNotice("");

    if (storageError) {
      showFeedback(
        "Weekly report storage needs attention. No changes have been submitted.",
        "error",
      );
      return;
    }

    if (!isValidDate(weekStart) || !isValidDate(weekEnd)) {
      showFeedback("Enter valid reporting week dates.", "error");
      return;
    }

    if (weekEnd < weekStart) {
      showFeedback(
        "The week ending date cannot be before the starting date.",
        "error",
      );
      return;
    }

    if (weekStart > getToday() || weekEnd > getToday()) {
      showFeedback("You cannot submit a report for future dates.", "error");
      return;
    }

    if (!expenses.length) {
      showFeedback("Add at least one expense item.", "error");
      return;
    }

    const invalidExpense = expenses.find((expense) => {
      const description = expense.description.trim();
      const amount = Number(expense.amount);

      return (
        !description ||
        !expenseCategories.includes(expense.category) ||
        expense.amount === "" ||
        !Number.isFinite(amount) ||
        amount <= 0
      );
    });

    if (invalidExpense) {
      showFeedback(
        "Complete every expense row with a description, valid category and amount greater than zero. Remove unused rows.",
        "error",
      );
      return;
    }

    const validExpenses = expenses.map((expense) => ({
      description: expense.description.trim(),
      category: expense.category,
      amount: Number(expense.amount),
    }));

    const totalAmount = validExpenses.reduce(
      (total, expense) => total + expense.amount,
      0,
    );

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      showFeedback("Enter a valid total expenditure amount.", "error");
      return;
    }

    // Read the latest shared records before checking duplicates.
    let latestReports;

    try {
      latestReports = readWeeklyReportsStrict();

      if (!Array.isArray(latestReports)) {
        throw new Error("Invalid weekly report records.");
      }
    } catch {
      setStorageError(true);
      showFeedback(
        "The shared Finance records could not be read. Your report has not been submitted.",
        "error",
      );
      return;
    }

    const duplicate = latestReports.some(
      (report) =>
        (report.department === DEPARTMENT ||
          report.departmentName === DEPARTMENT) &&
        report.weekStart === weekStart &&
        report.weekEnd === weekEnd,
    );

    if (duplicate) {
      showFeedback(
        "A Human Resources report already exists for this reporting period.",
        "error",
      );
      return;
    }

    const now = new Date().toISOString();
    const id = createId();

    const newReport = {
      id,
      reference: `HR-EXP-${id.slice(-8).toUpperCase()}`,
      department: DEPARTMENT,
      departmentName: DEPARTMENT,
      weekStart,
      weekEnd,
      expenses: validExpenses,
      totalAmount,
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

    const updatedReports = [...latestReports, newReport];

    try {
      saveWeeklyReports(updatedReports);

      // Confirm that the shared store actually contains this report.
      const savedReports = readWeeklyReportsStrict();

      if (
        !Array.isArray(savedReports) ||
        !savedReports.some(
          (report) =>
            report.id === id || report.reference === newReport.reference,
        )
      ) {
        throw new Error("Report save could not be verified.");
      }

      setReports(savedReports);
      setStorageError(false);
      closeForm();

      showFeedback(
        "Weekly expenditure report submitted successfully to Finance.",
      );
    } catch {
      setStorageError(true);

      showFeedback(
        "The report could not be saved or verified. Your form details have been retained. Please check storage before trying again.",
        "error",
      );
    }
  }

  function openReport(report) {
    setSelectedReport(report);
  }

  return (
    <div className="hrw-page">
      <div className="hrw-header">
        <div>
          <span className="hrw-eyebrow">FINANCIAL MANAGEMENT</span>
          <h2>Weekly Expenditure</h2>
          <p>
            Record Human Resources expenses and submit weekly reports to Finance
            &amp; Accounts.
          </p>
        </div>

        <button
          type="button"
          className="hrw-primary-btn"
          onClick={openForm}
          disabled={storageError}
        >
          + New Weekly Report
        </button>
      </div>

      {storageError && (
        <div className="hrw-notice error" role="alert">
          Shared weekly expenditure storage could not be read or verified.
          Existing records have been preserved. Submissions are disabled until
          the storage issue is resolved.
        </div>
      )}

      {notice && (
        <div
          className={`hrw-notice ${noticeType}`}
          role={noticeType === "error" ? "alert" : "status"}
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="hrw-stats">
        <div className="hrw-stat-card">
          <span>Total Recorded Expenditure</span>
          <strong>{formatCurrency(totalExpenditure)}</strong>
        </div>

        <div className="hrw-stat-card">
          <span>Reports Submitted</span>
          <strong>{departmentReports.length}</strong>
        </div>

        <div className="hrw-stat-card">
          <span>Pending Finance Review</span>
          <strong>{pendingReports}</strong>
        </div>

        <div className="hrw-stat-card">
          <span>Approved Reports</span>
          <strong>{approvedReports}</strong>
        </div>
      </div>

      {showForm && (
        <section className="hrw-panel">
          <div className="hrw-panel-heading">
            <div>
              <h3>New Weekly Expenditure Report</h3>
              <p>Enter expenses incurred during the reporting period.</p>
            </div>
          </div>

          <form className="hrw-form" onSubmit={handleSubmit}>
            <div className="hrw-date-grid">
              <label>
                Week Starting
                <input
                  type="date"
                  value={weekStart}
                  onChange={(event) => setWeekStart(event.target.value)}
                  max={getToday()}
                  required
                />
              </label>

              <label>
                Week Ending
                <input
                  type="date"
                  value={weekEnd}
                  onChange={(event) => setWeekEnd(event.target.value)}
                  max={getToday()}
                  min={weekStart || undefined}
                  required
                />
              </label>
            </div>

            <div className="hrw-expense-heading">
              <h4>Expense Items</h4>
              <button
                type="button"
                className="hrw-add-btn"
                onClick={addExpense}
              >
                + Add Expense
              </button>
            </div>

            {expenses.map((expense, index) => (
              <div className="hrw-expense-row" key={expense.id}>
                <div className="hrw-expense-number">{index + 1}</div>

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
                    required
                  >
                    {expenseCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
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
                  className="hrw-remove-btn"
                  onClick={() => removeExpense(expense.id)}
                  disabled={expenses.length === 1}
                  aria-label={`Remove expense ${index + 1}`}
                >
                  ×
                </button>
              </div>
            ))}

            <div className="hrw-form-total">
              <span>Weekly Total</span>
              <strong>{formatCurrency(formTotal)}</strong>
            </div>

            <label>
              Additional Notes
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Add explanations or supporting information..."
                rows="3"
              />
            </label>

            <div className="hrw-form-actions">
              <button
                type="button"
                className="hrw-secondary-btn"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="hrw-primary-btn"
                disabled={storageError}
              >
                Submit to Finance
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="hrw-panel">
        <div className="hrw-panel-heading">
          <div>
            <h3>Weekly Reports</h3>
            <p>Review submitted reports and Finance feedback.</p>
          </div>
        </div>

        <div className="hrw-toolbar">
          <input
            type="search"
            aria-label="Search weekly expenditure reports"
            placeholder="Search reports..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter reports by Finance status"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            {reportStatuses.map((status) => (
              <option key={status} value={status}>
                {status === "All" ? "All Reports" : status}
              </option>
            ))}
          </select>
        </div>

        {filteredReports.length === 0 ? (
          <div className="hrw-empty">
            {departmentReports.length === 0
              ? "No weekly expenditure reports have been submitted by Human Resources."
              : "No reports match your search or status filter."}
          </div>
        ) : (
          <div className="hrw-table-wrap">
            <table className="hrw-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Week</th>
                  <th>Expense Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredReports.map((report) => (
                  <tr key={report.id || report.reference}>
                    <td>{report.reference}</td>

                    <td>
                      {report.weekStart || "—"} to {report.weekEnd || "—"}
                    </td>

                    <td>{report.expenses.length}</td>

                    <td>{formatCurrency(report.totalAmount)}</td>

                    <td>
                      <span
                        className={`hrw-status ${report.status.toLowerCase()}`}
                      >
                        {report.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="hrw-view-btn"
                        onClick={() => openReport(report)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedReport && (
        <div
          className="hrw-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedReport(null);
            }
          }}
        >
          <div
            className="hrw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrw-report-title"
          >
            <div className="hrw-modal-heading">
              <div>
                <span className="hrw-eyebrow">WEEKLY REPORT</span>
                <h3 id="hrw-report-title">{selectedReport.reference}</h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                aria-label="Close weekly report"
              >
                ×
              </button>
            </div>

            <div className="hrw-detail-grid">
              <div>
                <span>Department</span>
                <strong>{DEPARTMENT}</strong>
              </div>

              <div>
                <span>Reporting Period</span>
                <strong>
                  {selectedReport.weekStart || "—"} to{" "}
                  {selectedReport.weekEnd || "—"}
                </strong>
              </div>

              <div>
                <span>Total Expenditure</span>
                <strong>{formatCurrency(selectedReport.totalAmount)}</strong>
              </div>

              <div>
                <span>Finance Status</span>
                <strong>{normaliseStatus(selectedReport.status)}</strong>
              </div>
            </div>

            <div className="hrw-detail-section">
              <h4>Expense Breakdown</h4>

              <div className="hrw-table-wrap">
                <table className="hrw-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedReport.expenses.length > 0 ? (
                      selectedReport.expenses.map((expense, index) => (
                        <tr key={`${selectedReport.id}-expense-${index}`}>
                          <td>{expense.description || "—"}</td>
                          <td>{expense.category}</td>
                          <td>{formatCurrency(expense.amount)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3">No expense items recorded.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="hrw-detail-section">
              <h4>Department Notes</h4>
              <p>{selectedReport.notes || "No additional notes."}</p>
            </div>

            <div className="hrw-detail-section">
              <h4>Finance Feedback</h4>
              <p>
                {selectedReport.financeComments ||
                  selectedReport.financeDecision ||
                  "No Finance feedback recorded yet."}
              </p>
            </div>

            {selectedReport.history.length > 0 && (
              <div className="hrw-detail-section">
                <h4>Report History</h4>

                {selectedReport.history.map((item, index) => (
                  <div
                    className="hrw-history-item"
                    key={`${selectedReport.id}-history-${index}`}
                  >
                    <strong>{String(item.action || "Report updated")}</strong>
                    <span>
                      {item.date
                        ? new Date(item.date).toLocaleString()
                        : "Date not recorded"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="hrw-form-actions">
              <button
                type="button"
                className="hrw-secondary-btn"
                onClick={() => setSelectedReport(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WeeklyExpenditure;
