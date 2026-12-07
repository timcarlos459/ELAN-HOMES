import { useEffect, useState } from "react";
import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";
import "./DepartmentBudget.css";

const DEPARTMENT_NAME = "Curator Relations";

const REQUEST_TYPES = [
  "Additional Budget",
  "Budget Increase",
  "Budget Reallocation",
  "Emergency Funding",
];

const formatCurrency = (amount) => {
  const value = Number(amount);

  return `KSh ${
    Number.isFinite(value)
      ? value.toLocaleString("en-KE", {
          maximumFractionDigits: 0,
        })
      : "0"
  }`;
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const normalizeStatus = (status) =>
  String(status || "Pending")
    .trim()
    .toLowerCase();

const createRequestId = () => {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error("Secure request ID generation is unavailable.");
  }

  return `CUR-BUD-${globalThis.crypto.randomUUID()}`;
};

function DepartmentBudget() {
  // The setter triggers refreshes without an unused state variable.
  const [, setRefreshKey] = useState(0);

  const [requestAmount, setRequestAmount] = useState("");
  const [requestReason, setRequestReason] = useState("");
  const [requestType, setRequestType] = useState("Additional Budget");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Subscribe to shared Finance updates.
  useEffect(() => {
    const unsubscribe = subscribeToFinanceUpdates(() => {
      setRefreshKey((current) => current + 1);
    });

    return unsubscribe;
  }, []);

  // Read the latest shared Finance budget.
  const budgets = readDepartmentBudgets([]).filter(
    (budget) =>
      budget.department === DEPARTMENT_NAME ||
      budget.departmentName === DEPARTMENT_NAME,
  );

  // Read this department's budget requests.
  const requests = readBudgetChangeRequests([]).filter(
    (request) =>
      request.department === DEPARTMENT_NAME ||
      request.departmentName === DEPARTMENT_NAME,
  );

  const budget = budgets[0] || {};

  const allocation = Math.max(
    0,
    Number(budget.allocation ?? budget.allocated ?? budget.budget ?? 0) || 0,
  );

  const expenditure = Math.max(
    0,
    Number(budget.expenditure ?? budget.spent ?? budget.used ?? 0) || 0,
  );

  const storedRemaining = Number(budget.remaining);

  const remaining =
    budget.remaining !== undefined && Number.isFinite(storedRemaining)
      ? storedRemaining
      : allocation - expenditure;

  const utilization =
    allocation > 0
      ? Math.min(Math.max((expenditure / allocation) * 100, 0), 100)
      : 0;

  const pendingRequests = requests.filter(
    (item) => normalizeStatus(item.status) === "pending",
  ).length;

  // Sort request history by most recent first.
  const sortedRequests = requests.slice().sort((a, b) => {
    const dateA = new Date(a.requestedAt || a.createdAt || 0).getTime();

    const dateB = new Date(b.requestedAt || b.createdAt || 0).getTime();

    return (
      (Number.isFinite(dateB) ? dateB : 0) -
      (Number.isFinite(dateA) ? dateA : 0)
    );
  });

  const handleRequest = (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    const amount = Number(requestAmount);
    const reason = requestReason.trim();

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Enter a valid whole-number budget amount.");
      return;
    }

    if (!REQUEST_TYPES.includes(requestType)) {
      setError("Select a valid budget request type.");
      return;
    }

    if (!reason) {
      setError("Provide a reason for this budget request.");
      return;
    }

    if (reason.length > 1000) {
      setError("Please keep the reason within 1,000 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const allRequests = readBudgetChangeRequests([]);

      if (!Array.isArray(allRequests)) {
        throw new Error("Budget request records could not be read.");
      }

      const now = new Date().toISOString();

      const newRequest = {
        id: createRequestId(),
        department: DEPARTMENT_NAME,
        departmentName: DEPARTMENT_NAME,
        requestType,
        amount,
        reason,
        status: "Pending",
        requestedAt: now,
        requestedBy: "Curator Relations Department",
        history: [
          {
            action: "Budget change request submitted",
            date: now,
          },
        ],
      };

      const result = saveBudgetChangeRequests([...allRequests, newRequest]);

      if (result === false) {
        throw new Error("The budget request could not be saved.");
      }

      setRequestAmount("");
      setRequestReason("");
      setRequestType("Additional Budget");

      setSuccess("Your budget request has been submitted to Finance.");

      // Refresh the displayed budget requests.
      setRefreshKey((current) => current + 1);
    } catch (saveError) {
      setError(
        saveError.message ||
          "Unable to submit the budget request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="crb-workspace">
      <div className="crb-heading">
        <div>
          <h2>Department Budget</h2>
          <p>
            Monitor the Curator Relations budget and submit requests for
            financial adjustments.
          </p>
        </div>
      </div>

      <div className="crb-notice">
        <strong>Finance-controlled budget</strong>
        <p>
          This workspace displays the department's shared Finance budget. Budget
          allocations and expenditure figures are managed by Finance &amp;
          Accounts. Curator Relations can submit requests but cannot directly
          change approved allocations.
        </p>
      </div>

      <div className="crb-stats">
        <div className="crb-stat-card">
          <span>Approved Allocation</span>
          <strong>{formatCurrency(allocation)}</strong>
        </div>

        <div className="crb-stat-card">
          <span>Recorded Expenditure</span>
          <strong>{formatCurrency(expenditure)}</strong>
        </div>

        <div className="crb-stat-card">
          <span>Remaining Budget</span>
          <strong>{formatCurrency(remaining)}</strong>
        </div>

        <div className="crb-stat-card">
          <span>Pending Requests</span>
          <strong>{pendingRequests}</strong>
        </div>
      </div>

      <section className="crb-panel">
        <div className="crb-panel-heading">
          <h3>Budget Utilisation</h3>
          <span>{utilization.toFixed(1)}%</span>
        </div>

        <div
          className="crb-progress-track"
          role="progressbar"
          aria-label="Budget utilisation"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Number(utilization.toFixed(1))}
        >
          <div
            className="crb-progress-fill"
            style={{ width: `${utilization}%` }}
          />
        </div>

        <div className="crb-progress-labels">
          <span>Spent: {formatCurrency(expenditure)}</span>
          <span>Allocated: {formatCurrency(allocation)}</span>
        </div>

        {!budgets.length && (
          <p className="crb-empty-note">
            No approved Curator Relations budget has been recorded by Finance
            yet. Your allocation will appear here when Finance adds it.
          </p>
        )}
      </section>

      <section className="crb-panel">
        <div className="crb-panel-heading">
          <h3>Request Budget Adjustment</h3>
        </div>

        {success && (
          <div className="crb-success" role="status" aria-live="polite">
            {success}
          </div>
        )}

        {error && (
          <div className="crb-error" role="alert" aria-live="assertive">
            {error}
          </div>
        )}

        <form className="crb-form" onSubmit={handleRequest}>
          <label>
            Request Type
            <select
              value={requestType}
              onChange={(event) => setRequestType(event.target.value)}
              disabled={submitting}
            >
              {REQUEST_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>

          <label>
            Requested Amount (KSh)
            <input
              type="number"
              min="1"
              step="1"
              value={requestAmount}
              onChange={(event) => setRequestAmount(event.target.value)}
              placeholder="Enter amount"
              disabled={submitting}
              required
            />
          </label>

          <label className="crb-full-width">
            Reason for Request
            <textarea
              rows="4"
              maxLength={1000}
              value={requestReason}
              onChange={(event) => setRequestReason(event.target.value)}
              placeholder="Explain why the department needs this budget adjustment..."
              disabled={submitting}
              required
            />
          </label>

          <div className="crb-full-width crb-form-actions">
            <button
              type="submit"
              className="crb-primary-btn"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Request to Finance"}
            </button>
          </div>
        </form>
      </section>

      <section className="crb-panel">
        <div className="crb-panel-heading">
          <h3>Budget Request History</h3>
        </div>

        {sortedRequests.length === 0 ? (
          <div className="crb-empty-note">
            No budget requests have been submitted by this department.
          </div>
        ) : (
          <div className="crb-table-wrap">
            <table className="crb-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Request Type</th>
                  <th>Amount</th>
                  <th>Date Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {sortedRequests.map((item, index) => {
                  const status = normalizeStatus(item.status);
                  const statusClass = status.replace(/[^a-z0-9]+/g, "-");

                  return (
                    <tr key={item.id || `budget-request-${index}`}>
                      <td>{item.id || "Reference unavailable"}</td>
                      <td>{item.requestType || "Budget Request"}</td>
                      <td>{formatCurrency(item.amount)}</td>
                      <td>{formatDate(item.requestedAt || item.createdAt)}</td>
                      <td>
                        <span className={`crb-status ${statusClass}`}>
                          {item.status || "Pending"}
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

export default DepartmentBudget;
