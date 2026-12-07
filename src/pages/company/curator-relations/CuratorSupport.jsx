import { useEffect, useRef, useState } from "react";
import "./CuratorSupport.css";

const STORAGE_KEY = "elanCuratorSupportRequests";
const CURATORS_KEY = "elanCurators";

const readStorage = (key, fallback = []) => {
  try {
    if (typeof window === "undefined") return fallback;

    const saved = window.localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : fallback;

    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const saveRequests = (requests) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));

    window.dispatchEvent(new Event("elanCuratorSupportUpdated"));

    return true;
  } catch {
    return false;
  }
};

const createId = () => {
  if (globalThis.crypto?.randomUUID) {
    return `CSR-${globalThis.crypto.randomUUID()}`;
  }

  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(4);
    globalThis.crypto.getRandomValues(values);

    return `CSR-${Array.from(values)
      .map((value) => value.toString(16))
      .join("")
      .toUpperCase()}`;
  }

  throw new Error("Secure ID generation is unavailable.");
};

const getCuratorName = (curator) =>
  curator.curatorName ||
  curator.profile?.fullName ||
  curator.profile?.name ||
  "Name not provided";

const normalizeStatus = (status) => {
  const allowed = ["Open", "In Progress", "Resolved", "Closed"];

  return allowed.includes(status) ? status : "Open";
};

const normalizePriority = (priority) => {
  const allowed = ["Low", "Normal", "High", "Urgent"];

  return allowed.includes(priority) ? priority : "Normal";
};

const formatDate = (value, includeTime = false) => {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not recorded";
  }

  return date.toLocaleString(
    "en-KE",
    includeTime
      ? {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      : {
          day: "numeric",
          month: "short",
          year: "numeric",
        },
  );
};

const getHistory = (request) =>
  Array.isArray(request.history) ? request.history : [];

