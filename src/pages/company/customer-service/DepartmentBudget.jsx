import { useEffect, useMemo, useState } from "react";
import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

import "./DepartmentBudget.css";

const DEPARTMENT = "Customer Service";

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getAllocated = (budget) =>
  Number(budget?.allocatedBudget ?? budget?.allocated ?? budget?.budget ?? 0);

const getSpent = (budget) =>
  Number(budget?.totalSpent ?? budget?.spent ?? budget?.expenditure ?? 0);

function DepartmentBudget() {
  const [budgets, setBudgets] = useState(() => readDepartmentBudgets([]));

  const [requests, setRequests] = useState(() => readBudgetChangeRequests([]));

  const [requestedAmount, setRequestedAmount] = useState("");
  const [reason, setReason] = useState("");
  const [requestType, setRequestType] = useState("Budget Increase");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refreshData = () => {
      setBudgets(readDepartmentBudgets([]));
      setRequests(readBudgetChangeRequests([]));
    };

    return subscribeToFinanceUpdates(refreshData);
  }, []);

  const departmentBudget = useMemo(
    () =>
      budgets.find(
        (budget) =>
          String(budget.department || "").toLowerCase() ===
          DEPARTMENT.toLowerCase(),
      ) || null,
    [budgets],
  );

  const departmentRequests = useMemo(
    () =>
      requests
        .filter(
          (request) =>
            String(request.department || "").toLowerCase() ===
            DEPARTMENT.toLowerCase(),
        )
        .sort(
          (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0),
        ),
    [requests],
  );

  const allocated = getAllocated(departmentBudget);
  const spent = getSpent(departmentBudget);
  const remaining = Math.max(allocated - spent, 0);
  const expenditurePercentage =
    allocated > 0 ? Math.min((spent / allocated) * 100, 100) : 0;

  const handleSubmitRequest = (event) => {
    event.preventDefault();
    setMessage("");

    const amount = Number(requestedAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("Enter a valid requested amount.");
      return;
    }

    if (!reason.trim()) {
      setMessage("Please explain why this budget request is needed.");
      return;
    }

    const newRequest = {
      id: crypto.randomUUID(),
      department: DEPARTMENT,
      requestType,
      currentBudget: allocated,
      requestedAmount: amount,
      reason: reason.trim(),
      status: "Pending Finance Review",
      submittedBy: "Customer Service Department",
      submittedAt: new Date().toISOString(),
      history: [
        {
          status: "Pending Finance Review",
          date: new Date().toISOString(),
          note: "Request submitted to Finance for review.",
        },
      ],
    };

    saveBudgetChangeRequests([...readBudgetChangeRequests([]), newRequest]);

    setRequests(readBudgetChangeRequests([]));
    setRequestedAmount("");
    setReason("");
    setMessage("Your budget request has been submitted to Finance.");
  };

  return (
    <section className="csdb-workspace">
      <div className="csdb-heading">
        <div>
          <span className="csdb-eyebrow">CUSTOMER SERVICE DEPARTMENT</span>
          <h2>Department Budget</h2>
          <p>
            Monitor the department's approved allocation, expenditure, available
            balance and budget requests.
          </p>
        </div>
      </div>

      {!departmentBudget ? (
        <div className="csdb-empty">
          <h3>No Approved Budget Available</h3>
          <p>
            The Customer Service budget has not yet been added to the central
            Finance budget records.
          </p>
        </div>
      ) : (
        <>
          <div className="csdb-summary">
            <div className="csdb-card">
              <span>Approved Allocation</span>
              <strong>{formatMoney(allocated)}</strong>
            </div>

            <div className="csdb-card">
              <span>Total Expenditure</span>
              <strong>{formatMoney(spent)}</strong>
            </div>

            <div className="csdb-card">
              <span>Remaining Balance</span>
              <strong>{formatMoney(remaining)}</strong>
            </div>
          </div>

          <div className="csdb-usage">
            <div className="csdb-usage-heading">
              <strong>Budget Utilisation</strong>
              <span>{expenditurePercentage.toFixed(1)}%</span>
            </div>

            <div className="csdb-progress-track">
              <div
                className="csdb-progress-fill"
                style={{ width: `${expenditurePercentage}%` }}
              />
            </div>

            <div className="csdb-usage-footer">
              <span>Spent: {formatMoney(spent)}</span>
              <span>Allocation: {formatMoney(allocated)}</span>
            </div>
          </div>
        </>
      )}

      <div className="csdb-section">
        <div className="csdb-section-heading">
          <div>
            <span className="csdb-eyebrow">FINANCE COORDINATION</span>
            <h3>Submit a Budget Request</h3>
          </div>
        </div>

        <form className="csdb-form" onSubmit={handleSubmitRequest}>
          <div className="csdb-form-grid">
            <div className="csdb-field">
              <label htmlFor="csdb-request-type">Request Type</label>
              <select
                id="csdb-request-type"
                value={requestType}
                onChange={(event) => setRequestType(event.target.value)}
              >
                <option value="Budget Increase">Budget Increase</option>
                <option value="Additional Allocation">
                  Additional Allocation
                </option>
                <option value="Budget Reallocation">Budget Reallocation</option>
              </select>
            </div>

            <div className="csdb-field">
              <label htmlFor="csdb-request-amount">
                Requested Amount (KSh)
              </label>
              <input
                id="csdb-request-amount"
                type="number"
                min="1"
                step="0.01"
                value={requestedAmount}
                onChange={(event) => setRequestedAmount(event.target.value)}
                placeholder="Enter amount"
                required
              />
            </div>
          </div>

          <div className="csdb-field">
            <label htmlFor="csdb-request-reason">Reason for Request</label>
            <textarea
              id="csdb-request-reason"
              rows="4"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain the department's budget requirements..."
              required
            />
          </div>

          {message && (
            <p className="csdb-message" role="status">
              {message}
            </p>
          )}

          <button className="csdb-submit" type="submit">
            Submit to Finance
          </button>
        </form>
      </div>

      <div className="csdb-section">
        <div className="csdb-section-heading">
          <div>
            <span className="csdb-eyebrow">REQUEST TRACKING</span>
            <h3>Budget Request History</h3>
          </div>

          <span className="csdb-request-count">
            {departmentRequests.length} Requests
          </span>
        </div>

        {departmentRequests.length === 0 ? (
          <div className="csdb-empty">
            <h3>No Budget Requests</h3>
            <p>Requests submitted by Customer Service will appear here.</p>
          </div>
        ) : (
          <div className="csdb-request-list">
            {departmentRequests.map((request) => (
              <article className="csdb-request-card" key={request.id}>
                <div className="csdb-request-top">
                  <div>
                    <span className="csdb-request-type">
                      {request.requestType || "Budget Request"}
                    </span>
                    <h4>{formatMoney(request.requestedAmount)}</h4>
                  </div>

                  <span className="csdb-request-status">
                    {request.status || "Pending"}
                  </span>
                </div>

                <p>{request.reason}</p>

                <div className="csdb-request-meta">
                  <span>
                    Submitted:{" "}
                    {request.submittedAt
                      ? new Date(request.submittedAt).toLocaleDateString(
                          "en-KE",
                        )
                      : "Date unavailable"}
                  </span>
                </div>

                {Array.isArray(request.history) &&
                  request.history.length > 0 && (
                    <div className="csdb-history">
                      <strong>Request History</strong>
                      {request.history.map((item, index) => (
                        <div key={`${request.id}-history-${index}`}>
                          <span>{item.status}</span>
                          <small>{item.note}</small>
                        </div>
                      ))}
                    </div>
                  )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default DepartmentBudget;
