import { useEffect, useMemo, useState } from "react";
import "./PrivilegedAccessManagement.css";

const STORAGE_KEYS = {
  access: "elanITPrivilegedAccessRecords",
  requests: "elanITPrivilegedAccessRequests",
  emergency: "elanITEmergencyAccessRecords",
};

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

const emptyEmergencyForm = {
  incident: "",
  employee: "",
  reason: "",
  authoriser: "",
};

const readRecords = (key) => {
  try {
    const value = localStorage.getItem(key);
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const createId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const saveRecords = (key, records) => {
  try {
    localStorage.setItem(key, JSON.stringify(records));
    window.dispatchEvent(
      new CustomEvent("elanPrivilegedAccessUpdated", {
        detail: { key },
      }),
    );
    return true;
  } catch {
    return false;
  }
};

const getEffectiveStatus = (record) => {
  if (record.status !== "Active") return record.status;

  const today = new Date().toISOString().slice(0, 10);
  if (record.endDate && record.endDate < today) return "Expired";

  return "Active";
};

function PrivilegedAccessManagement() {
  const [activeTab, setActiveTab] = useState("overview");

  const [accessRecords, setAccessRecords] = useState(() =>
    readRecords(STORAGE_KEYS.access),
  );

  const [requests, setRequests] = useState(() =>
    readRecords(STORAGE_KEYS.requests),
  );

  const [emergencyRecords, setEmergencyRecords] = useState(() =>
    readRecords(STORAGE_KEYS.emergency),
  );

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyRequest);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [emergencyForm, setEmergencyForm] = useState(emptyEmergencyForm);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewText, setReviewText] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    const refreshRecords = () => {
      setAccessRecords(readRecords(STORAGE_KEYS.access));
      setRequests(readRecords(STORAGE_KEYS.requests));
      setEmergencyRecords(readRecords(STORAGE_KEYS.emergency));
    };

    const handleStorage = (event) => {
      if (!event.key || Object.values(STORAGE_KEYS).includes(event.key)) {
        refreshRecords();
      }
    };

    const handleCustomUpdate = () => refreshRecords();

    window.addEventListener("storage", handleStorage);
    window.addEventListener("elanPrivilegedAccessUpdated", handleCustomUpdate);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(
        "elanPrivilegedAccessUpdated",
        handleCustomUpdate,
      );
    };
  }, []);

  const showFeedback = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const persistRecords = (key, records) => {
    const saved = saveRecords(key, records);

    if (!saved) {
      setStorageError(true);
      showFeedback(
        "The change could not be saved. Check browser storage and try again.",
        "error",
      );
      return false;
    }

    setStorageError(false);
    return true;
  };

  const activeRecords = accessRecords.filter(
    (record) => getEffectiveStatus(record) === "Active",
  );

  const expiredRecords = accessRecords.filter(
    (record) => getEffectiveStatus(record) === "Expired",
  );

  const pendingRequests = requests.filter(
    (request) => request.status === "Pending Approval",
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

      const effectiveStatus = getEffectiveStatus(record);
      const statusMatch =
        statusFilter === "All" || effectiveStatus === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [accessRecords, search, statusFilter]);

  const updateAccessRecords = (nextRecords) => {
    if (persistRecords(STORAGE_KEYS.access, nextRecords)) {
      setAccessRecords(nextRecords);
    }
  };

  const updateRequests = (nextRecords) => {
    if (persistRecords(STORAGE_KEYS.requests, nextRecords)) {
      setRequests(nextRecords);
    }
  };

  const updateEmergencyRecords = (nextRecords) => {
    if (persistRecords(STORAGE_KEYS.emergency, nextRecords)) {
      setEmergencyRecords(nextRecords);
    }
  };

  const closeRequestForm = () => {
    setForm(emptyRequest);
    setShowForm(false);
  };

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
      showFeedback("Complete all required request fields.", "error");
      return;
    }

    if (form.endDate < form.startDate) {
      showFeedback(
        "The expiry date cannot be earlier than the start date.",
        "error",
      );
      return;
    }

    const request = {
      ...form,
      id: createId(),
      employee: form.employee.trim(),
      email: form.email.trim().toLowerCase(),
      target: form.target.trim(),
      purpose: form.purpose.trim(),
      accessScope: form.accessScope.trim(),
      status: "Pending Approval",
      requestedAt: new Date().toISOString(),
    };

    updateRequests([request, ...requests]);
    closeRequestForm();
    showFeedback("Access request recorded as pending approval.");
  };

  const handleRequestDecision = (id, decision) => {
    const request = requests.find((item) => item.id === id);

    if (!request || request.status !== "Pending Approval") return;

    const nextStatus =
      decision === "Approved"
        ? "Approved - Awaiting IT Implementation"
        : "Rejected";

    const nextRequests = requests.map((item) =>
      item.id === id
        ? {
            ...item,
            status: nextStatus,
            decidedAt: new Date().toISOString(),
          }
        : item,
    );

    updateRequests(nextRequests);
    showFeedback(`Request marked: ${nextStatus}.`);
  };

  const handleImplementRequest = (request) => {
    if (request.status !== "Approved - Awaiting IT Implementation") {
      return;
    }

    // Prevent duplicate records for the same request.
    const existingRecord = accessRecords.find(
      (record) => record.sourceRequestId === request.id,
    );

    if (!existingRecord) {
      const accessRecord = {
        ...request,
        id: createId(),
        sourceRequestId: request.id,
        status: "Recorded - Demo Only",
        implementedAt: new Date().toISOString(),
      };

      const nextAccessRecords = [accessRecord, ...accessRecords];

      if (!persistRecords(STORAGE_KEYS.access, nextAccessRecords)) {
        return;
      }

      setAccessRecords(nextAccessRecords);
    }

    const nextRequests = requests.map((item) =>
      item.id === request.id
        ? {
            ...item,
            status: "Implementation Recorded - Demo Only",
            implementedAt:
              existingRecord?.implementedAt || new Date().toISOString(),
          }
        : item,
    );

    if (!persistRecords(STORAGE_KEYS.requests, nextRequests)) {
      showFeedback(
        "The access record was saved, but the request status could not be updated. Please retry.",
        "error",
      );
      return;
    }

    setRequests(nextRequests);

    showFeedback(
      "Implementation recorded for demonstration purposes only. No real system permissions were granted.",
    );
  };

  const handleRevokeAccess = (id) => {
    const record = accessRecords.find((item) => item.id === id);

    if (!record || getEffectiveStatus(record) !== "Active") return;

    const confirmed = window.confirm(
      "Record this privileged access as revoked? This does not revoke real system permissions.",
    );

    if (!confirmed) return;

    const nextRecords = accessRecords.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "Revoked",
            revokedAt: new Date().toISOString(),
          }
        : item,
    );

    updateAccessRecords(nextRecords);
    showFeedback("Access record marked as revoked.");
  };

  const handleEmergencySubmit = (event) => {
    event.preventDefault();

    if (
      !emergencyForm.incident.trim() ||
      !emergencyForm.employee.trim() ||
      !emergencyForm.reason.trim() ||
      !emergencyForm.authoriser
    ) {
      showFeedback("Complete all emergency access record fields.", "error");
      return;
    }

    const newRecord = {
      ...emergencyForm,
      id: createId(),
      incident: emergencyForm.incident.trim(),
      employee: emergencyForm.employee.trim(),
      reason: emergencyForm.reason.trim(),
      date: new Date().toISOString().slice(0, 10),
      status: "Pending Post-Incident Review",
      review: "",
      createdAt: new Date().toISOString(),
    };

    updateEmergencyRecords([newRecord, ...emergencyRecords]);
    setEmergencyForm(emptyEmergencyForm);
    showFeedback("Emergency access record saved for post-incident review.");
  };

  const handleEmergencyReview = (id) => {
    if (!reviewText.trim()) {
      showFeedback("Enter the post-incident review findings.", "error");
      return;
    }

    const nextRecords = emergencyRecords.map((record) =>
      record.id === id
        ? {
            ...record,
            status: "Reviewed",
            review: reviewText.trim(),
            reviewedAt: new Date().toISOString(),
          }
        : record,
    );

    updateEmergencyRecords(nextRecords);
    setReviewingId(null);
    setReviewText("");
    showFeedback("Post-incident review recorded.");
  };

  const openRequestForm = () => {
    setForm(emptyRequest);
    setShowForm(true);
    setMessage("");
  };

  const handleResetFilters = () => {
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
          type="button"
          className="privileged-primary-button"
          onClick={() => {
            if (showForm) closeRequestForm();
            else openRequestForm();
          }}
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

      {message && (
        <div
          className={`privileged-feedback ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </div>
      )}

      {storageError && (
        <div className="privileged-feedback error" role="alert">
          Browser storage is unavailable. Changes may not be saved.
        </div>
      )}

      <div className="privileged-stat-grid">
        <article className="privileged-stat-card">
          <span>Active Privileged Records</span>
          <strong>{activeRecords.length}</strong>
          <small>Current unexpired records</small>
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

      <div
        className="privileged-tabs"
        role="tablist"
        aria-label="Privileged access sections"
      >
        {[
          ["overview", "Overview"],
          ["records", "Privileged Accounts"],
          ["requests", "Access Requests"],
          ["emergency", "Emergency Access"],
          ["policy", "Security Controls"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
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
              onClick={closeRequestForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {activeTab === "overview" && (
        <div className="privileged-overview-grid">
          {[
            {
              eyebrow: "GOVERNANCE",
              title: "Least Privilege Access",
              text: "Employees should receive only the permissions required for their assigned duties. Elevated permissions should be limited to a defined task and duration.",
            },
            {
              eyebrow: "AUTHORISATION",
              title: "Approval Requirements",
              text: "Department Heads may authorise routine departmental access within their authority. Sensitive company-wide access requires senior authorisation.",
            },
            {
              eyebrow: "DATA PRIVACY",
              title: "Separation of Duties",
              text: "IT administrators may manage technical infrastructure without automatically viewing payroll, HR files, legal records or confidential departmental information.",
            },
            {
              eyebrow: "ACCOUNTABILITY",
              title: "Time-Limited Access",
              text: "Every elevated access grant should have an accountable authoriser, a specific purpose, an expiry date and a recorded revocation or review.",
            },
            {
              eyebrow: "AUTHENTICATION",
              title: "Multi-Factor Authentication",
              text: "Privileged accounts should require multi-factor authentication and stronger session controls before access is granted.",
            },
            {
              eyebrow: "MONITORING",
              title: "Audited Privileged Activity",
              text: "Sensitive actions, permission changes, emergency access and unusual privileged activity should generate traceable audit events and security alerts.",
            },
          ].map((item) => (
            <article className="privileged-panel" key={item.title}>
              <span className="privileged-panel-eyebrow">{item.eyebrow}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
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
              aria-label="Search privileged access records"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by access status"
            >
              <option>All</option>
              <option>Active</option>
              <option>Recorded - Demo Only</option>
              <option>Expired</option>
              <option>Revoked</option>
            </select>

            <button
              type="button"
              className="privileged-secondary-button"
              onClick={handleResetFilters}
            >
              Clear Filters
            </button>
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
                {filteredRecords.map((record) => {
                  const status = getEffectiveStatus(record);

                  return (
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
                          className={`privileged-status ${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td>
                        {status === "Active" ? (
                          <button
                            type="button"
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
                  );
                })}

                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan="8" className="privileged-empty-state">
                      No matching privileged access records.
                    </td>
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
                type="button"
                className="privileged-primary-button"
                onClick={openRequestForm}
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
                        type="button"
                        className="privileged-primary-button"
                        onClick={() =>
                          handleRequestDecision(request.id, "Approved")
                        }
                      >
                        Mark Approved
                      </button>

                      <button
                        type="button"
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
                      type="button"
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
                Authorising Authority or Protocol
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
                  <option value="">Select authority or protocol</option>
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
                  <>
                    {reviewingId === record.id ? (
                      <div className="privileged-review-form">
                        <label>
                          Post-incident review findings
                          <textarea
                            rows="3"
                            value={reviewText}
                            onChange={(event) =>
                              setReviewText(event.target.value)
                            }
                            required
                          />
                        </label>

                        <button
                          type="button"
                          className="privileged-primary-button"
                          onClick={() => handleEmergencyReview(record.id)}
                        >
                          Save Review
                        </button>

                        <button
                          type="button"
                          className="privileged-secondary-button"
                          onClick={() => {
                            setReviewingId(null);
                            setReviewText("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="privileged-secondary-button"
                        onClick={() => {
                          setReviewingId(record.id);
                          setReviewText("");
                        }}
                      >
                        Complete Post-Incident Review
                      </button>
                    )}
                  </>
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
                "Require senior approval for sensitive company-wide access.",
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
          This workspace records demonstration information only. Real identity
          verification, approval authority, MFA, access provisioning, automatic
          expiry, revocation, emergency alerts and immutable audit records must
          be enforced by the secure backend.
        </p>
      </div>
    </section>
  );
}

export default PrivilegedAccessManagement;
