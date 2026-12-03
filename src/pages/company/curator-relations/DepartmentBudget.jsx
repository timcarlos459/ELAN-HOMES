import { useEffect, useState } from "react";
import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";
import "./DepartmentBudget.css";

const DEPARTMENT_NAME = "Curator Relations";

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

function DepartmentBudget() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [requestAmount, setRequestAmount] = useState("");
  const [requestReason, setRequestReason] = useState("");
  const [requestType, setRequestType] = useState("Additional Budget");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Subscribe to Finance updates.
  useEffect(() => {
    const unsubscribe = subscribeToFinanceUpdates(() => {
      setRefreshKey((current) => current + 1);
    });

    return unsubscribe;
  }, []);

  // Read the latest shared Finance data whenever the component renders.
  const budgets = readDepartmentBudgets([]).filter(
    (budget) =>
      budget.department === DEPARTMENT_NAME ||
      budget.departmentName === DEPARTMENT_NAME,
  );

  const requests = readBudgetChangeRequests([]).filter(
    (request) =>
      request.department === DEPARTMENT_NAME ||
      request.departmentName === DEPARTMENT_NAME,
  );

  const budget = budgets[0] || {};

  const allocation = Number(
    budget.allocation ?? budget.allocated ?? budget.budget ?? 0,
  );

  const expenditure = Number(
    budget.expenditure ?? budget.spent ?? budget.used ?? 0,
  );

  const remaining = Number(budget.remaining ?? allocation - expenditure);

  const utilization =
    allocation > 0 ? Math.min((expenditure / allocation) * 100, 100) : 0;

  const pendingRequests = requests.filter(
    (item) => item.status === "Pending",
  ).length;

  const handleRequest = (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(requestAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid budget amount.");
      return;
    }

    if (!requestReason.trim()) {
      setError("Provide a reason for this budget request.");
      return;
    }

    const allRequests = readBudgetChangeRequests([]);

    const now = new Date().toISOString();

    const newRequest = {
      id: `CUR-BUD-${Date.now()}`,
      department: DEPARTMENT_NAME,
      departmentName: DEPARTMENT_NAME,
      requestType,
      amount,
      reason: requestReason.trim(),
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

    saveBudgetChangeRequests([...allRequests, newRequest]);

    setRequestAmount("");
    setRequestReason("");
    setRequestType("Additional Budget");
    setSuccess("Your budget request has been submitted to Finance.");

    setRefreshKey((current) => current + 1);
  };

  return (
    <div className="crb-workspace">
      {/* Keeps the refresh state connected to the rendered component. */}
      <span hidden>{refreshKey}</span>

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

        <div className="crb-progress-track">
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

        {success && <div className="crb-success">{success}</div>}

        {error && <div className="crb-error">{error}</div>}

        <form className="crb-form" onSubmit={handleRequest}>
          <label>
            Request Type
            <select
              value={requestType}
              onChange={(event) => setRequestType(event.target.value)}
            >
              <option value="Additional Budget">Additional Budget</option>
              <option value="Budget Increase">Budget Increase</option>
              <option value="Budget Reallocation">Budget Reallocation</option>
              <option value="Emergency Funding">Emergency Funding</option>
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
            />
          </label>

          <label className="crb-full-width">
            Reason for Request
            <textarea
              rows="4"
              value={requestReason}
              onChange={(event) => setRequestReason(event.target.value)}
              placeholder="Explain why the department needs this budget adjustment..."
            />
          </label>

          <div className="crb-full-width crb-form-actions">
            <button type="submit" className="crb-primary-btn">
              Submit Request to Finance
            </button>
          </div>
        </form>
      </section>

      <section className="crb-panel">
        <div className="crb-panel-heading">
          <h3>Budget Request History</h3>
        </div>

        {requests.length === 0 ? (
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
                {requests
                  .slice()
                  .sort(
                    (a, b) =>
                      new Date(b.requestedAt || b.createdAt || 0) -
                      new Date(a.requestedAt || a.createdAt || 0),
                  )
                  .map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.requestType || "Budget Request"}</td>
                      <td>{formatCurrency(item.amount)}</td>
                      <td>
                        {item.requestedAt
                          ? new Date(item.requestedAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td>
                        <span
                          className={`crb-status ${String(
                            item.status || "Pending",
                          )
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {item.status || "Pending"}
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
