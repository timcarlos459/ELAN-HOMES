import { useEffect, useMemo, useState } from "react";
import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";
import "./DepartmentBudget.css";

const DEPARTMENT = "Human Resources";

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const createId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `HRB-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

const normaliseStatus = (value) =>
  String(value || "Pending")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

const formatStatus = (value) =>
  normaliseStatus(value).replace(/\b\w/g, (letter) => letter.toUpperCase());

const safeText = (value, fallback = "—") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

const getRequestId = (request) => request?.id || request?.reference || "";

const getRequestAmount = (request) =>
  Number(request?.requestedAmount ?? request?.amount ?? 0);

const getRequestHistory = (request) =>
  Array.isArray(request?.history)
    ? request.history.filter(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      )
    : [];

function safeReadFinanceData() {
  try {
    const savedBudgets = readDepartmentBudgets();
    const savedRequests = readBudgetChangeRequests();

    if (!Array.isArray(savedBudgets) || !Array.isArray(savedRequests)) {
      return {
        budgets: [],
        requests: [],
        error: true,
      };
    }

    return {
      budgets: savedBudgets.filter(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      ),
      requests: savedRequests.filter(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      ),
      error: false,
    };
  } catch {
    return {
      budgets: [],
      requests: [],
      error: true,
    };
  }
}

function DepartmentBudget() {
  const [initialData] = useState(() => safeReadFinanceData());

  const [budgets, setBudgets] = useState(initialData.budgets);
  const [requests, setRequests] = useState(initialData.requests);

  const [showForm, setShowForm] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const [requestAmount, setRequestAmount] = useState("");
  const [reason, setReason] = useState("");

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [storageError, setStorageError] = useState(initialData.error);
  const [submitting] = useState(false);
  useEffect(() => {
    const refreshFinanceData = () => {
      const latest = safeReadFinanceData();

      if (latest.error) {
        setStorageError(true);
        return;
      }

      setBudgets(latest.budgets);
      setRequests(latest.requests);

      setSelectedRequest((previous) => {
        if (!previous) return null;

        const updated = latest.requests.find(
          (request) => getRequestId(request) === getRequestId(previous),
        );

        return updated || previous;
      });

      setStorageError(false);
    };

    const unsubscribe = subscribeToFinanceUpdates(refreshFinanceData);

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    if (!selectedRequest) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedRequest(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedRequest]);

  const departmentBudget = budgets.find(
    (budget) =>
      budget.department === DEPARTMENT || budget.departmentName === DEPARTMENT,
  );

  const allocation = Number(
    departmentBudget?.allocation ??
      departmentBudget?.allocated ??
      departmentBudget?.budget ??
      0,
  );

  const expenditure = Number(
    departmentBudget?.expenditure ??
      departmentBudget?.spent ??
      departmentBudget?.totalSpent ??
      0,
  );

  const safeAllocation = Number.isFinite(allocation) ? allocation : 0;

  const safeExpenditure = Number.isFinite(expenditure) ? expenditure : 0;

  const remaining = safeAllocation - safeExpenditure;

  const expenditurePercentage =
    safeAllocation > 0
      ? Math.min((safeExpenditure / safeAllocation) * 100, 100)
      : 0;

  const departmentRequests = useMemo(
    () =>
      requests
        .filter(
          (request) =>
            request.department === DEPARTMENT ||
            request.departmentName === DEPARTMENT,
        )
        .sort((a, b) => {
          const dateA = Date.parse(a.createdAt || "") || 0;
          const dateB = Date.parse(b.createdAt || "") || 0;

          return dateB - dateA;
        }),
    [requests],
  );

  const pendingCount = departmentRequests.filter(
    (request) => normaliseStatus(request.status) === "pending",
  ).length;

  const filteredRequests = departmentRequests.filter((request) => {
    const matchesFilter =
      filter === "All" ||
      normaliseStatus(request.status) === normaliseStatus(filter);

    const searchText = [
      request.reference,
      request.reason,
      request.description,
      request.status,
      request.requestedAmount,
      request.amount,
    ]
      .map((value) => String(value ?? ""))
      .join(" ")
      .toLowerCase();

    return matchesFilter && searchText.includes(search.trim().toLowerCase());
  });

  function showFeedback(text, type = "success") {
    setNotice(text);
    setNoticeType(type);
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    if (storageError) {
      showFeedback(
        "Finance records could not be read. Contact IT before submitting a request.",
        "error",
      );
      return;
    }

    const amount = Number(requestAmount);

    if (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(amount)) {
      showFeedback("Enter a valid positive whole-number amount.", "error");
      return;
    }

    if (!reason.trim()) {
      showFeedback(
        "Explain why Human Resources needs this budget adjustment.",
        "error",
      );
      return;
    }

    const now = new Date().toISOString();

    const newRequest = {
      id: createId(),
      reference: `HR-BUD-${Date.now()}`,
      department: DEPARTMENT,
      departmentName: DEPARTMENT,
      requestedAmount: amount,
      amount,
      reason: reason.trim(),
      description: reason.trim(),
      status: "Pending",
      financeComments: "",
      financeDecision: "",
      createdAt: now,
      updatedAt: now,
      history: [
        {
          action: "Budget change request submitted to Finance",
          department: DEPARTMENT,
          date: now,
        },
      ],
    };

    const updatedRequests = [...requests, newRequest];

    try {
      saveBudgetChangeRequests(updatedRequests);

      setRequests(updatedRequests);
      setRequestAmount("");
      setReason("");
      setShowForm(false);

      showFeedback("Budget change request submitted to Finance.");
    } catch {
      showFeedback(
        "The budget request could not be saved. Please try again.",
        "error",
      );
    }
  }

  function closeRequestModal() {
    setSelectedRequest(null);
  }

  return (
    <div className="hrb-page">
      <div className="hrb-header">
        <div>
          <span className="hrb-eyebrow">FINANCIAL MANAGEMENT</span>

          <h2>Department Budget</h2>

          <p>
            View the Human Resources allocation and submit budget change
            requests to Finance &amp; Accounts.
          </p>
        </div>

        <button
          type="button"
          className="hrb-primary-btn"
          onClick={() => {
            setShowForm((previous) => !previous);
            setNotice("");
          }}
        >
          {showForm ? "Close Form" : "+ Request Budget Change"}
        </button>
      </div>

      {storageError && (
        <div className="hrb-notice error" role="alert">
          Finance records could not be read. Some displayed information may be
          unavailable. Contact IT before submitting changes.
        </div>
      )}

      {notice && (
        <div
          className={`hrb-notice ${noticeType}`}
          role={noticeType === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {notice}
        </div>
      )}

      <div className="hrb-stats">
        <div className="hrb-stat-card">
          <span>Approved Allocation</span>
          <strong>{formatCurrency(safeAllocation)}</strong>
        </div>

        <div className="hrb-stat-card">
          <span>Recorded Expenditure</span>
          <strong>{formatCurrency(safeExpenditure)}</strong>
        </div>

        <div className="hrb-stat-card">
          <span>Remaining Budget</span>
          <strong>{formatCurrency(remaining)}</strong>
        </div>

        <div className="hrb-stat-card">
          <span>Pending Requests</span>
          <strong>{pendingCount}</strong>
        </div>
      </div>

      <section className="hrb-panel">
        <div className="hrb-panel-heading">
          <div>
            <h3>Budget Allocation</h3>
            <p>Finance-approved Human Resources budget</p>
          </div>

          <span className="hrb-status">
            {departmentBudget ? "Finance Record" : "Awaiting Allocation"}
          </span>
        </div>

        {departmentBudget ? (
          <>
            <div className="hrb-budget-details">
              <div>
                <span>Department</span>
                <strong>{DEPARTMENT}</strong>
              </div>

              <div>
                <span>Allocation</span>
                <strong>{formatCurrency(safeAllocation)}</strong>
              </div>

              <div>
                <span>Expenditure</span>
                <strong>{formatCurrency(safeExpenditure)}</strong>
              </div>

              <div>
                <span>Remaining</span>
                <strong>{formatCurrency(remaining)}</strong>
              </div>
            </div>

            <div
              className="hrb-progress-track"
              role="progressbar"
              aria-label="Human Resources budget expenditure"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number(expenditurePercentage.toFixed(1))}
            >
              <div
                className="hrb-progress-fill"
                style={{
                  width: `${expenditurePercentage}%`,
                }}
              />
            </div>

            <small className="hrb-progress-label">
              {safeAllocation > 0
                ? `${((safeExpenditure / safeAllocation) * 100).toFixed(
                    1,
                  )}% of allocation recorded as expenditure`
                : "No approved allocation recorded yet"}
            </small>
          </>
        ) : (
          <div className="hrb-empty">
            No Human Resources budget allocation has been recorded by Finance
            yet.
          </div>
        )}
      </section>

      {showForm && (
        <section className="hrb-panel">
          <div className="hrb-panel-heading">
            <div>
              <h3>Request Budget Change</h3>
              <p>Finance &amp; Accounts must review and approve the request.</p>
            </div>
          </div>

          <form className="hrb-form" onSubmit={handleSubmit}>
            <label>
              Requested Amount (KSh)
              <input
                type="number"
                min="1"
                step="1"
                value={requestAmount}
                onChange={(event) => setRequestAmount(event.target.value)}
                placeholder="Enter requested amount"
                required
                disabled={storageError || submitting}
              />
            </label>

            <label>
              Reason for Request
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain why Human Resources needs this budget adjustment..."
                rows="4"
                required
                disabled={storageError || submitting}
              />
            </label>

            <div className="hrb-form-actions">
              <button
                type="button"
                className="hrb-secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="hrb-primary-btn"
                disabled={storageError || submitting}
              >
                {submitting ? "Submitting..." : "Submit to Finance"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="hrb-panel">
        <div className="hrb-panel-heading">
          <div>
            <h3>Budget Change Requests</h3>
            <p>Track requests submitted to Finance &amp; Accounts.</p>
          </div>
        </div>

        <div className="hrb-toolbar">
          <input
            type="search"
            aria-label="Search budget requests"
            placeholder="Search requests..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter budget requests"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="All">All Requests</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="hrb-empty">No budget change requests found.</div>
        ) : (
          <div className="hrb-table-wrap">
            <table className="hrb-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Requested Amount</th>
                  <th>Reason</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((request, index) => {
                  const status = normaliseStatus(request.status);

                  return (
                    <tr key={getRequestId(request) || `request-${index}`}>
                      <td>{safeText(request.reference)}</td>

                      <td>{formatCurrency(getRequestAmount(request))}</td>

                      <td>{safeText(request.reason || request.description)}</td>

                      <td>
                        {request.createdAt &&
                        !Number.isNaN(Date.parse(request.createdAt))
                          ? new Date(request.createdAt).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>
                        <span
                          className={`hrb-request-status ${status.replace(
                            /\s+/g,
                            "-",
                          )}`}
                        >
                          {formatStatus(request.status)}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="hrb-view-btn"
                          onClick={() => setSelectedRequest(request)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRequest && (
        <div
          className="hrb-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeRequestModal();
            }
          }}
        >
          <div
            className="hrb-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrb-modal-title"
          >
            <div className="hrb-modal-heading">
              <div>
                <span className="hrb-eyebrow">BUDGET REQUEST</span>

                <h3 id="hrb-modal-title">
                  {safeText(selectedRequest.reference)}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeRequestModal}
                aria-label="Close budget request details"
              >
                ×
              </button>
            </div>

            <div className="hrb-detail-grid">
              <div>
                <span>Department</span>
                <strong>{DEPARTMENT}</strong>
              </div>

              <div>
                <span>Requested Amount</span>
                <strong>
                  {formatCurrency(getRequestAmount(selectedRequest))}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{formatStatus(selectedRequest.status)}</strong>
              </div>

              <div>
                <span>Submitted</span>
                <strong>
                  {selectedRequest.createdAt &&
                  !Number.isNaN(Date.parse(selectedRequest.createdAt))
                    ? new Date(selectedRequest.createdAt).toLocaleString()
                    : "—"}
                </strong>
              </div>
            </div>

            <div className="hrb-detail-section">
              <h4>Reason for Request</h4>
              <p>
                {safeText(
                  selectedRequest.reason || selectedRequest.description,
                  "No reason provided.",
                )}
              </p>
            </div>

            <div className="hrb-detail-section">
              <h4>Finance Comments</h4>
              <p>
                {safeText(
                  selectedRequest.financeComments ||
                    selectedRequest.financeDecision,
                  "No Finance feedback recorded yet.",
                )}
              </p>
            </div>

            {getRequestHistory(selectedRequest).length > 0 && (
              <div className="hrb-detail-section">
                <h4>Request History</h4>

                {getRequestHistory(selectedRequest).map((item, index) => (
                  <div
                    className="hrb-history-item"
                    key={`${item.date || "history"}-${index}`}
                  >
                    <strong>{safeText(item.action, "Request updated")}</strong>

                    <span>
                      {item.date && !Number.isNaN(Date.parse(item.date))
                        ? new Date(item.date).toLocaleString()
                        : ""}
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

export default DepartmentBudget;
