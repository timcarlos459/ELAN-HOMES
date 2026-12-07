import { useEffect, useMemo, useState } from "react";
import "./LegalRequests.css";

const STORAGE_KEY = "elanLegalRequests";
const UPDATE_EVENT = "elanLegalRequestsUpdated";

const departments = [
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

const requestTypes = [
  "Contract Review",
  "Agreement Approval",
  "Policy Review",
  "Legal Advice Request",
  "Regulatory Guidance",
  "Compliance Review",
  "Dispute Assistance",
  "Data Protection Review",
  "Document Review",
  "Other",
];

const priorities = ["Low", "Normal", "High", "Urgent"];

const statuses = [
  "Submitted",
  "Under Review",
  "Awaiting Information",
  "In Progress",
  "Pending Approval",
  "Approved",
  "Rejected",
  "Completed",
  "Closed",
];

const approvalDecisions = [
  "Pending",
  "Approved",
  "Rejected",
  "More Information Required",
];

const emptyForm = {
  title: "",
  requestType: "Contract Review",
  department: "Property & Accommodation",
  requestedBy: "",
  requesterEmail: "",
  reference: "",
  priority: "Normal",
  submissionDate: new Date().toISOString().slice(0, 10),
  dueDate: "",
  description: "",
  supportingDocuments: "",
  assignedOfficer: "",
  status: "Submitted",
  approvalDecision: "Pending",
  approvalNotes: "",
  outcome: "",
  notes: "",
};

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `LREQ-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function isLegacySample(request) {
  return (
    (request.id === "LREQ-001" &&
      request.title === "Review of property management agreement") ||
    (request.id === "LREQ-002" &&
      request.title === "Review of customer privacy procedure")
  );
}

function normaliseRequest(request) {
  if (!request || typeof request !== "object" || Array.isArray(request)) {
    return null;
  }

  const id = String(request.id || "").trim();
  const title = String(request.title || "").trim();

  if (!id || !title) return null;

  const history = Array.isArray(request.history)
    ? request.history
        .filter(
          (entry) =>
            entry &&
            typeof entry === "object" &&
            typeof entry.action === "string",
        )
        .map((entry) => ({
          action: entry.action,
          date: entry.date || "",
        }))
    : [];

  return {
    ...emptyForm,
    ...request,
    id,
    title,
    requestType: requestTypes.includes(request.requestType)
      ? request.requestType
      : "Other",
    department: departments.includes(request.department)
      ? request.department
      : "Legal & Compliance",
    requestedBy: String(request.requestedBy || ""),
    requesterEmail: String(request.requesterEmail || ""),
    reference: String(request.reference || ""),
    priority: priorities.includes(request.priority)
      ? request.priority
      : "Normal",
    submissionDate: String(request.submissionDate || ""),
    dueDate: String(request.dueDate || ""),
    description: String(request.description || ""),
    supportingDocuments: String(request.supportingDocuments || ""),
    assignedOfficer: String(request.assignedOfficer || ""),
    status: statuses.includes(request.status) ? request.status : "Submitted",
    approvalDecision: approvalDecisions.includes(request.approvalDecision)
      ? request.approvalDecision
      : "Pending",
    approvalNotes: String(request.approvalNotes || ""),
    outcome: String(request.outcome || ""),
    notes: String(request.notes || ""),
    history,
    createdAt: request.createdAt || "",
    updatedAt: request.updatedAt || "",
  };
}

function readRequestStore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      return { requests: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { requests: [], error: true };
    }

    const requests = parsed
      .map(normaliseRequest)
      .filter(Boolean)
      .filter((request) => !isLegacySample(request));

    return { requests, error: false };
  } catch {
    return { requests: [], error: true };
  }
}

function formatDate(date) {
  if (!date) return "Not set";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "Not set";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date) {
  if (!date) return "Date not recorded";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date not recorded";

  return parsed.toLocaleString("en-GB");
}

function statusClass(status) {
  return String(status || "submitted")
    .toLowerCase()
    .replace(/\s+/g, "-");
}

export default function LegalRequests() {
  const [initialData] = useState(() => readRequestStore());

  const [requests, setRequests] = useState(initialData.requests);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (storageError) return;

    function handleStorageChange(event) {
      if (event.key && event.key !== STORAGE_KEY) return;

      const result = readRequestStore();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setRequests(result.requests);
      setStorageError(false);

      setSelectedRequest((previous) => {
        if (!previous) return null;

        return (
          result.requests.find((request) => request.id === previous.id) || null
        );
      });
    }

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(UPDATE_EVENT, handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener(UPDATE_EVENT, handleStorageChange);
    };
  }, [storageError]);

  useEffect(() => {
    if (storageError) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
      window.dispatchEvent(new Event(UPDATE_EVENT));
    } catch {
      Promise.resolve().then(() => setStorageError(true));
    }
  }, [requests, storageError]);

  useEffect(() => {
    if (!showForm && !selectedRequest) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      if (showForm) {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
      } else {
        setSelectedRequest(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRequest]);

  const stats = useMemo(
    () => ({
      total: requests.length,
      submitted: requests.filter((request) => request.status === "Submitted")
        .length,
      inProgress: requests.filter((request) =>
        ["Under Review", "In Progress", "Awaiting Information"].includes(
          request.status,
        ),
      ).length,
      pendingApproval: requests.filter(
        (request) => request.status === "Pending Approval",
      ).length,
      urgent: requests.filter(
        (request) =>
          ["High", "Urgent"].includes(request.priority) &&
          !["Completed", "Closed", "Rejected"].includes(request.status),
      ).length,
      completed: requests.filter((request) =>
        ["Completed", "Closed", "Approved"].includes(request.status),
      ).length,
    }),
    [requests],
  );

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesSearch = [
        request.id,
        request.title,
        request.requestedBy,
        request.requesterEmail,
        request.reference,
        request.department,
        request.assignedOfficer,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      return (
        matchesSearch &&
        (filterDepartment === "All" ||
          request.department === filterDepartment) &&
        (filterType === "All" || request.requestType === filterType) &&
        (filterStatus === "All" || request.status === filterStatus) &&
        (filterPriority === "All" || request.priority === filterPriority)
      );
    });
  }, [
    requests,
    search,
    filterDepartment,
    filterType,
    filterStatus,
    filterPriority,
  ]);

  function saveRecords(nextRequests, message) {
    if (storageError) {
      setFeedback({
        type: "error",
        message:
          "The request register could not be read safely. No changes have been saved.",
      });
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRequests));

      setRequests(nextRequests);
      setFeedback({ type: "success", message });

      window.dispatchEvent(new Event(UPDATE_EVENT));
      return true;
    } catch {
      setFeedback({
        type: "error",
        message:
          "Unable to save the legal request. Check browser storage and try again.",
      });
      return false;
    }
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      submissionDate: new Date().toISOString().slice(0, 10),
    });
    setSelectedRequest(null);
    setFeedback(null);
    setShowForm(true);
  }

  function openEditForm(request) {
    setEditingId(request.id);
    setForm({ ...emptyForm, ...request });
    setSelectedRequest(null);
    setFeedback(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function saveRequest(event) {
    event.preventDefault();

    const title = form.title.trim();
    const requestedBy = form.requestedBy.trim();
    const description = form.description.trim();

    if (!title || !requestedBy || !description) {
      setFeedback({
        type: "error",
        message: "Complete the title, requester and request description.",
      });
      return;
    }

    if (
      !departments.includes(form.department) ||
      !requestTypes.includes(form.requestType) ||
      !priorities.includes(form.priority) ||
      !statuses.includes(form.status) ||
      !approvalDecisions.includes(form.approvalDecision)
    ) {
      setFeedback({
        type: "error",
        message: "One or more selected request details are invalid.",
      });
      return;
    }

    if (
      form.dueDate &&
      form.submissionDate &&
      form.dueDate < form.submissionDate
    ) {
      setFeedback({
        type: "error",
        message: "The due date cannot be earlier than the submission date.",
      });
      return;
    }

    const requesterEmail = form.requesterEmail.trim();

    if (requesterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requesterEmail)) {
      setFeedback({
        type: "error",
        message: "Enter a valid requester email address.",
      });
      return;
    }

    if (
      form.reference.trim() &&
      requests.some(
        (request) =>
          request.reference.trim().toLowerCase() ===
            form.reference.trim().toLowerCase() && request.id !== editingId,
      )
    ) {
      setFeedback({
        type: "error",
        message: "A request with this department reference already exists.",
      });
      return;
    }

    const now = new Date().toISOString();

    let nextRequests;

    if (editingId) {
      const existingRequest = requests.find(
        (request) => request.id === editingId,
      );

      if (!existingRequest) {
        setFeedback({
          type: "error",
          message: "This request could not be found. Refresh and try again.",
        });
        return;
      }

      const updatedRequest = {
        ...existingRequest,
        ...form,
        title,
        requestedBy,
        requesterEmail,
        description,
        reference: form.reference.trim(),
        updatedAt: now,
        history: [
          ...existingRequest.history,
          {
            action: "Request details updated",
            date: now,
          },
        ],
      };

      nextRequests = requests.map((request) =>
        request.id === editingId ? updatedRequest : request,
      );
    } else {
      const newRequest = {
        ...form,
        id: createId(),
        title,
        requestedBy,
        requesterEmail,
        description,
        reference: form.reference.trim(),
        createdAt: now,
        updatedAt: now,
        history: [
          {
            action: "Legal request submitted",
            date: now,
          },
        ],
      };

      nextRequests = [newRequest, ...requests];
    }

    const success = saveRecords(
      nextRequests,
      editingId
        ? "Legal request updated successfully."
        : "Legal request submitted successfully.",
    );

    if (success) closeForm();
  }

  function updateRequest(request, updates, action) {
    const existingRequest = requests.find((item) => item.id === request.id);

    if (!existingRequest) {
      setFeedback({
        type: "error",
        message: "This request could not be found.",
      });
      return false;
    }

    const now = new Date().toISOString();

    const updatedRequest = {
      ...existingRequest,
      ...updates,
      updatedAt: now,
      history: [
        ...existingRequest.history,
        {
          action,
          date: now,
        },
      ],
    };

    const nextRequests = requests.map((item) =>
      item.id === request.id ? updatedRequest : item,
    );

    const success = saveRecords(nextRequests, "Request updated successfully.");

    if (success) {
      setSelectedRequest(updatedRequest);
    }

    return success;
  }

  function updateStatus(request, status) {
    if (!statuses.includes(status)) return;

    updateRequest(request, { status }, `Request status changed to ${status}`);
  }

  function updateApproval(request, approvalDecision, approvalNotes) {
    if (!approvalDecisions.includes(approvalDecision)) return;

    const notes = approvalNotes.trim();

    if (
      ["Approved", "Rejected", "More Information Required"].includes(
        approvalDecision,
      ) &&
      !notes
    ) {
      setFeedback({
        type: "error",
        message: "Enter a note explaining this approval decision.",
      });
      return;
    }

    let nextStatus = request.status;

    if (approvalDecision === "Approved") {
      nextStatus = "Approved";
    } else if (approvalDecision === "Rejected") {
      nextStatus = "Rejected";
    } else if (approvalDecision === "More Information Required") {
      nextStatus = "Awaiting Information";
    } else if (
      approvalDecision === "Pending" &&
      ["Approved", "Rejected"].includes(request.status)
    ) {
      nextStatus = "Pending Approval";
    }

    updateRequest(
      request,
      {
        approvalDecision,
        approvalNotes: notes,
        status: nextStatus,
      },
      `Approval decision updated: ${approvalDecision}`,
    );
  }

  function deleteRequest(request) {
    const confirmed = window.confirm(
      `Remove legal request ${request.id} - ${request.title}?`,
    );

    if (!confirmed) return;

    const nextRequests = requests.filter((item) => item.id !== request.id);

    const success = saveRecords(
      nextRequests,
      "Legal request removed from the register.",
    );

    if (success) setSelectedRequest(null);
  }

  return (
    <div className="lr-page">
      <div className="lr-heading">
        <div>
          <span className="lr-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Legal Requests & Approvals</h1>
          <p>
            Receive, review, coordinate and track legal requests from all
            company departments.
          </p>
        </div>

        <button
          className="lr-primary-btn"
          onClick={openNewForm}
          disabled={storageError}
        >
          + Submit Legal Request
        </button>
      </div>

      {storageError && (
        <div className="lr-message error" role="alert">
          The legal request register could not be read or saved safely. Existing
          records have been protected from automatic replacement. Check browser
          storage before making changes.
        </div>
      )}

      {feedback && (
        <div
          className={`lr-message ${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="lr-notice">
        <strong>Request and approval controls</strong>
        <p>
          This is an internal request-tracking workspace. Recording an approval
          here does not replace any required company sign-off, authorised
          signature, legal opinion or external filing. Actual approval authority
          must be enforced through backend permissions.
        </p>
      </div>

      <div className="lr-stats">
        <div className="lr-stat-card">
          <span>Total Requests</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="lr-stat-card">
          <span>New Submissions</span>
          <strong>{stats.submitted}</strong>
        </div>

        <div className="lr-stat-card">
          <span>Under Review / In Progress</span>
          <strong>{stats.inProgress}</strong>
        </div>

        <div className="lr-stat-card">
          <span>Pending Approval</span>
          <strong>{stats.pendingApproval}</strong>
        </div>

        <div className="lr-stat-card">
          <span>High / Urgent</span>
          <strong>{stats.urgent}</strong>
        </div>

        <div className="lr-stat-card">
          <span>Completed</span>
          <strong>{stats.completed}</strong>
        </div>
      </div>

      <div className="lr-workflow">
        <h2>Request Workflow</h2>

        <div className="lr-workflow-steps">
          <div>
            <span>01</span>
            <strong>Submission</strong>
            <p>Department submits a legal request.</p>
          </div>

          <div>
            <span>02</span>
            <strong>Review</strong>
            <p>Legal team assesses the request.</p>
          </div>

          <div>
            <span>03</span>
            <strong>Approval</strong>
            <p>Required authorised decision is recorded.</p>
          </div>

          <div>
            <span>04</span>
            <strong>Completion</strong>
            <p>Outcome and follow-up are documented.</p>
          </div>
        </div>
      </div>

      <div className="lr-toolbar">
        <input
          type="search"
          aria-label="Search legal requests"
          placeholder="Search requests, references, requesters..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter by department"
          value={filterDepartment}
          onChange={(event) => setFilterDepartment(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by request type"
          value={filterType}
          onChange={(event) => setFilterType(event.target.value)}
        >
          <option value="All">All Request Types</option>
          {requestTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={filterPriority}
          onChange={(event) => setFilterPriority(event.target.value)}
        >
          <option value="All">All Priorities</option>
          {priorities.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      </div>

      <div className="lr-table-card">
        <div className="lr-table-heading">
          <div>
            <h2>Legal Request Register</h2>
            <p>{filteredRequests.length} requests found</p>
          </div>
        </div>

        <div className="lr-table-wrap">
          <table className="lr-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Request Title</th>
                <th>Department</th>
                <th>Request Type</th>
                <th>Requester</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRequests.map((request) => (
                <tr key={request.id}>
                  <td className="lr-reference">{request.id}</td>
                  <td>
                    <strong>{request.title}</strong>
                  </td>
                  <td>{request.department}</td>
                  <td>{request.requestType}</td>
                  <td>{request.requestedBy}</td>
                  <td>
                    <span
                      className={`lr-priority lr-priority-${request.priority.toLowerCase()}`}
                    >
                      {request.priority}
                    </span>
                  </td>
                  <td>{formatDate(request.dueDate)}</td>
                  <td>
                    <span
                      className={`lr-status lr-status-${statusClass(request.status)}`}
                    >
                      {request.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="lr-view-btn"
                      onClick={() => {
                        setSelectedRequest(request);
                        setFeedback(null);
                      }}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan="9" className="lr-empty">
                    {requests.length === 0
                      ? "No legal requests have been submitted yet."
                      : "No legal requests match your search or filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="lr-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="lr-modal lr-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lr-form-title"
          >
            <div className="lr-modal-header">
              <div>
                <span className="lr-eyebrow">LEGAL REQUEST REGISTER</span>
                <h2 id="lr-form-title">
                  {editingId ? "Edit Legal Request" : "Submit Legal Request"}
                </h2>
              </div>

              <button
                type="button"
                className="lr-close"
                onClick={closeForm}
                aria-label="Close legal request form"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveRequest}>
              <div className="lr-form-grid">
                <label className="lr-full">
                  Request Title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="Enter request title"
                    maxLength={160}
                    required
                  />
                </label>

                <label>
                  Request Type
                  <select
                    name="requestType"
                    value={form.requestType}
                    onChange={updateField}
                  >
                    {requestTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Requesting Department
                  <select
                    name="department"
                    value={form.department}
                    onChange={updateField}
                  >
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Requested By *
                  <input
                    name="requestedBy"
                    value={form.requestedBy}
                    onChange={updateField}
                    placeholder="Enter requester name or role"
                    maxLength={120}
                    required
                  />
                </label>

                <label>
                  Requester Email
                  <input
                    type="email"
                    name="requesterEmail"
                    value={form.requesterEmail}
                    onChange={updateField}
                    placeholder="Enter company email"
                    maxLength={160}
                  />
                </label>

                <label>
                  Department Reference
                  <input
                    name="reference"
                    value={form.reference}
                    onChange={updateField}
                    placeholder="Optional reference"
                    maxLength={100}
                  />
                </label>

                <label>
                  Priority
                  <select
                    name="priority"
                    value={form.priority}
                    onChange={updateField}
                  >
                    {priorities.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Submission Date
                  <input
                    type="date"
                    name="submissionDate"
                    value={form.submissionDate}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Required By / Due Date
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={updateField}
                  />
                </label>

                <label className="lr-full">
                  Request Description *
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    rows="4"
                    maxLength={4000}
                    placeholder="Explain the legal assistance or review required"
                    required
                  />
                </label>

                <label className="lr-full">
                  Supporting Document References
                  <textarea
                    name="supportingDocuments"
                    value={form.supportingDocuments}
                    onChange={updateField}
                    rows="2"
                    maxLength={2000}
                    placeholder="Enter document references only. Secure file uploads will require backend storage."
                  />
                </label>

                <label>
                  Assigned Legal Officer
                  <input
                    name="assignedOfficer"
                    value={form.assignedOfficer}
                    onChange={updateField}
                    maxLength={120}
                    placeholder="Officer or team"
                  />
                </label>

                <label>
                  Request Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={updateField}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Approval Decision
                  <select
                    name="approvalDecision"
                    value={form.approvalDecision}
                    onChange={updateField}
                  >
                    {approvalDecisions.map((decision) => (
                      <option key={decision} value={decision}>
                        {decision}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="lr-full">
                  Approval Notes
                  <textarea
                    name="approvalNotes"
                    value={form.approvalNotes}
                    onChange={updateField}
                    rows="2"
                    maxLength={2000}
                    placeholder="Record the decision or reason for further information"
                  />
                </label>

                <label className="lr-full">
                  Outcome / Legal Response
                  <textarea
                    name="outcome"
                    value={form.outcome}
                    onChange={updateField}
                    rows="3"
                    maxLength={4000}
                    placeholder="Record the outcome when the request has been handled"
                  />
                </label>

                <label className="lr-full">
                  Internal Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateField}
                    rows="2"
                    maxLength={2000}
                    placeholder="Additional internal notes"
                  />
                </label>
              </div>

              <div className="lr-form-actions">
                <button
                  type="button"
                  className="lr-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="lr-primary-btn"
                  disabled={storageError}
                >
                  {editingId ? "Save Changes" : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRequest && (
        <div
          className="lr-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRequest(null);
            }
          }}
        >
          <div
            className="lr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lr-detail-title"
          >
            <div className="lr-modal-header">
              <div>
                <span className="lr-eyebrow">{selectedRequest.id}</span>
                <h2 id="lr-detail-title">{selectedRequest.title}</h2>
              </div>

              <button
                type="button"
                className="lr-close"
                onClick={() => setSelectedRequest(null)}
                aria-label="Close request details"
              >
                ×
              </button>
            </div>

            <div className="lr-detail-grid">
              <div>
                <span>Request Type</span>
                <strong>{selectedRequest.requestType}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedRequest.department}</strong>
              </div>

              <div>
                <span>Requested By</span>
                <strong>{selectedRequest.requestedBy}</strong>
              </div>

              <div>
                <span>Requester Email</span>
                <strong>
                  {selectedRequest.requesterEmail || "Not recorded"}
                </strong>
              </div>

              <div>
                <span>Priority</span>
                <strong>{selectedRequest.priority}</strong>
              </div>

              <div>
                <span>Assigned Officer</span>
                <strong>
                  {selectedRequest.assignedOfficer || "Not assigned"}
                </strong>
              </div>

              <div>
                <span>Submission Date</span>
                <strong>{formatDate(selectedRequest.submissionDate)}</strong>
              </div>

              <div>
                <span>Due Date</span>
                <strong>{formatDate(selectedRequest.dueDate)}</strong>
              </div>

              <div className="lr-detail-full">
                <span>Description</span>
                <p>{selectedRequest.description}</p>
              </div>

              <div className="lr-detail-full">
                <span>Supporting Document References</span>
                <p>{selectedRequest.supportingDocuments || "None recorded"}</p>
              </div>

              <div className="lr-detail-full">
                <span>Approval Notes</span>
                <p>
                  {selectedRequest.approvalNotes ||
                    "No approval notes recorded"}
                </p>
              </div>

              <div className="lr-detail-full">
                <span>Outcome</span>
                <p>{selectedRequest.outcome || "No outcome recorded"}</p>
              </div>

              <div className="lr-detail-full">
                <span>Internal Notes</span>
                <p>{selectedRequest.notes || "No additional notes"}</p>
              </div>
            </div>

            <div className="lr-update-panel">
              <h3>Request Status</h3>

              <label>
                Update Status
                <select
                  value={selectedRequest.status}
                  disabled={storageError}
                  onChange={(event) =>
                    updateStatus(selectedRequest, event.target.value)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <h3>Approval Decision</h3>

              <label>
                Decision
                <select
                  value={selectedRequest.approvalDecision}
                  disabled={storageError}
                  onChange={(event) =>
                    setSelectedRequest((previous) => ({
                      ...previous,
                      approvalDecision: event.target.value,
                    }))
                  }
                >
                  {approvalDecisions.map((decision) => (
                    <option key={decision} value={decision}>
                      {decision}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Decision Notes
                <textarea
                  rows="3"
                  maxLength={2000}
                  disabled={storageError}
                  value={selectedRequest.approvalNotes || ""}
                  onChange={(event) =>
                    setSelectedRequest((previous) => ({
                      ...previous,
                      approvalNotes: event.target.value,
                    }))
                  }
                  placeholder="Enter the reason or decision notes"
                />
              </label>

              <button
                type="button"
                className="lr-primary-btn"
                disabled={storageError}
                onClick={() =>
                  updateApproval(
                    selectedRequest,
                    selectedRequest.approvalDecision,
                    selectedRequest.approvalNotes || "",
                  )
                }
              >
                Save Approval Decision
              </button>
            </div>

            <div className="lr-history">
              <h3>Request Activity History</h3>

              {selectedRequest.history?.length ? (
                [...selectedRequest.history].reverse().map((entry, index) => (
                  <div
                    className="lr-history-item"
                    key={`${entry.date}-${index}`}
                  >
                    <strong>{entry.action}</strong>
                    <span>{formatDateTime(entry.date)}</span>
                  </div>
                ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="lr-detail-actions">
              <button
                type="button"
                className="lr-danger-btn"
                onClick={() => deleteRequest(selectedRequest)}
                disabled={storageError}
              >
                Remove Request
              </button>

              <button
                type="button"
                className="lr-secondary-btn"
                onClick={() => openEditForm(selectedRequest)}
                disabled={storageError}
              >
                Edit Request
              </button>

              <button
                type="button"
                className="lr-primary-btn"
                onClick={() => setSelectedRequest(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
