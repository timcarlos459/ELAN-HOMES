import { useMemo, useState } from "react";
import "./PrivilegedAccessManagement.css";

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

const initialAccessRecords = [
  {
    id: 1,
    employee: "Sample IT Administrator",
    email: "it.admin@elanhomes.co.ke",
    department: "Technology & IT",
    accessType: "System Administration",
    target: "Company Technology Infrastructure",
    purpose: "Routine technical system maintenance",
    authoriser: "Department Head",
    status: "Active",
    startDate: "2026-12-01",
    endDate: "2026-12-07",
    accessScope: "Technical configuration only",
  },
  {
    id: 2,
    employee: "Sample Finance Officer",
    email: "finance.officer@elanhomes.co.ke",
    department: "Finance & Accounts",
    accessType: "Temporary Elevated Access",
    target: "Finance Reporting System",
    purpose: "Approved financial system support",
    authoriser: "Company Director",
    status: "Expired",
    startDate: "2026-11-20",
    endDate: "2026-11-25",
    accessScope: "Limited reporting access",
  },
];

const initialEmergencyRecords = [
  {
    id: 1,
    incident: "Sample system recovery exercise",
    employee: "Sample IT Administrator",
    reason: "Demonstration of emergency recovery procedure",
    authoriser: "Company Director",
    date: "2026-11-28",
    status: "Reviewed",
    review: "Demo exercise reviewed and closed.",
  },
];

const emptyRequest = {
  employee: "",
  email: "",
  department: "",
  accessType: "Temporary Elevated Access",
  target: "",
  purpose: "",
  authoriser: "",
  startDate: "",
  endDate: "",
  accessScope: "",
};

