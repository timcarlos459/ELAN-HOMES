import { useEffect, useMemo, useState } from "react";
import "./WeeklyExpenditureReports.css";

import {
  readWeeklyReports,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "./financeWeeklyReportsStore";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getStatusClass = (status = "") =>
  status.toLowerCase().replaceAll(" ", "-");

const WeeklyExpenditureReports = () => {
  const [initialLoad] = useState(() => {
    try {
      return {
        records: readWeeklyReports([]),
        error: false,
      };
    } catch (error) {
      console.error("Unable to load weekly expenditure reports:", error);

      return {
        records: [],
        error: true,
      };
    }
  });

  const [reports, setReports] = useState(initialLoad.records);
  const [storageError, setStorageError] = useState(initialLoad.error);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [statusFilter, setStatusFilter] = useState("All Statuses");

  const [selectedReportId, setSelectedReportId] = useState(null);
  const [reviewComment, setReviewComment] = useState("");

  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("info");

  useEffect(() => {
    const refreshReports = () => {
      try {
        const updatedReports = readWeeklyReports([]);

        setReports(updatedReports);
        setStorageError(false);
      } catch (error) {
        console.error("Unable to refresh weekly reports:", error);
        setStorageError(true);
      }
    };

    return subscribeToWeeklyReportUpdates(refreshReports);
  }, []);

  const showFeedback = (message, type = "info") => {
    setFeedback(message);
    setFeedbackType(type);
  };

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesDepartment =
        departmentFilter === "All Departments" ||
        report.department === departmentFilter;

      const matchesStatus =
        statusFilter === "All Statuses" || report.status === statusFilter;

      const searchText = `${report.department || ""} ${report.id || ""} ${
        report.submittedBy || ""
      }`.toLowerCase();

      return (
        matchesDepartment &&
        matchesStatus &&
        searchText.includes(search.toLowerCase())
      );
    });
  }, [reports, search, departmentFilter, statusFilter]);

  const selectedReport = useMemo(
    () =>
      filteredReports.find((report) => report.id === selectedReportId) ||
      filteredReports[0] ||
      null,
    [filteredReports, selectedReportId],
  );

  const totalReported = reports.reduce(
    (total, report) => total + (Number(report.totalSpent) || 0),
    0,
  );

  const pendingReports = reports.filter(
    (report) => report.status === "Submitted",
  ).length;

  const reviewedReports = reports.filter(
    (report) => report.status === "Reviewed",
  ).length;

  const saveReviewedReports = (updatedReports, successMessage) => {
    try {
      saveWeeklyReports(updatedReports);

      setReports(updatedReports);
      setStorageError(false);
      setReviewComment("");

      showFeedback(successMessage, "success");
      return true;
    } catch (error) {
      console.error("Unable to save weekly report review:", error);

      setStorageError(true);

      showFeedback(
        error?.message ||
          "Unable to save the review. Please check browser storage.",
        "error",
      );

      return false;
    }
  };

  const returnForCorrection = (reportId) => {
    if (!reviewComment.trim()) {
      showFeedback(
        "Please provide a reason for returning this report.",
        "error",
      );
      return;
    }

    const report = reports.find((item) => item.id === reportId);

    if (!report || report.status !== "Submitted") {
      showFeedback(
        "This report is no longer awaiting Finance review.",
        "error",
      );
      return;
    }

    const reviewedAt = new Date().toISOString();

    const updatedReports = reports.map((item) =>
      item.id === reportId
        ? {
            ...item,
            status: "Returned for Correction",
            reviewComment: reviewComment.trim(),
            reviewedAt,
            reviewedBy: "Finance & Accounts",
          }
        : item,
    );

    saveReviewedReports(
      updatedReports,
      "Report returned to the department for correction.",
    );
  };

  const markReviewed = (reportId) => {
    const report = reports.find((item) => item.id === reportId);

    if (!report || report.status !== "Submitted") {
      showFeedback(
        "This report is no longer awaiting Finance review.",
        "error",
      );
      return;
    }

    const reviewedAt = new Date().toISOString();

    const updatedReports = reports.map((item) =>
      item.id === reportId
        ? {
            ...item,
            status: "Reviewed",
            reviewComment: reviewComment.trim(),
            reviewedAt,
            reviewedBy: "Finance & Accounts",
          }
        : item,
    );

    saveReviewedReports(
      updatedReports,
      "Report marked as reviewed successfully.",
    );
  };

  return (
    <section className="weekly-reports-page">
      <div className="weekly-reports-heading">
        <div>
          <span className="finance-eyebrow">FINANCE & ACCOUNTS</span>

          <h1>Weekly Expenditure Reports</h1>

          <p>
            Review weekly spending submissions from every department and monitor
            how company funds are being used.
          </p>
        </div>

        <div className="weekly-report-period">
          <span>REPORTING CYCLE</span>
          <strong>Weekly</strong>
        </div>
      </div>

      {feedback && (
        <div
          className={`weekly-report-feedback ${feedbackType}`}
          role="status"
          aria-live="polite"
        >
          {feedback}
        </div>
      )}

      {storageError && (
        <div className="weekly-report-feedback error" role="alert">
          Weekly report records could not be loaded or saved correctly. Check
          browser storage before continuing. Existing records have not been
          intentionally deleted.
        </div>
      )}

      <div className="weekly-report-summary">
        <article>
          <span>Total Reported Expenditure</span>

          <strong>
            {reports.length > 0 ? formatMoney(totalReported) : "—"}
          </strong>

          <small>Across all submitted reports</small>
        </article>

        <article>
          <span>Awaiting Finance Review</span>
          <strong>{pendingReports}</strong>
          <small>Reports requiring attention</small>
        </article>

        <article>
          <span>Reviewed Reports</span>
          <strong>{reviewedReports}</strong>
          <small>Reports reviewed by Finance</small>
        </article>

        <article>
          <span>Reports Received</span>
          <strong>{reports.length}</strong>
          <small>All reporting periods</small>
        </article>
      </div>

      <div className="weekly-report-workspace">
        <div className="weekly-report-list-panel">
          <div className="weekly-report-panel-heading">
            <div>
              <h2>Department Submissions</h2>
              <p>Review reports submitted by department heads.</p>
            </div>
          </div>

          <div className="weekly-report-filters">
            <input
              type="search"
              placeholder="Search department or report..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
            >
              <option value="All Departments">All Departments</option>

              {departments.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Reviewed">Reviewed</option>
              <option value="Returned for Correction">
                Returned for Correction
              </option>
            </select>
          </div>

          <div className="weekly-report-list">
            {filteredReports.length === 0 ? (
              <div className="weekly-report-empty">
                <span>▤</span>
                <h3>No reports found</h3>

                <p>
                  Departmental weekly expenditure submissions will appear here
                  once submitted.
                </p>
              </div>
            ) : (
              filteredReports.map((report) => (
                <button
                  type="button"
                  className={`weekly-report-list-item ${
                    selectedReport?.id === report.id ? "active" : ""
                  }`}
                  key={report.id}
                  onClick={() => {
                    setSelectedReportId(report.id);
                    setReviewComment("");
                    setFeedback("");
                  }}
                >
                  <div className="weekly-report-item-top">
                    <strong>{report.department}</strong>

                    <span
                      className={`weekly-status ${getStatusClass(
                        report.status,
                      )}`}
                    >
                      {report.status}
                    </span>
                  </div>

                  <span className="weekly-report-id">{report.id}</span>

                  <div className="weekly-report-item-bottom">
                    <span>
                      {formatDate(report.weekStart)} –{" "}
                      {formatDate(report.weekEnd)}
                    </span>

                    <strong>{formatMoney(report.totalSpent)}</strong>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="weekly-report-details-panel">
          {!selectedReport ? (
            <div className="weekly-report-empty">
              <h3>Select a department report</h3>

              <p>Choose a submission to view its expenditure details.</p>
            </div>
          ) : (
            <>
              <div className="weekly-report-detail-heading">
                <div>
                  <span className="finance-eyebrow">REPORT DETAILS</span>

                  <h2>{selectedReport.department}</h2>

                  <p>
                    {formatDate(selectedReport.weekStart)} –{" "}
                    {formatDate(selectedReport.weekEnd)}
                  </p>
                </div>

                <span
                  className={`weekly-status ${getStatusClass(
                    selectedReport.status,
                  )}`}
                >
                  {selectedReport.status}
                </span>
              </div>

              <div className="weekly-report-total">
                <span>Total Weekly Expenditure</span>

                <strong>{formatMoney(selectedReport.totalSpent)}</strong>
              </div>

              <div className="weekly-report-meta">
                <div>
                  <span>Submitted By</span>
                  <strong>{selectedReport.submittedBy || "—"}</strong>
                </div>

                <div>
                  <span>Submitted On</span>
                  <strong>{formatDate(selectedReport.submittedAt)}</strong>
                </div>

                <div>
                  <span>Department Budget</span>
                  <strong>
                    {selectedReport.allocatedBudget != null
                      ? formatMoney(selectedReport.allocatedBudget)
                      : "—"}
                  </strong>
                </div>

                <div>
                  <span>Remaining Budget</span>
                  <strong>
                    {selectedReport.remainingBudget != null
                      ? formatMoney(selectedReport.remainingBudget)
                      : "—"}
                  </strong>
                </div>
              </div>

              <div className="weekly-report-expenses">
                <h3>Expenditure Breakdown</h3>

                {!selectedReport.expenses?.length ? (
                  <p className="weekly-report-no-expenses">
                    No individual expenditure entries were supplied.
                  </p>
                ) : (
                  selectedReport.expenses.map((expense, index) => (
                    <div
                      className="weekly-expense-row"
                      key={expense.id || index}
                    >
                      <div>
                        <strong>
                          {expense.purpose || "Unspecified expense"}
                        </strong>

                        <span>
                          {expense.category || "General"} ·{" "}
                          {formatDate(expense.date)}
                        </span>

                        {expense.receiptName && (
                          <small>
                            Supporting document: {expense.receiptName}
                          </small>
                        )}
                      </div>

                      <strong>{formatMoney(expense.amount)}</strong>
                    </div>
                  ))
                )}
              </div>

              {selectedReport.status !== "Submitted" && (
                <div className="weekly-report-review-history">
                  <h3>Finance Review</h3>

                  <p>Reviewed by: {selectedReport.reviewedBy || "—"}</p>

                  <p>Review date: {formatDate(selectedReport.reviewedAt)}</p>

                  <p>
                    Comment:{" "}
                    {selectedReport.reviewComment || "No comment provided"}
                  </p>
                </div>
              )}

              {selectedReport.status === "Submitted" && (
                <div className="weekly-report-review-actions">
                  <label htmlFor="weekly-review-comment">
                    Finance Review Comment
                  </label>

                  <textarea
                    id="weekly-review-comment"
                    rows="4"
                    maxLength={2000}
                    placeholder="Add review notes or explain any corrections required..."
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    disabled={storageError}
                  />

                  <div>
                    <button
                      type="button"
                      className="weekly-return-button"
                      onClick={() => returnForCorrection(selectedReport.id)}
                      disabled={storageError}
                    >
                      Return for Correction
                    </button>

                    <button
                      type="button"
                      className="weekly-approve-button"
                      onClick={() => markReviewed(selectedReport.id)}
                      disabled={storageError}
                    >
                      Mark as Reviewed
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="weekly-report-governance-note">
        <strong>Finance review controls</strong>

        <p>
          Marking a report as reviewed records a Finance review decision. It
          does not independently verify receipts, confirm that payments occurred
          or authorise expenditure. Returned reports require correction by the
          submitting department. Secure employee identity, permissions,
          supporting-document storage and permanent audit records require
          backend integration.
        </p>
      </div>
    </section>
  );
};

export default WeeklyExpenditureReports;
