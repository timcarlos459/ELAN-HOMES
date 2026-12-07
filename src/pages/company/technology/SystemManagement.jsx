import { useEffect, useMemo, useState } from "react";
import "./SystemManagement.css";

const STORAGE_KEYS = {
  emails: "elanITCompanyEmailRecords",
  backups: "elanITBackupRequests",
  maintenance: "elanITMaintenanceTasks",
  access: "elanITSystemAccessAudit",
};

const STORAGE_EVENTS = {
  emails: "elanITCompanyEmailRecordsUpdated",
  backups: "elanITBackupRequestsUpdated",
  maintenance: "elanITMaintenanceTasksUpdated",
  access: "elanITSystemAccessAuditUpdated",
};

const DEPARTMENTS = [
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

const MENU_ITEMS = [
  { id: "overview", label: "System Overview" },
  { id: "email", label: "Company Email Management" },
  { id: "backups", label: "Backup & Recovery" },
  { id: "maintenance", label: "System Maintenance" },
  { id: "access", label: "Access Records" },
];

const EMPTY_EMAIL_FORM = {
  employee: "",
  department: "Property & Accommodation",
  email: "",
};

const EMPTY_MAINTENANCE_FORM = {
  title: "",
  category: "System Maintenance",
  date: "",
  notes: "",
};

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `it-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readRecords(key) {
  if (typeof window === "undefined") return { records: [], error: false };

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { records: [], error: false };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { records: [], error: true };
    return { records: parsed, error: false };
  } catch {
    return { records: [], error: true };
  }
}

function saveRecords(key, eventName, records) {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(key, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent(eventName));
    return true;
  } catch {
    return false;
  }
}

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function SystemManagement() {
  const [activeSection, setActiveSection] = useState("overview");

  const [emails, setEmails] = useState(
    () => readRecords(STORAGE_KEYS.emails).records,
  );
  const [backups, setBackups] = useState(
    () => readRecords(STORAGE_KEYS.backups).records,
  );
  const [maintenance, setMaintenance] = useState(
    () => readRecords(STORAGE_KEYS.maintenance).records,
  );
  const [accessRecords, setAccessRecords] = useState(
    () => readRecords(STORAGE_KEYS.access).records,
  );

  const [storageError, setStorageError] = useState(() =>
    Object.values(STORAGE_KEYS).some((key) => readRecords(key).error),
  );
  const [feedback, setFeedback] = useState(null);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
  const [emailForm, setEmailForm] = useState(EMPTY_EMAIL_FORM);
  const [maintenanceForm, setMaintenanceForm] = useState(
    EMPTY_MAINTENANCE_FORM,
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const refresh = (type) => {
      const result = readRecords(STORAGE_KEYS[type]);
      if (result.error) {
        setStorageError(true);
        return;
      }

      if (type === "emails") setEmails(result.records);
      if (type === "backups") setBackups(result.records);
      if (type === "maintenance") setMaintenance(result.records);
      if (type === "access") setAccessRecords(result.records);
    };

    const listeners = Object.entries(STORAGE_EVENTS).map(
      ([type, eventName]) => {
        const handler = () => refresh(type);
        window.addEventListener(eventName, handler);
        return [eventName, handler];
      },
    );

    const handleStorage = (event) => {
      const match = Object.entries(STORAGE_KEYS).find(
        ([, key]) => key === event.key,
      );
      if (match) refresh(match[0]);
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      listeners.forEach(([eventName, handler]) => {
        window.removeEventListener(eventName, handler);
      });
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const activeEmails = useMemo(
    () => emails.filter((item) => item.status === "Active").length,
    [emails],
  );
  const completedBackups = useMemo(
    () => backups.filter((item) => item.status === "Completed").length,
    [backups],
  );

  const showMessage = (message, type = "success") => {
    setFeedback({ message, type });
  };

  const persist = (type, records) => {
    const saved = saveRecords(
      STORAGE_KEYS[type],
      STORAGE_EVENTS[type],
      records,
    );
    if (!saved) {
      setStorageError(true);
      showMessage(
        "The change could not be saved in this browser. Check storage availability and try again.",
        "error",
      );
      return false;
    }
    setStorageError(false);
    return true;
  };

  const appendAccessRecord = (details) => {
    const record = {
      id: createId(),
      ...details,
      occurredAt: new Date().toISOString(),
      source: "System Management workspace",
      recordType: "Administrative activity record",
    };
    const nextRecords = [record, ...accessRecords];
    if (!persist("access", nextRecords)) return false;
    setAccessRecords(nextRecords);
    return true;
  };

  const addEmail = (event) => {
    event.preventDefault();
    const employee = emailForm.employee.trim();
    const emailAddress = emailForm.email.trim().toLowerCase();

    if (
      !employee ||
      !emailAddress ||
      !DEPARTMENTS.includes(emailForm.department)
    ) {
      showMessage("Complete all required email account fields.", "error");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(emailAddress)) {
      showMessage("Enter a valid company email address.", "error");
      return;
    }

    if (
      emails.some(
        (item) => String(item.email || "").toLowerCase() === emailAddress,
      )
    ) {
      showMessage(
        "An account record already exists for this email address.",
        "error",
      );
      return;
    }

    const newEmail = {
      id: createId(),
      employee,
      department: emailForm.department,
      email: emailAddress,
      status: "Pending Provider Setup",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const nextEmails = [newEmail, ...emails];
    if (!persist("emails", nextEmails)) return;
    setEmails(nextEmails);

    const logged = appendAccessRecord({
      employee,
      action: "Company email account record created",
      department: emailForm.department,
      performedBy: "Operator identity pending backend authentication",
      relatedRecordId: newEmail.id,
    });

    setEmailForm(EMPTY_EMAIL_FORM);
    setShowEmailForm(false);
    showMessage(
      logged
        ? "Email account record saved. Mailbox provisioning has not been performed."
        : "Email account record saved, but its activity record could not be saved.",
      logged ? "success" : "warning",
    );
  };

  const toggleEmailStatus = (item) => {
    if (item.status === "Pending Provider Setup") {
      showMessage(
        "This record is awaiting email-provider integration. Its status cannot be activated here.",
        "warning",
      );
      return;
    }

    const nextStatus = item.status === "Active" ? "Suspended" : "Active";
    const nextEmails = emails.map((record) =>
      record.id === item.id
        ? { ...record, status: nextStatus, updatedAt: new Date().toISOString() }
        : record,
    );
    if (!persist("emails", nextEmails)) return;
    setEmails(nextEmails);

    appendAccessRecord({
      employee: item.employee,
      action:
        nextStatus === "Suspended"
          ? "Email account suspension recorded — provider action pending"
          : "Email account reactivation recorded — provider action pending",
      department: item.department,
      performedBy: "Operator identity pending backend authentication",
      relatedRecordId: item.id,
    });
    showMessage(
      `The local email record is now marked ${nextStatus}. No mailbox provider action was performed.`,
      "success",
    );
  };

  const addMaintenance = (event) => {
    event.preventDefault();
    const title = maintenanceForm.title.trim();
    const notes = maintenanceForm.notes.trim();

    if (!title || !maintenanceForm.date) {
      showMessage("Enter a task title and scheduled date.", "error");
      return;
    }
    if (maintenanceForm.date < getToday()) {
      showMessage(
        "Choose today or a future date for the maintenance task.",
        "error",
      );
      return;
    }

    const task = {
      id: createId(),
      title,
      category: maintenanceForm.category,
      date: maintenanceForm.date,
      status: "Scheduled",
      notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const nextMaintenance = [task, ...maintenance];
    if (!persist("maintenance", nextMaintenance)) return;
    setMaintenance(nextMaintenance);
    setMaintenanceForm(EMPTY_MAINTENANCE_FORM);
    setShowMaintenanceForm(false);
    showMessage("Maintenance task saved.");
  };

  const updateMaintenanceStatus = (item, status) => {
    const allowedStatuses = [
      "Scheduled",
      "In Progress",
      "Completed",
      "Cancelled",
    ];
    if (!allowedStatuses.includes(status)) return;

    const nextMaintenance = maintenance.map((record) =>
      record.id === item.id
        ? { ...record, status, updatedAt: new Date().toISOString() }
        : record,
    );
    if (!persist("maintenance", nextMaintenance)) return;
    setMaintenance(nextMaintenance);
    appendAccessRecord({
      employee: "System maintenance task",
      action: `Maintenance task status changed to ${status}`,
      department: "Technology & IT",
      performedBy: "Operator identity pending backend authentication",
      relatedRecordId: item.id,
    });
    showMessage("Maintenance task status updated.");
  };

  const createBackupRequest = () => {
    const request = {
      id: createId(),
      name: "Company backup request",
      type: "Manual backup request",
      requestedAt: new Date().toISOString(),
      status: "Requested",
      size: null,
      note: "Awaiting connection to an approved backup provider or backend job.",
    };
    const nextBackups = [request, ...backups];
    if (!persist("backups", nextBackups)) return;
    setBackups(nextBackups);
    appendAccessRecord({
      employee: "Company data backup",
      action: "Backup request recorded — execution pending backend integration",
      department: "Technology & IT",
      performedBy: "Operator identity pending backend authentication",
      relatedRecordId: request.id,
    });
    showMessage(
      "Backup request recorded. No files have been backed up.",
      "warning",
    );
  };

  const renderEmptyRow = (columnCount, message) => (
    <tr>
      <td colSpan={columnCount}>
        <div className="system-management-empty">{message}</div>
      </td>
    </tr>
  );

  return (
    <div className="system-management">
      <div className="system-management-header">
        <div>
          <span className="system-management-eyebrow">TECHNOLOGY & IT</span>
          <h2>System Management</h2>
          <p>
            Maintain administrative records for company email, backup requests,
            scheduled maintenance and employee access activities.
          </p>
        </div>
        <span className="system-management-status">
          ADMINISTRATION WORKSPACE
        </span>
      </div>

      {storageError && (
        <div className="system-management-feedback error" role="alert">
          Some saved records could not be read or written. Existing browser data
          has not been automatically deleted. Resolve the storage issue before
          continuing.
        </div>
      )}
      {feedback && (
        <div
          className={`system-management-feedback ${feedback.type}`}
          role="status"
        >
          {feedback.message}
        </div>
      )}

      <div className="system-management-layout">
        <aside
          className="system-management-sidebar"
          aria-label="System management navigation"
        >
          <h3>MANAGEMENT</h3>
          {MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={activeSection === item.id ? "active" : ""}
              aria-current={activeSection === item.id ? "page" : undefined}
              onClick={() => setActiveSection(item.id)}
            >
              {item.label}
            </button>
          ))}
        </aside>

        <main className="system-management-content">
          {activeSection === "overview" && (
            <section>
              <div className="system-section-heading">
                <div>
                  <h3>System Overview</h3>
                  <p>A summary of records currently held in this workspace.</p>
                </div>
              </div>

              <div className="system-overview-stats">
                <div className="system-overview-card">
                  <span>Active Email Records</span>
                  <strong>{activeEmails}</strong>
                </div>
                <div className="system-overview-card">
                  <span>Backup Requests & Records</span>
                  <strong>{backups.length}</strong>
                </div>
                <div className="system-overview-card">
                  <span>Completed Backup Records</span>
                  <strong>{completedBackups}</strong>
                </div>
                <div className="system-overview-card">
                  <span>Maintenance Tasks</span>
                  <strong>{maintenance.length}</strong>
                </div>
              </div>

              <div className="system-management-panel">
                <h3>IT Management Responsibilities</h3>
                <div className="system-responsibility-grid">
                  <div>
                    <h4>Company Email Administration</h4>
                    <p>
                      Coordinate authorised email account requests and maintain
                      administrative records. Actual mailbox actions require
                      provider integration.
                    </p>
                  </div>
                  <div>
                    <h4>Data Backup & Recovery</h4>
                    <p>
                      Maintain backup requests, schedules and recovery
                      documentation. Backup execution requires an approved
                      backend service.
                    </p>
                  </div>
                  <div>
                    <h4>System Maintenance</h4>
                    <p>
                      Schedule and document maintenance activities, software
                      updates and system reviews.
                    </p>
                  </div>
                  <div>
                    <h4>Access Administration</h4>
                    <p>
                      Maintain administrative activity records alongside the
                      organisation's authorised identity and access processes.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeSection === "email" && (
            <section>
              <div className="system-section-heading">
                <div>
                  <h3>Company Email Management</h3>
                  <p>
                    Maintain email account requests and administrative records.
                  </p>
                </div>
                <button
                  type="button"
                  className="system-primary-button"
                  onClick={() => setShowEmailForm((value) => !value)}
                >
                  {showEmailForm ? "Close Form" : "Add Email Record"}
                </button>
              </div>

              {showEmailForm && (
                <form className="system-management-form" onSubmit={addEmail}>
                  <h4>Create Company Email Record</h4>
                  <label htmlFor="system-email-employee">Employee Name</label>
                  <input
                    id="system-email-employee"
                    value={emailForm.employee}
                    onChange={(event) =>
                      setEmailForm({
                        ...emailForm,
                        employee: event.target.value,
                      })
                    }
                    placeholder="Enter employee name"
                    autoComplete="name"
                    required
                  />
                  <label htmlFor="system-email-department">Department</label>
                  <select
                    id="system-email-department"
                    value={emailForm.department}
                    onChange={(event) =>
                      setEmailForm({
                        ...emailForm,
                        department: event.target.value,
                      })
                    }
                  >
                    {DEPARTMENTS.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                  <label htmlFor="system-email-address">
                    Company Email Address
                  </label>
                  <input
                    id="system-email-address"
                    type="email"
                    value={emailForm.email}
                    onChange={(event) =>
                      setEmailForm({ ...emailForm, email: event.target.value })
                    }
                    placeholder="employee@elanhomes.co.ke"
                    autoComplete="email"
                    required
                  />
                  <button type="submit" className="system-primary-button">
                    Save Email Record
                  </button>
                </form>
              )}

              <div className="system-management-table-wrapper">
                <table className="system-management-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Email Address</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {emails.length === 0
                      ? renderEmptyRow(
                          5,
                          "No company email records have been added.",
                        )
                      : emails.map((item) => (
                          <tr key={item.id}>
                            <td>{item.employee}</td>
                            <td>{item.department}</td>
                            <td>{item.email}</td>
                            <td>
                              <span
                                className={`system-status ${(item.status || "pending").toLowerCase().replaceAll(" ", "-")}`}
                              >
                                {item.status || "Unspecified"}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="system-table-button"
                                disabled={
                                  item.status === "Pending Provider Setup"
                                }
                                onClick={() => toggleEmailStatus(item)}
                              >
                                {item.status === "Active"
                                  ? "Mark Suspended"
                                  : "Mark Active"}
                              </button>
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
              <p className="system-management-note">
                This workspace records email administration requests only. It
                does not create, suspend or reactivate mailboxes. Those actions
                require authenticated integration with the company's email
                provider.
              </p>
            </section>
          )}

          {activeSection === "backups" && (
            <section>
              <div className="system-section-heading">
                <div>
                  <h3>Backup & Recovery</h3>
                  <p>
                    Maintain backup requests and recovery administration
                    records.
                  </p>
                </div>
                <button
                  type="button"
                  className="system-primary-button"
                  onClick={createBackupRequest}
                >
                  Record Backup Request
                </button>
              </div>

              <div className="system-management-panel">
                <h3>Backup & Recovery Responsibilities</h3>
                <ul className="system-management-list">
                  <li>Maintain approved backup schedules and ownership.</li>
                  <li>Document backup job outcomes and exceptions.</li>
                  <li>
                    Maintain recovery procedures and assigned responsibilities.
                  </li>
                  <li>
                    Coordinate recovery testing and restoration activities.
                  </li>
                  <li>
                    Restrict access to backup repositories and recovery
                    operations.
                  </li>
                </ul>
              </div>

              <div className="system-management-table-wrapper">
                <table className="system-management-table">
                  <thead>
                    <tr>
                      <th>Request</th>
                      <th>Type</th>
                      <th>Requested</th>
                      <th>Size</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {backups.length === 0
                      ? renderEmptyRow(
                          5,
                          "No backup requests or completion records are available.",
                        )
                      : backups.map((item) => (
                          <tr key={item.id}>
                            <td>{item.name || "Backup record"}</td>
                            <td>{item.type || "Not specified"}</td>
                            <td>
                              {item.requestedAt
                                ? new Date(item.requestedAt).toLocaleString()
                                : item.date || "—"}
                            </td>
                            <td>{item.size || "Not recorded"}</td>
                            <td>
                              <span
                                className={`system-status ${(item.status || "pending").toLowerCase().replaceAll(" ", "-")}`}
                              >
                                {item.status || "Unspecified"}
                              </span>
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
              <p className="system-management-note">
                Recording a request does not run a backup or restore data.
                Actual backup execution, verification, retention and recovery
                require a secured backend job and approved storage provider.
              </p>
            </section>
          )}

          {activeSection === "maintenance" && (
            <section>
              <div className="system-section-heading">
                <div>
                  <h3>System Maintenance</h3>
                  <p>
                    Schedule and document company technology maintenance
                    activities.
                  </p>
                </div>
                <button
                  type="button"
                  className="system-primary-button"
                  onClick={() => setShowMaintenanceForm((value) => !value)}
                >
                  {showMaintenanceForm ? "Close Form" : "Add Maintenance Task"}
                </button>
              </div>

              {showMaintenanceForm && (
                <form
                  className="system-management-form"
                  onSubmit={addMaintenance}
                >
                  <h4>Schedule Maintenance</h4>
                  <label htmlFor="system-maintenance-title">Task Title</label>
                  <input
                    id="system-maintenance-title"
                    value={maintenanceForm.title}
                    onChange={(event) =>
                      setMaintenanceForm({
                        ...maintenanceForm,
                        title: event.target.value,
                      })
                    }
                    placeholder="Enter maintenance task"
                    required
                  />
                  <label htmlFor="system-maintenance-category">Category</label>
                  <select
                    id="system-maintenance-category"
                    value={maintenanceForm.category}
                    onChange={(event) =>
                      setMaintenanceForm({
                        ...maintenanceForm,
                        category: event.target.value,
                      })
                    }
                  >
                    <option>System Maintenance</option>
                    <option>Software Updates</option>
                    <option>Hardware Maintenance</option>
                    <option>Security Review</option>
                    <option>Network Maintenance</option>
                  </select>
                  <label htmlFor="system-maintenance-date">
                    Scheduled Date
                  </label>
                  <input
                    id="system-maintenance-date"
                    type="date"
                    min={getToday()}
                    value={maintenanceForm.date}
                    onChange={(event) =>
                      setMaintenanceForm({
                        ...maintenanceForm,
                        date: event.target.value,
                      })
                    }
                    required
                  />
                  <label htmlFor="system-maintenance-notes">Notes</label>
                  <textarea
                    id="system-maintenance-notes"
                    value={maintenanceForm.notes}
                    onChange={(event) =>
                      setMaintenanceForm({
                        ...maintenanceForm,
                        notes: event.target.value,
                      })
                    }
                    placeholder="Add task details"
                    rows="3"
                  />
                  <button type="submit" className="system-primary-button">
                    Save Maintenance Task
                  </button>
                </form>
              )}

              <div className="system-management-table-wrapper">
                <table className="system-management-table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintenance.length === 0
                      ? renderEmptyRow(
                          5,
                          "No maintenance tasks have been scheduled.",
                        )
                      : maintenance.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <strong>{item.title}</strong>
                              {item.notes && (
                                <small className="system-table-description">
                                  {item.notes}
                                </small>
                              )}
                            </td>
                            <td>{item.category}</td>
                            <td>{item.date}</td>
                            <td>
                              <span
                                className={`system-status ${(item.status || "scheduled").toLowerCase().replaceAll(" ", "-")}`}
                              >
                                {item.status || "Unspecified"}
                              </span>
                            </td>
                            <td>
                              <select
                                className="system-inline-select"
                                value={item.status}
                                aria-label={`Update status for ${item.title}`}
                                onChange={(event) =>
                                  updateMaintenanceStatus(
                                    item,
                                    event.target.value,
                                  )
                                }
                              >
                                <option>Scheduled</option>
                                <option>In Progress</option>
                                <option>Completed</option>
                                <option>Cancelled</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeSection === "access" && (
            <section>
              <div className="system-section-heading">
                <div>
                  <h3>Access Records</h3>
                  <p>
                    Review administrative activity records created in this
                    workspace.
                  </p>
                </div>
              </div>

              <div className="system-management-panel">
                <h3>Access Administration</h3>
                <p>
                  Technology & IT coordinates account administration with Human
                  Resources and authorised company leadership. System-wide
                  access decisions must be verified by the backend before they
                  take effect.
                </p>
                <ul className="system-management-list">
                  <li>Employee account creation and department assignment.</li>
                  <li>Role and permission change requests.</li>
                  <li>Account suspension and reactivation requests.</li>
                  <li>
                    Employee departure and access termination coordination.
                  </li>
                  <li>
                    Account recovery and authorised password reset requests.
                  </li>
                </ul>
              </div>

              <div className="system-management-table-wrapper">
                <table className="system-management-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Activity</th>
                      <th>Department</th>
                      <th>Timestamp</th>
                      <th>Recorded Actor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accessRecords.length === 0
                      ? renderEmptyRow(
                          5,
                          "No administrative activity records have been recorded.",
                        )
                      : accessRecords.map((record) => (
                          <tr key={record.id}>
                            <td>{record.employee}</td>
                            <td>{record.action}</td>
                            <td>{record.department}</td>
                            <td>
                              {record.occurredAt
                                ? new Date(record.occurredAt).toLocaleString()
                                : record.date || "—"}
                            </td>
                            <td>{record.performedBy || "Not recorded"}</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
              <p className="system-management-note">
                This browser-based activity list is not a tamper-resistant audit
                log. Production audit events must be generated and retained by
                the backend, with verified actor identity, timestamps, access
                controls and retention rules.
              </p>
            </section>
          )}
        </main>
      </div>

      <div className="system-management-footer">
        <strong>ÉLAN HOMES | TECHNOLOGY & IT</strong>
        <p>
          System administration, data protection and access management are
          subject to company policy and authorised responsibilities.
        </p>
        <small>
          Frontend prototype only. Email provider actions, backup execution,
          system monitoring, authentication and permanent audit records require
          secure backend integration.
        </small>
      </div>
    </div>
  );
}

export default SystemManagement;
