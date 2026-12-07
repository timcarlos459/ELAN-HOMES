import { useEffect, useMemo, useState } from "react";
import "./FinancialRecordRequests.css";

const STORAGE_KEY = "elanFinancialRecordRequests";
const UPDATE_EVENT = "elanFinancialRecordRequestsUpdated";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const REVIEW_STAGES = [
  "Pending Department Head Review",
  "Pending Director Review",
  "Pending CEO Approval",
  "Approved - Awaiting Finance Action",
  "Completed",
  "Rejected",
];

const REVIEWERS = [
  "Department Head",
  "Company Director",
  "CEO",
  "Finance & Accounts",
];

const INITIAL_FORM = {
  recordType: "Expense",
  recordReference: "",
  department: DEPARTMENTS[0],
  action: "Correction",
  reason: "",
};

const getStatusClass = (status = "") => {
  if (status === "Completed") return "completed";
  if (status === "Rejected") return "rejected";
  if (status.includes("Approved")) return "approved";
  if (status.includes("Pending")) return "pending";
  return "neutral";
};

const validateRequests = (records) => {
  if (!Array.isArray(records)) {
    throw new Error("Financial record requests must be an array.");
  }

  const ids = new Set();

  return records.filter((request) => {
    if (
      !request ||
      typeof request.id !== "string" ||
      !request.id.trim() ||
      ids.has(request.id) ||
      typeof request.recordReference !== "string" ||
      typeof request.reason !== "string" ||
      !DEPARTMENTS.includes(request.department) ||
      !REVIEW_STAGES.includes(request.status) ||
      !Array.isArray(request.comments)
    ) {
      throw new Error("One or more financial record requests are invalid.");
    }

    ids.add(request.id);

    return true;
  });
};

