import { useEffect, useMemo, useState } from "react";
import "./AccessChangeRequests.css";

const STORAGE_KEY = "elanITAccessChangeRequests";
const UPDATE_EVENT = "elanITAccessRequestsUpdated";

const LEGACY_SAMPLE_IDS = new Set(["ACR-001", "ACR-002"]);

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

const initialForm = {
  employee: "",
  email: "",
  department: "",
  changeType: "Permission Change",
  currentAccess: "",
  requestedAccess: "",
  reason: "",
  requestedBy: "",
  requiresDirector: false,
  requiresCEO: false,
};

const HR_REQUIRED_TYPES = [
  "Department Transfer",
  "Role Change",
  "Access Revocation",
];

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `ACR-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normaliseRequest(request) {
  if (!request || typeof request !== "object") return null;

  const id = String(request.id || "").trim();

  if (!id || LEGACY_SAMPLE_IDS.has(id)) return null;

  const validHistory = Array.isArray(request.decisionHistory)
    ? request.decisionHistory
        .filter(
          (entry) =>
            entry &&
            typeof entry === "object" &&
            typeof entry.action === "string",
        )
        .map((entry) => ({
          action: String(entry.action || "").trim(),
          by: String(entry.by || "").trim(),
          date: String(entry.date || ""),
        }))
    : [];

  return {
    id,
    employee: String(request.employee || "").trim(),
    email: String(request.email || "")
      .trim()
      .toLowerCase(),
    department: String(request.department || "").trim(),
    changeType: String(request.changeType || "Permission Change"),
    currentAccess: String(request.currentAccess || "Not specified"),
    requestedAccess: String(request.requestedAccess || "").trim(),
    reason: String(request.reason || "").trim(),
    requestedBy: String(request.requestedBy || "").trim(),
    requiresDirector: Boolean(request.requiresDirector),
    requiresCEO: Boolean(request.requiresCEO),
    hrStatus: String(request.hrStatus || "Not Required"),
    directorStatus: String(request.directorStatus || "Not Required"),
    ceoStatus: String(request.ceoStatus || "Not Required"),
    itStatus: String(request.itStatus || "Not Started"),
    status: String(request.status || "Pending Review"),
    date: String(request.date || "").slice(0, 10),
    implementedAt: String(request.implementedAt || ""),
    implementedBy: String(request.implementedBy || ""),
    decisionHistory: validHistory,
  };
}

function readRequests() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return { requests: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { requests: [], error: true };
    }

    return {
      requests: parsed.map(normaliseRequest).filter(Boolean),
      error: false,
    };
  } catch {
    return { requests: [], error: true };
  }
}

function saveRequests(requests) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    window.dispatchEvent(new Event(UPDATE_EVENT));
    return true;
  } catch {
    return false;
  }
}

function getNextStatus(request) {
  if (request.hrStatus === "Pending") {
    return "Pending HR Confirmation";
  }

  if (request.hrStatus === "Rejected") {
    return "Rejected by HR";
  }

  if (request.requiresDirector && request.directorStatus === "Pending") {
    return "Pending Director Approval";
  }

  if (request.requiresDirector && request.directorStatus === "Rejected") {
    return "Rejected by Director";
  }

  if (request.requiresCEO && request.ceoStatus === "Pending") {
    return "Pending CEO Approval";
  }

  if (request.requiresCEO && request.ceoStatus === "Rejected") {
    return "Rejected by CEO";
  }

  const hrComplete =
    request.hrStatus === "Confirmed" || request.hrStatus === "Not Required";

  const directorComplete =
    !request.requiresDirector || request.directorStatus === "Approved";

  const ceoComplete = !request.requiresCEO || request.ceoStatus === "Approved";

  if (hrComplete && directorComplete && ceoComplete) {
    return "Pending IT Implementation";
  }

  return "Pending Review";
}

function AccessChangeRequests() {
  const [initialData] = useState(() => readRequests());
  const [requests, setRequests] = useState(initialData.requests);
  const [storageError, setStorageError] = useState(initialData.error);

  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Requests");
  const [activeTab, setActiveTab] = useState("requests");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  useEffect(() => {
    const refreshRequests = (event) => {
      if (
        event.type === "storage" &&
        event.key !== STORAGE_KEY &&
        event.key !== null
      ) {
        return;
      }

      const result = readRequests();
      setRequests(result.requests);
      setStorageError(result.error);
    };

    window.addEventListener("storage", refreshRequests);
    window.addEventListener(UPDATE_EVENT, refreshRequests);

    return () => {
      window.removeEventListener("storage", refreshRequests);
      window.removeEventListener(UPDATE_EVENT, refreshRequests);
    };
  }, []);

  useEffect(() => {
    if (!showForm) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setForm(initialForm);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  const showFeedback = (message, type = "success") => {
    setFeedback(message);
    setFeedbackType(type);
  };

  const updateForm = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const persistRequests = (nextRequests) => {
    if (!saveRequests(nextRequests)) {
      setStorageError(true);
      showFeedback(
        "The request could not be saved. Check your browser storage and try again.",
        "error",
      );
      return false;
    }

    setRequests(nextRequests);
    setStorageError(false);
    return true;
  };

  const filteredRequests = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return requests.filter((request) => {
      const searchableValues = [
        request.id,
        request.employee,
        request.email,
        request.department,
        request.changeType,
        request.status,
        request.requestedBy,
      ];

      const matchesSearch = searchableValues.some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(searchValue),
      );

      const matchesStatus =
        statusFilter === "All Requests" || request.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [requests, search, statusFilter]);

  const addRequest = (event) => {
    event.preventDefault();

    const employee = form.employee.trim();
    const email = form.email.trim().toLowerCase();
    const requestedAccess = form.requestedAccess.trim();
    const reason = form.reason.trim();
    const requestedBy = form.requestedBy.trim();

    if (
      !employee ||
      !email ||
      !form.department ||
      !requestedAccess ||
      !reason ||
      !requestedBy
    ) {
      showFeedback("Complete all required fields before submitting.", "error");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFeedback("Enter a valid employee email address.", "error");
      return;
    }

    const requiresHR = HR_REQUIRED_TYPES.includes(form.changeType);

    const request = {
      id: createId(),
      employee,
      email,
      department: form.department,
      changeType: form.changeType,
      currentAccess: form.currentAccess.trim() || "Not specified",
      requestedAccess,
      reason,
      requestedBy,
      requiresDirector: form.requiresDirector,
      requiresCEO: form.requiresCEO,
      hrStatus: requiresHR ? "Pending" : "Not Required",
      directorStatus: form.requiresDirector ? "Pending" : "Not Required",
      ceoStatus: form.requiresCEO ? "Pending" : "Not Required",
      itStatus: "Not Started",
      status: requiresHR
        ? "Pending HR Confirmation"
        : form.requiresDirector
          ? "Pending Director Approval"
          : form.requiresCEO
            ? "Pending CEO Approval"
            : "Pending IT Implementation",
      date: getLocalDate(),
      decisionHistory: [
        {
          action: "Request Submitted",
          by: requestedBy,
          date: new Date().toISOString(),
        },
      ],
    };

    if (persistRequests([request, ...requests])) {
      setForm(initialForm);
      setShowForm(false);
      showFeedback("Access change request saved successfully.");
    }
  };

  const updateRequest = (request, updates, action, by) => {
    const updatedRequest = {
      ...request,
      ...updates,
    };

    updatedRequest.status = getNextStatus(updatedRequest);

    updatedRequest.decisionHistory = [
      ...(request.decisionHistory || []),
      {
        action,
        by,
        date: new Date().toISOString(),
      },
    ];

    const nextRequests = requests.map((item) =>
      item.id === request.id ? updatedRequest : item,
    );

    return persistRequests(nextRequests);
  };

  const confirmHR = (request) => {
    if (request.status !== "Pending HR Confirmation") return;

    if (
      updateRequest(
        request,
        { hrStatus: "Confirmed" },
        "HR Assignment Confirmed",
        "HR Administrator",
      )
    ) {
      showFeedback("HR confirmation recorded.");
    }
  };

  const rejectHR = (request) => {
    if (request.status !== "Pending HR Confirmation") return;

    if (
      updateRequest(
        request,
        { hrStatus: "Rejected" },
        "HR Assignment Rejected",
        "HR Administrator",
      )
    ) {
      showFeedback("HR rejection recorded.");
    }
  };

  const approveDirector = (request) => {
    if (request.status !== "Pending Director Approval") return;

    if (
      updateRequest(
        request,
        { directorStatus: "Approved" },
        "Director Approval Granted",
        "Company Director",
      )
    ) {
      showFeedback("Director approval recorded.");
    }
  };

  const rejectDirector = (request) => {
    if (request.status !== "Pending Director Approval") return;

    if (
      updateRequest(
        request,
        { directorStatus: "Rejected" },
        "Director Approval Rejected",
        "Company Director",
      )
    ) {
      showFeedback("Director rejection recorded.");
    }
  };

  const approveCEO = (request) => {
    if (request.status !== "Pending CEO Approval") return;

    if (
      updateRequest(
        request,
        { ceoStatus: "Approved" },
        "CEO Approval Granted",
        "CEO",
      )
    ) {
      showFeedback("CEO approval recorded.");
    }
  };

  const rejectCEO = (request) => {
    if (request.status !== "Pending CEO Approval") return;

    if (
      updateRequest(
        request,
        { ceoStatus: "Rejected" },
        "CEO Approval Rejected",
        "CEO",
      )
    ) {
      showFeedback("CEO rejection recorded.");
    }
  };

  const implementRequest = (request) => {
    if (request.status !== "Pending IT Implementation") return;

    const now = new Date().toISOString();

    const updatedRequest = {
      ...request,
      itStatus: "Recorded - Demo Only",
      status: "Implementation Recorded - Demo Only",
      implementedAt: now,
      implementedBy: "IT Administrator",
      decisionHistory: [
        ...(request.decisionHistory || []),
        {
          action: "IT Implementation Recorded - Demo Only",
          by: "IT Administrator",
          date: now,
        },
      ],
    };

    const nextRequests = requests.map((item) =>
      item.id === request.id ? updatedRequest : item,
    );

    if (persistRequests(nextRequests)) {
      showFeedback(
        "IT implementation was recorded for demonstration purposes only. No real permissions were changed.",
      );
    }
  };

  const cancelForm = () => {
    setForm(initialForm);
    setShowForm(false);
  };

  const pendingHR = requests.filter(
    (item) => item.status === "Pending HR Confirmation",
  ).length;

  const pendingApproval = requests.filter((item) =>
    ["Pending Director Approval", "Pending CEO Approval"].includes(item.status),
  ).length;

  const pendingIT = requests.filter(
    (item) => item.status === "Pending IT Implementation",
  ).length;

  const implemented = requests.filter(
    (item) => item.status === "Implementation Recorded - Demo Only",
  ).length;

  return (
    <section className="access-change-page">
      <div className="access-change-heading">
        <div>
          <span className="access-change-eyebrow">ACCESS GOVERNANCE</span>
          <h2>Access Change Requests</h2>
          <p>
            Coordinate employee access changes through HR confirmation,
            management approval and IT implementation.
          </p>
        </div>

        <button
          type="button"
          className="access-change-primary"
          onClick={() => {
            setFeedback("");
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "Close Form" : "+ New Access Request"}
        </button>
      </div>

      <div className="access-change-notice">
        <strong>Authority and responsibility</strong>
        <p>
          HR confirms employee roles and department assignments. The Director
          and CEO approve changes requiring their authority. IT records
          authorised technical implementation.
        </p>
      </div>

      {storageError && (
        <div className="access-change-notice" role="alert">
          <strong>Storage issue</strong>
          <p>
            Saved requests could not be read correctly or the latest change
            could not be saved. Existing browser data has not been intentionally
            deleted.
          </p>
        </div>
      )}

      {feedback && (
        <div
          className={`access-change-feedback ${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
        >
          {feedback}
        </div>
      )}

      <div className="access-change-stats">
        <article>
          <span>Total Requests</span>
          <strong>{requests.length}</strong>
        </article>

        <article>
          <span>Pending HR</span>
          <strong>{pendingHR}</strong>
        </article>

        <article>
          <span>Pending Approval</span>
          <strong>{pendingApproval}</strong>
        </article>

        <article>
          <span>Pending IT</span>
          <strong>{pendingIT}</strong>
        </article>

        <article>
          <span>Implementation Recorded</span>
          <strong>{implemented}</strong>
        </article>
      </div>

      <div
        className="access-change-tabs"
        role="tablist"
        aria-label="Access request sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "requests"}
          className={activeTab === "requests" ? "active" : ""}
          onClick={() => setActiveTab("requests")}
        >
          Request Register
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "workflow"}
          className={activeTab === "workflow" ? "active" : ""}
          onClick={() => setActiveTab("workflow")}
        >
          Approval Workflow
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "policy"}
          className={activeTab === "policy" ? "active" : ""}
          onClick={() => setActiveTab("policy")}
        >
          Governance Rules
        </button>
      </div>

      {showForm && (
        <form className="access-change-form" onSubmit={addRequest}>
          <div className="access-change-form-heading">
            <span>NEW REQUEST</span>
            <h3>Submit an Access Change</h3>
          </div>

          <div className="access-change-form-grid">
            <label>
              Employee Full Name *
              <input
                value={form.employee}
                onChange={(event) => updateForm("employee", event.target.value)}
                placeholder="Employee name"
                maxLength={120}
                required
              />
            </label>

            <label>
              Employee Company Email *
              <input
                type="email"
                value={form.email}
                onChange={(event) => updateForm("email", event.target.value)}
                placeholder="employee@elanhomes.co.ke"
                maxLength={160}
                required
              />
            </label>

            <label>
              Department *
              <select
                value={form.department}
                onChange={(event) =>
                  updateForm("department", event.target.value)
                }
                required
              >
                <option value="">Select department</option>
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Change Type *
              <select
                value={form.changeType}
                onChange={(event) =>
                  updateForm("changeType", event.target.value)
                }
              >
                <option>Permission Change</option>
                <option>Department Transfer</option>
                <option>Role Change</option>
                <option>Temporary Access</option>
                <option>Privileged Access</option>
                <option>Access Revocation</option>
              </select>
            </label>

            <label>
              Current Role / Access
              <input
                value={form.currentAccess}
                onChange={(event) =>
                  updateForm("currentAccess", event.target.value)
                }
                placeholder="Current access level"
                maxLength={200}
              />
            </label>

            <label>
              Requested Role / Access *
              <input
                value={form.requestedAccess}
                onChange={(event) =>
                  updateForm("requestedAccess", event.target.value)
                }
                placeholder="Describe requested access"
                maxLength={200}
                required
              />
            </label>

            <label>
              Requested By *
              <input
                value={form.requestedBy}
                onChange={(event) =>
                  updateForm("requestedBy", event.target.value)
                }
                placeholder="Requesting officer or department"
                maxLength={120}
                required
              />
            </label>

            <label>
              Director Approval Required?
              <select
                value={String(form.requiresDirector)}
                onChange={(event) =>
                  updateForm("requiresDirector", event.target.value === "true")
                }
              >
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </label>

            <label>
              CEO Final Approval Required?
              <select
                value={String(form.requiresCEO)}
                onChange={(event) =>
                  updateForm("requiresCEO", event.target.value === "true")
                }
              >
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </label>

            <label className="access-change-full">
              Reason for Change *
              <textarea
                rows="4"
                value={form.reason}
                onChange={(event) => updateForm("reason", event.target.value)}
                placeholder="Explain why this access change is required..."
                maxLength={1500}
                required
              />
            </label>
          </div>

          <div className="access-change-form-actions">
            <button type="submit" className="access-change-primary">
              Submit Request
            </button>

            <button
              type="button"
              className="access-change-secondary"
              onClick={cancelForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {activeTab === "requests" && (
        <>
          <div className="access-change-filters">
            <input
              aria-label="Search access change requests"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by employee, department or request ID..."
            />

            <select
              aria-label="Filter requests by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All Requests</option>
              {Array.from(new Set(requests.map((item) => item.status))).map(
                (status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ),
              )}
            </select>
          </div>

          <div className="access-change-list">
            {filteredRequests.map((request) => (
              <article className="access-change-card" key={request.id}>
                <div className="access-change-card-top">
                  <div>
                    <span className="access-change-reference">
                      {request.id}
                    </span>
                    <h3>{request.employee || "Employee not specified"}</h3>
                    <p>{request.email}</p>
                  </div>

                  <span
                    className={`access-change-status ${request.status
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {request.status}
                  </span>
                </div>

                <div className="access-change-details">
                  <div>
                    <span>Department</span>
                    <strong>{request.department || "—"}</strong>
                  </div>

                  <div>
                    <span>Change Type</span>
                    <strong>{request.changeType}</strong>
                  </div>

                  <div>
                    <span>Current Access</span>
                    <strong>{request.currentAccess}</strong>
                  </div>

                  <div>
                    <span>Requested Access</span>
                    <strong>{request.requestedAccess || "—"}</strong>
                  </div>

                  <div>
                    <span>Requested By</span>
                    <strong>{request.requestedBy || "—"}</strong>
                  </div>

                  <div>
                    <span>Request Date</span>
                    <strong>{request.date || "—"}</strong>
                  </div>
                </div>

                <p className="access-change-reason">
                  <strong>Reason:</strong> {request.reason || "Not provided"}
                </p>

                <div className="access-change-approvals">
                  <span>HR: {request.hrStatus}</span>
                  <span>Director: {request.directorStatus}</span>
                  <span>CEO: {request.ceoStatus}</span>
                  <span>IT: {request.itStatus}</span>
                </div>

                <div className="access-change-actions">
                  {request.status === "Pending HR Confirmation" && (
                    <>
                      <button type="button" onClick={() => confirmHR(request)}>
                        Confirm HR Assignment
                      </button>

                      <button
                        type="button"
                        className="danger"
                        onClick={() => rejectHR(request)}
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {request.status === "Pending Director Approval" && (
                    <>
                      <button
                        type="button"
                        onClick={() => approveDirector(request)}
                      >
                        Director Approve
                      </button>

                      <button
                        type="button"
                        className="danger"
                        onClick={() => rejectDirector(request)}
                      >
                        Director Reject
                      </button>
                    </>
                  )}

                  {request.status === "Pending CEO Approval" && (
                    <>
                      <button type="button" onClick={() => approveCEO(request)}>
                        CEO Approve
                      </button>

                      <button
                        type="button"
                        className="danger"
                        onClick={() => rejectCEO(request)}
                      >
                        CEO Reject
                      </button>
                    </>
                  )}

                  {request.status === "Pending IT Implementation" && (
                    <button
                      type="button"
                      onClick={() => implementRequest(request)}
                    >
                      Record IT Implementation
                    </button>
                  )}
                </div>

                {request.implementedAt && (
                  <p className="access-change-implementation">
                    Implementation recorded by {request.implementedBy || "IT"}
                    {" on "}
                    {new Date(request.implementedAt).toLocaleString()}
                    {" — demo only"}
                  </p>
                )}

                {request.decisionHistory.length > 0 && (
                  <details className="access-change-history">
                    <summary>View request decision history</summary>

                    <ul>
                      {request.decisionHistory.map((entry, index) => (
                        <li key={`${request.id}-${index}`}>
                          <strong>{entry.action}</strong>
                          <span>
                            {entry.by || "Unspecified"} ·{" "}
                            {entry.date
                              ? new Date(entry.date).toLocaleString()
                              : "Date unavailable"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            ))}

            {filteredRequests.length === 0 && (
              <div className="access-change-empty">
                {requests.length === 0
                  ? "No access change requests have been recorded yet."
                  : "No matching access change requests found."}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "workflow" && (
        <div className="access-change-workflow">
          <h3>Access Change Approval Process</h3>

          <div className="access-change-workflow-steps">
            <article>
              <span>01</span>
              <h4>Request Submitted</h4>
              <p>
                An authorised manager or department representative submits a
                documented request with its purpose and scope.
              </p>
            </article>

            <article>
              <span>02</span>
              <h4>HR Confirmation</h4>
              <p>
                HR confirms official employee identity, department and
                organisational role for transfers, role changes and relevant
                employment access actions.
              </p>
            </article>

            <article>
              <span>03</span>
              <h4>Management Approval</h4>
              <p>
                The Director reviews changes requiring their authority. Where
                both approvals are required, the CEO reviews after the Director.
              </p>
            </article>

            <article>
              <span>04</span>
              <h4>IT Implementation</h4>
              <p>
                IT records the approved technical implementation. This
                demonstration does not change actual system permissions.
              </p>
            </article>

            <article>
              <span>05</span>
              <h4>Permission History</h4>
              <p>
                The request and its recorded decisions are retained for future
                audit integration.
              </p>
            </article>
          </div>
        </div>
      )}

      {activeTab === "policy" && (
        <div className="access-change-policy">
          <h3>Access Governance Rules</h3>

          <ul>
            <li>
              IT must not independently change an employee's HR-assigned
              department, position or organisational role.
            </li>
            <li>
              HR confirms official employee assignments before IT implements
              related access changes.
            </li>
            <li>
              Sensitive or company-wide access changes require the appropriate
              Director or CEO authorisation.
            </li>
            <li>
              Where both management approvals are required, Director approval
              must precede CEO approval.
            </li>
            <li>
              IT implements approved technical changes but does not gain
              automatic access to confidential departmental records.
            </li>
            <li>
              Every request, approval, rejection and implementation should be
              recorded and retained for audit.
            </li>
            <li>
              Departed or suspended employees must not retain active access.
            </li>
            <li>
              Actual permissions and approval authority must be enforced by the
              secure backend, not by this demonstration interface.
            </li>
          </ul>
        </div>
      )}

      <p className="access-change-demo-note">
        Frontend demonstration only. Requests and decisions are stored in this
        browser. Real identity verification, approval authority, notifications,
        access enforcement and permanent tamper-resistant audit records require
        the secure backend.
      </p>
    </section>
  );
}

export default AccessChangeRequests;