function PrivilegedAccessManagement() {
  const [activeTab, setActiveTab] = useState("overview");
  const [accessRecords, setAccessRecords] = useState(initialAccessRecords);
  const [emergencyRecords, setEmergencyRecords] = useState(
    initialEmergencyRecords,
  );
  const [requests, setRequests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyRequest);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [emergencyForm, setEmergencyForm] = useState({
    incident: "",
    employee: "",
    reason: "",
    authoriser: "",
  });

  const activeRecords = accessRecords.filter(
    (record) => record.status === "Active",
  );

  const pendingRequests = requests.filter(
    (request) => request.status === "Pending Approval",
  );

  const expiredRecords = accessRecords.filter(
    (record) => record.status === "Expired",
  );

  const filteredRecords = useMemo(() => {
    return accessRecords.filter((record) => {
      const searchMatch = [
        record.employee,
        record.email,
        record.department,
        record.target,
        record.accessType,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const statusMatch =
        statusFilter === "All" || record.status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [accessRecords, search, statusFilter]);

  const handleRequestSubmit = (event) => {
    event.preventDefault();

    if (
      !form.employee.trim() ||
      !form.email.trim() ||
      !form.department ||
      !form.target.trim() ||
      !form.purpose.trim() ||
      !form.authoriser ||
      !form.startDate ||
      !form.endDate ||
      !form.accessScope.trim()
    ) {
      alert("Please complete all required fields.");
      return;
    }

    if (form.endDate < form.startDate) {
      alert("The access end date cannot be earlier than the start date.");
      return;
    }

    const request = {
      ...form,
      id: Date.now(),
      employee: form.employee.trim(),
      email: form.email.trim().toLowerCase(),
      target: form.target.trim(),
      purpose: form.purpose.trim(),
      accessScope: form.accessScope.trim(),
      status: "Pending Approval",
      requestedAt: new Date().toISOString(),
    };

    setRequests((previous) => [request, ...previous]);
    setForm(emptyRequest);
    setShowForm(false);

    alert("Demo privileged access request submitted for approval.");
  };

  const handleRequestDecision = (id, decision) => {
    const request = requests.find((item) => item.id === id);
    if (!request) return;

    if (decision === "Approved") {
      const confirmed = window.confirm(
        "Approve this demo request? Actual access must still be provisioned securely by the backend.",
      );

      if (!confirmed) return;

      setRequests((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "Approved - Awaiting IT Implementation",
                decidedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
    } else {
      const confirmed = window.confirm("Reject this access request?");
      if (!confirmed) return;

      setRequests((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "Rejected",
                decidedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
    }
  };

  const handleImplementRequest = (request) => {
    const confirmed = window.confirm(
      "Record this request as implemented in the demo? No real system permissions will be changed.",
    );

    if (!confirmed) return;

    setAccessRecords((previous) => [
      {
        ...request,
        id: Date.now(),
        status: "Active",
      },
      ...previous,
    ]);

    setRequests((previous) =>
      previous.map((item) =>
        item.id === request.id
          ? {
              ...item,
              status: "Implemented - Demo Only",
              implementedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
  };

  const handleRevokeAccess = (id) => {
    const confirmed = window.confirm(
      "Revoke this demo access record? Actual permission revocation requires the backend.",
    );

    if (!confirmed) return;

    setAccessRecords((previous) =>
      previous.map((record) =>
        record.id === id ? { ...record, status: "Revoked" } : record,
      ),
    );
  };

  const handleEmergencySubmit = (event) => {
    event.preventDefault();

    if (
      !emergencyForm.incident.trim() ||
      !emergencyForm.employee.trim() ||
      !emergencyForm.reason.trim() ||
      !emergencyForm.authoriser
    ) {
      alert("Complete all emergency access record fields.");
      return;
    }

    const newRecord = {
      ...emergencyForm,
      id: Date.now(),
      incident: emergencyForm.incident.trim(),
      employee: emergencyForm.employee.trim(),
      reason: emergencyForm.reason.trim(),
      date: new Date().toISOString().slice(0, 10),
      status: "Pending Post-Incident Review",
      review: "",
    };

    setEmergencyRecords((previous) => [newRecord, ...previous]);

    setEmergencyForm({
      incident: "",
      employee: "",
      reason: "",
      authoriser: "",
    });

    alert("Demo emergency access record created.");
  };

  const handleEmergencyReview = (id) => {
    const review = window.prompt("Enter the post-incident review findings:");

    if (!review || !review.trim()) return;

    setEmergencyRecords((previous) =>
      previous.map((record) =>
        record.id === id
          ? {
              ...record,
              status: "Reviewed",
              review: review.trim(),
              reviewedAt: new Date().toISOString(),
            }
          : record,
      ),
    );
  };

  const handleResetDemo = () => {
    const confirmed = window.confirm(
      "Reset all Privileged Access Management demo records?",
    );

    if (!confirmed) return;

    setAccessRecords(initialAccessRecords);
    setEmergencyRecords(initialEmergencyRecords);
    setRequests([]);
    setSearch("");
    setStatusFilter("All");
  };

  return (
    <section className="privileged-access-page">
      <div className="privileged-access-heading">
        <div>
          <span className="privileged-eyebrow">
            TECHNOLOGY & IT / ACCESS GOVERNANCE
          </span>
          <h2>Privileged Access Management</h2>
          <p>
            Control elevated privileges, temporary administrative access,
            emergency access and sensitive system permissions.
          </p>
        </div>

        <button
          className="privileged-primary-button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? "Close Request" : "+ Request Elevated Access"}
        </button>
      </div>

      <div className="privileged-notice">
        <strong>Access governance principle</strong>
        <p>
          Technical administration does not automatically grant access to
          confidential departmental records. Privileged access must have a
          defined purpose, approved scope, authorisation and an expiry date.
        </p>
      </div>

      <div className="privileged-stat-grid">
        <article className="privileged-stat-card">
          <span>Active Privileged Records</span>
          <strong>{activeRecords.length}</strong>
          <small>Demo records</small>
        </article>

        <article className="privileged-stat-card">
          <span>Pending Requests</span>
          <strong>{pendingRequests.length}</strong>
          <small>Awaiting approval</small>
        </article>

        <article className="privileged-stat-card">
          <span>Expired Access</span>
          <strong>{expiredRecords.length}</strong>
          <small>Historical records retained</small>
        </article>

        <article className="privileged-stat-card">
          <span>Emergency Records</span>
          <strong>{emergencyRecords.length}</strong>
          <small>Includes review status</small>
        </article>
      </div>

      <div className="privileged-tabs">
        {[
          ["overview", "Overview"],
          ["records", "Privileged Accounts"],
          ["requests", "Access Requests"],
          ["emergency", "Emergency Access"],
          ["policy", "Security Controls"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={activeTab === id ? "active" : ""}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {showForm && (
        <form className="privileged-form" onSubmit={handleRequestSubmit}>
          <div className="privileged-section-title">
            <div>
              <span>ACCESS AUTHORISATION</span>
              <h3>New Elevated Access Request</h3>
            </div>
          </div>

          <div className="privileged-form-grid">
            <label>
              Employee Name
              <input
                value={form.employee}
                onChange={(event) =>
                  setForm({ ...form, employee: event.target.value })
                }
                placeholder="Employee full name"
                required
              />
            </label>

            <label>
              Company Email
              <input
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                placeholder="employee@elanhomes.co.ke"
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
                required
              >
                <option value="">Select department</option>
                {departments.map((department) => (
                  <option key={department}>{department}</option>
                ))}
              </select>
            </label>

            <label>
              Access Type
              <select
                value={form.accessType}
                onChange={(event) =>
                  setForm({ ...form, accessType: event.target.value })
                }
              >
                <option>Temporary Elevated Access</option>
                <option>System Administration</option>
                <option>Sensitive Record Access</option>
                <option>Emergency Recovery Access</option>
              </select>
            </label>

            <label>
              Target System or Records
              <input
                value={form.target}
                onChange={(event) =>
                  setForm({ ...form, target: event.target.value })
                }
                placeholder="Specify exact system or record category"
                required
              />
            </label>

            <label>
              Authorising Authority
              <select
                value={form.authoriser}
                onChange={(event) =>
                  setForm({ ...form, authoriser: event.target.value })
                }
                required
              >
                <option value="">Select authoriser</option>
                <option>Department Head</option>
                <option>Company Director</option>
                <option>CEO</option>
              </select>
            </label>

            <label>
              Access Start Date
              <input
                type="date"
                value={form.startDate}
                onChange={(event) =>
                  setForm({ ...form, startDate: event.target.value })
                }
                required
              />
            </label>

            <label>
              Access Expiry Date
              <input
                type="date"
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={(event) =>
                  setForm({ ...form, endDate: event.target.value })
                }
                required
              />
            </label>

            <label className="privileged-full-width">
              Business Purpose
              <textarea
                value={form.purpose}
                onChange={(event) =>
                  setForm({ ...form, purpose: event.target.value })
                }
                placeholder="Explain why elevated access is required..."
                rows="3"
                required
              />
            </label>

            <label className="privileged-full-width">
              Exact Access Scope
              <textarea
                value={form.accessScope}
                onChange={(event) =>
                  setForm({ ...form, accessScope: event.target.value })
                }
                placeholder="Describe the minimum permissions required..."
                rows="3"
                required
              />
            </label>
          </div>

          <div className="privileged-form-actions">
            <button type="submit" className="privileged-primary-button">
              Submit for Approval
            </button>

            <button
              type="button"
              className="privileged-secondary-button"
              onClick={() => {
                setForm(emptyRequest);
                setShowForm(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {activeTab === "overview" && (
        <div className="privileged-overview-grid">
          <article className="privileged-panel">
            <span className="privileged-panel-eyebrow">GOVERNANCE</span>
            <h3>Least Privilege Access</h3>
            <p>
              Employees should receive only the permissions required for their
              assigned duties. Elevated permissions should be limited to a
              defined task and duration.
            </p>
          </article>

          <article className="privileged-panel">
            <span className="privileged-panel-eyebrow">AUTHORISATION</span>
            <h3>Approval Requirements</h3>
            <p>
              Department Heads may authorise routine departmental technical
              access within their authority. Sensitive company-wide access
              requires senior authorisation, with the CEO holding final
              authority.
            </p>
          </article>

          <article className="privileged-panel">
            <span className="privileged-panel-eyebrow">DATA PRIVACY</span>
            <h3>Separation of Duties</h3>
            <p>
              IT administrators may manage technical infrastructure without
              automatically viewing payroll, HR files, legal records or
              confidential departmental information.
            </p>
          </article>

          <article className="privileged-panel">
            <span className="privileged-panel-eyebrow">ACCOUNTABILITY</span>
            <h3>Time-Limited Access</h3>
            <p>
              Every elevated access grant should have an accountable authoriser,
              a specific purpose, an expiry date and a recorded revocation or
              review.
            </p>
          </article>

          <article className="privileged-panel">
            <span className="privileged-panel-eyebrow">AUTHENTICATION</span>
            <h3>Multi-Factor Authentication</h3>
            <p>
              Privileged accounts should require multi-factor authentication and
              stronger session controls before access is granted.
            </p>
          </article>

          <article className="privileged-panel">
            <span className="privileged-panel-eyebrow">MONITORING</span>
            <h3>Audited Privileged Activity</h3>
            <p>
              Sensitive actions, permission changes, emergency access and
              unusual privileged activity should generate traceable audit events
              and security alerts.
            </p>
          </article>
        </div>
      )}

      {activeTab === "records" && (
        <div className="privileged-panel">
          <div className="privileged-section-title">
            <div>
              <span>ACCESS REGISTER</span>
              <h3>Privileged Access Records</h3>
            </div>
          </div>

          <div className="privileged-filters">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employee, department or system..."
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All</option>
              <option>Active</option>
              <option>Expired</option>
              <option>Revoked</option>
            </select>
          </div>

          <div className="privileged-table-wrap">
            <table className="privileged-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Access Type</th>
                  <th>Target</th>
                  <th>Authoriser</th>
                  <th>Period</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.employee}</strong>
                      <small>{record.email}</small>
                    </td>
                    <td>{record.department}</td>
                    <td>{record.accessType}</td>
                    <td>
                      <strong>{record.target}</strong>
                      <small>{record.accessScope}</small>
                    </td>
                    <td>{record.authoriser}</td>
                    <td>
                      {record.startDate}
                      <small>to {record.endDate}</small>
                    </td>
                    <td>
                      <span
                        className={`privileged-status ${record.status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      {record.status === "Active" ? (
                        <button
                          className="privileged-danger-button"
                          onClick={() => handleRevokeAccess(record.id)}
                        >
                          Revoke
                        </button>
                      ) : (
                        <span className="privileged-muted">No action</span>
                      )}
                    </td>
                  </tr>
                ))}

                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan="8">No matching access records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "requests" && (
        <div className="privileged-panel">
          <div className="privileged-section-title">
            <div>
              <span>APPROVAL WORKFLOW</span>
              <h3>Elevated Access Requests</h3>
            </div>
          </div>

          {requests.length === 0 ? (
            <div className="privileged-empty-state">
              <h3>No access requests yet</h3>
              <p>
                New requests submitted through the request form will appear here
                for review.
              </p>
              <button
                className="privileged-primary-button"
                onClick={() => setShowForm(true)}
              >
                Create Access Request
              </button>
            </div>
          ) : (
            <div className="privileged-request-list">
              {requests.map((request) => (
                <article className="privileged-request-card" key={request.id}>
                  <div className="privileged-request-top">
                    <div>
                      <span>{request.department}</span>
                      <h4>{request.employee}</h4>
                      <small>{request.email}</small>
                    </div>

                    <span
                      className={`privileged-status ${request.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {request.status}
                    </span>
                  </div>

                  <div className="privileged-request-details">
                    <p>
                      <strong>Access:</strong> {request.accessType}
                    </p>
                    <p>
                      <strong>Target:</strong> {request.target}
                    </p>
                    <p>
                      <strong>Purpose:</strong> {request.purpose}
                    </p>
                    <p>
                      <strong>Scope:</strong> {request.accessScope}
                    </p>
                    <p>
                      <strong>Authoriser:</strong> {request.authoriser}
                    </p>
                    <p>
                      <strong>Period:</strong> {request.startDate} to{" "}
                      {request.endDate}
                    </p>
                  </div>

                  {request.status === "Pending Approval" && (
                    <div className="privileged-form-actions">
                      <button
                        className="privileged-primary-button"
                        onClick={() =>
                          handleRequestDecision(request.id, "Approved")
                        }
                      >
                        Approve Request
                      </button>

                      <button
                        className="privileged-danger-button"
                        onClick={() =>
                          handleRequestDecision(request.id, "Rejected")
                        }
                      >
                        Reject Request
                      </button>
                    </div>
                  )}

                  {request.status ===
                    "Approved - Awaiting IT Implementation" && (
                    <button
                      className="privileged-primary-button"
                      onClick={() => handleImplementRequest(request)}
                    >
                      Record IT Implementation
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "emergency" && (
        <div className="privileged-emergency-layout">
          <div className="privileged-panel">
            <div className="privileged-section-title">
              <div>
                <span>BREAK-GLASS ACCESS</span>
                <h3>Emergency Access Register</h3>
              </div>
            </div>

            <form
              className="privileged-emergency-form"
              onSubmit={handleEmergencySubmit}
            >
              <label>
                Incident or Emergency
                <input
                  value={emergencyForm.incident}
                  onChange={(event) =>
                    setEmergencyForm({
                      ...emergencyForm,
                      incident: event.target.value,
                    })
                  }
                  placeholder="Describe the incident"
                  required
                />
              </label>

              <label>
                Employee Using Emergency Access
                <input
                  value={emergencyForm.employee}
                  onChange={(event) =>
                    setEmergencyForm({
                      ...emergencyForm,
                      employee: event.target.value,
                    })
                  }
                  placeholder="Employee name"
                  required
                />
              </label>

              <label>
                Emergency Justification
                <textarea
                  value={emergencyForm.reason}
                  onChange={(event) =>
                    setEmergencyForm({
                      ...emergencyForm,
                      reason: event.target.value,
                    })
                  }
                  placeholder="Explain why normal access procedures cannot be followed..."
                  rows="3"
                  required
                />
              </label>

              <label>
                Authorising Authority
                <select
                  value={emergencyForm.authoriser}
                  onChange={(event) =>
                    setEmergencyForm({
                      ...emergencyForm,
                      authoriser: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select authoriser</option>
                  <option>Company Director</option>
                  <option>CEO</option>
                  <option>Emergency Protocol - Pending Review</option>
                </select>
              </label>

              <button className="privileged-primary-button" type="submit">
                Record Emergency Access
              </button>
            </form>
          </div>

          <div className="privileged-panel">
            <div className="privileged-section-title">
              <div>
                <span>POST-INCIDENT ACCOUNTABILITY</span>
                <h3>Emergency Access History</h3>
              </div>
            </div>

            {emergencyRecords.map((record) => (
              <article className="privileged-emergency-record" key={record.id}>
                <div>
                  <strong>{record.incident}</strong>
                  <span>{record.date}</span>
                </div>

                <p>
                  <strong>Employee:</strong> {record.employee}
                </p>
                <p>
                  <strong>Reason:</strong> {record.reason}
                </p>
                <p>
                  <strong>Authoriser:</strong> {record.authoriser}
                </p>

                <span
                  className={`privileged-status ${record.status
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}
                >
                  {record.status}
                </span>

                {record.review && (
                  <p className="privileged-review-note">
                    <strong>Review:</strong> {record.review}
                  </p>
                )}

                {record.status !== "Reviewed" && (
                  <button
                    className="privileged-secondary-button"
                    onClick={() => handleEmergencyReview(record.id)}
                  >
                    Complete Post-Incident Review
                  </button>
                )}
              </article>
            ))}

            {emergencyRecords.length === 0 && (
              <p>No emergency access records have been created.</p>
            )}
          </div>
        </div>
      )}

      {activeTab === "policy" && (
        <div className="privileged-policy-grid">
          {[
            {
              title: "Least Privilege",
              description:
                "Grant only the minimum permissions needed for an approved task.",
            },
            {
              title: "Multi-Factor Authentication",
              description:
                "Require additional identity verification for privileged accounts.",
            },
            {
              title: "Time-Limited Access",
              description:
                "Set clear start and expiry dates. Revoke permissions when the task ends.",
            },
            {
              title: "Senior Authorisation",
              description:
                "Require Director or CEO approval for sensitive company-wide access, with CEO final authority.",
            },
            {
              title: "Separation of Duties",
              description:
                "Keep HR role assignment, IT technical administration and business data access distinct.",
            },
            {
              title: "Emergency Access Review",
              description:
                "Record the incident, notify authorised leadership and conduct a post-incident review.",
            },
            {
              title: "Audit Trail",
              description:
                "Record who requested, approved, implemented, used and revoked elevated access.",
            },
            {
              title: "Periodic Access Review",
              description:
                "Review privileged accounts regularly and remove privileges that are no longer required.",
            },
          ].map((control) => (
            <article className="privileged-panel" key={control.title}>
              <span className="privileged-panel-eyebrow">SECURITY CONTROL</span>
              <h3>{control.title}</h3>
              <p>{control.description}</p>
            </article>
          ))}
        </div>
      )}

      <div className="privileged-footer-actions">
        <p>
          Frontend demonstration only. Real identity verification, approval
          authority, MFA, access provisioning, automatic expiry, revocation,
          emergency alerts and immutable audit records must be enforced by the
          secure backend.
        </p>

        <button
          className="privileged-secondary-button"
          onClick={handleResetDemo}
        >
          Reset Demo Records
        </button>
      </div>
    </section>
  );
}

export default PrivilegedAccessManagement;
