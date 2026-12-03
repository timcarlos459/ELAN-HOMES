import { useEffect, useState } from "react";
import "./DepartmentBudget.css";

import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

const DEPARTMENT_NAME = "Marketing";

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const getBudgetStatus = (budget) =>
  budget?.status || budget?.approvalStatus || "Awaiting Allocation";

export default function DepartmentBudget() {
  const [budgets, setBudgets] = useState(() => readDepartmentBudgets([]));

  const [requests, setRequests] = useState(() => readBudgetChangeRequests([]));

  const [formData, setFormData] = useState({
    requestedAmount: "",
    reason: "",
    priority: "Normal",
  });

  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const refreshData = () => {
      setBudgets(readDepartmentBudgets([]));
      setRequests(readBudgetChangeRequests([]));
    };

    return subscribeToFinanceUpdates(refreshData);
  }, []);

  const departmentBudget = budgets.find(
    (budget) =>
      budget.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
  );

  const departmentRequests = requests.filter(
    (request) =>
      request.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
  );

  const allocatedBudget = Number(
    departmentBudget?.allocatedBudget ??
      departmentBudget?.allocation ??
      departmentBudget?.budget ??
      0,
  );

  const spentAmount = Number(
    departmentBudget?.spent ??
      departmentBudget?.totalSpent ??
      departmentBudget?.expenditure ??
      0,
  );

  const remainingBudget = Math.max(allocatedBudget - spentAmount, 0);

  const spendingPercentage =
    allocatedBudget > 0
      ? Math.min((spentAmount / allocatedBudget) * 100, 100)
      : 0;

  const handleFieldChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmitRequest = (event) => {
    event.preventDefault();

    const amount = Number(formData.requestedAmount);

    if (!amount || amount <= 0) {
      alert("Please enter a valid requested amount.");
      return;
    }

    if (!formData.reason.trim()) {
      alert("Please explain why the additional budget is required.");
      return;
    }

    const newRequest = {
      id: crypto.randomUUID(),
      department: DEPARTMENT_NAME,
      requestType: "Additional Budget",
      requestedAmount: amount,
      currentAllocation: allocatedBudget,
      reason: formData.reason.trim(),
      priority: formData.priority,
      status: "Pending Finance Review",
      submittedAt: new Date().toISOString(),
      submittedBy: "Marketing Department",
      reviewHistory: [
        {
          action: "Budget request submitted",
          status: "Pending Finance Review",
          date: new Date().toISOString(),
        },
      ],
    };

    const latestRequests = readBudgetChangeRequests([]);

    saveBudgetChangeRequests([...latestRequests, newRequest]);

    setRequests((previous) => [...previous, newRequest]);

    setFormData({
      requestedAmount: "",
      reason: "",
      priority: "Normal",
    });

    setShowForm(false);

    alert("Budget request submitted to Finance.");
  };

  return (
    <div className="mb-workspace">
      <div className="mb-heading">
        <div>
          <span className="mb-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Department Budget</h1>
          <p>
            View the approved Marketing allocation, monitor expenditure and
            submit additional budget requests to Finance.
          </p>
        </div>

        <button
          type="button"
          className="mb-primary-button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "CLOSE FORM" : "REQUEST BUDGET"}
        </button>
      </div>

      <div className="mb-notice">
        <strong>Finance-controlled budget</strong>
        <p>
          Marketing can view its allocation and submit requests. Approved budget
          figures are maintained by Finance & Accounts and cannot be directly
          changed from this workspace.
        </p>
      </div>

      <div className="mb-stats">
        <article>
          <span>Approved Allocation</span>
          <strong>{formatMoney(allocatedBudget)}</strong>
        </article>

        <article>
          <span>Recorded Expenditure</span>
          <strong>{formatMoney(spentAmount)}</strong>
        </article>

        <article>
          <span>Remaining Balance</span>
          <strong>{formatMoney(remainingBudget)}</strong>
        </article>
      </div>

      <section className="mb-budget-card">
        <div className="mb-section-heading">
          <span>BUDGET UTILISATION</span>
          <h2>Marketing Spending Overview</h2>
        </div>

        {departmentBudget ? (
          <>
            <div className="mb-progress-label">
              <span>Budget Used</span>
              <strong>{spendingPercentage.toFixed(1)}%</strong>
            </div>

            <div className="mb-progress-track">
              <div
                className="mb-progress-fill"
                style={{ width: `${spendingPercentage}%` }}
              />
            </div>

            <div className="mb-budget-details">
              <div>
                <span>Department</span>
                <strong>{DEPARTMENT_NAME}</strong>
              </div>

              <div>
                <span>Budget Status</span>
                <strong>{getBudgetStatus(departmentBudget)}</strong>
              </div>

              <div>
                <span>Allocation</span>
                <strong>{formatMoney(allocatedBudget)}</strong>
              </div>

              <div>
                <span>Remaining</span>
                <strong>{formatMoney(remainingBudget)}</strong>
              </div>
            </div>
          </>
        ) : (
          <div className="mb-empty">
            No Marketing budget allocation has been recorded by Finance yet. You
            can submit a budget request below.
          </div>
        )}
      </section>

      {showForm && (
        <form className="mb-form" onSubmit={handleSubmitRequest}>
          <div className="mb-section-heading">
            <span>FINANCE REQUEST</span>
            <h2>Request Additional Budget</h2>
          </div>

          <div className="mb-form-grid">
            <label>
              Requested Amount (KSh) *
              <input
                type="number"
                name="requestedAmount"
                min="1"
                value={formData.requestedAmount}
                onChange={handleFieldChange}
                placeholder="Enter requested amount"
                required
              />
            </label>

            <label>
              Request Priority
              <select
                name="priority"
                value={formData.priority}
                onChange={handleFieldChange}
              >
                <option>Low</option>
                <option>Normal</option>
                <option>High</option>
                <option>Urgent</option>
              </select>
            </label>

            <label className="mb-full-width">
              Reason for Request *
              <textarea
                name="reason"
                rows={5}
                value={formData.reason}
                onChange={handleFieldChange}
                placeholder="Explain the marketing activities or costs requiring additional funding..."
                required
              />
            </label>
          </div>

          <div className="mb-form-actions">
            <button type="button" onClick={() => setShowForm(false)}>
              CANCEL
            </button>

            <button type="submit" className="mb-primary-button">
              SUBMIT TO FINANCE
            </button>
          </div>
        </form>
      )}

      <section className="mb-requests-section">
        <div className="mb-section-heading">
          <span>REQUEST HISTORY</span>
          <h2>Marketing Budget Requests</h2>
        </div>

        {departmentRequests.length === 0 ? (
          <div className="mb-empty">
            No Marketing budget requests have been submitted.
          </div>
        ) : (
          <div className="mb-request-list">
            {departmentRequests
              .slice()
              .reverse()
              .map((request) => (
                <article className="mb-request-card" key={request.id}>
                  <div className="mb-request-top">
                    <div>
                      <span className="mb-request-type">
                        {request.requestType || "Budget Request"}
                      </span>
                      <h3>{formatMoney(request.requestedAmount)}</h3>
                    </div>

                    <span className="mb-request-status">
                      {request.status || "Pending Review"}
                    </span>
                  </div>

                  <p>{request.reason || "No reason recorded."}</p>

                  <div className="mb-request-details">
                    <span>
                      Priority: <strong>{request.priority || "Normal"}</strong>
                    </span>

                    <span>
                      Submitted:{" "}
                      <strong>
                        {request.submittedAt
                          ? new Date(request.submittedAt).toLocaleDateString(
                              "en-KE",
                            )
                          : "Date unavailable"}
                      </strong>
                    </span>
                  </div>

                  {Array.isArray(request.reviewHistory) &&
                    request.reviewHistory.length > 0 && (
                      <div className="mb-review-history">
                        <strong>Review History</strong>
                        {request.reviewHistory.map((item, index) => (
                          <p key={`${request.id}-history-${index}`}>
                            {item.action || item.status} —{" "}
                            {item.date
                              ? new Date(item.date).toLocaleDateString("en-KE")
                              : "Date unavailable"}
                          </p>
                        ))}
                      </div>
                    )}

                  {request.reviewComment && (
                    <div className="mb-review-comment">
                      <strong>Finance Comment</strong>
                      <p>{request.reviewComment}</p>
                    </div>
                  )}
                </article>
              ))}
          </div>
        )}
      </section>

      <p className="mb-demo-note">
        Budget information is read from the shared Finance store. This frontend
        currently uses browser storage; backend permissions and authoritative
        financial controls will be implemented later.
      </p>
    </div>
  );
}
