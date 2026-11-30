import { useMemo, useState } from "react";
import "./FinancialRecordRequests.css";

const initialRequests = [
  {
    id: "FR-001",
    recordType: "Expense",
    recordReference: "EXP-2026-014",
    department: "Marketing",
    action: "Correction",
    reason: "The recorded amount does not match the supporting receipt.",
    requestedBy: "Marketing Department Head",
    submittedAt: "2026-11-27",
    status: "Pending Department Head Review",
    comments: [],
  },
  {
    id: "FR-002",
    recordType: "Payment",
    recordReference: "PAY-2026-008",
    department: "Property & Accommodation",
    action: "Archive",
    reason: "This is a duplicate demonstration entry.",
    requestedBy: "Property Department Head",
    submittedAt: "2026-11-28",
    status: "Pending Department Head Review",
    comments: [],
  },
];

const REVIEW_STAGES = [
  "Pending Department Head Review",
  "Pending Director Review",
  "Pending CEO Approval",
  "Approved - Awaiting Finance Action",
  "Completed",
  "Rejected",
];

const reviewers = [
  "Department Head",
  "Company Director",
  "CEO",
  "Finance & Accounts",
];

const getStatusClass = (status) => {
  if (status === "Completed") return "completed";
  if (status === "Rejected") return "rejected";
  if (status.includes("Approved")) return "approved";
  if (status.includes("Pending")) return "pending";
  return "neutral";
};

