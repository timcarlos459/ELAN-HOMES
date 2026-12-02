import { useMemo, useState } from "react";
import "./SecurityMonitoring.css";

const initialAlerts = [
  {
    id: "SEC-001",
    title: "Multiple failed login attempts",
    description:
      "Several unsuccessful login attempts detected on a staff account.",
    category: "Login Security",
    severity: "High",
    status: "Open",
    department: "Finance & Accounts",
    date: "2026-12-01 09:15",
    assignedTo: "IT Security",
  },
  {
    id: "SEC-002",
    title: "Unusual access attempt",
    description:
      "An account attempted to access a restricted department resource.",
    category: "Access Violation",
    severity: "Critical",
    status: "Investigating",
    department: "Marketing",
    date: "2026-12-01 10:30",
    assignedTo: "IT Security",
  },
  {
    id: "SEC-003",
    title: "Unusual data export activity",
    description: "An unusually large data export requires verification.",
    category: "Data Activity",
    severity: "Medium",
    status: "Open",
    department: "Property & Accommodation",
    date: "2026-12-01 11:20",
    assignedTo: "IT Security",
  },
];

const monitoringAreas = [
  {
    title: "Login Monitoring",
    description:
      "Monitor failed logins, unusual devices, unfamiliar locations and suspended-account login attempts.",
    icon: "🔐",
  },
  {
    title: "Access Violations",
    description:
      "Identify attempts to access restricted departments, confidential records and unauthorised functions.",
    icon: "🚫",
  },
  {
    title: "Activity Monitoring",
    description:
      "Review unusual downloads, bulk exports, record sharing and unexpected account activity.",
    icon: "📊",
  },
  {
    title: "Account Security",
    description:
      "Monitor account suspensions, password recovery, role changes and permission updates.",
    icon: "👤",
  },
  {
    title: "System Protection",
    description:
      "Manage security policies, session controls, backups and system protection procedures.",
    icon: "🛡️",
  },
  {
    title: "Security Audit",
    description:
      "Maintain a record of investigations, security decisions and authorised IT actions.",
    icon: "📋",
  },
];

const initialAudit = [
  {
    id: 1,
    action: "Security Monitoring workspace opened",
    user: "IT Security",
    date: "2026-12-01 08:00",
    category: "System",
  },
];

const severityClass = (severity) => severity.toLowerCase().replace(/\s+/g, "-");

