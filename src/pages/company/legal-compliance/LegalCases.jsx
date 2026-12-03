import { useEffect, useState } from "react";
import "./LegalCases.css";

const STORAGE_KEY = "elanLegalCases";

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

const initialCases = [
  {
    id: "CASE-001",
    title: "Sample Property Contract Dispute",
    caseType: "Contract Dispute",
    department: "Property & Accommodation",
    reference: "REF-001",
    parties: "Sample internal record",
    assignedOfficer: "Legal Department",
    externalCounsel: "",
    openedDate: "",
    nextHearingDate: "",
    deadline: "",
    priority: "Medium",
    status: "Under Review",
    confidentiality: "Highly Confidential",
    description: "Sample case record for demonstration.",
    outcome: "",
    notes: "Replace this sample with a verified case record.",
    history: [],
  },
];

const emptyForm = {
  title: "",
  caseType: "Contract Dispute",
  department: "Legal & Compliance",
  reference: "",
  parties: "",
  assignedOfficer: "",
  externalCounsel: "",
  openedDate: "",
  nextHearingDate: "",
  deadline: "",
  priority: "Medium",
  status: "Open",
  confidentiality: "Highly Confidential",
  description: "",
  outcome: "",
  notes: "",
};

function readCases() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialCases;
  } catch {
    return initialCases;
  }
}

