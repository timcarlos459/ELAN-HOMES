import { useEffect, useMemo, useState } from "react";
import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";
import "./DepartmentBudget.css";

const DEPARTMENT = "Legal & Compliance";

const REQUEST_TYPES = [
  "Additional Allocation",
  "Budget Reallocation",
  "Emergency Funding",
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const normaliseStatus = (status) => {
  const value = String(status || "Pending")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const createRequestId = () => {
  if (globalThis.crypto?.randomUUID) {
    return `BUD-${globalThis.crypto.randomUUID()}`;
  }

  return `BUD-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

const isDepartmentRecord = (record) =>
  String(record?.department || record?.departmentName || "")
    .trim()
    .toLowerCase() === DEPARTMENT.toLowerCase();

function readWorkspaceData() {
  try {
    const budgets = readDepartmentBudgets([]);
    const requests = readBudgetChangeRequests([]);

    if (!Array.isArray(budgets) || !Array.isArray(requests)) {
      return {
        budgets: [],
        requests: [],
        error: true,
      };
    }

    return {
      budgets,
      requests,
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
  const [initialData] = useState(readWorkspaceData);

  const [budgets, setBudgets] = useState(initialData.budgets);
  const [requests, setRequests] = useState(initialData.requests);
  const [storageError, setStorageError] = useState(initialData.error);

  const [requestType, setRequestType] = useState(REQUEST_TYPES[0]);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [requestedBy, setRequestedBy] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const refreshData = () => {
      const result = readWorkspaceData();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setBudgets(result.budgets);
      setRequests(result.requests);
      setStorageError(false);
    };

    let unsubscribe;

    try {
      unsubscribe = subscribeToFinanceUpdates(refreshData);
    } catch {
      Promise.resolve().then(() => {
        setStorageError(true);
      });
    }

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const departmentBudget = useMemo(
    () => budgets.find(isDepartmentRecord),
    [budgets],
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
      departmentBudget?.used ??
      0,
  );

  const remaining = Number(
    departmentBudget?.remaining ?? allocation - expenditure,
  );

  const utilisation =
    allocation > 0
      ? Math.min(Math.max((expenditure / allocation) * 100, 0), 100)
      : 0;

  const departmentRequests = useMemo(
    () =>
      requests
        .filter(isDepartmentRecord)
        .sort(
          (a, b) =>
            new Date(b.requestedAt || 0).getTime() -
            new Date(a.requestedAt || 0).getTime(),
        ),
    [requests],
  );

  const pendingRequests = departmentRequests.filter(
    (request) => normaliseStatus(request.status) === "Pending",
  );

  const showFeedback = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (submitting) return;

    setMessage("");

    if (storageError) {
      showFeedback(
        "The Finance records could not be accessed. Please try again when the records are available.",
        "error",
      );
      return;
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showFeedback("Enter a valid amount greater than zero.", "error");
      return;
    }

    if (!Number.isSafeInteger(numericAmount)) {
      showFeedback("Enter the requested amount as a whole number.", "error");
      return;
    }

    if (!REQUEST_TYPES.includes(requestType)) {
      showFeedback("Select a valid budget request type.", "error");
      return;
    }

    if (!reason.trim() || !requestedBy.trim()) {
      showFeedback(
        "Complete the requesting officer and reason fields before submitting.",
        "error",
      );
      return;
    }

    setSubmitting(true);

    try {
      const latestRequests = readBudgetChangeRequests([]);

      if (!Array.isArray(latestRequests)) {
        throw new Error("Invalid Finance request records.");
      }

      const now = new Date().toISOString();

      const newRequest = {
        id: createRequestId(),
        department: DEPARTMENT,
        departmentName: DEPARTMENT,
        requestType,
        amount: numericAmount,
        reason: reason.trim(),
        status: "Pending",
        requestedAt: now,
        requestedBy: requestedBy.trim(),
        history: [
          {
            action: "Budget request submitted for Finance review",
            date: now,
          },
        ],
      };

      const updatedRequests = [...latestRequests, newRequest];

      saveBudgetChangeRequests(updatedRequests);

      const savedRequests = readBudgetChangeRequests([]);

      if (
        !Array.isArray(savedRequests) ||
        !savedRequests.some((request) => request.id === newRequest.id)
      ) {
        throw new Error("The budget request could not be verified.");
      }

      setRequests(savedRequests);
      setAmount("");
      setReason("");
      setRequestedBy("");
      setRequestType(REQUEST_TYPES[0]);

      showFeedback(
        "The budget request has been submitted successfully for Finance review.",
      );
    } catch {
      showFeedback(
        "The budget request could not be saved. Please check the Finance records and try again.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lcb-page">
      <div className="lcb-header">
        <div>
          <span className="lcb-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Department Budget</h1>
          <p>
            Review the department's approved financial allocation, monitor
            expenditure and submit funding requests to Finance & Accounts.
          </p>
        </div>

        <div className="lcb-header-tag">Finance-linked workspace</div>
      </div>

      <div className="lcb-notice">
        <strong>Budget authority:</strong> Finance & Accounts is responsible for
        managing and approving departmental allocations. Legal & Compliance may
        review its budget and submit funding requests through this workspace.
        Approved allocations can only be amended through the authorised Finance
        approval process.
      </div>

      {storageError && (
        <div className="lcb-message error" role="alert">
          Finance records are currently unavailable. Budget information may not
          be up to date, and new requests cannot be submitted.
        </div>
      )}

      <div className="lcb-stats">
        <article className="lcb-stat-card">
          <span>Approved Allocation</span>
          <strong>{formatCurrency(allocation)}</strong>
          <small>Current department budget</small>
        </article>

        <article className="lcb-stat-card">
          <span>Total Expenditure</span>
          <strong>{formatCurrency(expenditure)}</strong>
          <small>Recorded spending</small>
        </article>

        <article className="lcb-stat-card">
          <span>Remaining Budget</span>
          <strong>{formatCurrency(remaining)}</strong>
          <small>Available balance</small>
        </article>

        <article className="lcb-stat-card">
          <span>Pending Requests</span>
          <strong>{pendingRequests.length}</strong>
          <small>Awaiting Finance review</small>
        </article>
      </div>

      <section className="lcb-panel">
        <div className="lcb-section-heading">
          <div>
            <h2>Budget Utilisation</h2>
            <p>Recorded expenditure against the approved allocation</p>
          </div>
          <strong>{utilisation.toFixed(1)}%</strong>
        </div>

        <div
          className="lcb-progress-track"
          role="progressbar"
          aria-valuenow={Math.round(utilisation)}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Budget utilisation"
        >
          <div
            className="lcb-progress-fill"
            style={{ width: `${utilisation}%` }}
          />
        </div>

        <div className="lcb-progress-labels">
          <span>Spent: {formatCurrency(expenditure)}</span>
          <span>Allocation: {formatCurrency(allocation)}</span>
        </div>

        {!departmentBudget && !storageError && (
          <p className="lcb-empty-note">
            No approved budget allocation has been recorded for Legal &
            Compliance. Contact Finance & Accounts for allocation information.
          </p>
        )}
      </section>

      <section className="lcb-panel">
        <div className="lcb-section-heading">
          <div>
            <h2>Submit a Budget Request</h2>
            <p>
              Submit a funding request for assessment and approval by Finance &
              Accounts.
            </p>
          </div>
        </div>

        <form className="lcb-form" onSubmit={handleSubmit}>
          <div className="lcb-form-grid">
            <label>
              Request Type
              <select
                value={requestType}
                onChange={(event) => setRequestType(event.target.value)}
                disabled={storageError || submitting}
              >
                {REQUEST_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Amount Requested (KSh)
              <input
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="Enter amount"
                required
                disabled={storageError || submitting}
              />
            </label>

            <label className="lcb-full-field">
              Requested By
              <input
                type="text"
                value={requestedBy}
                onChange={(event) => setRequestedBy(event.target.value)}
                placeholder="Enter requesting officer's name"
                maxLength="120"
                required
                disabled={storageError || submitting}
              />
            </label>

            <label className="lcb-full-field">
              Reason for Request
              <textarea
                rows="4"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Provide the business justification and intended use of the requested funds."
                maxLength="2000"
                required
                disabled={storageError || submitting}
              />
            </label>
          </div>

          {message && (
            <div
              className={`lcb-message ${messageType}`}
              role={messageType === "error" ? "alert" : "status"}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            className="lcb-submit-button"
            disabled={storageError || submitting}
          >
            {submitting ? "Submitting..." : "Submit to Finance"}
          </button>
        </form>
      </section>

      <section className="lcb-panel">
        <div className="lcb-section-heading">
          <div>
            <h2>Budget Request History</h2>
            <p>Funding requests submitted by Legal & Compliance</p>
          </div>

          <span className="lcb-count">
            {departmentRequests.length}{" "}
            {departmentRequests.length === 1 ? "request" : "requests"}
          </span>
        </div>

        {departmentRequests.length === 0 ? (
          <div className="lcb-empty-state">
            <span aria-hidden="true">▤</span>
            <h3>No budget requests recorded</h3>
            <p>Submitted funding requests will appear in this register.</p>
          </div>
        ) : (
          <div className="lcb-table-wrap">
            <table className="lcb-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Request Type</th>
                  <th>Amount</th>
                  <th>Requested By</th>
                  <th>Date Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {departmentRequests.map((request, index) => {
                  const status = normaliseStatus(request.status);

                  return (
                    <tr key={request.id || `${request.requestedAt}-${index}`}>
                      <td>{request.id || "Reference unavailable"}</td>
                      <td>{request.requestType || "Not specified"}</td>
                      <td>{formatCurrency(request.amount)}</td>
                      <td>{request.requestedBy || "Not recorded"}</td>
                      <td>{formatDate(request.requestedAt)}</td>
                      <td>
                        <span
                          className={`lcb-status ${status
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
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

export default DepartmentBudget;
