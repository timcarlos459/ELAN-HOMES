import { useEffect, useMemo, useState } from "react";
import "./LegalRequests.css";

const STORAGE_KEY = "elanLegalRequests";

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

const sampleRequests = [
  {
    id: "LREQ-001",
    ...emptyForm,
    title: "Review of property management agreement",
    requestType: "Contract Review",
    department: "Property & Accommodation",
    requestedBy: "Department Officer",
    requesterEmail: "",
    reference: "PA-CON-001",
    priority: "High",
    submissionDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    description:
      "Request for legal review of a proposed property management agreement before it is considered for approval.",
    supportingDocuments:
      "Agreement draft to be attached when secure document storage is available.",
    assignedOfficer: "Legal & Compliance",
    status: "Under Review",
    approvalDecision: "Pending",
    approvalNotes: "",
    outcome: "",
    notes: "Sample record. No actual contract has been reviewed.",
    history: [
      {
        action: "Legal request submitted",
        date: new Date().toISOString(),
      },
      {
        action: "Request moved to Under Review",
        date: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "LREQ-002",
    ...emptyForm,
    title: "Review of customer privacy procedure",
    requestType: "Data Protection Review",
    department: "Customers & Reservations",
    requestedBy: "Department Officer",
    reference: "CR-PRIV-001",
    priority: "Normal",
    description:
      "Request for review of proposed procedures for handling customer information and reservation records.",
    assignedOfficer: "Legal & Compliance",
    status: "Submitted",
    approvalDecision: "Pending",
    notes: "Sample record for development.",
    history: [
      {
        action: "Legal request submitted",
        date: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function readRequests() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleRequests));
      return sampleRequests;
    }

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function createRequestId(requests) {
  const highest = requests.reduce((max, request) => {
    const number = Number(request.id?.replace("LREQ-", "")) || 0;
    return Math.max(max, number);
  }, 0);

  return `LREQ-${String(highest + 1).padStart(3, "0")}`;
}

function formatDate(date) {
  if (!date) return "Not set";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function LegalRequests() {
  const [requests, setRequests] = useState(readRequests);
  const [search, setSearch] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  }, [requests]);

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
    return requests.filter((request) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        request.id,
        request.title,
        request.requestedBy,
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
    setShowForm(true);
  }

  function openEditForm(request) {
    setEditingId(request.id);
    setForm({ ...emptyForm, ...request });
    setSelectedRequest(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function saveRequest(event) {
    event.preventDefault();

    if (
      !form.title.trim() ||
      !form.requestedBy.trim() ||
      !form.description.trim()
    ) {
      alert("Please complete the title, requester and request description.");
      return;
    }

    if (
      form.dueDate &&
      form.submissionDate &&
      form.dueDate < form.submissionDate
    ) {
      alert("The due date cannot be earlier than the submission date.");
      return;
    }

    const now = new Date().toISOString();

    if (editingId) {
      setRequests((previous) =>
        previous.map((request) =>
          request.id === editingId
            ? {
                ...request,
                ...form,
                title: form.title.trim(),
                requestedBy: form.requestedBy.trim(),
                updatedAt: now,
                history: [
                  ...(request.history || []),
                  {
                    action: "Request details updated",
                    date: now,
                  },
                ],
              }
            : request,
        ),
      );
    } else {
      const newRequest = {
        ...form,
        id: createRequestId(requests),
        title: form.title.trim(),
        requestedBy: form.requestedBy.trim(),
        createdAt: now,
        updatedAt: now,
        history: [
          {
            action: "Legal request submitted",
            date: now,
          },
        ],
      };

      setRequests((previous) => [newRequest, ...previous]);
    }

    closeForm();
  }

  function updateRequest(request, updates, action) {
    const now = new Date().toISOString();

    setRequests((previous) =>
      previous.map((item) =>
        item.id === request.id
          ? {
              ...item,
              ...updates,
              updatedAt: now,
              history: [
                ...(item.history || []),
                {
                  action,
                  date: now,
                },
              ],
            }
          : item,
      ),
    );

    setSelectedRequest((previous) =>
      previous?.id === request.id
        ? { ...previous, ...updates, updatedAt: now }
        : previous,
    );
  }

  function updateStatus(request, status) {
    updateRequest(request, { status }, `Request status changed to ${status}`);
  }

  function updateApproval(request, approvalDecision, approvalNotes) {
    if (
      ["Rejected", "Approved"].includes(approvalDecision) &&
      !approvalNotes.trim()
    ) {
      alert("Please enter an approval note or decision reason.");
      return;
    }

    let nextStatus = request.status;

    if (approvalDecision === "Approved") nextStatus = "Approved";
    if (approvalDecision === "Rejected") nextStatus = "Rejected";
    if (approvalDecision === "More Information Required") {
      nextStatus = "Awaiting Information";
    }

    updateRequest(
      request,
      {
        approvalDecision,
        approvalNotes,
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

    setRequests((previous) =>
      previous.filter((item) => item.id !== request.id),
    );

    setSelectedRequest(null);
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

        <button className="lr-primary-btn" onClick={openNewForm}>
          + Submit Legal Request
        </button>
      </div>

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
          placeholder="Search requests, references, requesters..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filterDepartment}
          onChange={(event) => setFilterDepartment(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department}>{department}</option>
          ))}
        </select>

        <select
          value={filterType}
          onChange={(event) => setFilterType(event.target.value)}
        >
          <option value="All">All Request Types</option>
          {requestTypes.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>

        <select
          value={filterPriority}
          onChange={(event) => setFilterPriority(event.target.value)}
        >
          <option value="All">All Priorities</option>
          {priorities.map((priority) => (
            <option key={priority}>{priority}</option>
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
                    <span className="lr-status">{request.status}</span>
                  </td>
                  <td>
                    <button
                      className="lr-view-btn"
                      onClick={() => setSelectedRequest(request)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan="9" className="lr-empty">
                    No legal requests match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="lr-overlay">
          <div className="lr-modal lr-form-modal">
            <div className="lr-modal-header">
              <div>
                <span className="lr-eyebrow">LEGAL REQUEST REGISTER</span>
                <h2>
                  {editingId ? "Edit Legal Request" : "Submit Legal Request"}
                </h2>
              </div>

              <button className="lr-close" onClick={closeForm}>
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
                      <option key={type}>{type}</option>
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
                      <option key={department}>{department}</option>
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
                  />
                </label>

                <label>
                  Department Reference
                  <input
                    name="reference"
                    value={form.reference}
                    onChange={updateField}
                    placeholder="Optional reference"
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
                      <option key={priority}>{priority}</option>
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
                    placeholder="Enter document references only. Secure file uploads will require backend storage."
                  />
                </label>

                <label>
                  Assigned Legal Officer
                  <input
                    name="assignedOfficer"
                    value={form.assignedOfficer}
                    onChange={updateField}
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
                      <option key={status}>{status}</option>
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
                      <option key={decision}>{decision}</option>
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

                <button type="submit" className="lr-primary-btn">
                  {editingId ? "Save Changes" : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRequest && (
        <div className="lr-overlay">
          <div className="lr-modal">
            <div className="lr-modal-header">
              <div>
                <span className="lr-eyebrow">{selectedRequest.id}</span>
                <h2>{selectedRequest.title}</h2>
              </div>

              <button
                className="lr-close"
                onClick={() => setSelectedRequest(null)}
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
                  onChange={(event) =>
                    updateStatus(selectedRequest, event.target.value)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>

              <h3>Approval Decision</h3>

              <label>
                Decision
                <select
                  value={selectedRequest.approvalDecision}
                  onChange={(event) =>
                    setSelectedRequest((previous) => ({
                      ...previous,
                      approvalDecision: event.target.value,
                    }))
                  }
                >
                  {approvalDecisions.map((decision) => (
                    <option key={decision}>{decision}</option>
                  ))}
                </select>
              </label>

              <label>
                Decision Notes
                <textarea
                  rows="3"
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
                className="lr-primary-btn"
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
                  <div className="lr-history-item" key={index}>
                    <strong>{entry.action}</strong>
                    <span>{new Date(entry.date).toLocaleString()}</span>
                  </div>
                ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="lr-detail-actions">
              <button
                className="lr-danger-btn"
                onClick={() => deleteRequest(selectedRequest)}
              >
                Remove Request
              </button>

              <button
                className="lr-secondary-btn"
                onClick={() => openEditForm(selectedRequest)}
              >
                Edit Request
              </button>

              <button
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
