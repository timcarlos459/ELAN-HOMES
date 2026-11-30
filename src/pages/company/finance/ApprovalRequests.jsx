import { useEffect, useMemo, useState } from "react";
import "./ApprovalRequests.css";

import {
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  readDepartmentBudgets,
  saveDepartmentBudgets,
  subscribeToFinanceUpdates,
} from "./financeBudgetStore";

const initialRequests = [
  {
    id: "APR001",
    department: "Marketing",
    requestedBy: "Marketing Department Head",
    requestType: "Budget Increase",
    currentAmount: 350000,
    proposedAmount: 420000,
    reason: "Additional marketing campaigns and property promotion.",
    submittedAt: "30 Nov 2026",
    status: "Pending Finance Review",
    financeComment: "",
    directorComment: "",
    ceoComment: "",
    history: [
      {
        action: "Request submitted",
        by: "Marketing Department Head",
        date: "30 Nov 2026",
      },
    ],
  },
  {
    id: "APR002",
    department: "Technology & IT",
    requestedBy: "Technology & IT Department Head",
    requestType: "Budget Reduction",
    currentAmount: 300000,
    proposedAmount: 260000,
    reason: "Reduced expenditure requirements for this period.",
    submittedAt: "30 Nov 2026",
    status: "Pending Finance Review",
    financeComment: "",
    directorComment: "",
    ceoComment: "",
    history: [
      {
        action: "Request submitted",
        by: "Technology & IT Department Head",
        date: "30 Nov 2026",
      },
    ],
  },
];

const reviewerRoles = ["Finance & Accounts", "Company Director", "CEO"];

