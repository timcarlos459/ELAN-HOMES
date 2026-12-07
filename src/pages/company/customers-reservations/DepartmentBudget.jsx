import { useEffect, useState } from "react";
import "./DepartmentBudget.css";

import {
  readDepartmentBudgets,
  saveBudgetChangeRequests,
  readBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

const DEPARTMENT = "Customers & Reservations";

/* HELPERS */

const normalizeStatus = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const isApproved = (budget) => normalizeStatus(budget?.status) === "approved";

const isPendingRequest = (request) =>
  !["completed", "applied", "rejected", "cancelled"].includes(
    normalizeStatus(request?.status),
  );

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

const readDepartmentBudgetRecords = () => {
  try {
    const records = readDepartmentBudgets();

    return Array.isArray(records)
      ? records.filter((budget) => budget?.department === DEPARTMENT)
      : [];
  } catch (error) {
    console.error("Unable to read department budgets:", error);
    return [];
  }
};

const readDepartmentRequests = () => {
  try {
    const records = readBudgetChangeRequests();

    return Array.isArray(records)
      ? records.filter((request) => request?.department === DEPARTMENT)
      : [];
  } catch (error) {
    console.error("Unable to read budget change requests:", error);
    return [];
  }
};

const createRequestId = () => {
  if (globalThis.crypto?.randomUUID) {
    return `BCR-${globalThis.crypto.randomUUID()}`;
  }

  return `BCR-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

/* STAT CARD */

function StatCard({ label, value, description }) {
  return (
    <div className="db-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}

/* MAIN WORKSPACE */

function DepartmentBudget() {
  const [budgets, setBudgets] = useState(readDepartmentBudgetRecords);
  const [requests, setRequests] = useState(readDepartmentRequests);

  const [selectedBudgetId, setSelectedBudgetId] = useState("");
  const [requestType, setRequestType] = useState("Increase");
  const [proposedAmount, setProposedAmount] = useState("");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("");

  /* REFRESH SHARED FINANCE RECORDS */

  useEffect(() => {
    const refreshData = () => {
      setBudgets(readDepartmentBudgetRecords());
      setRequests(readDepartmentRequests());
    };

    return subscribeToFinanceUpdates(refreshData);
  }, []);

  /* APPROVED ALLOCATIONS */

  const approvedBudgets = budgets.filter(isApproved);

  const selectedBudget =
    approvedBudgets.find(
      (budget) => String(budget.id) === String(selectedBudgetId),
    ) ||
    approvedBudgets[0] ||
    null;

  /* FINANCIAL TOTALS */

  const totalAllocated = approvedBudgets.reduce(
    (total, budget) => total + (Number(budget.amount) || 0),
    0,
  );

  const totalSpent = approvedBudgets.reduce(
    (total, budget) => total + (Number(budget.spent) || 0),
    0,
  );

  const remainingBalance = totalAllocated - totalSpent;

  const pendingRequests = requests.filter(isPendingRequest);

  /* FEEDBACK */

  const showFeedback = (message, type = "error") => {
    setFeedback(message);
    setFeedbackType(type);
  };

  /* SUBMIT BUDGET ADJUSTMENT */

  const handleSubmitRequest = (event) => {
    event.preventDefault();

    setFeedback("");
    setFeedbackType("");

    if (!selectedBudget) {
      showFeedback("No approved budget allocation is available.");
      return;
    }

    const currentAmount = Number(selectedBudget.amount);
    const amount = Number(proposedAmount);

    if (!Number.isFinite(currentAmount) || currentAmount <= 0) {
      showFeedback("The selected budget allocation is invalid.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      showFeedback("Enter a valid proposed budget amount.");
      return;
    }

    if (!Number.isInteger(amount)) {
      showFeedback("Enter the proposed allocation as a whole KSh amount.");
      return;
    }

    if (amount === currentAmount) {
      showFeedback(
        "The proposed amount must differ from the current allocation.",
      );
      return;
    }

    if (requestType === "Increase" && amount <= currentAmount) {
      showFeedback(
        "An increase request must be higher than the current allocation.",
      );
      return;
    }

    if (requestType === "Decrease" && amount >= currentAmount) {
      showFeedback(
        "A decrease request must be lower than the current allocation.",
      );
      return;
    }

    if (!reason.trim()) {
      showFeedback("Please explain why the budget change is needed.");
      return;
    }

    try {
      const allRequests = readBudgetChangeRequests();

      if (!Array.isArray(allRequests)) {
        throw new Error("The budget request records could not be read.");
      }

      const submittedAt = new Date().toISOString();

      const newRequest = {
        id: createRequestId(),
        budgetId: selectedBudget.id,
        department: DEPARTMENT,
        period: selectedBudget.period,
        requestedBy: DEPARTMENT,
        requestType,
        currentAmount,
        proposedAmount: amount,
        difference: amount - currentAmount,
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

      showFeedback("Budget change request submitted to Finance.", "success");
    } catch (error) {
      console.error("Unable to submit budget change request:", error);

      showFeedback("The request could not be saved. Please try again.");
    }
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

      {/* APPROVED BUDGETS */}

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
        ) : approvedBudgets.length === 0 ? (
          <div className="db-empty">
            <h4>No Approved Allocation Yet</h4>
            <p>
              Budget records exist, but none have been approved. Approved
              allocations will appear here once Finance completes its review.
            </p>
          </div>
        ) : (
          <div className="db-budget-list">
            {approvedBudgets.map((budget) => {
              const amount = Number(budget.amount) || 0;
              const spent = Number(budget.spent) || 0;
              const balance = amount - spent;
              const percentage = amount > 0 ? (spent / amount) * 100 : 0;

              const statusClass = normalizeStatus(budget.status).replace(
                /[^a-z0-9]+/g,
                "-",
              );

              return (
                <article className="db-budget-card" key={budget.id}>
                  <div className="db-budget-header">
                    <div>
                      <span className="db-period">
                        {budget.period || "Period not specified"}
                      </span>
                      <h4>{budget.department}</h4>
                    </div>

                    <span className={`db-status status-${statusClass}`}>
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

                  <div
                    className="db-progress-track"
                    role="progressbar"
                    aria-label={`Expenditure for ${budget.period || "budget period"}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.min(Math.max(percentage, 0), 100)}
                  >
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

      {/* BUDGET ADJUSTMENT REQUEST */}

      <div className="db-panel">
        <h3>Request a Budget Adjustment</h3>

        <p className="db-panel-description">
          Submit a proposed allocation change for Finance review. The approved
          budget will not change until the required approvals are completed and
          Finance updates the record.
        </p>

        {approvedBudgets.length === 0 ? (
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
                {approvedBudgets.map((budget) => (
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
              <p
                className={`db-feedback ${feedbackType === "success" ? "success" : "error"}`}
                role="status"
              >
                {feedback}
              </p>
            )}
          </form>
        )}
      </div>

      {/* REQUEST HISTORY */}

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
            {requests.map((request, index) => (
              <article
                className="db-request-card"
                key={request.id || `budget-request-${index}`}
              >
                <div className="db-request-header">
                  <div>
                    <span className="db-reference">
                      {request.id || "Reference unavailable"}
                    </span>
                    <h4>{request.period || "Period not specified"}</h4>
                  </div>

                  <span className="db-status">
                    {request.status || "Status unavailable"}
                  </span>
                </div>

                <div className="db-request-details">
                  <p>
                    <span>Adjustment:</span>
                    <strong>{request.requestType || "Not specified"}</strong>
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
                  <p>{request.reason || "No reason provided."}</p>
                </div>

                {Array.isArray(request.history) &&
                  request.history.length > 0 && (
                    <div className="db-history">
                      <strong>Approval History</strong>

                      {request.history.map((item, historyIndex) => (
                        <p
                          key={`${request.id || index}-history-${historyIndex}`}
                        >
                          {item.action || item.status || "Update"} —{" "}
                          {formatDate(item.date)}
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