function LegalCases() {
  const [cases, setCases] = useState(readCases);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  }, [cases]);

  const filteredCases = cases.filter((legalCase) => {
    const searchMatch = [
      legalCase.id,
      legalCase.title,
      legalCase.reference,
      legalCase.department,
      legalCase.parties,
      legalCase.assignedOfficer,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const statusMatch =
      statusFilter === "All" || legalCase.status === statusFilter;

    const priorityMatch =
      priorityFilter === "All" || legalCase.priority === priorityFilter;

    return searchMatch && statusMatch && priorityMatch;
  });

  const openCount = cases.filter((item) =>
    ["Open", "Under Review", "Awaiting Response"].includes(item.status),
  ).length;

  const urgentCount = cases.filter(
    (item) =>
      ["High", "Urgent"].includes(item.priority) &&
      !["Resolved", "Closed"].includes(item.status),
  ).length;

  const resolvedCount = cases.filter(
    (item) => item.status === "Resolved" || item.status === "Closed",
  ).length;

  const overdueCount = cases.filter((item) => {
    return (
      item.deadline &&
      item.deadline < new Date().toISOString().slice(0, 10) &&
      !["Resolved", "Closed"].includes(item.status)
    );
  }).length;

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(legalCase) {
    setEditingId(legalCase.id);
    setForm({ ...emptyForm, ...legalCase });
    setShowForm(true);
    setSelectedCase(null);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!form.title.trim() || !form.assignedOfficer.trim()) {
      alert("Please enter a case title and assigned legal officer.");
      return;
    }

    const now = new Date().toISOString();

    if (editingId) {
      setCases((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...form,
                history: [
                  ...(item.history || []),
                  {
                    action: "Case record updated",
                    date: now,
                  },
                ],
                updatedAt: now,
              }
            : item,
        ),
      );
    } else {
      const newCase = {
        ...form,
        id: `CASE-${Date.now()}`,
        history: [
          {
            action: "Case record created",
            date: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      setCases((previous) => [newCase, ...previous]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function updateStatus(caseId, newStatus) {
    const now = new Date().toISOString();

    setCases((previous) =>
      previous.map((item) =>
        item.id === caseId
          ? {
              ...item,
              status: newStatus,
              history: [
                ...(item.history || []),
                {
                  action: `Status changed to ${newStatus}`,
                  date: now,
                },
              ],
              updatedAt: now,
            }
          : item,
      ),
    );

    setSelectedCase((previous) =>
      previous?.id === caseId ? { ...previous, status: newStatus } : previous,
    );
  }

  function deleteCase(caseId) {
    if (
      !window.confirm(
        "Remove this case register entry? This action cannot be undone.",
      )
    ) {
      return;
    }

    setCases((previous) => previous.filter((item) => item.id !== caseId));
    setSelectedCase(null);
  }

  function statusClass(status) {
    return status.toLowerCase().replace(/\s+/g, "-");
  }

  return (
    <div className="llc-workspace">
      <div className="llc-header">
        <div>
          <h2>Legal Cases & Disputes</h2>
          <p>
            Register and monitor legal disputes, claims, case deadlines and
            related company matters.
          </p>
        </div>

        <button className="llc-primary-btn" onClick={openCreateForm}>
          + Register Case
        </button>
      </div>

      <div className="llc-notice">
        This workspace is an internal case-management register, not a legal case
        filing service. Case details and privileged communications should only
        be accessible to authorised personnel. Obtain advice from a qualified
        legal professional where required.
      </div>

      <div className="llc-stats">
        <div className="llc-stat-card">
          <span>Total Cases</span>
          <strong>{cases.length}</strong>
        </div>

        <div className="llc-stat-card">
          <span>Active Cases</span>
          <strong>{openCount}</strong>
        </div>

        <div className="llc-stat-card">
          <span>High / Urgent Priority</span>
          <strong>{urgentCount}</strong>
        </div>

        <div className="llc-stat-card">
          <span>Overdue Deadlines</span>
          <strong>{overdueCount}</strong>
        </div>
      </div>

      <div className="llc-secondary-stats">
        <div>
          <span>Resolved / Closed</span>
          <strong>{resolvedCount}</strong>
        </div>
        <div>
          <span>Awaiting Attention</span>
          <strong>
            {cases.filter((item) => item.status === "Awaiting Response").length}
          </strong>
        </div>
      </div>

      <div className="llc-panel">
        <div className="llc-panel-heading">
          <div>
            <h3>Legal Case Register</h3>
            <p>Search and manage registered legal matters.</p>
          </div>
        </div>

        <div className="llc-toolbar">
          <div className="llc-search">
            <input
              type="search"
              placeholder="Search case, reference, party or department..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Under Review">Under Review</option>
            <option value="Awaiting Response">Awaiting Response</option>
            <option value="In Proceedings">In Proceedings</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>

        <div className="llc-table-wrap">
          <table className="llc-table">
            <thead>
              <tr>
                <th>Case Reference</th>
                <th>Case Title</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Next Deadline</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan="7" className="llc-empty">
                    No legal cases found.
                  </td>
                </tr>
              ) : (
                filteredCases.map((legalCase) => (
                  <tr key={legalCase.id}>
                    <td>
                      <strong>{legalCase.id}</strong>
                    </td>
                    <td>{legalCase.title}</td>
                    <td>{legalCase.department}</td>
                    <td>
                      <span
                        className={`llc-priority ${legalCase.priority.toLowerCase()}`}
                      >
                        {legalCase.priority}
                      </span>
                    </td>
                    <td>{legalCase.deadline || "Not set"}</td>
                    <td>
                      <span
                        className={`llc-status ${statusClass(legalCase.status)}`}
                      >
                        {legalCase.status}
                      </span>
                    </td>
                    <td>
                      <div className="llc-actions">
                        <button
                          className="llc-action-btn"
                          onClick={() => setSelectedCase(legalCase)}
                        >
                          View
                        </button>

                        <button
                          className="llc-action-btn"
                          onClick={() => openEditForm(legalCase)}
                        >
                          Edit
                        </button>

                        <button
                          className="llc-action-btn danger"
                          onClick={() => deleteCase(legalCase.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="llc-modal-overlay">
          <div className="llc-modal">
            <div className="llc-modal-header">
              <h3>{editingId ? "Update Legal Case" : "Register Legal Case"}</h3>
              <button
                type="button"
                className="llc-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form className="llc-form" onSubmit={handleSubmit}>
              <div className="llc-form-group">
                <label>Case Title *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter case title"
                  required
                />
              </div>

              <div className="llc-form-group">
                <label>Case Type</label>
                <select
                  name="caseType"
                  value={form.caseType}
                  onChange={handleChange}
                >
                  <option>Contract Dispute</option>
                  <option>Employment Dispute</option>
                  <option>Customer Claim</option>
                  <option>Property Dispute</option>
                  <option>Regulatory Matter</option>
                  <option>Data Protection Matter</option>
                  <option>Debt Recovery</option>
                  <option>Litigation</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="llc-form-group">
                <label>Related Department</label>
                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                >
                  {departments.map((department) => (
                    <option key={department}>{department}</option>
                  ))}
                </select>
              </div>

              <div className="llc-form-group">
                <label>External Reference</label>
                <input
                  name="reference"
                  value={form.reference}
                  onChange={handleChange}
                  placeholder="Court or external reference"
                />
              </div>

              <div className="llc-form-group">
                <label>Parties Involved</label>
                <input
                  name="parties"
                  value={form.parties}
                  onChange={handleChange}
                  placeholder="Enter parties involved"
                />
              </div>

              <div className="llc-form-group">
                <label>Assigned Legal Officer *</label>
                <input
                  name="assignedOfficer"
                  value={form.assignedOfficer}
                  onChange={handleChange}
                  placeholder="Responsible officer"
                  required
                />
              </div>

              <div className="llc-form-group">
                <label>External Counsel</label>
                <input
                  name="externalCounsel"
                  value={form.externalCounsel}
                  onChange={handleChange}
                  placeholder="Law firm or advocate, if applicable"
                />
              </div>

              <div className="llc-form-group">
                <label>Opened Date</label>
                <input
                  type="date"
                  name="openedDate"
                  value={form.openedDate}
                  onChange={handleChange}
                />
              </div>

              <div className="llc-form-group">
                <label>Next Hearing Date</label>
                <input
                  type="date"
                  name="nextHearingDate"
                  value={form.nextHearingDate}
                  onChange={handleChange}
                />
              </div>

              <div className="llc-form-group">
                <label>Next Deadline</label>
                <input
                  type="date"
                  name="deadline"
                  value={form.deadline}
                  onChange={handleChange}
                />
              </div>

              <div className="llc-form-group">
                <label>Priority</label>
                <select
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </div>

              <div className="llc-form-group">
                <label>Case Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option>Open</option>
                  <option>Under Review</option>
                  <option>Awaiting Response</option>
                  <option>In Proceedings</option>
                  <option>Resolved</option>
                  <option>Closed</option>
                </select>
              </div>

              <div className="llc-form-group">
                <label>Confidentiality</label>
                <select
                  name="confidentiality"
                  value={form.confidentiality}
                  onChange={handleChange}
                >
                  <option>Confidential</option>
                  <option>Highly Confidential</option>
                  <option>Restricted / Privileged</option>
                </select>
              </div>

              <div className="llc-form-group full">
                <label>Case Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the matter and relevant background..."
                />
              </div>

              <div className="llc-form-group full">
                <label>Outcome / Resolution</label>
                <textarea
                  name="outcome"
                  value={form.outcome}
                  onChange={handleChange}
                  placeholder="Record the outcome when established..."
                />
              </div>

              <div className="llc-form-group full">
                <label>Internal Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add internal case notes..."
                />
              </div>

              <div className="llc-form-actions">
                <button
                  type="button"
                  className="llc-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="llc-primary-btn">
                  {editingId ? "Save Changes" : "Save Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCase && (
        <div className="llc-modal-overlay">
          <div className="llc-modal">
            <div className="llc-modal-header">
              <h3>Legal Case Details</h3>
              <button
                type="button"
                className="llc-close-btn"
                onClick={() => setSelectedCase(null)}
              >
                ×
              </button>
            </div>

            <div className="llc-details">
              {[
                ["Case ID", selectedCase.id],
                ["Title", selectedCase.title],
                ["Case Type", selectedCase.caseType],
                ["Department", selectedCase.department],
                [
                  "External Reference",
                  selectedCase.reference || "Not provided",
                ],
                ["Parties", selectedCase.parties || "Not provided"],
                ["Assigned Officer", selectedCase.assignedOfficer],
                [
                  "External Counsel",
                  selectedCase.externalCounsel || "Not assigned",
                ],
                ["Opened Date", selectedCase.openedDate || "Not set"],
                ["Next Hearing", selectedCase.nextHearingDate || "Not set"],
                ["Next Deadline", selectedCase.deadline || "Not set"],
                ["Priority", selectedCase.priority],
                ["Status", selectedCase.status],
                ["Confidentiality", selectedCase.confidentiality],
                ["Description", selectedCase.description || "Not provided"],
                ["Outcome", selectedCase.outcome || "Not recorded"],
                ["Internal Notes", selectedCase.notes || "None"],
              ].map(([label, value]) => (
                <div className="llc-detail-item" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className="llc-history">
              <h4>Case Activity History</h4>

              {selectedCase.history?.length ? (
                selectedCase.history
                  .slice()
                  .reverse()
                  .map((entry, index) => (
                    <div className="llc-history-item" key={index}>
                      <strong>{entry.action}</strong>
                      <span>{new Date(entry.date).toLocaleString()}</span>
                    </div>
                  ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="llc-detail-actions">
              <label htmlFor="llc-status-update">Update Case Status</label>

              <select
                id="llc-status-update"
                value={selectedCase.status}
                onChange={(event) =>
                  updateStatus(selectedCase.id, event.target.value)
                }
              >
                <option>Open</option>
                <option>Under Review</option>
                <option>Awaiting Response</option>
                <option>In Proceedings</option>
                <option>Resolved</option>
                <option>Closed</option>
              </select>

              <button
                className="llc-primary-btn"
                onClick={() => openEditForm(selectedCase)}
              >
                Edit Case
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LegalCases;
