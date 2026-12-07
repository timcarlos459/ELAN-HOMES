import { useEffect, useState } from "react";
import "./DepartmentBudget.css";

import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

const DEPARTMENT_NAME = "Marketing";

const emptyForm = {
  requestedAmount: "",
  reason: "",
  priority: "Normal",
};

const PRIORITIES = ["Low", "Normal", "High", "Urgent"];

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const getBudgetStatus = (budget) =>
  budget?.status || budget?.approvalStatus || "Awaiting Allocation";

const safeReadFinanceData = () => {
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
};

const createRequestId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `marketing-budget-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-KE");
};

export default function DepartmentBudget() {
  const [initialData] = useState(() => safeReadFinanceData());

  const [budgets, setBudgets] = useState(initialData.budgets);
  const [requests, setRequests] = useState(initialData.requests);
  const [storageError, setStorageError] = useState(initialData.error);

  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const refreshData = () => {
      const result = safeReadFinanceData();

      setBudgets(result.budgets);
      setRequests(result.requests);
      setStorageError(result.error);
    };

    let unsubscribe;

    try {
      unsubscribe = subscribeToFinanceUpdates(refreshData);
    } catch {
      Promise.resolve().then(() => setStorageError(true));
    }

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    if (!showForm) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setShowForm(false);
        setFormData(emptyForm);
        setFeedback(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  const departmentBudget = budgets.find(
    (budget) =>
      budget?.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
  );

  const departmentRequests = requests.filter(
    (request) =>
      request?.department?.toLowerCase() === DEPARTMENT_NAME.toLowerCase(),
  );

  const rawAllocation =
    departmentBudget?.allocatedBudget ??
    departmentBudget?.allocation ??
    departmentBudget?.budget ??
    0;

  const rawSpent =
    departmentBudget?.spent ??
    departmentBudget?.totalSpent ??
    departmentBudget?.expenditure ??
    0;

  const allocatedBudget = Number(rawAllocation);
  const spentAmount = Number(rawSpent);

  const validAllocation =
    Number.isFinite(allocatedBudget) && allocatedBudget >= 0
      ? allocatedBudget
      : 0;

  const validSpent =
    Number.isFinite(spentAmount) && spentAmount >= 0 ? spentAmount : 0;

  const remainingBudget = Math.max(validAllocation - validSpent, 0);

  const spendingPercentage =
    validAllocation > 0
      ? Math.min((validSpent / validAllocation) * 100, 100)
      : 0;

  const isOverBudget = validSpent > validAllocation;

  const updateField = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFeedback(null);
  };

  const closeForm = () => {
    setShowForm(false);
    setFormData(emptyForm);
    setFeedback(null);
  };

  const handleSubmitRequest = (event) => {
    event.preventDefault();

    if (storageError) {
      setFeedback({
        type: "error",
        message:
          "Finance records could not be read. Your request has not been submitted.",
      });
      return;
    }

    const amountText = formData.requestedAmount.trim();
    const reason = formData.reason.trim();

    if (!/^\d+$/.test(amountText)) {
      setFeedback({
        type: "error",
        message: "Enter a valid whole-number budget amount.",
      });
      return;
    }

    const amount = Number(amountText);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setFeedback({
        type: "error",
        message:
          "The requested amount must be a positive whole number within the permitted range.",
      });
      return;
    }

    if (!reason) {
      setFeedback({
        type: "error",
        message: "Please explain why the additional budget is required.",
      });
      return;
    }

    if (reason.length > 2000) {
      setFeedback({
        type: "error",
        message: "The reason must not exceed 2,000 characters.",
      });
      return;
    }

    if (!PRIORITIES.includes(formData.priority)) {
      setFeedback({
        type: "error",
        message: "Please select a valid request priority.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const submittedAt = new Date().toISOString();
    const requestId = createRequestId();

    const newRequest = {
      id: requestId,
      department: DEPARTMENT_NAME,
      requestType: "Additional Budget",
      requestedAmount: amount,
      currentAllocation: validAllocation,
      reason,
      priority: formData.priority,
      status: "Pending Finance Review",
      submittedAt,
      submittedBy: "Marketing Department",
      reviewHistory: [
        {
          action: "Budget request submitted",
          status: "Pending Finance Review",
          date: submittedAt,
        },
      ],
    };

    try {
      const latestRequests = readBudgetChangeRequests([]);

      if (!Array.isArray(latestRequests)) {
        throw new Error("Finance request records are unavailable.");
      }

      const nextRequests = [...latestRequests, newRequest];

      saveBudgetChangeRequests(nextRequests);

      const savedRequests = readBudgetChangeRequests([]);

      if (
        !Array.isArray(savedRequests) ||
        !savedRequests.some(
          (request) => String(request.id) === String(requestId),
        )
      ) {
        throw new Error(
          "The saved request could not be verified. Please try again.",
        );
      }

      setRequests(savedRequests);
      setFormData(emptyForm);
      setShowForm(false);
      setStorageError(false);

      setFeedback({
        type: "success",
        message: "Budget request submitted to Finance successfully.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error?.message ||
          "The budget request could not be saved. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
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
          onClick={() => {
            if (showForm) {
              closeForm();
            } else {
              setFeedback(null);
              setShowForm(true);
            }
          }}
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

      {storageError && (
        <div className="mb-feedback mb-error" role="alert">
          Finance records could not be read from browser storage. Existing
          financial information has been protected from being overwritten.
        </div>
      )}

      {feedback && (
        <div
          className={`mb-feedback mb-${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </div>
      )}

      <div className="mb-stats">
        <article>
          <span>Approved Allocation</span>
          <strong>{formatMoney(validAllocation)}</strong>
        </article>

        <article>
          <span>Recorded Expenditure</span>
          <strong>{formatMoney(validSpent)}</strong>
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

            <div
              className="mb-progress-track"
              role="progressbar"
              aria-label="Marketing budget utilisation"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number(spendingPercentage.toFixed(1))}
            >
              <div
                className="mb-progress-fill"
                style={{ width: `${spendingPercentage}%` }}
              />
            </div>

            {isOverBudget && (
              <div className="mb-feedback mb-error">
                Recorded expenditure exceeds the approved Marketing allocation.
                Please contact Finance & Accounts.
              </div>
            )}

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
                <strong>{formatMoney(validAllocation)}</strong>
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
                step="1"
                value={formData.requestedAmount}
                onChange={updateField}
                placeholder="Enter requested amount"
                required
                disabled={submitting || storageError}
              />
            </label>

            <label>
              Request Priority
              <select
                name="priority"
                value={formData.priority}
                onChange={updateField}
                disabled={submitting || storageError}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label className="mb-full-width">
              Reason for Request *
              <textarea
                name="reason"
                rows={5}
                value={formData.reason}
                onChange={updateField}
                placeholder="Explain the marketing activities or costs requiring additional funding..."
                maxLength={2000}
                required
                disabled={submitting || storageError}
              />
            </label>
          </div>

          <div className="mb-form-actions">
            <button type="button" onClick={closeForm} disabled={submitting}>
              CANCEL
            </button>

            <button
              type="submit"
              className="mb-primary-button"
              disabled={submitting || storageError}
            >
              {submitting ? "SUBMITTING..." : "SUBMIT TO FINANCE"}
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
                      <strong>{formatDate(request.submittedAt)}</strong>
                    </span>
                  </div>

                  {Array.isArray(request.reviewHistory) &&
                    request.reviewHistory.length > 0 && (
                      <div className="mb-review-history">
                        <strong>Review History</strong>

                        {request.reviewHistory.map((item, index) => (
                          <p key={`${request.id}-history-${index}`}>
                            {item.action || item.status} —{" "}
                            {formatDate(item.date)}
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