const getResponses = (request) =>
  Array.isArray(request.responses) ? request.responses : [];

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
  const [feedback, setFeedback] = useState("");

  const closeButtonRef = useRef(null);

  const closeDetails = () => {
    setSelectedRequest(null);
    setResponse("");
  };

  useEffect(() => {
    const refresh = () => {
      const latestRequests = readStorage(STORAGE_KEY);

      setRequests(latestRequests);
      setCurators(readStorage(CURATORS_KEY));

      setSelectedRequest((current) => {
        if (!current) return null;

        return (
          latestRequests.find((request) => request.id === current.id) || null
        );
      });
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

  useEffect(() => {
    if (!selectedRequest) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedRequest(null);
        setResponse("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedRequest, setResponse]);

  const updateForm = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm({
      curatorId: "",
      subject: "",
      category: "General Assistance",
      priority: "Normal",
      description: "",
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    const curator = curators.find(
      (item) => String(item.curatorId || "") === form.curatorId,
    );

    if (!curator || !form.subject.trim() || !form.description.trim()) {
      setFeedback("Select a curator and complete the required fields.");
      return;
    }

    try {
      const now = new Date().toISOString();
      const latestRequests = readStorage(STORAGE_KEY);

      const newRequest = {
        id: createId(),
        curatorId: curator.curatorId,
        curatorName: getCuratorName(curator),
        email: curator.email || "",
        subject: form.subject.trim(),
        category: form.category,
        priority: normalizePriority(form.priority),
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

      const updated = [newRequest, ...latestRequests];

      if (!saveRequests(updated)) {
        setFeedback(
          "The request could not be saved. Please check browser storage and try again.",
        );
        return;
      }

      setRequests(updated);
      resetForm();
      setShowForm(false);
      setFeedback("Support request saved successfully.");
    } catch {
      setFeedback(
        "The support request could not be created. Please try again.",
      );
    }
  };

  const updateRequest = (id, changes, historyEntry) => {
    setFeedback("");

    const latestRequests = readStorage(STORAGE_KEY);
    const existingRequest = latestRequests.find((request) => request.id === id);

    if (!existingRequest) {
      setRequests(latestRequests);
      setSelectedRequest(null);
      setFeedback(
        "This support request could not be found. Refresh the register and try again.",
      );
      return;
    }

    const now = new Date().toISOString();

    const updated = latestRequests.map((request) =>
      request.id === id
        ? {
            ...request,
            ...changes,
            updatedAt: now,
            history: [
              ...getHistory(request),
              {
                ...historyEntry,
                date: now,
              },
            ],
          }
        : request,
    );

    if (!saveRequests(updated)) {
      setFeedback("Changes could not be saved. Please try again.");
      return;
    }

    setRequests(updated);

    setSelectedRequest(updated.find((request) => request.id === id) || null);
  };

  const handleStatusChange = (event) => {
    if (!selectedRequest) return;

    const status = event.target.value;

    if (!["Open", "In Progress", "Resolved", "Closed"].includes(status)) {
      return;
    }

    if (status === normalizeStatus(selectedRequest.status)) {
      return;
    }

    updateRequest(
      selectedRequest.id,
      { status },
      { action: `Status changed to ${status}` },
    );
  };

  const handleResponse = (event) => {
    event.preventDefault();

    if (!selectedRequest || !response.trim()) return;

    const id = selectedRequest.id;
    const latestRequests = readStorage(STORAGE_KEY);
    const existingRequest = latestRequests.find((request) => request.id === id);

    if (!existingRequest) {
      setRequests(latestRequests);
      setSelectedRequest(null);
      setFeedback("This support request no longer exists.");
      return;
    }

    const now = new Date().toISOString();

    const updated = latestRequests.map((request) =>
      request.id === id
        ? {
            ...request,
            updatedAt: now,
            responses: [
              ...getResponses(request),
              {
                message: response.trim(),
                date: now,
                author: "Curator Relations Team",
              },
            ],
            history: [
              ...getHistory(request),
              {
                action: "Internal response recorded",
                date: now,
              },
            ],
          }
        : request,
    );

    if (!saveRequests(updated)) {
      setFeedback("The response could not be saved. Please try again.");
      return;
    }

    setRequests(updated);
    setResponse("");
    setSelectedRequest(updated.find((request) => request.id === id) || null);
    setFeedback("Internal response saved.");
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
      statusFilter === "All" ||
      normalizeStatus(request.status) === statusFilter;

    const matchesPriority =
      priorityFilter === "All" ||
      normalizePriority(request.priority) === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const openCount = requests.filter(
    (request) => normalizeStatus(request.status) === "Open",
  ).length;

  const inProgressCount = requests.filter(
    (request) => normalizeStatus(request.status) === "In Progress",
  ).length;

  const resolvedCount = requests.filter(
    (request) => normalizeStatus(request.status) === "Resolved",
  ).length;

  const highPriorityCount = requests.filter(
    (request) =>
      ["High", "Urgent"].includes(normalizePriority(request.priority)) &&
      !["Resolved", "Closed"].includes(normalizeStatus(request.status)),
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
          onClick={() => {
            setFeedback("");
            setShowForm((current) => !current);
          }}
        >
          {showForm ? "Close Form" : "+ New Support Request"}
        </button>
      </div>

      {feedback && (
        <p className="csup-feedback" role="status" aria-live="polite">
          {feedback}
        </p>
      )}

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

                  {curators
                    .filter((curator) => curator.curatorId)
                    .map((curator) => (
                      <option key={curator.curatorId} value={curator.curatorId}>
                        {getCuratorName(curator)} — {curator.curatorId}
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
                  maxLength={150}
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
                  maxLength={5000}
                  required
                />
              </label>

              <div className="csup-form-actions">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                >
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
            aria-label="Search support requests"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by request status"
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
            aria-label="Filter by priority"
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
                {filteredRequests.map((request) => {
                  const priority = normalizePriority(request.priority);
                  const status = normalizeStatus(request.status);

                  return (
                    <tr key={request.id}>
                      <td>{request.id}</td>

                      <td>
                        <strong>
                          {request.curatorName || "Name not provided"}
                        </strong>
                        <small>{request.curatorId || "No Curator ID"}</small>
                      </td>

                      <td>{request.subject || "No subject"}</td>
                      <td>{request.category || "General Assistance"}</td>

                      <td>
                        <span
                          className={`csup-priority ${priority
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {priority}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`csup-status ${status
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>{formatDate(request.createdAt)}</td>

                      <td>
                        <button
                          type="button"
                          className="csup-view-btn"
                          onClick={() => {
                            setFeedback("");
                            setResponse("");
                            setSelectedRequest(request);
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRequest && (
        <div
          className="csup-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDetails();
            }
          }}
        >
          <section
            className="csup-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="csup-modal-title"
          >
            <div className="csup-modal-header">
              <div>
                <span>{selectedRequest.id}</span>
                <h2 id="csup-modal-title">{selectedRequest.subject}</h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDetails}
                aria-label="Close request details"
              >
                ×
              </button>
            </div>

            <div className="csup-details">
              <p>
                <strong>Curator:</strong>{" "}
                {selectedRequest.curatorName || "Name not provided"}
              </p>

              <p>
                <strong>Curator ID:</strong>{" "}
                {selectedRequest.curatorId || "Not recorded"}
              </p>

              <p>
                <strong>Category:</strong>{" "}
                {selectedRequest.category || "General Assistance"}
              </p>

              <p>
                <strong>Priority:</strong>{" "}
                {normalizePriority(selectedRequest.priority)}
              </p>

              <p>
                <strong>Created:</strong>{" "}
                {formatDate(selectedRequest.createdAt, true)}
              </p>

              <div className="csup-description">
                <strong>Request Description</strong>
                <p>{selectedRequest.description}</p>
              </div>

              <label className="csup-status-control">
                Request Status
                <select
                  value={normalizeStatus(selectedRequest.status)}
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

                {getResponses(selectedRequest).length === 0 ? (
                  <p className="csup-muted">
                    No internal responses have been recorded.
                  </p>
                ) : (
                  getResponses(selectedRequest).map((item, index) => (
                    <article key={`${item.date}-${index}`}>
                      <strong>{item.author || "Team member"}</strong>
                      <p>{item.message}</p>
                      <small>{formatDate(item.date, true)}</small>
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
                      maxLength={5000}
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

                {getHistory(selectedRequest).map((item, index) => (
                  <p key={`${item.date}-${index}`}>
                    <span>{item.action}</span>
                    <small>{formatDate(item.date, true)}</small>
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