const OPEN_REQUEST_STATUSES = [
  "Pending Finance Review",
  "Under Director Review",
  "Awaiting CEO Approval",
  "Approved - Awaiting Finance Update",
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const getToday = () => new Date().toLocaleDateString("en-GB");

const ApprovalRequests = () => {
  const [requests, setRequests] = useState(() =>
    readBudgetChangeRequests(initialRequests),
  );

  const [reviewerRole, setReviewerRole] = useState("Finance & Accounts");

  const [selectedRequestId, setSelectedRequestId] = useState(
    () => readBudgetChangeRequests(initialRequests)[0]?.id || "",
  );

  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");

  // Refresh requests when another finance module changes shared records.
  useEffect(() => {
    const refreshRequests = () => {
      setRequests(readBudgetChangeRequests(initialRequests));
    };

    return subscribeToFinanceUpdates(refreshRequests);
  }, []);

  const selectedRequest = useMemo(
    () =>
      requests.find((request) => request.id === selectedRequestId) ||
      requests[0] ||
      null,
    [requests, selectedRequestId],
  );

  const pendingCount = requests.filter((request) =>
    OPEN_REQUEST_STATUSES.includes(request.status),
  ).length;

  const approvedCount = requests.filter((request) =>
    ["Approved - Awaiting Finance Update", "Applied"].includes(request.status),
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "Rejected",
  ).length;

  // Save request updates without performing side effects inside a
  // React state updater.
  const updateRequest = (requestId, updates, historyEntry) => {
    const updatedRequests = requests.map((request) =>
      request.id === requestId
        ? {
            ...request,
            ...updates,
            history: [
              ...(request.history || []),
              {
                ...historyEntry,
                date: getToday(),
              },
            ],
          }
        : request,
    );

    setRequests(updatedRequests);
    saveBudgetChangeRequests(updatedRequests);
  };

  // Keep the matching department budget's request status synchronised.
  const updateLinkedBudgetRequest = (request, updates) => {
    if (!request.budgetId) return;

    const budgets = readDepartmentBudgets([]);

    const matchingBudget = budgets.find(
      (budget) => budget.id === request.budgetId,
    );

    if (!matchingBudget) return;

    const updatedBudgets = budgets.map((budget) =>
      budget.id === request.budgetId
        ? {
            ...budget,
            changeRequest: {
              ...(budget.changeRequest || {}),
              id: request.id,
              proposedAmount: request.proposedAmount,
              reason: request.reason,
              ...updates,
            },
          }
        : budget,
    );

    saveDepartmentBudgets(updatedBudgets);
  };

  const handleReview = (action) => {
    if (!selectedRequest) return;

    if (!comment.trim()) {
      setMessage("Please enter a review comment before continuing.");
      return;
    }

    const request = selectedRequest;
    const cleanComment = comment.trim();
    const decisionDate = new Date().toISOString();

    if (
      reviewerRole === "Finance & Accounts" &&
      request.status === "Pending Finance Review"
    ) {
      if (action !== "forward") return;

      updateRequest(
        request.id,
        {
          status: "Under Director Review",
          financeComment: cleanComment,
        },
        {
          action: "Reviewed and forwarded to Company Director",
          by: "Finance & Accounts",
          comment: cleanComment,
        },
      );

      updateLinkedBudgetRequest(request, {
        status: "Under Director Review",
        financeComment: cleanComment,
        financeReviewedAt: decisionDate,
      });

      setMessage("Request forwarded to the Company Director.");
    } else if (
      reviewerRole === "Company Director" &&
      request.status === "Under Director Review"
    ) {
      if (action !== "forward") return;

      updateRequest(
        request.id,
        {
          status: "Awaiting CEO Approval",
          directorComment: cleanComment,
        },
        {
          action: "Reviewed and forwarded to CEO",
          by: "Company Director",
          comment: cleanComment,
        },
      );

      updateLinkedBudgetRequest(request, {
        status: "Awaiting CEO Approval",
        directorComment: cleanComment,
        directorReviewedAt: decisionDate,
      });

      setMessage("Request forwarded to the CEO for final decision.");
    } else if (
      reviewerRole === "CEO" &&
      request.status === "Awaiting CEO Approval"
    ) {
      if (action === "approve") {
        updateRequest(
          request.id,
          {
            status: "Approved - Awaiting Finance Update",
            ceoComment: cleanComment,
            approvedAmount: request.proposedAmount,
            approvedAt: decisionDate,
          },
          {
            action: "Final budget adjustment approved",
            by: "CEO",
            comment: cleanComment,
          },
        );

        updateLinkedBudgetRequest(request, {
          status: "Approved - Awaiting Finance Update",
          ceoComment: cleanComment,
          approvedAt: decisionDate,
        });

        setMessage(
          "CEO approval recorded. Finance can now update the official budget.",
        );
      } else if (action === "reject") {
        updateRequest(
          request.id,
          {
            status: "Rejected",
            ceoComment: cleanComment,
            rejectedAt: decisionDate,
          },
          {
            action: "Budget adjustment rejected",
            by: "CEO",
            comment: cleanComment,
          },
        );

        updateLinkedBudgetRequest(request, {
          status: "Rejected",
          ceoComment: cleanComment,
          rejectedAt: decisionDate,
        });

        setMessage(
          "Request rejected. The original approved budget remains unchanged.",
        );
      }
    } else {
      setMessage(
        "This request is not currently awaiting action from the selected reviewer.",
      );
      return;
    }

    setComment("");
  };

  // Finance applies an adjustment only after final CEO approval.
  const handleApplyApprovedChange = (request) => {
    if (reviewerRole !== "Finance & Accounts") {
      setMessage(
        "Only Finance & Accounts can process the approved adjustment.",
      );
      return;
    }

    if (request.status !== "Approved - Awaiting Finance Update") {
      setMessage("This request has not received final CEO approval.");
      return;
    }

    if (!request.budgetId) {
      setMessage(
        "This demonstration request is not linked to a budget record. It cannot update an official allocation.",
      );
      return;
    }

    const budgets = readDepartmentBudgets([]);

    const matchingBudget = budgets.find(
      (budget) => budget.id === request.budgetId,
    );

    if (!matchingBudget) {
      setMessage("The original budget record could not be found.");
      return;
    }

    if (matchingBudget.status !== "Approved") {
      setMessage("Only an approved budget can receive this adjustment.");
      return;
    }

    if (
      matchingBudget.changeRequest?.id &&
      matchingBudget.changeRequest.id !== request.id
    ) {
      setMessage(
        "The budget is linked to a different adjustment request. Finance must review the records before proceeding.",
      );
      return;
    }

    const appliedAt = new Date().toISOString();

    const updatedBudgets = budgets.map((budget) =>
      budget.id === request.budgetId
        ? {
            ...budget,
            amount: Number(request.proposedAmount),
            changeRequest: {
              ...(budget.changeRequest || {}),
              id: request.id,
              proposedAmount: request.proposedAmount,
              reason: request.reason,
              status: "Completed",
              appliedAt,
              appliedBy: "Finance & Accounts",
            },
          }
        : budget,
    );

    saveDepartmentBudgets(updatedBudgets);

    updateRequest(
      request.id,
      {
        status: "Applied",
        appliedAt,
        appliedBy: "Finance & Accounts",
      },
      {
        action: "Approved adjustment applied to official budget",
        by: "Finance & Accounts",
      },
    );

    setMessage(
      "The approved adjustment has been applied to the official department budget.",
    );
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Approved":
      case "Applied":
        return "approved";

      case "Rejected":
        return "rejected";

      case "Awaiting CEO Approval":
        return "ceo";

      case "Under Director Review":
        return "director";

      case "Approved - Awaiting Finance Update":
        return "approved";

      default:
        return "pending";
    }
  };

  const canReview =
    (reviewerRole === "Finance & Accounts" &&
      selectedRequest?.status === "Pending Finance Review") ||
    (reviewerRole === "Company Director" &&
      selectedRequest?.status === "Under Director Review") ||
    (reviewerRole === "CEO" &&
      selectedRequest?.status === "Awaiting CEO Approval");

  const canApplyApprovedChange =
    reviewerRole === "Finance & Accounts" &&
    selectedRequest?.status === "Approved - Awaiting Finance Update";

  return (
    <div className="approval-requests">
      <div className="approval-header">
        <div>
          <span className="approval-eyebrow">FINANCIAL GOVERNANCE</span>
          <h2>Budget Approval Requests</h2>
          <p>
            Review and track departmental budget adjustment requests through the
            company's approval process.
          </p>
        </div>
      </div>

      <div className="approval-summary">
        <div className="approval-summary-card">
          <span>Pending Requests</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="approval-summary-card">
          <span>Approved Requests</span>
          <strong>{approvedCount}</strong>
        </div>

        <div className="approval-summary-card">
          <span>Rejected Requests</span>
          <strong>{rejectedCount}</strong>
        </div>

        <div className="approval-summary-card">
          <span>Total Requests</span>
          <strong>{requests.length}</strong>
        </div>
      </div>

      <div className="approval-reviewer-panel">
        <label htmlFor="approval-reviewer">DEMONSTRATION REVIEWER</label>

        <select
          id="approval-reviewer"
          value={reviewerRole}
          onChange={(event) => {
            setReviewerRole(event.target.value);
            setMessage("");
            setComment("");
          }}
        >
          {reviewerRoles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>

        <p>
          This selector simulates reviewer roles during frontend development.
          Actual access will be controlled by employee permissions when the
          backend is implemented.
        </p>
      </div>

      <div className="approval-content">
        <section className="approval-request-list">
          <div className="approval-section-heading">
            <h3>Submitted Requests</h3>
            <span>{requests.length} records</span>
          </div>

          {requests.length === 0 ? (
            <p className="approval-empty">
              No budget adjustment requests have been submitted.
            </p>
          ) : (
            requests.map((request) => (
              <button
                type="button"
                key={request.id}
                className={`approval-request-item ${
                  selectedRequest?.id === request.id ? "active" : ""
                }`}
                onClick={() => {
                  setSelectedRequestId(request.id);
                  setMessage("");
                  setComment("");
                }}
              >
                <div className="approval-request-item-top">
                  <strong>{request.department}</strong>

                  <span
                    className={`approval-status ${getStatusClass(
                      request.status,
                    )}`}
                  >
                    {request.status}
                  </span>
                </div>

                <span className="approval-request-id">{request.id}</span>

                <span className="approval-request-type">
                  {request.requestType}
                </span>

                <strong className="approval-request-amount">
                  {formatCurrency(request.proposedAmount)}
                </strong>
              </button>
            ))
          )}
        </section>

        <section className="approval-request-details">
          {!selectedRequest ? (
            <div className="approval-empty">
              Select a request to view its details.
            </div>
          ) : (
            <>
              <div className="approval-detail-header">
                <div>
                  <span className="approval-eyebrow">
                    REQUEST {selectedRequest.id}
                  </span>

                  <h3>{selectedRequest.department}</h3>
                </div>

                <span
                  className={`approval-status ${getStatusClass(
                    selectedRequest.status,
                  )}`}
                >
                  {selectedRequest.status}
                </span>
              </div>

              <div className="approval-request-information">
                <div>
                  <span>Submitted By</span>
                  <strong>{selectedRequest.requestedBy}</strong>
                </div>

                <div>
                  <span>Request Type</span>
                  <strong>{selectedRequest.requestType}</strong>
                </div>

                <div>
                  <span>Submission Date</span>
                  <strong>{selectedRequest.submittedAt}</strong>
                </div>

                {selectedRequest.period && (
                  <div>
                    <span>Budget Period</span>
                    <strong>{selectedRequest.period}</strong>
                  </div>
                )}
              </div>

              <div className="approval-amount-comparison">
                <div>
                  <span>Current Approved Budget</span>
                  <strong>
                    {formatCurrency(selectedRequest.currentAmount)}
                  </strong>
                </div>

                <div>
                  <span>Proposed Budget</span>
                  <strong>
                    {formatCurrency(selectedRequest.proposedAmount)}
                  </strong>
                </div>

                <div>
                  <span>Difference</span>
                  <strong>
                    {formatCurrency(
                      Math.abs(
                        selectedRequest.proposedAmount -
                          selectedRequest.currentAmount,
                      ),
                    )}
                  </strong>
                </div>
              </div>

              <div className="approval-reason">
                <h4>Reason for Adjustment</h4>
                <p>{selectedRequest.reason}</p>
              </div>

              <div className="approval-review-comments">
                <h4>Review Comments</h4>

                <div>
                  <span>Finance & Accounts</span>
                  <p>
                    {selectedRequest.financeComment ||
                      "Awaiting Finance review."}
                  </p>
                </div>

                <div>
                  <span>Company Director</span>
                  <p>
                    {selectedRequest.directorComment ||
                      "Awaiting Director review."}
                  </p>
                </div>

                <div>
                  <span>CEO</span>
                  <p>
                    {selectedRequest.ceoComment ||
                      "Awaiting final CEO decision."}
                  </p>
                </div>
              </div>

              <div className="approval-history">
                <h4>Approval History</h4>

                {(selectedRequest.history || []).map((entry, index) => (
                  <div
                    className="approval-history-item"
                    key={`${selectedRequest.id}-${index}`}
                  >
                    <div className="approval-history-marker" />

                    <div>
                      <strong>{entry.action}</strong>
                      <span>{entry.by}</span>
                      <small>{entry.date}</small>

                      {entry.comment && <p>{entry.comment}</p>}
                    </div>
                  </div>
                ))}
              </div>

              {canReview && (
                <div className="approval-action-panel">
                  <h4>{reviewerRole} Review</h4>

                  <label htmlFor="approval-comment">Review Comment</label>

                  <textarea
                    id="approval-comment"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Enter your review or recommendation..."
                    rows={4}
                  />

                  {reviewerRole === "Finance & Accounts" && (
                    <button
                      type="button"
                      className="approval-forward-button"
                      onClick={() => handleReview("forward")}
                    >
                      Forward to Director
                    </button>
                  )}

                  {reviewerRole === "Company Director" && (
                    <button
                      type="button"
                      className="approval-forward-button"
                      onClick={() => handleReview("forward")}
                    >
                      Forward to CEO
                    </button>
                  )}

                  {reviewerRole === "CEO" && (
                    <div className="approval-ceo-actions">
                      <button
                        type="button"
                        className="approval-approve-button"
                        onClick={() => handleReview("approve")}
                      >
                        Approve Adjustment
                      </button>

                      <button
                        type="button"
                        className="approval-reject-button"
                        onClick={() => handleReview("reject")}
                      >
                        Reject Adjustment
                      </button>
                    </div>
                  )}
                </div>
              )}

              {canApplyApprovedChange && (
                <div className="approval-action-panel">
                  <h4>Finance Processing</h4>

                  <p>
                    The CEO has approved this adjustment. Finance can now update
                    the official departmental allocation.
                  </p>

                  <button
                    type="button"
                    className="approval-forward-button"
                    onClick={() => handleApplyApprovedChange(selectedRequest)}
                  >
                    Apply Approved Budget Change
                  </button>
                </div>
              )}

              {!canReview && !canApplyApprovedChange && (
                <p className="approval-waiting-message">
                  {selectedRequest.status === "Applied"
                    ? "Finance has applied this approved adjustment to the official budget."
                    : selectedRequest.status === "Rejected"
                      ? "This request was rejected. The original approved budget remains unchanged."
                      : `This request is not awaiting action from ${reviewerRole}.`}
                </p>
              )}

              {message && (
                <div className="approval-feedback" role="status">
                  {message}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default ApprovalRequests;
