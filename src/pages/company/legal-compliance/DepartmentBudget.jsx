import { useEffect, useState } from "react";
import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";
import "./DepartmentBudget.css";

const DEPARTMENT = "Legal & Compliance";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function DepartmentBudget() {
  const [initialData] = useState(() => ({
    budgets: readDepartmentBudgets([]) || [],
    requests: readBudgetChangeRequests([]) || [],
  }));

  const [budgets, setBudgets] = useState(initialData.budgets);
  const [requests, setRequests] = useState(initialData.requests);

  const [requestType, setRequestType] = useState("Additional Allocation");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [requestedBy, setRequestedBy] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToFinanceUpdates(() => {
      setBudgets(readDepartmentBudgets([]) || []);
      setRequests(readBudgetChangeRequests([]) || []);
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const departmentBudget = budgets.find(
    (budget) =>
      String(budget.department || budget.departmentName || "")
        .trim()
        .toLowerCase() === DEPARTMENT.toLowerCase(),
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

  const utilization =
    allocation > 0 ? Math.min((expenditure / allocation) * 100, 100) : 0;

  const departmentRequests = requests
    .filter(
      (request) =>
        String(request.department || request.departmentName || "")
          .trim()
          .toLowerCase() === DEPARTMENT.toLowerCase(),
    )
    .sort(
      (a, b) => new Date(b.requestedAt || 0) - new Date(a.requestedAt || 0),
    );

  const pendingRequests = departmentRequests.filter(
    (request) => request.status === "Pending",
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    const numericAmount = Number(amount);

    if (!numericAmount || numericAmount <= 0) {
      setMessage("Enter a valid amount greater than zero.");
      return;
    }

    if (!reason.trim() || !requestedBy.trim()) {
      setMessage("Complete all required fields before submitting.");
      return;
    }

    const allRequests = readBudgetChangeRequests([]) || [];
    const now = new Date().toISOString();

    const newRequest = {
      id: `BUD-${Date.now()}`,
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

    const updatedRequests = [...allRequests, newRequest];

    saveBudgetChangeRequests(updatedRequests);
    setRequests(updatedRequests);

    setAmount("");
    setReason("");
    setRequestedBy("");
    setRequestType("Additional Allocation");
    setMessage("Your budget request has been submitted to Finance.");
  };

  return (
    <div className="lcb-page">
      <div className="lcb-header">
        <div>
          <span className="lcb-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Department Budget</h1>
          <p>
            Monitor your department's approved allocation, expenditure and
            remaining funds. Submit budget requests to Finance & Accounts.
          </p>
        </div>

        <div className="lcb-header-tag">Finance-linked workspace</div>
      </div>

      <div className="lcb-notice">
        <strong>Budget authority:</strong> Finance & Accounts manages and
        approves departmental allocations. This workspace allows Legal &
        Compliance to view its budget and submit requests. It does not directly
        change approved allocations.
      </div>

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
            <p>Expenditure against the approved allocation</p>
          </div>
          <strong>{utilization.toFixed(1)}%</strong>
        </div>

        <div
          className="lcb-progress-track"
          role="progressbar"
          aria-valuenow={Math.round(utilization)}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Budget utilisation"
        >
          <div
            className="lcb-progress-fill"
            style={{ width: `${utilization}%` }}
          />
        </div>

        <div className="lcb-progress-labels">
          <span>Spent: {formatCurrency(expenditure)}</span>
          <span>Allocation: {formatCurrency(allocation)}</span>
        </div>

        {!departmentBudget && (
          <p className="lcb-empty-note">
            No approved budget allocation has been recorded for Legal &
            Compliance yet. Contact Finance & Accounts for allocation details.
          </p>
        )}
      </section>

      <section className="lcb-panel">
        <div className="lcb-section-heading">
          <div>
            <h2>Submit a Budget Request</h2>
            <p>Send a request to Finance & Accounts for consideration</p>
          </div>
        </div>

        <form className="lcb-form" onSubmit={handleSubmit}>
          <div className="lcb-form-grid">
            <label>
              Request Type
              <select
                value={requestType}
                onChange={(event) => setRequestType(event.target.value)}
              >
                <option>Additional Allocation</option>
                <option>Budget Reallocation</option>
                <option>Emergency Funding</option>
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
              />
            </label>

            <label className="lcb-full-field">
              Requested By
              <input
                type="text"
                value={requestedBy}
                onChange={(event) => setRequestedBy(event.target.value)}
                placeholder="Name of requesting officer"
                required
              />
            </label>

            <label className="lcb-full-field">
              Reason for Request
              <textarea
                rows="4"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain why the department needs this funding..."
                required
              />
            </label>
          </div>

          {message && (
            <p
              className={`lcb-message ${
                message.startsWith("Your") ? "success" : "error"
              }`}
              role="status"
            >
              {message}
            </p>
          )}

          <button type="submit" className="lcb-submit-button">
            Submit to Finance
          </button>
        </form>
      </section>

      <section className="lcb-panel">
        <div className="lcb-section-heading">
          <div>
            <h2>Budget Request History</h2>
            <p>Requests submitted by Legal & Compliance</p>
          </div>
          <span className="lcb-count">
            {departmentRequests.length} requests
          </span>
        </div>

        {departmentRequests.length === 0 ? (
          <div className="lcb-empty-state">
            <span>▤</span>
            <h3>No budget requests yet</h3>
            <p>Submitted requests will appear here.</p>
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
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {departmentRequests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.id}</td>
                    <td>{request.requestType}</td>
                    <td>{formatCurrency(request.amount)}</td>
                    <td>{request.requestedBy || "—"}</td>
                    <td>
                      {request.requestedAt
                        ? new Date(request.requestedAt).toLocaleDateString(
                            "en-KE",
                          )
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`lcb-status ${String(
                          request.status || "Pending",
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {request.status || "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default DepartmentBudget;
