import { useEffect, useMemo, useState } from "react";
import "./DepartmentBudget.css";

import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  saveDepartmentBudgets,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

const DEPARTMENT = "Property & Accommodation";

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const OPEN_REQUEST_STATUSES = [
  "Pending Finance Review",
  "Under Director Review",
  "Awaiting CEO Approval",
  "Approved - Awaiting Finance Update",
];

const isOpenRequest = (status) => OPEN_REQUEST_STATUSES.includes(status);

export default function DepartmentBudget() {
  const [budgets, setBudgets] = useState(() => readDepartmentBudgets([]));

  const [requests, setRequests] = useState(() => readBudgetChangeRequests([]));

  const [selectedBudgetId, setSelectedBudgetId] = useState(null);
  const [proposedAmount, setProposedAmount] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => {
      setBudgets(readDepartmentBudgets([]));
      setRequests(readBudgetChangeRequests([]));
    };

    return subscribeToFinanceUpdates(refresh);
  }, []);

  const approvedBudgets = useMemo(
    () =>
      budgets.filter(
        (budget) =>
          budget.department === DEPARTMENT && budget.status === "Approved",
      ),
    [budgets],
  );

  const pendingBudgets = useMemo(
    () =>
      budgets.filter(
        (budget) =>
          budget.department === DEPARTMENT &&
          budget.status === "Pending Approval",
      ),
    [budgets],
  );

  const totals = useMemo(() => {
    return approvedBudgets.reduce(
      (result, budget) => ({
        allocated: result.allocated + (Number(budget.amount) || 0),
        spent: result.spent + (Number(budget.spent) || 0),
      }),
      { allocated: 0, spent: 0 },
    );
  }, [approvedBudgets]);

  const remaining = totals.allocated - totals.spent;

  const departmentRequests = requests.filter(
    (request) => request.department === DEPARTMENT,
  );

  const submitChangeRequest = (event) => {
    event.preventDefault();

    const budget = approvedBudgets.find(
      (item) => String(item.id) === String(selectedBudgetId),
    );

    const amount = Number(proposedAmount);

    if (!budget) {
      setMessage("Please select an approved budget.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("Enter a valid proposed budget amount.");
      return;
    }

    if (!reason.trim()) {
      setMessage("Please explain why this adjustment is needed.");
      return;
    }

    if (amount === Number(budget.amount)) {
      setMessage("The proposed amount matches the current allocation.");
      return;
    }

    const currentRequests = readBudgetChangeRequests([]);

    const existingRequest = currentRequests.find(
      (request) =>
        request.budgetId === budget.id && isOpenRequest(request.status),
    );

    if (existingRequest) {
      setMessage(
        "An adjustment request is already awaiting a decision for this budget.",
      );
      return;
    }

    const submittedAt = new Date().toISOString();
    const difference = amount - Number(budget.amount);
    const requestId = `BCR-${Date.now()}`;

    const newRequest = {
      id: requestId,
      budgetId: budget.id,
      department: DEPARTMENT,
      period: budget.period,
      requestedBy: "Department Head",
      requestType: difference > 0 ? "Budget Increase" : "Budget Reduction",
      currentAmount: Number(budget.amount),
      proposedAmount: amount,
      difference,
      reason: reason.trim(),
      submittedAt,
      status: "Pending Finance Review",
      financeComment: "",
      directorComment: "",
      ceoComment: "",
      history: [
        {
          action: "Change request submitted",
          by: "Department Head",
          date: submittedAt,
          comment: reason.trim(),
        },
      ],
    };

    saveBudgetChangeRequests([...currentRequests, newRequest]);

    const updatedBudgets = budgets.map((item) =>
      item.id === budget.id
        ? {
            ...item,
            changeRequest: {
              id: requestId,
              proposedAmount: amount,
              reason: reason.trim(),
              status: "Pending Finance Review",
              requestedAt: submittedAt,
            },
          }
        : item,
    );

    saveDepartmentBudgets(updatedBudgets);

    setBudgets(updatedBudgets);
    setRequests([...currentRequests, newRequest]);

    setProposedAmount("");
    setReason("");
    setSelectedBudgetId(null);

    setMessage(
      "Budget adjustment submitted to Finance. Your current approved allocation remains unchanged.",
    );
  };

  return (
    <section className="pa-section">
      <div className="pa-section-heading">
        <div>
          <span className="pa-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h2>Department Budget</h2>
          <p>
            View official allocations from Finance & Accounts and monitor
            departmental spending.
          </p>
        </div>
      </div>

      <div className="pa-budget-summary">
        <article className="pa-budget-card">
          <span>Approved Allocation</span>
          <strong>{formatMoney(totals.allocated)}</strong>
        </article>

        <article className="pa-budget-card">
          <span>Recorded Expenditure</span>
          <strong>{formatMoney(totals.spent)}</strong>
        </article>

        <article className="pa-budget-card">
          <span>Remaining Balance</span>
          <strong className={remaining < 0 ? "pa-budget-negative" : ""}>
            {formatMoney(remaining)}
          </strong>
        </article>

        <article className="pa-budget-card">
          <span>Pending Allocations</span>
          <strong>{pendingBudgets.length}</strong>
        </article>
      </div>

      <div className="pa-content-card">
        <h3>Approved Budget Allocations</h3>

        {approvedBudgets.length === 0 ? (
          <p>
            No approved budget allocation is currently available. Contact
            Finance & Accounts for clarification.
          </p>
        ) : (
          <div className="pa-budget-table-wrapper">
            <table className="pa-budget-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Allocation</th>
                  <th>Expenditure</th>
                  <th>Balance</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {approvedBudgets.map((budget) => {
                  const balance = Number(budget.amount) - Number(budget.spent);

                  return (
                    <tr key={budget.id}>
                      <td>{budget.period}</td>
                      <td>{formatMoney(budget.amount)}</td>
                      <td>{formatMoney(budget.spent)}</td>
                      <td className={balance < 0 ? "pa-budget-negative" : ""}>
                        {formatMoney(balance)}
                      </td>
                      <td>{balance < 0 ? "Overspent" : "Approved"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="pa-content-card">
        <h3>Request Budget Adjustment</h3>

        <p>
          Submit a request to increase or reduce an approved allocation.
          Finance, the Company Director and CEO must complete the approval
          process before the official allocation changes.
        </p>

        {message && (
          <div className="pa-budget-message" role="status">
            {message}
          </div>
        )}

        <form className="pa-budget-request-form" onSubmit={submitChangeRequest}>
          <label>
            Select approved budget
            <select
              value={selectedBudgetId ?? ""}
              onChange={(event) => setSelectedBudgetId(event.target.value)}
              required
            >
              <option value="">Select budget period</option>

              {approvedBudgets.map((budget) => (
                <option key={budget.id} value={budget.id}>
                  {budget.period} — {formatMoney(budget.amount)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Proposed new allocation (KSh)
            <input
              type="number"
              min="1"
              step="1"
              value={proposedAmount}
              onChange={(event) => setProposedAmount(event.target.value)}
              placeholder="Enter proposed amount"
              required
            />
          </label>

          <label>
            Reason for adjustment
            <textarea
              rows="4"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain why the adjustment is necessary..."
              required
            />
          </label>

          <button
            type="submit"
            className="pa-budget-submit"
            disabled={approvedBudgets.length === 0}
          >
            Submit Budget Change Request
          </button>
        </form>
      </div>

      <div className="pa-content-card">
        <h3>Budget Adjustment History</h3>

        {departmentRequests.length === 0 ? (
          <p>No budget adjustment requests have been submitted.</p>
        ) : (
          <div className="pa-budget-history">
            {departmentRequests.map((request) => (
              <div key={request.id} className="pa-budget-history-item">
                <div>
                  <strong>{request.period}</strong>
                  <span>
                    {formatMoney(request.currentAmount)} →{" "}
                    {formatMoney(request.proposedAmount)}
                  </span>
                  <small>{request.reason}</small>
                </div>

                <span className="pa-budget-request-status">
                  {request.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pa-content-card">
        <h3>Budget Governance</h3>
        <p>
          Property & Accommodation cannot directly change approved allocations
          or edit Finance expenditure figures. All budget changes must follow
          the company's approval workflow.
        </p>
      </div>
    </section>
  );
}
