import { useCallback, useEffect, useMemo, useState } from "react";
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

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getAllocated = (budget) => {
  const amount = Number(
    budget?.allocatedBudget ?? budget?.allocated ?? budget?.budget ?? 0,
  );

  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
};

const getSpent = (budget) => {
  const amount = Number(
    budget?.totalSpent ?? budget?.spent ?? budget?.expenditure ?? 0,
  );

  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
};

const safeReadBudgets = () => {
  try {
    const result = readDepartmentBudgets([]);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to load department budgets:", error);
    return [];
  }
};

const safeReadRequests = () => {
  try {
    const result = readBudgetChangeRequests([]);
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.error("Unable to load budget requests:", error);
    return [];
  }
};

const createRequestId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `cs-budget-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

function DepartmentBudget() {
  const [budgets, setBudgets] = useState(() => safeReadBudgets());
  const [requests, setRequests] = useState(() => safeReadRequests());

  const [requestedAmount, setRequestedAmount] = useState("");
  const [reason, setReason] = useState("");
  const [requestType, setRequestType] = useState("Budget Increase");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const refreshData = useCallback(() => {
    setBudgets(safeReadBudgets());
    setRequests(safeReadRequests());
  }, []);

  useEffect(() => {
    return subscribeToFinanceUpdates(refreshData);
  }, [refreshData]);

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
          (a, b) =>
            new Date(b.submittedAt || 0).getTime() -
            new Date(a.submittedAt || 0).getTime(),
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

    if (isSubmitting) return;

    setMessage("");
    setMessageType("success");

    const amount = Number(requestedAmount);
    const trimmedReason = reason.trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessageType("error");
      setMessage("Enter a valid requested amount greater than zero.");
      return;
    }

    if (!trimmedReason) {
      setMessageType("error");
      setMessage("Please explain why this budget request is needed.");
      return;
    }

    if (trimmedReason.length < 10) {
      setMessageType("error");
      setMessage("Please provide a little more detail about the request.");
      return;
    }

    const latestRequests = safeReadRequests();
    const submittedAt = new Date().toISOString();

    const newRequest = {
      id: createRequestId(),
      department: DEPARTMENT,
      requestType,
      currentBudget: allocated,
      requestedAmount: amount,
      reason: trimmedReason,
      status: "Pending Finance Review",
      submittedBy: "Customer Service Department",
      submittedAt,
      history: [
        {
          status: "Pending Finance Review",
          date: submittedAt,
          note: "Request submitted to Finance for review.",
        },
      ],
    };

    setIsSubmitting(true);

    try {
      saveBudgetChangeRequests([...latestRequests, newRequest]);

      const updatedRequests = safeReadRequests();
      const saved = updatedRequests.some(
        (request) => request.id === newRequest.id,
      );

      if (!saved) {
        setMessageType("error");
        setMessage(
          "The request could not be confirmed as saved. Please check the request history before submitting again.",
        );
        refreshData();
        return;
      }

      setRequests(updatedRequests);
      setRequestedAmount("");
      setReason("");
      setRequestType("Budget Increase");
      setMessageType("success");
      setMessage("Your budget request has been submitted to Finance.");
    } catch (error) {
      console.error("Unable to submit department budget request:", error);
      setMessageType("error");
      setMessage("Unable to submit the request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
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
            Finance budget records. You can still submit a budget request for
            Finance to review.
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

            <div
              className="csdb-progress-track"
              role="progressbar"
              aria-label="Department budget utilisation"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number(expenditurePercentage.toFixed(1))}
            >
              <div
                className="csdb-progress-fill"
                style={{ width: `${expenditurePercentage}%` }}
              />
            </div>

            <div className="csdb-usage-footer">
              <span>Spent: {formatMoney(spent)}</span>
              <span>Allocation: {formatMoney(allocated)}</span>
            </div>

            {spent > allocated && (
              <p className="csdb-message csdb-message-error">
                Expenditure currently exceeds the approved allocation.
              </p>
            )}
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
                min="0.01"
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
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain the department's budget requirements..."
              required
            />
          </div>

          {message && (
            <p
              className={`csdb-message ${
                messageType === "error"
                  ? "csdb-message-error"
                  : "csdb-message-success"
              }`}
              role="status"
            >
              {message}
            </p>
          )}

          <button className="csdb-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit to Finance"}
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

                <p>{request.reason || "No reason provided."}</p>

                <div className="csdb-request-meta">
                  <span>Submitted: {formatDate(request.submittedAt)}</span>
                </div>

                {Array.isArray(request.history) &&
                  request.history.length > 0 && (
                    <div className="csdb-history">
                      <strong>Request History</strong>

                      {request.history.map((item, index) => (
                        <div key={`${request.id}-history-${index}`}>
                          <span>{item.status || "Status update"}</span>

                          <small>{item.note || "No additional details."}</small>

                          {item.date && <small>{formatDate(item.date)}</small>}
                        </div>
                      ))}
                    </div>
                  )}
              </article>
            ))}
          </div>
        )}
      </div>

      <p className="csdb-data-note">
        Budget figures and request history are connected to the shared Finance
        budget store. Budget requests remain subject to Finance review and
        approval.
      </p>
    </section>
  );
}

export default DepartmentBudget;