function SecurityMonitoring() {
  const [activeSection, setActiveSection] = useState("overview");
  const [alerts, setAlerts] = useState(initialAlerts);
  const [auditLogs, setAuditLogs] = useState(initialAudit);
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [incidentNote, setIncidentNote] = useState("");
  const [settings, setSettings] = useState({
    mfa: true,
    loginAlerts: true,
    sessionTimeout: true,
    restrictedAccessAlerts: true,
    bulkDownloadAlerts: true,
    accountSuspensionAlerts: true,
  });

  const [newAlert, setNewAlert] = useState({
    title: "",
    description: "",
    category: "Login Security",
    severity: "Medium",
    department: "",
  });

  const addAuditLog = (action, category = "Security") => {
    const entry = {
      id: crypto.randomUUID(),
      action,
      user: "IT Security",
      date: new Date().toLocaleString(),
      category,
    };

    setAuditLogs((previous) => [entry, ...previous]);
  };

  const criticalCount = alerts.filter(
    (alert) => alert.severity === "Critical" && alert.status !== "Resolved",
  ).length;

  const openCount = alerts.filter((alert) => alert.status === "Open").length;

  const investigatingCount = alerts.filter(
    (alert) => alert.status === "Investigating",
  ).length;

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      const matchesSearch = [
        alert.id,
        alert.title,
        alert.description,
        alert.department,
        alert.category,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesSeverity =
        severityFilter === "All" || alert.severity === severityFilter;

      const matchesStatus =
        statusFilter === "All" || alert.status === statusFilter;

      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [alerts, search, severityFilter, statusFilter]);

  const updateAlertStatus = (id, status) => {
    setAlerts((previous) =>
      previous.map((alert) => (alert.id === id ? { ...alert, status } : alert)),
    );

    addAuditLog(`Alert ${id} status changed to ${status}`);
    setSelectedAlert((previous) =>
      previous?.id === id ? { ...previous, status } : previous,
    );
  };

  const handleCreateAlert = (event) => {
    event.preventDefault();

    const alert = {
      ...newAlert,
      id: `SEC-${String(alerts.length + 1).padStart(3, "0")}`,
      status: "Open",
      date: new Date().toLocaleString(),
      assignedTo: "IT Security",
    };

    setAlerts((previous) => [alert, ...previous]);

    addAuditLog(`New security alert created: ${alert.title}`);

    setNewAlert({
      title: "",
      description: "",
      category: "Login Security",
      severity: "Medium",
      department: "",
    });

    setActiveSection("alerts");
  };

  const handleSaveNote = () => {
    if (!incidentNote.trim() || !selectedAlert) return;

    addAuditLog(
      `Investigation note added to ${selectedAlert.id}: ${incidentNote}`,
    );

    setIncidentNote("");
    setSelectedAlert(null);
  };

  const updateSetting = (key) => {
    setSettings((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));

    addAuditLog(`Security setting changed: ${key}`, "Settings");
  };

  const menuItems = [
    { id: "overview", label: "Security Overview", icon: "🛡️" },
    { id: "login", label: "Login Monitoring", icon: "🔐" },
    { id: "access", label: "Access Violations", icon: "🚫" },
    { id: "activity", label: "Activity Monitoring", icon: "📊" },
    { id: "alerts", label: "Security Alerts", icon: "🚨" },
    { id: "incidents", label: "Incident Management", icon: "📝" },
    { id: "audit", label: "Security Audit Trail", icon: "📋" },
    { id: "settings", label: "Security Settings", icon: "⚙️" },
  ];

  return (
    <div className="security-monitoring">
      <div className="security-header">
        <div>
          <span className="security-eyebrow">TECHNOLOGY & IT DEPARTMENT</span>
          <h2>Security Monitoring Centre</h2>
          <p>
            Monitor security events, investigate incidents and manage company
            security controls.
          </p>
        </div>

        <span className="security-demo-status">Frontend Preview</span>
      </div>

      <div className="security-layout">
        <aside className="security-sidebar">
          <h3>SECURITY CENTRE</h3>

          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={activeSection === item.id ? "active" : ""}
              onClick={() => {
                setActiveSection(item.id);
                setSelectedAlert(null);
              }}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </aside>

        <main className="security-main">
          {activeSection === "overview" && (
            <>
              <div className="security-section-heading">
                <div>
                  <h3>Security Overview</h3>
                  <p>
                    A central view of recorded security alerts and monitoring
                    activities.
                  </p>
                </div>
              </div>

              <div className="security-stats">
                <div className="security-stat">
                  <span>Total Alerts</span>
                  <strong>{alerts.length}</strong>
                </div>

                <div className="security-stat critical">
                  <span>Critical Incidents</span>
                  <strong>{criticalCount}</strong>
                </div>

                <div className="security-stat">
                  <span>Open Alerts</span>
                  <strong>{openCount}</strong>
                </div>

                <div className="security-stat">
                  <span>Under Investigation</span>
                  <strong>{investigatingCount}</strong>
                </div>
              </div>

              <section className="security-panel">
                <div className="security-panel-heading">
                  <h3>Monitoring Areas</h3>
                  <span>Company-wide IT oversight</span>
                </div>

                <div className="monitoring-grid">
                  {monitoringAreas.map((area) => (
                    <article className="monitoring-card" key={area.title}>
                      <span>{area.icon}</span>
                      <h4>{area.title}</h4>
                      <p>{area.description}</p>
                    </article>
                  ))}
                </div>
              </section>

              <section className="security-panel">
                <div className="security-panel-heading">
                  <h3>Recent Security Alerts</h3>
                  <button
                    type="button"
                    onClick={() => setActiveSection("alerts")}
                  >
                    View all alerts
                  </button>
                </div>

                <AlertTable alerts={alerts.slice(0, 4)} />
              </section>
            </>
          )}

          {activeSection === "login" && (
            <MonitoringPlaceholder
              title="Login Monitoring"
              description="Review authentication-related security events."
              items={[
                "Multiple failed login attempts",
                "Unusual device or location activity",
                "Suspended-account login attempts",
                "Password recovery and account security events",
                "Repeated login failures requiring investigation",
              ]}
            />
          )}

          {activeSection === "access" && (
            <MonitoringPlaceholder
              title="Access Violation Monitoring"
              description="Review attempts to access restricted company resources."
              items={[
                "Unauthorised department access attempts",
                "Attempts to open restricted financial records",
                "Unauthorised role or permission changes",
                "Attempts to access confidential employee records",
                "Suspicious cross-department data access",
              ]}
            />
          )}

          {activeSection === "activity" && (
            <MonitoringPlaceholder
              title="Activity Monitoring"
              description="Review unusual activity involving company records and systems."
              items={[
                "Unusually large downloads or exports",
                "Unexpected bulk record access",
                "Suspicious internal record sharing",
                "Unusual changes to company information",
                "Unusual account activity patterns",
              ]}
            />
          )}

          {activeSection === "alerts" && (
            <>
              <div className="security-section-heading">
                <div>
                  <h3>Security Alerts</h3>
                  <p>Search, filter and review recorded security alerts.</p>
                </div>
              </div>

              <div className="security-filters">
                <input
                  type="search"
                  placeholder="Search alerts..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />

                <select
                  value={severityFilter}
                  onChange={(event) => setSeverityFilter(event.target.value)}
                >
                  <option>All</option>
                  <option>Critical</option>
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option>All</option>
                  <option>Open</option>
                  <option>Investigating</option>
                  <option>Escalated</option>
                  <option>Resolved</option>
                </select>
              </div>

              <div className="security-panel">
                <AlertTable alerts={filteredAlerts} />
              </div>

              <section className="security-panel">
                <h3>Create Security Alert</h3>

                <form className="security-form" onSubmit={handleCreateAlert}>
                  <input
                    required
                    placeholder="Alert title"
                    value={newAlert.title}
                    onChange={(event) =>
                      setNewAlert({
                        ...newAlert,
                        title: event.target.value,
                      })
                    }
                  />

                  <textarea
                    required
                    placeholder="Describe the security concern"
                    value={newAlert.description}
                    onChange={(event) =>
                      setNewAlert({
                        ...newAlert,
                        description: event.target.value,
                      })
                    }
                  />

                  <select
                    value={newAlert.category}
                    onChange={(event) =>
                      setNewAlert({
                        ...newAlert,
                        category: event.target.value,
                      })
                    }
                  >
                    <option>Login Security</option>
                    <option>Access Violation</option>
                    <option>Data Activity</option>
                    <option>Account Security</option>
                    <option>System Security</option>
                  </select>

                  <select
                    value={newAlert.severity}
                    onChange={(event) =>
                      setNewAlert({
                        ...newAlert,
                        severity: event.target.value,
                      })
                    }
                  >
                    <option>Critical</option>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>

                  <input
                    required
                    placeholder="Affected department"
                    value={newAlert.department}
                    onChange={(event) =>
                      setNewAlert({
                        ...newAlert,
                        department: event.target.value,
                      })
                    }
                  />

                  <button type="submit">Create Security Alert</button>
                </form>
              </section>
            </>
          )}

          {activeSection === "incidents" && (
            <>
              <div className="security-section-heading">
                <div>
                  <h3>Incident Management</h3>
                  <p>
                    Investigate alerts, record findings and update incident
                    status.
                  </p>
                </div>
              </div>

              <div className="security-panel">
                <AlertTable
                  alerts={alerts.filter((alert) => alert.status !== "Resolved")}
                  onSelect={setSelectedAlert}
                />
              </div>

              {selectedAlert && (
                <section className="security-panel incident-detail">
                  <h3>{selectedAlert.title}</h3>
                  <p>{selectedAlert.description}</p>

                  <div className="incident-information">
                    <span>
                      <strong>Reference:</strong> {selectedAlert.id}
                    </span>
                    <span>
                      <strong>Department:</strong> {selectedAlert.department}
                    </span>
                    <span>
                      <strong>Severity:</strong> {selectedAlert.severity}
                    </span>
                    <span>
                      <strong>Status:</strong> {selectedAlert.status}
                    </span>
                    <span>
                      <strong>Assigned to:</strong> {selectedAlert.assignedTo}
                    </span>
                  </div>

                  <label htmlFor="incident-note">Investigation notes</label>

                  <textarea
                    id="incident-note"
                    value={incidentNote}
                    onChange={(event) => setIncidentNote(event.target.value)}
                    placeholder="Record investigation findings..."
                  />

                  <div className="security-actions">
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      disabled={!incidentNote.trim()}
                    >
                      Save Investigation Note
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateAlertStatus(selectedAlert.id, "Investigating")
                      }
                    >
                      Mark Investigating
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateAlertStatus(selectedAlert.id, "Escalated")
                      }
                    >
                      Escalate Incident
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateAlertStatus(selectedAlert.id, "Resolved")
                      }
                    >
                      Resolve Incident
                    </button>
                  </div>
                </section>
              )}
            </>
          )}

          {activeSection === "audit" && (
            <>
              <div className="security-section-heading">
                <div>
                  <h3>Security Audit Trail</h3>
                  <p>Review actions recorded during this frontend session.</p>
                </div>
              </div>

              <div className="security-panel">
                <div className="security-table-wrap">
                  <table className="security-table">
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>User</th>
                        <th>Category</th>
                        <th>Date & Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td>{log.action}</td>
                          <td>{log.user}</td>
                          <td>{log.category}</td>
                          <td>{log.date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeSection === "settings" && (
            <>
              <div className="security-section-heading">
                <div>
                  <h3>Security Settings</h3>
                  <p>
                    Configure the intended security policies for the company
                    system.
                  </p>
                </div>
              </div>

              <div className="security-panel">
                {[
                  [
                    "mfa",
                    "Multi-Factor Authentication",
                    "Require an additional identity verification step.",
                  ],
                  [
                    "loginAlerts",
                    "Login Security Alerts",
                    "Flag suspicious and repeated failed login attempts.",
                  ],
                  [
                    "sessionTimeout",
                    "Session Timeout",
                    "Require inactive sessions to expire.",
                  ],
                  [
                    "restrictedAccessAlerts",
                    "Restricted Access Alerts",
                    "Flag attempts to open unauthorised resources.",
                  ],
                  [
                    "bulkDownloadAlerts",
                    "Bulk Download Alerts",
                    "Flag unusually large downloads and exports.",
                  ],
                  [
                    "accountSuspensionAlerts",
                    "Suspended Account Alerts",
                    "Flag login attempts involving suspended accounts.",
                  ],
                ].map(([key, title, description]) => (
                  <div className="security-setting" key={key}>
                    <div>
                      <h4>{title}</h4>
                      <p>{description}</p>
                    </div>

                    <label className="security-toggle">
                      <input
                        type="checkbox"
                        checked={settings[key]}
                        onChange={() => updateSetting(key)}
                      />
                      <span />
                    </label>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="security-disclaimer">
            <strong>Security implementation notice</strong>
            <p>
              This is a frontend demonstration. Alerts and audit entries shown
              here are sample or locally generated records, not live security
              detections. Actual authentication monitoring, device and location
              checks, access enforcement, persistent audit records, alert
              delivery and security settings will require the secure company
              backend.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

function AlertTable({ alerts, onSelect }) {
  if (!alerts.length) {
    return (
      <p className="security-empty">No alerts match the selected filters.</p>
    );
  }

  return (
    <div className="security-table-wrap">
      <table className="security-table">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Security Alert</th>
            <th>Department</th>
            <th>Severity</th>
            <th>Status</th>
            {onSelect && <th>Action</th>}
          </tr>
        </thead>

        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id}>
              <td>{alert.id}</td>
              <td>
                <strong>{alert.title}</strong>
                <small>{alert.date}</small>
              </td>
              <td>{alert.department}</td>
              <td>
                <span
                  className={`security-severity ${severityClass(
                    alert.severity,
                  )}`}
                >
                  {alert.severity}
                </span>
              </td>
              <td>
                <span
                  className={`security-status ${severityClass(alert.status)}`}
                >
                  {alert.status}
                </span>
              </td>
              {onSelect && (
                <td>
                  <button
                    type="button"
                    className="security-small-button"
                    onClick={() => onSelect(alert)}
                  >
                    Investigate
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MonitoringPlaceholder({ title, description, items }) {
  return (
    <>
      <div className="security-section-heading">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </div>

      <div className="security-panel">
        <div className="monitoring-detail-list">
          {items.map((item) => (
            <div key={item}>
              <span>◈</span>
              <p>{item}</p>
              <small>Backend monitoring required</small>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default SecurityMonitoring;
