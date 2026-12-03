import { useEffect, useState } from "react";
import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";
import "./WeeklyExpenditure.css";

const DEPARTMENT = "Human Resources";

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const createId = () =>
  `HR-WEEK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const getToday = () => new Date().toISOString().slice(0, 10);

function WeeklyExpenditure() {
  const [initialReports] = useState(() => readWeeklyReports() || []);
  const [reports, setReports] = useState(initialReports);

  const [showForm, setShowForm] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [notice, setNotice] = useState("");

  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [notes, setNotes] = useState("");
  const [expenses, setExpenses] = useState([
    { id: 1, description: "", category: "Office Supplies", amount: "" },
  ]);

  useEffect(() => {
    const unsubscribe = subscribeToWeeklyReportUpdates(() => {
      setReports(readWeeklyReports() || []);
    });

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  const departmentReports = reports
    .filter(
      (report) =>
        report.department === DEPARTMENT ||
        report.departmentName === DEPARTMENT,
    )
    .sort(
      (a, b) =>
        new Date(b.weekStart || b.createdAt || 0) -
        new Date(a.weekStart || a.createdAt || 0),
    );

  const totalExpenditure = departmentReports.reduce(
    (total, report) => total + Number(report.totalAmount || 0),
    0,
  );

  const pendingReports = departmentReports.filter(
    (report) => report.status === "Pending",
  ).length;

  const approvedReports = departmentReports.filter(
    (report) => report.status === "Approved",
  ).length;

  const filteredReports = departmentReports.filter((report) => {
    const matchesFilter = filter === "All" || report.status === filter;

    const searchText = [
      report.reference,
      report.weekStart,
      report.weekEnd,
      report.notes,
      report.status,
    ]
      .join(" ")
      .toLowerCase();

    return matchesFilter && searchText.includes(search.toLowerCase());
  });

  const updateExpense = (id, field, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === id ? { ...expense, [field]: value } : expense,
      ),
    );
  };

  const addExpense = () => {
    setExpenses((current) => [
      ...current,
      {
        id: Date.now() + Math.floor(Math.random() * 1000),
        description: "",
        category: "Office Supplies",
        amount: "",
      },
    ]);
  };

  const removeExpense = (id) => {
    setExpenses((current) =>
      current.length > 1
        ? current.filter((expense) => expense.id !== id)
        : current,
    );
  };

  const formTotal = expenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0,
  );

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!weekStart || !weekEnd) {
      setNotice("Select the beginning and end dates of the reporting week.");
      return;
    }

    if (weekEnd < weekStart) {
      setNotice("The week ending date cannot be before the starting date.");
      return;
    }

    const validExpenses = expenses.filter(
      (expense) => expense.description.trim() && Number(expense.amount) > 0,
    );

    if (validExpenses.length === 0) {
      setNotice(
        "Add at least one expense with a description and valid amount.",
      );
      return;
    }

    const now = new Date().toISOString();

    const newReport = {
      id: createId(),
      reference: `HR-EXP-${Date.now()}`,
      department: DEPARTMENT,
      departmentName: DEPARTMENT,
      weekStart,
      weekEnd,
      expenses: validExpenses.map((expense) => ({
        description: expense.description.trim(),
        category: expense.category,
        amount: Number(expense.amount),
      })),
      totalAmount: validExpenses.reduce(
        (total, expense) => total + Number(expense.amount),
        0,
      ),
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

    const updatedReports = [...reports, newReport];

    saveWeeklyReports(updatedReports);
    setReports(updatedReports);

    setWeekStart("");
    setWeekEnd("");
    setNotes("");
    setExpenses([
      {
        id: Date.now(),
        description: "",
        category: "Office Supplies",
        amount: "",
      },
    ]);
    setShowForm(false);
    setNotice("Weekly expenditure report submitted to Finance.");
  };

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
          className="hrw-primary-btn"
          onClick={() => {
            setShowForm(!showForm);
            setNotice("");
          }}
        >
          {showForm ? "Close Form" : "+ New Weekly Report"}
        </button>
      </div>

      {notice && <div className="hrw-notice">{notice}</div>}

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
                    <option>Office Supplies</option>
                    <option>Recruitment</option>
                    <option>Training</option>
                    <option>Staff Welfare</option>
                    <option>Travel &amp; Transport</option>
                    <option>Employee Relations</option>
                    <option>Documentation</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Amount (KSh)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={expense.amount}
                    onChange={(event) =>
                      updateExpense(expense.id, "amount", event.target.value)
                    }
                    placeholder="0"
                  />
                </label>

                <button
                  type="button"
                  className="hrw-remove-btn"
                  onClick={() => removeExpense(expense.id)}
                  disabled={expenses.length === 1}
                  aria-label="Remove expense"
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
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button type="submit" className="hrw-primary-btn">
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
            placeholder="Search reports..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="All">All Reports</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {filteredReports.length === 0 ? (
          <div className="hrw-empty">No weekly expenditure reports found.</div>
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
                    <td>{report.reference || "—"}</td>

                    <td>
                      {report.weekStart || "—"} to {report.weekEnd || "—"}
                    </td>

                    <td>{report.expenses?.length || 0}</td>

                    <td>{formatCurrency(report.totalAmount)}</td>

                    <td>
                      <span
                        className={`hrw-status ${String(
                          report.status || "Pending",
                        ).toLowerCase()}`}
                      >
                        {report.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="hrw-view-btn"
                        onClick={() => setSelectedReport(report)}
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
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="hrw-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="hrw-modal-heading">
              <div>
                <span className="hrw-eyebrow">WEEKLY REPORT</span>
                <h3>{selectedReport.reference}</h3>
              </div>

              <button
                onClick={() => setSelectedReport(null)}
                aria-label="Close"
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
                  {selectedReport.weekStart} to {selectedReport.weekEnd}
                </strong>
              </div>

              <div>
                <span>Total Expenditure</span>
                <strong>{formatCurrency(selectedReport.totalAmount)}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedReport.status || "Pending"}</strong>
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
                    {(selectedReport.expenses || []).map((expense, index) => (
                      <tr key={index}>
                        <td>{expense.description}</td>
                        <td>{expense.category}</td>
                        <td>{formatCurrency(expense.amount)}</td>
                      </tr>
                    ))}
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

            {selectedReport.history?.length > 0 && (
              <div className="hrw-detail-section">
                <h4>Report History</h4>

                {selectedReport.history.map((item, index) => (
                  <div className="hrw-history-item" key={index}>
                    <strong>{item.action}</strong>
                    <span>
                      {item.date ? new Date(item.date).toLocaleString() : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default WeeklyExpenditure;
