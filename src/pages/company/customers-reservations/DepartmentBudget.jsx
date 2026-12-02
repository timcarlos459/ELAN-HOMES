import { useEffect, useState } from "react";
import "./DepartmentBudget.css";

import {
  readDepartmentBudgets,
  saveBudgetChangeRequests,
  readBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

const DEPARTMENT = "Customers & Reservations";

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function StatCard({ label, value, description }) {
  return (
    <div className="db-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}

function DepartmentBudget() {
  const [budgets, setBudgets] = useState(() =>
    readDepartmentBudgets().filter(
      (budget) => budget.department === DEPARTMENT,
    ),
  );

  const [requests, setRequests] = useState(() =>
    readBudgetChangeRequests().filter(
      (request) => request.department === DEPARTMENT,
    ),
  );

  const [selectedBudgetId, setSelectedBudgetId] = useState("");
  const [requestType, setRequestType] = useState("Increase");
  const [proposedAmount, setProposedAmount] = useState("");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");

  // Subscribe to changes made through the shared Finance store.
  useEffect(() => {
    const refreshData = () => {
      setBudgets(
        readDepartmentBudgets().filter(
          (budget) => budget.department === DEPARTMENT,
        ),
      );

      setRequests(
        readBudgetChangeRequests().filter(
          (request) => request.department === DEPARTMENT,
        ),
      );
    };

    return subscribeToFinanceUpdates(refreshData);
  }, []);

  // Derive the selected budget without updating state in an effect.
  const selectedBudget =
    budgets.find((budget) => String(budget.id) === String(selectedBudgetId)) ||
    budgets[0] ||
    null;

  const totalAllocated = budgets
    .filter((budget) => budget.status === "Approved")
    .reduce((total, budget) => total + (Number(budget.amount) || 0), 0);

  const totalSpent = budgets
    .filter((budget) => budget.status === "Approved")
    .reduce((total, budget) => total + (Number(budget.spent) || 0), 0);

  const remainingBalance = totalAllocated - totalSpent;

  const pendingRequests = requests.filter(
    (request) => !["Completed", "Applied", "Rejected"].includes(request.status),
  );

  const handleSubmitRequest = (event) => {
    event.preventDefault();
    setFeedback("");

    if (!selectedBudget) {
      setFeedback("No approved budget allocation is available.");
      return;
    }

    if (selectedBudget.status !== "Approved") {
      setFeedback(
        "A change request can only be submitted for an approved budget.",
      );
      return;
    }

    const amount = Number(proposedAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setFeedback("Enter a valid proposed budget amount.");
      return;
    }

    if (amount === Number(selectedBudget.amount)) {
      setFeedback(
        "The proposed amount must differ from the current allocation.",
      );
      return;
    }

    if (!reason.trim()) {
      setFeedback("Please explain why the budget change is needed.");
      return;
    }

    const allRequests = readBudgetChangeRequests();

    const submittedAt = new Date().toISOString();

    const newRequest = {
      id: `BCR-${crypto.randomUUID()}`,
      budgetId: selectedBudget.id,
      department: DEPARTMENT,
      period: selectedBudget.period,
      requestedBy: DEPARTMENT,
      requestType,
      currentAmount: Number(selectedBudget.amount),
      proposedAmount: amount,
      difference: amount - Number(selectedBudget.amount),
      reason: reason.trim(),
      submittedAt,
      status: "Pending Finance Review",
      financeComment: "",
      directorComment: "",
      ceoComment: "",
      history: [
        {
          action: "Budget change request submitted",
          status: "Pending Finance Review",
          department: DEPARTMENT,
          date: submittedAt,
        },
      ],
    };

    saveBudgetChangeRequests([...allRequests, newRequest]);

    setProposedAmount("");
    setReason("");
    setFeedback("Budget change request submitted to Finance.");

    // The Finance store dispatches an update event.
    // The subscription above refreshes this workspace.
  };

  return (
    <section className="db-section">
      <div className="db-heading">
        <div>
          <span className="db-eyebrow">FINANCIAL MANAGEMENT</span>
          <h2>Department Budget</h2>
          <p>
            Monitor the approved budget, departmental expenditure, remaining
            balance and requests for budget adjustments.
          </p>
        </div>
      </div>

      <div className="db-stat-grid">
        <StatCard
          label="Total Allocated"
          value={formatMoney(totalAllocated)}
          description="Approved department budgets"
        />

        <StatCard
          label="Total Expenditure"
          value={formatMoney(totalSpent)}
          description="Recorded expenditure"
        />

        <StatCard
          label="Remaining Balance"
          value={formatMoney(remainingBalance)}
          description="Allocation less expenditure"
        />

        <StatCard
          label="Pending Requests"
          value={pendingRequests.length}
          description="Awaiting approval or Finance action"
        />
      </div>

      <div className="db-panel">
        <div className="db-panel-heading">
          <div>
            <h3>Approved Budget Allocations</h3>
            <p>Budget information shared by Finance & Accounts.</p>
          </div>
        </div>

        {budgets.length === 0 ? (
          <div className="db-empty">
            <h4>No Budget Allocation Available</h4>
            <p>
              Finance & Accounts has not yet created a budget allocation for
              Customers & Reservations. Once Finance adds the department
              allocation, it will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="db-budget-list">
            {budgets.map((budget) => {
              const amount = Number(budget.amount) || 0;
              const spent = Number(budget.spent) || 0;
              const balance = amount - spent;
              const percentage = amount > 0 ? (spent / amount) * 100 : 0;

              return (
                <article className="db-budget-card" key={budget.id}>
                  <div className="db-budget-header">
                    <div>
                      <span className="db-period">{budget.period}</span>
                      <h4>{budget.department}</h4>
                    </div>

                    <span
                      className={`db-status status-${String(budget.status)
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {budget.status}
                    </span>
                  </div>

                  <div className="db-budget-values">
                    <div>
                      <span>Allocated</span>
                      <strong>{formatMoney(amount)}</strong>
                    </div>

                    <div>
                      <span>Spent</span>
                      <strong>{formatMoney(spent)}</strong>
                    </div>

                    <div>
                      <span>Remaining</span>
                      <strong>{formatMoney(balance)}</strong>
                    </div>
                  </div>

                  <div className="db-progress-track">
                    <div
                      className="db-progress-fill"
                      style={{
                        width: `${Math.min(Math.max(percentage, 0), 100)}%`,
                      }}
                    />
                  </div>

                  <small className="db-progress-label">
                    {percentage.toFixed(1)}% of allocation spent
                  </small>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="db-panel">
        <h3>Request a Budget Adjustment</h3>

        <p className="db-panel-description">
          Submit a proposed allocation change for Finance review. The approved
          budget will not change until the required approvals are completed and
          Finance updates the record.
        </p>

        {budgets.filter((budget) => budget.status === "Approved").length ===
        0 ? (
          <div className="db-empty">
            <p>
              A budget adjustment request can be submitted once Finance creates
              an approved allocation for this department.
            </p>
          </div>
        ) : (
          <form className="db-form" onSubmit={handleSubmitRequest}>
            <div className="db-form-group">
              <label htmlFor="db-budget">Budget Period *</label>

              <select
                id="db-budget"
                value={selectedBudget ? String(selectedBudget.id) : ""}
                onChange={(event) => setSelectedBudgetId(event.target.value)}
                required
              >
                {budgets
                  .filter((budget) => budget.status === "Approved")
                  .map((budget) => (
                    <option key={budget.id} value={String(budget.id)}>
                      {budget.period} — {formatMoney(budget.amount)}
                    </option>
                  ))}
              </select>
            </div>

            {selectedBudget && (
              <div className="db-current-allocation">
                <span>Current Approved Allocation</span>
                <strong>{formatMoney(selectedBudget.amount)}</strong>
              </div>
            )}

            <div className="db-form-grid">
              <div className="db-form-group">
                <label htmlFor="db-request-type">Adjustment Type *</label>

                <select
                  id="db-request-type"
                  value={requestType}
                  onChange={(event) => setRequestType(event.target.value)}
                >
                  <option value="Increase">Increase Allocation</option>
                  <option value="Decrease">Decrease Allocation</option>
                </select>
              </div>

              <div className="db-form-group">
                <label htmlFor="db-proposed-amount">
                  Proposed Total Allocation (KSh) *
                </label>

                <input
                  id="db-proposed-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={proposedAmount}
                  onChange={(event) => setProposedAmount(event.target.value)}
                  placeholder="Enter proposed amount"
                  required
                />
              </div>
            </div>

            <div className="db-form-group">
              <label htmlFor="db-reason">Reason for Adjustment *</label>

              <textarea
                id="db-reason"
                rows="4"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain why this budget adjustment is required..."
                required
              />
            </div>

            <button className="db-submit" type="submit">
              Submit Budget Change Request
            </button>

            {feedback && (
              <p className="db-feedback" role="status">
                {feedback}
              </p>
            )}
          </form>
        )}
      </div>

      <div className="db-panel">
        <h3>Budget Change Request History</h3>

        {requests.length === 0 ? (
          <div className="db-empty">
            <h4>No Change Requests</h4>
            <p>
              Budget adjustment requests submitted by this department will
              appear here.
            </p>
          </div>
        ) : (
          <div className="db-request-list">
            {requests.map((request) => (
              <article className="db-request-card" key={request.id}>
                <div className="db-request-header">
                  <div>
                    <span className="db-reference">{request.id}</span>
                    <h4>{request.period}</h4>
                  </div>

                  <span className="db-status">{request.status}</span>
                </div>

                <div className="db-request-details">
                  <p>
                    <span>Adjustment:</span>
                    <strong>{request.requestType}</strong>
                  </p>

                  <p>
                    <span>Current allocation:</span>
                    <strong>{formatMoney(request.currentAmount)}</strong>
                  </p>

                  <p>
                    <span>Proposed allocation:</span>
                    <strong>{formatMoney(request.proposedAmount)}</strong>
                  </p>

                  <p>
                    <span>Difference:</span>
                    <strong>{formatMoney(request.difference)}</strong>
                  </p>

                  <p>
                    <span>Submitted:</span>
                    <strong>{formatDate(request.submittedAt)}</strong>
                  </p>
                </div>

                <div className="db-request-reason">
                  <span>Reason</span>
                  <p>{request.reason}</p>
                </div>

                {Array.isArray(request.history) &&
                  request.history.length > 0 && (
                    <div className="db-history">
                      <strong>Approval History</strong>

                      {request.history.map((item, index) => (
                        <p key={`${request.id}-${index}`}>
                          {item.action || item.status} — {formatDate(item.date)}
                        </p>
                      ))}
                    </div>
                  )}

                {request.financeComment && (
                  <div className="db-review-comment">
                    <strong>Finance Comment</strong>
                    <p>{request.financeComment}</p>
                  </div>
                )}

                {request.directorComment && (
                  <div className="db-review-comment">
                    <strong>Director Comment</strong>
                    <p>{request.directorComment}</p>
                  </div>
                )}

                {request.ceoComment && (
                  <div className="db-review-comment">
                    <strong>CEO Comment</strong>
                    <p>{request.ceoComment}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="db-notice">
        Budget allocations and change requests use the shared Finance records.
        This frontend does not grant approval authority or enforce access
        permissions; those controls will be enforced by the backend.
      </div>
    </section>
  );
}

export default DepartmentBudget;