const loadRequestState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    return {
      requests: saved ? validateRequests(JSON.parse(saved)) : [],
      storageError: false,
    };
  } catch (error) {
    console.error("Could not load financial record requests:", error);

    return {
      requests: [],
      storageError: true,
    };
  }
};
const createRequestId = () => {
  if (globalThis.crypto?.randomUUID) {
    return `FR-${globalThis.crypto.randomUUID()}`;
  }

  return `FR-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

function FinancialRecordRequests() {
  const [storedState, setStoredState] = useState(loadRequestState);
  const [reviewer, setReviewer] = useState("Department Head");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);

  const { requests, storageError } = storedState;

  useEffect(() => {
    const refreshRequests = () => {
      setStoredState(loadRequestState());
    };

    window.addEventListener(UPDATE_EVENT, refreshRequests);
    window.addEventListener("storage", refreshRequests);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshRequests);
      window.removeEventListener("storage", refreshRequests);
    };
  }, []);

  const saveRequests = (updated) => {
    try {
      const validated = validateRequests(updated);

      // Save first. Update the interface only after storage succeeds.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));

      setStoredState({
        requests: validated,
        storageError: false,
      });

      window.dispatchEvent(new Event(UPDATE_EVENT));

      return true;
    } catch (error) {
      console.error("Unable to save financial record requests:", error);

      setStoredState((previous) => ({
        ...previous,
        storageError: true,
      }));

      setNotice(
        "Unable to save the request. Check browser storage and try again.",
      );

      return false;
    }
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesSearch = [
        request.id,
        request.recordReference,
        request.department,
        request.reason,
        request.action,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || request.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [requests, search, statusFilter]);

  const selectedRequest = useMemo(
    () =>
      filteredRequests.find((request) => request.id === selectedId) ||
      filteredRequests[0] ||
      null,
    [filteredRequests, selectedId],
  );

  const pendingCount = requests.filter((request) =>
    request.status.includes("Pending"),
  ).length;

  const completedCount = requests.filter(
    (request) => request.status === "Completed",
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "Rejected",
  ).length;

  const submitRequest = (event) => {
    event.preventDefault();

    if (storageError) {
      setNotice("Resolve the storage problem before submitting a request.");
      return;
    }

    if (!form.recordReference.trim() || !form.reason.trim()) {
      setNotice("Enter the record reference and reason.");
      return;
    }

    const newRequest = {
      ...form,
      id: createRequestId(),
      recordReference: form.recordReference.trim(),
      reason: form.reason.trim(),
      requestedBy: `${form.department} — submitter identity not verified`,
      submittedAt: new Date().toISOString(),
      status: "Pending Department Head Review",
      comments: [],
    };

    const saved = saveRequests([newRequest, ...requests]);

    if (!saved) return;

    setSelectedId(newRequest.id);
    setShowForm(false);
    setForm(INITIAL_FORM);
    setNotice("Request submitted for Department Head review.");
  };

  const updateRequest = (id, updates, comment) => {
    const updated = requests.map((request) =>
      request.id === id
        ? {
            ...request,
            ...updates,
            comments: [
              ...(request.comments || []),
              {
                by: reviewer,
                text: comment,
                date: new Date().toISOString(),
              },
            ],
          }
        : request,
    );

    return saveRequests(updated);
  };

  const reviewRequest = (decision) => {
    if (!selectedRequest || storageError) return;

    const status = selectedRequest.status;

    const comment = window.prompt(
      "Enter a review comment. This will be saved with the request:",
    );

    if (comment === null || !comment.trim()) {
      setNotice("A review comment is required.");
      return;
    }

    const cleanComment = comment.trim();

    if (decision === "Reject") {
      if (
        !["Department Head", "Company Director", "CEO"].includes(reviewer) ||
        !status.includes("Pending")
      ) {
        setNotice("This role cannot reject the request at this stage.");
        return;
      }

      if (
        updateRequest(
          selectedRequest.id,
          { status: "Rejected" },
          `Rejected: ${cleanComment}`,
        )
      ) {
        setNotice(
          "Request rejected. The original financial record remains unchanged.",
        );
      }

      return;
    }

    let nextStatus = "";
    let historyComment = "";

    if (
      reviewer === "Department Head" &&
      status === "Pending Department Head Review"
    ) {
      nextStatus = "Pending Director Review";
      historyComment = `Department Head forwarded: ${cleanComment}`;
    } else if (
      reviewer === "Company Director" &&
      status === "Pending Director Review"
    ) {
      nextStatus = "Pending CEO Approval";
      historyComment = `Director forwarded: ${cleanComment}`;
    } else if (reviewer === "CEO" && status === "Pending CEO Approval") {
      nextStatus = "Approved - Awaiting Finance Action";
      historyComment = `CEO approved: ${cleanComment}`;
    } else if (
      reviewer === "Finance & Accounts" &&
      status === "Approved - Awaiting Finance Action"
    ) {
      nextStatus = "Completed";
      historyComment = `Finance action recorded: ${cleanComment}`;
    }

    if (!nextStatus) {
      setNotice("This request is not awaiting action from the selected role.");
      return;
    }

    if (
      updateRequest(selectedRequest.id, { status: nextStatus }, historyComment)
    ) {
      const messages = {
        "Pending Director Review": "Forwarded to Company Director.",
        "Pending CEO Approval": "Forwarded to CEO for final approval.",
        "Approved - Awaiting Finance Action":
          "Approved by CEO. Finance can now review the requested action.",
        Completed:
          "Finance action marked as completed in this demonstration register.",
      };

      setNotice(messages[nextStatus]);
    }
  };

  const canForward =
    (reviewer === "Department Head" &&
      selectedRequest?.status === "Pending Department Head Review") ||
    (reviewer === "Company Director" &&
      selectedRequest?.status === "Pending Director Review") ||
    (reviewer === "CEO" &&
      selectedRequest?.status === "Pending CEO Approval") ||
    (reviewer === "Finance & Accounts" &&
      selectedRequest?.status === "Approved - Awaiting Finance Action");

  const canReject =
    ["Department Head", "Company Director", "CEO"].includes(reviewer) &&
    selectedRequest?.status?.includes("Pending");

  return (
    <section className="financial-record-requests">
      <div className="record-request-heading">
        <div>
          <span className="record-request-eyebrow">FINANCE GOVERNANCE</span>
          <h2>Financial Record Requests</h2>
          <p>
            Review and track requests to correct, archive or remove financial
            records while preserving accountability.
          </p>
        </div>

        <button
          type="button"
          className="record-request-primary"
          onClick={() => {
            setShowForm((previous) => !previous);
            setNotice("");
          }}
          disabled={storageError}
        >
          {showForm ? "Close Form" : "+ New Request"}
        </button>
      </div>

      <div className="record-request-demo-notice">
        DEMONSTRATION MODE — Requests are stored in this browser only. Approval
        stages are simulated. No financial record is actually changed, archived
        or deleted by this module.
      </div>

      {storageError && (
        <div
          className="record-request-notice record-request-error"
          role="alert"
        >
          Financial record requests could not be read or saved. Check browser
          storage before continuing. Existing records have not been
          intentionally overwritten.
        </div>
      )}

      {notice && (
        <div className="record-request-notice" role="status">
          {notice}
          <button type="button" onClick={() => setNotice("")}>
            Dismiss
          </button>
        </div>
      )}

      <div className="record-request-stats">
        <article>
          <span>Total Requests</span>
          <strong>{requests.length}</strong>
        </article>

        <article>
          <span>Awaiting Review</span>
          <strong>{pendingCount}</strong>
        </article>

        <article>
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </article>

        <article>
          <span>Rejected</span>
          <strong>{rejectedCount}</strong>
        </article>
      </div>

      {showForm && (
        <form className="record-request-form" onSubmit={submitRequest}>
          <h3>Submit a Financial Record Request</h3>

          <div className="record-request-form-grid">
            <label>
              Record type
              <select
                value={form.recordType}
                onChange={(event) =>
                  setForm({ ...form, recordType: event.target.value })
                }
              >
                <option>Expense</option>
                <option>Income</option>
                <option>Payment</option>
                <option>Invoice</option>
                <option>Payroll</option>
                <option>Budget</option>
                <option>Transaction</option>
              </select>
            </label>

            <label>
              Record reference
              <input
                value={form.recordReference}
                onChange={(event) =>
                  setForm({ ...form, recordReference: event.target.value })
                }
                placeholder="e.g. EXP-2026-014"
                required
                maxLength={100}
              />
            </label>

            <label>
              Department
              <select
                value={form.department}
                onChange={(event) =>
                  setForm({ ...form, department: event.target.value })
                }
              >
                {DEPARTMENTS.map((department) => (
                  <option key={department}>{department}</option>
                ))}
              </select>
            </label>

            <label>
              Requested action
              <select
                value={form.action}
                onChange={(event) =>
                  setForm({ ...form, action: event.target.value })
                }
              >
                <option>Correction</option>
                <option>Archive</option>
                <option>Deletion review</option>
              </select>
            </label>

            <label className="record-request-full">
              Reason and supporting details
              <textarea
                value={form.reason}
                onChange={(event) =>
                  setForm({ ...form, reason: event.target.value })
                }
                placeholder="Explain why this record needs correction or review..."
                rows={4}
                required
                maxLength={2000}
              />
            </label>
          </div>

          <button
            className="record-request-primary"
            type="submit"
            disabled={storageError}
          >
            Submit for Review
          </button>
        </form>
      )}

      <div className="record-request-reviewer">
        <label htmlFor="record-reviewer">Demonstration reviewer role</label>

        <select
          id="record-reviewer"
          value={reviewer}
          onChange={(event) => setReviewer(event.target.value)}
        >
          {REVIEWERS.map((role) => (
            <option key={role}>{role}</option>
          ))}
        </select>

        <small>
          This selector simulates the approval stages. It does not authenticate
          users or enforce employee permissions.
        </small>
      </div>

      <div className="record-request-toolbar">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search reference, department or reason..."
          aria-label="Search financial record requests"
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter requests by status"
        >
          <option value="All">All statuses</option>

          {REVIEW_STAGES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="record-request-layout">
        <div className="record-request-list">
          <h3>Request Register</h3>

          {filteredRequests.length === 0 ? (
            <p className="record-request-empty">
              {requests.length === 0
                ? "No financial record requests have been submitted yet."
                : "No matching requests found."}
            </p>
          ) : (
            filteredRequests.map((request) => (
              <button
                type="button"
                key={request.id}
                className={`record-request-item ${
                  selectedRequest?.id === request.id ? "active" : ""
                }`}
                onClick={() => setSelectedId(request.id)}
              >
                <span>
                  <strong>{request.id}</strong>
                  <small>{request.recordReference}</small>
                </span>

                <span
                  className={`record-request-status ${getStatusClass(request.status)}`}
                >
                  {request.status}
                </span>

                <small>{request.department}</small>
              </button>
            ))
          )}
        </div>

        <div className="record-request-detail">
          {selectedRequest ? (
            <>
              <div className="record-request-detail-heading">
                <div>
                  <span>REQUEST REFERENCE</span>
                  <h3>{selectedRequest.id}</h3>
                </div>

                <span
                  className={`record-request-status ${getStatusClass(selectedRequest.status)}`}
                >
                  {selectedRequest.status}
                </span>
              </div>

              <dl className="record-request-details">
                <div>
                  <dt>Record reference</dt>
                  <dd>{selectedRequest.recordReference}</dd>
                </div>

                <div>
                  <dt>Record type</dt>
                  <dd>{selectedRequest.recordType}</dd>
                </div>

                <div>
                  <dt>Department</dt>
                  <dd>{selectedRequest.department}</dd>
                </div>

                <div>
                  <dt>Requested action</dt>
                  <dd>{selectedRequest.action}</dd>
                </div>

                <div>
                  <dt>Submitted by</dt>
                  <dd>{selectedRequest.requestedBy}</dd>
                </div>

                <div>
                  <dt>Submission date</dt>
                  <dd>
                    {selectedRequest.submittedAt
                      ? new Date(selectedRequest.submittedAt).toLocaleString()
                      : "Not recorded"}
                  </dd>
                </div>
              </dl>

              <div className="record-request-reason">
                <strong>Reason for request</strong>
                <p>{selectedRequest.reason}</p>
              </div>

              <div className="record-request-history">
                <h4>Review History</h4>

                {selectedRequest.comments?.length ? (
                  selectedRequest.comments.map((comment, index) => (
                    <article key={`${selectedRequest.id}-${index}`}>
                      <strong>{comment.by}</strong>
                      <p>{comment.text}</p>
                      <small>
                        {comment.date
                          ? new Date(comment.date).toLocaleString()
                          : "Date not recorded"}
                      </small>
                    </article>
                  ))
                ) : (
                  <p>No review actions have been recorded yet.</p>
                )}
              </div>

              <div className="record-request-actions">
                <button
                  type="button"
                  className="record-request-approve"
                  onClick={() => reviewRequest("Forward")}
                  disabled={!canForward || storageError}
                >
                  {reviewer === "CEO"
                    ? "Approve Request"
                    : reviewer === "Finance & Accounts"
                      ? "Record Finance Action"
                      : "Review & Forward"}
                </button>

                <button
                  type="button"
                  className="record-request-reject"
                  onClick={() => reviewRequest("Reject")}
                  disabled={!canReject || storageError}
                >
                  Reject Request
                </button>
              </div>

              <p className="record-request-protection-note">
                Approval does not erase or modify the original record.
                Corrections, reversals and archival actions must preserve
                original information and an auditable history. Marking this
                request completed records a workflow step only; it does not
                verify that an external financial change occurred.
              </p>
            </>
          ) : (
            <p className="record-request-empty">
              Select a request to view its details.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default FinancialRecordRequests;
