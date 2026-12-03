import { useEffect, useState } from "react";
import "./CuratorSupport.css";

const STORAGE_KEY = "elanCuratorSupportRequests";
const CURATORS_KEY = "elanCurators";

const readStorage = (key, fallback = []) => {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : fallback;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const saveRequests = (requests) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  window.dispatchEvent(new Event("elanCuratorSupportUpdated"));
};

const createId = () => `CSR-${Date.now().toString(36).toUpperCase()}`;

function CuratorSupport() {
  const [requests, setRequests] = useState(() => readStorage(STORAGE_KEY));
  const [curators, setCurators] = useState(() => readStorage(CURATORS_KEY));
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [form, setForm] = useState({
    curatorId: "",
    subject: "",
    category: "General Assistance",
    priority: "Normal",
    description: "",
  });
  const [response, setResponse] = useState("");

  useEffect(() => {
    const refresh = () => {
      setRequests(readStorage(STORAGE_KEY));
      setCurators(readStorage(CURATORS_KEY));
    };

    window.addEventListener("storage", refresh);
    window.addEventListener("elanCuratorsUpdated", refresh);
    window.addEventListener("elanCuratorSupportUpdated", refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("elanCuratorsUpdated", refresh);
      window.removeEventListener("elanCuratorSupportUpdated", refresh);
    };
  }, []);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const curator = curators.find((item) => item.curatorId === form.curatorId);

    if (!curator || !form.subject.trim() || !form.description.trim()) {
      window.alert("Select a curator and complete the required fields.");
      return;
    }

    const now = new Date().toISOString();

    const newRequest = {
      id: createId(),
      curatorId: curator.curatorId,
      curatorName:
        curator.curatorName || curator.profile?.fullName || "Name not provided",
      email: curator.email || "",
      subject: form.subject.trim(),
      category: form.category,
      priority: form.priority,
      description: form.description.trim(),
      status: "Open",
      createdAt: now,
      updatedAt: now,
      responses: [],
      history: [
        {
          action: "Support request created",
          date: now,
        },
      ],
    };

    const updated = [newRequest, ...requests];

    setRequests(updated);
    saveRequests(updated);

    setForm({
      curatorId: "",
      subject: "",
      category: "General Assistance",
      priority: "Normal",
      description: "",
    });

    setShowForm(false);
  };

  const updateRequest = (id, changes, historyEntry) => {
    const now = new Date().toISOString();

    const updated = requests.map((request) =>
      request.id === id
        ? {
            ...request,
            ...changes,
            updatedAt: now,
            history: [
              ...(request.history || []),
              {
                ...historyEntry,
                date: now,
              },
            ],
          }
        : request,
    );

    setRequests(updated);
    saveRequests(updated);

    const refreshed = updated.find((request) => request.id === id);
    setSelectedRequest(refreshed || null);
  };

  const handleStatusChange = (event) => {
    if (!selectedRequest) return;

    const status = event.target.value;

    updateRequest(
      selectedRequest.id,
      { status },
      { action: `Status changed to ${status}` },
    );
  };

  const handleResponse = (event) => {
    event.preventDefault();

    if (!selectedRequest || !response.trim()) return;

    const now = new Date().toISOString();

    const updated = requests.map((request) =>
      request.id === selectedRequest.id
        ? {
            ...request,
            updatedAt: now,
            responses: [
              ...(request.responses || []),
              {
                message: response.trim(),
                date: now,
                author: "Curator Relations Team",
              },
            ],
            history: [
              ...(request.history || []),
              {
                action: "Internal response recorded",
                date: now,
              },
            ],
          }
        : request,
    );

    setRequests(updated);
    saveRequests(updated);

    setResponse("");
    setSelectedRequest(
      updated.find((request) => request.id === selectedRequest.id),
    );
  };

  const filteredRequests = requests.filter((request) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      [
        request.id,
        request.curatorName,
        request.curatorId,
        request.subject,
        request.category,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
      );

    const matchesStatus =
      statusFilter === "All" || request.status === statusFilter;

    const matchesPriority =
      priorityFilter === "All" || request.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const openCount = requests.filter(
    (request) => request.status === "Open",
  ).length;

  const inProgressCount = requests.filter(
    (request) => request.status === "In Progress",
  ).length;

  const resolvedCount = requests.filter(
    (request) => request.status === "Resolved",
  ).length;

  const highPriorityCount = requests.filter(
    (request) =>
      ["High", "Urgent"].includes(request.priority) &&
      request.status !== "Resolved" &&
      request.status !== "Closed",
  ).length;

  return (
    <div className="csup-workspace">
      <div className="csup-heading">
        <div>
          <span>CURATOR RELATIONS</span>
          <h1>Curator Support</h1>
          <p>
            Manage curator assistance requests, communication and follow-ups.
          </p>
        </div>

        <button
          type="button"
          className="csup-primary-btn"
          onClick={() => setShowForm((current) => !current)}
        >
          {showForm ? "Close Form" : "+ New Support Request"}
        </button>
      </div>

      <div className="csup-stats">
        <article>
          <span>Open Requests</span>
          <strong>{openCount}</strong>
        </article>

        <article>
          <span>In Progress</span>
          <strong>{inProgressCount}</strong>
        </article>

        <article>
          <span>Resolved</span>
          <strong>{resolvedCount}</strong>
        </article>

        <article>
          <span>High Priority</span>
          <strong>{highPriorityCount}</strong>
        </article>
      </div>

      {showForm && (
        <section className="csup-panel">
          <div className="csup-panel-heading">
            <div>
              <span>NEW RECORD</span>
              <h2>Create Curator Support Request</h2>
            </div>
          </div>

          {curators.length === 0 ? (
            <p className="csup-empty-message">
              No curator records are available. Curators must first appear in
              the central curator registry.
            </p>
          ) : (
            <form className="csup-form" onSubmit={handleSubmit}>
              <label>
                Curator <span>*</span>
                <select
                  name="curatorId"
                  value={form.curatorId}
                  onChange={updateForm}
                  required
                >
                  <option value="">Select curator</option>
                  {curators.map((curator, index) => (
                    <option
                      key={curator.curatorId || index}
                      value={curator.curatorId}
                    >
                      {curator.curatorName ||
                        curator.profile?.fullName ||
                        "Curator"}{" "}
                      — {curator.curatorId}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Request Subject <span>*</span>
                <input
                  name="subject"
                  value={form.subject}
                  onChange={updateForm}
                  placeholder="Enter request subject"
                  required
                />
              </label>

              <label>
                Support Category
                <select
                  name="category"
                  value={form.category}
                  onChange={updateForm}
                >
                  <option>General Assistance</option>
                  <option>Account Assistance</option>
                  <option>Profile & Verification</option>
                  <option>Agreement & Contracts</option>
                  <option>Listing Guidance</option>
                  <option>Payment Coordination</option>
                  <option>Training & Onboarding</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Priority
                <select
                  name="priority"
                  value={form.priority}
                  onChange={updateForm}
                >
                  <option>Low</option>
                  <option>Normal</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </label>

              <label className="csup-full-width">
                Request Description <span>*</span>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateForm}
                  placeholder="Describe the curator's request and assistance needed..."
                  rows="4"
                  required
                />
              </label>

              <div className="csup-form-actions">
                <button type="button" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="csup-primary-btn">
                  Save Support Request
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <section className="csup-panel">
        <div className="csup-panel-heading">
          <div>
            <span>SUPPORT REGISTER</span>
            <h2>Curator Requests</h2>
          </div>
          <small>{filteredRequests.length} records</small>
        </div>

        <div className="csup-filters">
          <input
            type="search"
            placeholder="Search curator, subject or reference..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Normal">Normal</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="csup-empty">
            <span>✉</span>
            <h3>No Support Requests</h3>
            <p>
              Curator support records will appear here when requests are
              recorded.
            </p>
          </div>
        ) : (
          <div className="csup-table-wrap">
            <table className="csup-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Curator</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Date Created</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.id}</td>
                    <td>
                      <strong>{request.curatorName}</strong>
                      <small>{request.curatorId}</small>
                    </td>
                    <td>{request.subject}</td>
                    <td>{request.category}</td>
                    <td>
                      <span
                        className={`csup-priority ${request.priority
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {request.priority}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`csup-status ${request.status
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {request.status}
                      </span>
                    </td>
                    <td>
                      {new Date(request.createdAt).toLocaleDateString("en-KE")}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="csup-view-btn"
                        onClick={() => setSelectedRequest(request)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRequest && (
        <div
          className="csup-modal-backdrop"
          onClick={() => setSelectedRequest(null)}
        >
          <section
            className="csup-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="csup-modal-header">
              <div>
                <span>{selectedRequest.id}</span>
                <h2>{selectedRequest.subject}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                aria-label="Close request details"
              >
                ×
              </button>
            </div>

            <div className="csup-details">
              <p>
                <strong>Curator:</strong> {selectedRequest.curatorName}
              </p>
              <p>
                <strong>Curator ID:</strong> {selectedRequest.curatorId}
              </p>
              <p>
                <strong>Category:</strong> {selectedRequest.category}
              </p>
              <p>
                <strong>Priority:</strong> {selectedRequest.priority}
              </p>
              <p>
                <strong>Created:</strong>{" "}
                {new Date(selectedRequest.createdAt).toLocaleString("en-KE")}
              </p>

              <div className="csup-description">
                <strong>Request Description</strong>
                <p>{selectedRequest.description}</p>
              </div>

              <label className="csup-status-control">
                Request Status
                <select
                  value={selectedRequest.status}
                  onChange={handleStatusChange}
                >
                  <option>Open</option>
                  <option>In Progress</option>
                  <option>Resolved</option>
                  <option>Closed</option>
                </select>
              </label>

              <div className="csup-response-section">
                <h3>Internal Communication History</h3>

                {(selectedRequest.responses || []).length === 0 ? (
                  <p className="csup-muted">
                    No internal responses have been recorded.
                  </p>
                ) : (
                  selectedRequest.responses.map((item, index) => (
                    <article key={index}>
                      <strong>{item.author}</strong>
                      <p>{item.message}</p>
                      <small>
                        {new Date(item.date).toLocaleString("en-KE")}
                      </small>
                    </article>
                  ))
                )}

                <form onSubmit={handleResponse}>
                  <label>
                    Record Internal Response
                    <textarea
                      value={response}
                      onChange={(event) => setResponse(event.target.value)}
                      placeholder="Record the assistance provided or next action..."
                      rows="3"
                    />
                  </label>

                  <button
                    type="submit"
                    className="csup-primary-btn"
                    disabled={!response.trim()}
                  >
                    Save Response
                  </button>
                </form>
              </div>

              <div className="csup-history">
                <h3>Request Activity</h3>
                {(selectedRequest.history || []).map((item, index) => (
                  <p key={index}>
                    <span>{item.action}</span>
                    <small>{new Date(item.date).toLocaleString("en-KE")}</small>
                  </p>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default CuratorSupport;