function FinancialRecordRequests() {
  const [requests, setRequests] = useState(() => {
    try {
      const saved = localStorage.getItem("elanFinancialRecordRequests");
      if (!saved) return initialRequests;

      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : initialRequests;
    } catch (error) {
      console.error("Could not load financial record requests:", error);
      return initialRequests;
    }
  });

  const [reviewer, setReviewer] = useState("Department Head");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState("FR-001");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    recordType: "Expense",
    recordReference: "",
    department: "Property & Accommodation",
    action: "Correction",
    reason: "",
  });

  const saveRequests = (updated) => {
    setRequests(updated);
    localStorage.setItem(
      "elanFinancialRecordRequests",
      JSON.stringify(updated),
    );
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
      requests.find((request) => request.id === selectedId) ||
      filteredRequests[0] ||
      null,
    [requests, selectedId, filteredRequests],
  );

  const updateRequest = (id, updates, comment) => {
    const updated = requests.map((request) =>
      request.id === id
        ? {
            ...request,
            ...updates,
            comments: comment
              ? [
                  ...(request.comments || []),
                  {
                    by: reviewer,
                    text: comment,
                    date: new Date().toLocaleString(),
                  },
                ]
              : request.comments || [],
          }
        : request,
    );

    saveRequests(updated);
  };

  const submitRequest = (event) => {
    event.preventDefault();

    if (!form.recordReference.trim() || !form.reason.trim()) {
      setNotice("Enter the record reference and reason.");
      return;
    }

    const newRequest = {
      ...form,
      id: `FR-${Date.now().toString().slice(-6)}`,
      recordReference: form.recordReference.trim(),
      reason: form.reason.trim(),
      requestedBy: `${form.department} Department`,
      submittedAt: new Date().toISOString().slice(0, 10),
      status: "Pending Department Head Review",
      comments: [],
    };

    saveRequests([newRequest, ...requests]);
    setSelectedId(newRequest.id);
    setShowForm(false);
    setForm({
      recordType: "Expense",
      recordReference: "",
      department: "Property & Accommodation",
      action: "Correction",
      reason: "",
    });
    setNotice("Request submitted for Department Head review.");
  };

  const reviewRequest = (decision) => {
    if (!selectedRequest) return;

    const comment = window.prompt(
      "Enter a review comment. This will be saved with the request:",
    );

    if (comment === null || !comment.trim()) {
      setNotice("A review comment is required.");
      return;
    }

    const status = selectedRequest.status;

    if (decision === "Reject") {
      updateRequest(
        selectedRequest.id,
        { status: "Rejected" },
        `Rejected: ${comment.trim()}`,
      );
      setNotice("Request rejected. The original record remains unchanged.");
      return;
    }

    if (
      reviewer === "Department Head" &&
      status === "Pending Department Head Review"
    ) {
      updateRequest(
        selectedRequest.id,
        { status: "Pending Director Review" },
        `Department Head forwarded: ${comment.trim()}`,
      );
      setNotice("Forwarded to Company Director.");
      return;
    }

    if (
      reviewer === "Company Director" &&
      status === "Pending Director Review"
    ) {
      updateRequest(
        selectedRequest.id,
        { status: "Pending CEO Approval" },
        `Director forwarded: ${comment.trim()}`,
      );
      setNotice("Forwarded to CEO for final approval.");
      return;
    }

    if (reviewer === "CEO" && status === "Pending CEO Approval") {
      updateRequest(
        selectedRequest.id,
        { status: "Approved - Awaiting Finance Action" },
        `CEO approved: ${comment.trim()}`,
      );
      setNotice("Approved by CEO. Finance can now action the request.");
      return;
    }

    if (
      reviewer === "Finance & Accounts" &&
      status === "Approved - Awaiting Finance Action"
    ) {
      updateRequest(
        selectedRequest.id,
        { status: "Completed" },
        `Finance action completed: ${comment.trim()}`,
      );
      setNotice("Request marked as completed.");
      return;
    }

    setNotice("This request is not awaiting action from the selected role.");
  };

  const pendingCount = requests.filter((request) =>
    request.status.includes("Pending"),
  ).length;

  const completedCount = requests.filter(
    (request) => request.status === "Completed",
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "Rejected",
  ).length;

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
          className="record-request-primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? "Close Form" : "+ New Request"}
        </button>
      </div>

      <div className="record-request-demo-notice">
        DEMONSTRATION MODE — Requests are stored in this browser only. No
        financial record is actually changed or deleted by this module.
      </div>

      {notice && (
        <div className="record-request-notice" role="status">
          {notice}
          <button onClick={() => setNotice("")}>Dismiss</button>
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
                <option>Property & Accommodation</option>
                <option>Curator Relations</option>
                <option>Finance & Accounts</option>
                <option>Customer Service</option>
                <option>Marketing</option>
                <option>Technology & IT</option>
                <option>Human Resources</option>
                <option>Legal & Compliance</option>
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
                rows="4"
                required
              />
            </label>
          </div>

          <button className="record-request-primary" type="submit">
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
          {reviewers.map((role) => (
            <option key={role}>{role}</option>
          ))}
        </select>
        <small>
          This selector simulates the approval stages. It does not authenticate
          or enforce employee permissions.
        </small>
      </div>

      <div className="record-request-toolbar">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search reference, department or reason..."
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option>All</option>
          {REVIEW_STAGES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </div>

      <div className="record-request-layout">
        <div className="record-request-list">
          <h3>Request Register</h3>

          {filteredRequests.length === 0 ? (
            <p className="record-request-empty">No matching requests found.</p>
          ) : (
            filteredRequests.map((request) => (
              <button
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
                  <dd>{selectedRequest.submittedAt}</dd>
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
                      <small>{comment.date}</small>
                    </article>
                  ))
                ) : (
                  <p>No review actions have been recorded yet.</p>
                )}
              </div>

              <div className="record-request-actions">
                <button
                  className="record-request-approve"
                  onClick={() => reviewRequest("Forward")}
                  disabled={
                    (reviewer === "Department Head" &&
                      selectedRequest.status !==
                        "Pending Department Head Review") ||
                    (reviewer === "Company Director" &&
                      selectedRequest.status !== "Pending Director Review") ||
                    (reviewer === "CEO" &&
                      selectedRequest.status !== "Pending CEO Approval") ||
                    (reviewer === "Finance & Accounts" &&
                      selectedRequest.status !==
                        "Approved - Awaiting Finance Action") ||
                    ![
                      "Department Head",
                      "Company Director",
                      "CEO",
                      "Finance & Accounts",
                    ].includes(reviewer)
                  }
                >
                  {reviewer === "CEO"
                    ? "Approve Request"
                    : reviewer === "Finance & Accounts"
                      ? "Mark Finance Action Complete"
                      : "Review & Forward"}
                </button>

                <button
                  className="record-request-reject"
                  onClick={() => reviewRequest("Reject")}
                  disabled={
                    !selectedRequest.status.includes("Pending") ||
                    !["Department Head", "Company Director", "CEO"].includes(
                      reviewer,
                    )
                  }
                >
                  Reject Request
                </button>
              </div>

              <p className="record-request-protection-note">
                Approval does not erase the original record. Corrections,
                reversals and archival actions must preserve the original
                information and an auditable history.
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
