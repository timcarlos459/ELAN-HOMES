import { useMemo, useState } from "react";
import "./AccessChangeRequests.css";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const initialRequests = [
  {
    id: "ACR-001",
    employee: "Sample Employee",
    email: "employee@elanhomes.co.ke",
    department: "Finance & Accounts",
    changeType: "Permission Change",
    currentAccess: "View financial records",
    requestedAccess: "View and create financial records",
    reason: "Additional responsibilities assigned.",
    requestedBy: "Finance Department Head",
    hrStatus: "Confirmed",
    directorStatus: "Not Required",
    ceoStatus: "Not Required",
    itStatus: "Pending Implementation",
    status: "Pending IT Implementation",
    date: "2026-12-01",
  },
  {
    id: "ACR-002",
    employee: "Sample Assistant",
    email: "assistant@elanhomes.co.ke",
    department: "Marketing",
    changeType: "Department Transfer",
    currentAccess: "Marketing Department Assistant",
    requestedAccess: "Customer Service Department Assistant",
    reason: "Proposed internal transfer.",
    requestedBy: "Human Resources",
    hrStatus: "Pending",
    directorStatus: "Not Required",
    ceoStatus: "Not Required",
    itStatus: "Not Started",
    status: "Pending HR Confirmation",
    date: "2026-12-01",
  },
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

function AccessChangeRequests() {
  const [requests, setRequests] = useState(initialRequests);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Requests");
  const [activeTab, setActiveTab] = useState("requests");

  const updateForm = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesSearch = [
        request.id,
        request.employee,
        request.email,
        request.department,
        request.changeType,
        request.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All Requests" || request.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [requests, search, statusFilter]);

  const addRequest = (event) => {
    event.preventDefault();

    if (
      !form.employee.trim() ||
      !form.email.trim() ||
      !form.department ||
      !form.requestedAccess.trim() ||
      !form.reason.trim() ||
      !form.requestedBy.trim()
    ) {
      alert("Please complete all required fields.");
      return;
    }

    const request = {
      id: `ACR-${String(Date.now()).slice(-6)}`,
      ...form,
      employee: form.employee.trim(),
      email: form.email.trim().toLowerCase(),
      currentAccess: form.currentAccess.trim() || "Not specified",
      requestedAccess: form.requestedAccess.trim(),
      reason: form.reason.trim(),
      requestedBy: form.requestedBy.trim(),
      hrStatus:
        form.changeType === "Department Transfer" ||
        form.changeType === "Role Change"
          ? "Pending"
          : "Not Required",
      directorStatus: form.requiresDirector ? "Pending" : "Not Required",
      ceoStatus: form.requiresCEO ? "Pending" : "Not Required",
      itStatus: "Not Started",
      status:
        form.changeType === "Department Transfer" ||
        form.changeType === "Role Change"
          ? "Pending HR Confirmation"
          : form.requiresDirector
            ? "Pending Director Approval"
            : form.requiresCEO
              ? "Pending CEO Approval"
              : "Pending IT Implementation",
      date: new Date().toISOString().slice(0, 10),
    };

    setRequests((previous) => [request, ...previous]);
    setForm(initialForm);
    setShowForm(false);
    alert("Demo access change request submitted.");
  };

  const updateRequest = (id, updates) => {
    setRequests((previous) =>
      previous.map((request) =>
        request.id === id ? { ...request, ...updates } : request,
      ),
    );
  };

  const confirmHR = (request) => {
    updateRequest(request.id, {
      hrStatus: "Confirmed",
      status:
        request.directorStatus === "Pending"
          ? "Pending Director Approval"
          : request.ceoStatus === "Pending"
            ? "Pending CEO Approval"
            : "Pending IT Implementation",
    });
  };

  const rejectHR = (request) => {
    updateRequest(request.id, {
      hrStatus: "Rejected",
      status: "Rejected by HR",
    });
  };

  const approveDirector = (request) => {
    updateRequest(request.id, {
      directorStatus: "Approved",
      status:
        request.ceoStatus === "Pending"
          ? "Pending CEO Approval"
          : "Pending IT Implementation",
    });
  };

  const rejectDirector = (request) => {
    updateRequest(request.id, {
      directorStatus: "Rejected",
      status: "Rejected by Director",
    });
  };

  const approveCEO = (request) => {
    updateRequest(request.id, {
      ceoStatus: "Approved",
      status: "Pending IT Implementation",
    });
  };

  const rejectCEO = (request) => {
    updateRequest(request.id, {
      ceoStatus: "Rejected",
      status: "Rejected by CEO",
    });
  };

  const implementRequest = (request) => {
    const confirmed = window.confirm(
      `Record IT implementation of ${request.id}? This is a demonstration only.`,
    );

    if (!confirmed) return;

    updateRequest(request.id, {
      itStatus: "Implemented - Demo Only",
      status: "Implemented - Demo Only",
      implementedAt: new Date().toLocaleString(),
      implementedBy: "IT Administrator",
    });
  };

  const resetDemo = () => {
    const confirmed = window.confirm(
      "Reset all access change requests to the original demonstration records?",
    );

    if (confirmed) {
      setRequests(initialRequests);
      setSearch("");
      setStatusFilter("All Requests");
    }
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
    (item) => item.status === "Implemented - Demo Only",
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
          className="access-change-primary"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Close Form" : "+ New Access Request"}
        </button>
      </div>

      <div className="access-change-notice">
        <strong>Authority and responsibility</strong>
        <p>
          HR confirms employee roles and department assignments. The Director
          and CEO approve changes requiring their authority. IT implements
          authorised technical access changes and records the action.
        </p>
      </div>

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
          <span>Implemented</span>
          <strong>{implemented}</strong>
        </article>
      </div>

      <div className="access-change-tabs">
        <button
          className={activeTab === "requests" ? "active" : ""}
          onClick={() => setActiveTab("requests")}
        >
          Request Register
        </button>
        <button
          className={activeTab === "workflow" ? "active" : ""}
          onClick={() => setActiveTab("workflow")}
        >
          Approval Workflow
        </button>
        <button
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
                  <option key={department}>{department}</option>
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
              onClick={() => {
                setForm(initialForm);
                setShowForm(false);
              }}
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
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by employee, department or request ID..."
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All Requests</option>
              {[...new Set(requests.map((item) => item.status))].map(
                (status) => (
                  <option key={status}>{status}</option>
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
                    <h3>{request.employee}</h3>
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
                    <strong>{request.department}</strong>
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
                    <strong>{request.requestedAccess}</strong>
                  </div>
                  <div>
                    <span>Requested By</span>
                    <strong>{request.requestedBy}</strong>
                  </div>
                  <div>
                    <span>Request Date</span>
                    <strong>{request.date}</strong>
                  </div>
                </div>

                <p className="access-change-reason">
                  <strong>Reason:</strong> {request.reason}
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
                      <button onClick={() => confirmHR(request)}>
                        Confirm HR Assignment
                      </button>
                      <button
                        className="danger"
                        onClick={() => rejectHR(request)}
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {request.status === "Pending Director Approval" && (
                    <>
                      <button onClick={() => approveDirector(request)}>
                        Director Approve
                      </button>
                      <button
                        className="danger"
                        onClick={() => rejectDirector(request)}
                      >
                        Director Reject
                      </button>
                    </>
                  )}

                  {request.status === "Pending CEO Approval" && (
                    <>
                      <button onClick={() => approveCEO(request)}>
                        CEO Approve
                      </button>
                      <button
                        className="danger"
                        onClick={() => rejectCEO(request)}
                      >
                        CEO Reject
                      </button>
                    </>
                  )}

                  {request.status === "Pending IT Implementation" && (
                    <button onClick={() => implementRequest(request)}>
                      Record IT Implementation
                    </button>
                  )}
                </div>

                {request.implementedAt && (
                  <p className="access-change-implementation">
                    Implemented by {request.implementedBy} on{" "}
                    {request.implementedAt}
                  </p>
                )}
              </article>
            ))}

            {filteredRequests.length === 0 && (
              <div className="access-change-empty">
                No matching access change requests found.
              </div>
            )}
          </div>

          <button className="access-change-reset" onClick={resetDemo}>
            Reset Demo Requests
          </button>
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
                organisational role for transfers and role changes.
              </p>
            </article>
            <article>
              <span>03</span>
              <h4>Management Approval</h4>
              <p>
                The Director and CEO review changes requiring their authority.
                The CEO retains final authority.
              </p>
            </article>
            <article>
              <span>04</span>
              <h4>IT Implementation</h4>
              <p>
                IT implements the approved technical permissions and records the
                action.
              </p>
            </article>
            <article>
              <span>05</span>
              <h4>Permission History</h4>
              <p>
                The request, decision, scope and implementation are retained for
                audit and accountability.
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
              The CEO retains final authority for company-wide access and
              sensitive privilege decisions.
            </li>
            <li>
              IT implements approved technical changes but does not gain
              automatic access to confidential departmental records.
            </li>
            <li>
              Every request, approval, rejection and implementation must be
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
        Demonstration only. Requests and decisions are held in temporary page
        state. Real identity verification, approval authority, notifications,
        access enforcement and permanent audit records require the secure
        backend.
      </p>
    </section>
  );
}

export default AccessChangeRequests;
