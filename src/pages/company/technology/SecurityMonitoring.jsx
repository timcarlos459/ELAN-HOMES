import { useMemo, useState } from "react";
import "./SecurityMonitoring.css";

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
    notes: [],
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
    notes: [],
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
    notes: [],
  },
];

const initialLoginEvents = [
  {
    id: "LOG-001",
    employee: "Sample Employee One",
    email: "employee1@example.com",
    department: "Finance & Accounts",
    eventType: "Multiple Failed Attempts",
    source: "Company Login",
    device: "Windows Desktop",
    location: "Nairobi, Kenya",
    timestamp: "2026-12-04 08:42",
    risk: "High",
    status: "New",
    attempts: 6,
    notes: [],
  },
  {
    id: "LOG-002",
    employee: "Sample Employee Two",
    email: "employee2@example.com",
    department: "Property & Accommodation",
    eventType: "Successful Login",
    source: "Company Login",
    device: "Android Mobile",
    location: "Nairobi, Kenya",
    timestamp: "2026-12-04 09:10",
    risk: "Low",
    status: "Reviewed",
    attempts: 1,
    notes: [],
  },
  {
    id: "LOG-003",
    employee: "Sample Employee Three",
    email: "employee3@example.com",
    department: "Marketing",
    eventType: "Unusual Login Location",
    source: "Company Login",
    device: "Unknown Device",
    location: "Unverified Location",
    timestamp: "2026-12-04 10:25",
    risk: "Critical",
    status: "Under Investigation",
    attempts: 2,
    notes: [],
  },
];

const initialAccessEvents = [
  {
    id: "ACC-001",
    employee: "Sample Employee One",
    email: "employee1@example.com",
    department: "Marketing",
    attemptedDepartment: "Finance & Accounts",
    resource: "Confidential Financial Reports",
    eventType: "Restricted Department Access",
    date: "2026-12-04 09:25",
    ipAddress: "Sample IP Address",
    device: "Windows Desktop",
    severity: "Critical",
    status: "New",
    description:
      "An employee account attempted to access confidential financial reports outside its assigned department.",
    notes: [],
  },
  {
    id: "ACC-002",
    employee: "Sample Employee Two",
    email: "employee2@example.com",
    department: "Property & Accommodation",
    attemptedDepartment: "Human Resources",
    resource: "Confidential Employee Records",
    eventType: "Unauthorised Record Access",
    date: "2026-12-04 10:15",
    ipAddress: "Sample IP Address",
    device: "Android Mobile",
    severity: "High",
    status: "Under Investigation",
    description:
      "An account attempted to open restricted employee information.",
    notes: [],
  },
  {
    id: "ACC-003",
    employee: "Sample Employee Three",
    email: "employee3@example.com",
    department: "Finance & Accounts",
    attemptedDepartment: "Finance & Accounts",
    resource: "Payment Reconciliation Records",
    eventType: "Unauthorised Function Access",
    date: "2026-12-04 11:40",
    ipAddress: "Sample IP Address",
    device: "Unknown Device",
    severity: "Medium",
    status: "Reviewed",
    description:
      "An account attempted to access a function outside its assigned permissions.",
    notes: [],
  },
];

const initialActivityEvents = [
  {
    id: "ACT-001",
    employee: "Sample Employee One",
    email: "employee1@example.com",
    department: "Finance & Accounts",
    activityType: "Bulk Data Export",
    resource: "Financial Transaction Records",
    description:
      "An unusually large export of financial transaction records was recorded.",
    date: "2026-12-04 08:55",
    device: "Windows Desktop",
    ipAddress: "Sample IP Address",
    recordsAffected: 850,
    risk: "Critical",
    status: "New",
    notes: [],
  },
  {
    id: "ACT-002",
    employee: "Sample Employee Two",
    email: "employee2@example.com",
    department: "Property & Accommodation",
    activityType: "Unusual Record Access",
    resource: "Property Owner Records",
    description:
      "Repeated access to a large number of owner records requires review.",
    date: "2026-12-04 10:20",
    device: "Android Mobile",
    ipAddress: "Sample IP Address",
    recordsAffected: 120,
    risk: "High",
    status: "Under Investigation",
    notes: [],
  },
  {
    id: "ACT-003",
    employee: "Sample Employee Three",
    email: "employee3@example.com",
    department: "Marketing",
    activityType: "Unusual Record Sharing",
    resource: "Marketing Campaign Documents",
    description:
      "A record was shared with a department that was not expected to receive it.",
    date: "2026-12-04 11:05",
    device: "Unknown Device",
    ipAddress: "Sample IP Address",
    recordsAffected: 1,
    risk: "Medium",
    status: "Reviewed",
    notes: [],
  },
  {
    id: "ACT-004",
    employee: "Sample Employee One",
    email: "employee1@example.com",
    department: "Finance & Accounts",
    activityType: "Repeated Record Changes",
    resource: "Department Budget Records",
    description:
      "Repeated changes to department budget records require verification.",
    date: "2026-12-04 12:15",
    device: "Windows Desktop",
    ipAddress: "Sample IP Address",
    recordsAffected: 14,
    risk: "Medium",
    status: "New",
    notes: [],
  },
];

const initialAccountEvents = [
  {
    id: "ACCSEC-001",
    employee: "Sample Employee One",
    email: "employee1@example.com",
    department: "Finance & Accounts",
    eventType: "Password Reset Request",
    description:
      "A password reset request was recorded. Identity verification is required before approval.",
    date: "2026-12-04 08:35",
    accountStatus: "Active",
    previousValue: "Password unavailable",
    newValue: "Reset requested",
    risk: "Medium",
    status: "New",
    notes: [],
  },
  {
    id: "ACCSEC-002",
    employee: "Sample Employee Two",
    email: "employee2@example.com",
    department: "Property & Accommodation",
    eventType: "Suspended Account Login Attempt",
    description:
      "A login attempt was recorded against an account marked as suspended.",
    date: "2026-12-04 09:50",
    accountStatus: "Suspended",
    previousValue: "Active",
    newValue: "Suspended",
    risk: "Critical",
    status: "Under Investigation",
    notes: [],
  },
  {
    id: "ACCSEC-003",
    employee: "Sample Employee Three",
    email: "employee3@example.com",
    department: "Marketing",
    eventType: "Permission Change",
    description:
      "A change to an employee's access permissions was recorded and requires authorisation review.",
    date: "2026-12-04 11:15",
    accountStatus: "Active",
    previousValue: "Marketing Assistant",
    newValue: "Marketing Officer",
    risk: "High",
    status: "New",
    notes: [],
  },
];

const initialProtectionPolicies = [
  {
    id: "POL-001",
    title: "Multi-Factor Authentication",
    description:
      "Require additional identity verification for employee accounts.",
    category: "Account Protection",
    enabled: true,
    priority: "Critical",
  },
  {
    id: "POL-002",
    title: "Automatic Session Timeout",
    description: "End inactive sessions after the configured period.",
    category: "Session Protection",
    enabled: true,
    priority: "High",
  },
  {
    id: "POL-003",
    title: "Encrypted Data Storage",
    description:
      "Require encryption for company information stored by the system.",
    category: "Data Protection",
    enabled: true,
    priority: "Critical",
  },
  {
    id: "POL-004",
    title: "Encrypted Data Transmission",
    description:
      "Require secure encrypted connections when information is transmitted.",
    category: "Data Protection",
    enabled: true,
    priority: "Critical",
  },
  {
    id: "POL-005",
    title: "Automatic Backup Monitoring",
    description:
      "Track scheduled backup runs and flag missed or failed backups.",
    category: "Backup Protection",
    enabled: true,
    priority: "High",
  },
  {
    id: "POL-006",
    title: "Recovery Approval",
    description:
      "Require authorised approval before a recovery operation is performed.",
    category: "Recovery Protection",
    enabled: true,
    priority: "High",
  },
];

// Corrected: descriptions and investigation notes are separate.
const initialBackupRecords = [
  {
    id: "BKP-001",
    name: "Company Data Backup",
    scope: "Company-wide",
    type: "Scheduled",
    date: "2026-12-03 23:00",
    status: "Completed",
    owner: "Technology & IT",
    description: "Illustrative backup record.",
    notes: [],
  },
  {
    id: "BKP-002",
    name: "Finance Records Backup",
    scope: "Finance & Accounts",
    type: "Scheduled",
    date: "2026-12-04 01:00",
    status: "Completed",
    owner: "Technology & IT",
    description: "Illustrative backup record.",
    notes: [],
  },
  {
    id: "BKP-003",
    name: "Employee Records Backup",
    scope: "Human Resources",
    type: "Manual",
    date: "2026-12-04 02:30",
    status: "Under Review",
    owner: "Technology & IT",
    description: "Illustrative backup record.",
    notes: [],
  },
];

const initialRecoveryRequests = [
  {
    id: "REC-001",
    title: "Restore Finance Records",
    department: "Finance & Accounts",
    requestedBy: "Sample Employee One",
    reason: "Request to restore a previous version of a financial record.",
    priority: "High",
    status: "Pending Approval",
    date: "2026-12-04",
    notes: [],
  },
];

const initialSessions = [
  {
    id: "SES-001",
    employee: "Sample Employee One",
    department: "Finance & Accounts",
    device: "Windows Desktop",
    location: "Nairobi, Kenya",
    lastActivity: "2026-12-04 08:42",
    status: "Active",
  },
  {
    id: "SES-002",
    employee: "Sample Employee Two",
    department: "Property & Accommodation",
    device: "Android Mobile",
    location: "Nairobi, Kenya",
    lastActivity: "2026-12-04 09:10",
    status: "Active",
  },
  {
    id: "SES-003",
    employee: "Sample Employee Three",
    department: "Marketing",
    device: "Unknown Device",
    location: "Unverified Location",
    lastActivity: "2026-12-04 10:25",
    status: "Flagged",
  },
];

const monitoringAreas = [
  {
    title: "Login Monitoring",
    description:
      "Monitor failed logins, unusual devices, unfamiliar locations and suspended-account login attempts.",
    icon: "🔐",
    section: "login",
  },
  {
    title: "Access Violations",
    description:
      "Identify attempts to access restricted departments, confidential records and unauthorised functions.",
    icon: "🚫",
    section: "access",
  },
  {
    title: "Activity Monitoring",
    description:
      "Review unusual downloads, bulk exports, record sharing and unexpected account activity.",
    icon: "📊",
    section: "activity",
  },
  {
    title: "Account Security",
    description:
      "Monitor account suspensions, password recovery, role changes and permission updates.",
    icon: "👤",
    section: "account",
  },
  {
    title: "System Protection",
    description:
      "Manage protection policies, sessions, backup records and recovery requests.",
    icon: "🛡️",
    section: "protection",
  },
  {
    title: "Security Audit",
    description:
      "Maintain a record of investigations, security decisions and authorised IT actions.",
    icon: "📋",
    section: "audit",
  },
];

const initialAudit = [
  {
    id: "AUD-001",
    action: "Security Monitoring workspace opened",
    user: "IT Security",
    date: "2026-12-01 08:00",
    category: "System",
  },
];

const severityClass = (value = "") =>
  String(value).toLowerCase().replace(/\s+/g, "-");

const createId = (prefix) =>
  `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const createNote = (text) => ({
  id: createId("NOTE"),
  text: text.trim(),
  author: "IT Security",
  date: new Date().toLocaleString(),
});

function SecurityMonitoring({ scope = "department" }) {
  const isCompanyWide = scope === "company";
  const [activeSection, setActiveSection] = useState("overview");

  const [alerts, setAlerts] = useState(initialAlerts);
  const [loginEvents, setLoginEvents] = useState(initialLoginEvents);
  const [accessEvents, setAccessEvents] = useState(initialAccessEvents);
  const [activityEvents, setActivityEvents] = useState(initialActivityEvents);
  const [accountEvents, setAccountEvents] = useState(initialAccountEvents);
  const [auditLogs, setAuditLogs] = useState(initialAudit);

  const [protectionPolicies, setProtectionPolicies] = useState(
    initialProtectionPolicies,
  );
  const [backupRecords, setBackupRecords] = useState(initialBackupRecords);
  const [recoveryRequests, setRecoveryRequests] = useState(
    initialRecoveryRequests,
  );
  const [sessions, setSessions] = useState(initialSessions);

  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState("15");
  const [backupFrequency, setBackupFrequency] = useState("Daily");
  const [backupRetention, setBackupRetention] = useState("30");

  const [backupForm, setBackupForm] = useState({
    name: "",
    scope: "Company-wide",
    type: "Manual",
    notes: "",
  });

  const [recoveryForm, setRecoveryForm] = useState({
    title: "",
    department: "",
    requestedBy: "",
    reason: "",
    priority: "Medium",
  });

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loginSearch, setLoginSearch] = useState("");
  const [loginRiskFilter, setLoginRiskFilter] = useState("All");
  const [loginStatusFilter, setLoginStatusFilter] = useState("All");

  const [accessSearch, setAccessSearch] = useState("");
  const [accessSeverityFilter, setAccessSeverityFilter] = useState("All");
  const [accessStatusFilter, setAccessStatusFilter] = useState("All");

  const [activitySearch, setActivitySearch] = useState("");
  const [activityRiskFilter, setActivityRiskFilter] = useState("All");
  const [activityStatusFilter, setActivityStatusFilter] = useState("All");

  const [accountSearch, setAccountSearch] = useState("");
  const [accountRiskFilter, setAccountRiskFilter] = useState("All");
  const [accountStatusFilter, setAccountStatusFilter] = useState("All");

  const [selectedAlert, setSelectedAlert] = useState(null);
  const [selectedLoginEvent, setSelectedLoginEvent] = useState(null);
  const [selectedAccessEvent, setSelectedAccessEvent] = useState(null);
  const [selectedActivityEvent, setSelectedActivityEvent] = useState(null);
  const [selectedAccountEvent, setSelectedAccountEvent] = useState(null);
  const [selectedBackup, setSelectedBackup] = useState(null);
  const [selectedRecovery, setSelectedRecovery] = useState(null);

  const [incidentNote, setIncidentNote] = useState("");
  const [loginNote, setLoginNote] = useState("");
  const [accessNote, setAccessNote] = useState("");
  const [activityNote, setActivityNote] = useState("");
  const [accountNote, setAccountNote] = useState("");
  const [backupNote, setBackupNote] = useState("");
  const [recoveryNote, setRecoveryNote] = useState("");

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
    setAuditLogs((previous) => [
      {
        id: createId("AUD"),
        action,
        user: "IT Security",
        date: new Date().toLocaleString(),
        category,
      },
      ...previous,
    ]);
  };

  const criticalCount = alerts.filter(
    (alert) => alert.severity === "Critical" && alert.status !== "Resolved",
  ).length;

  const openCount = alerts.filter((alert) => alert.status === "Open").length;

  const investigatingCount = alerts.filter(
    (alert) => alert.status === "Investigating",
  ).length;

  const filteredAlerts = useMemo(
    () =>
      alerts.filter((alert) => {
        const searchable = [
          alert.id,
          alert.title,
          alert.description,
          alert.department,
          alert.category,
        ]
          .join(" ")
          .toLowerCase();

        return (
          searchable.includes(search.toLowerCase()) &&
          (severityFilter === "All" || alert.severity === severityFilter) &&
          (statusFilter === "All" || alert.status === statusFilter)
        );
      }),
    [alerts, search, severityFilter, statusFilter],
  );

  const filteredLoginEvents = useMemo(
    () =>
      loginEvents.filter((event) => {
        const searchable = [
          event.id,
          event.employee,
          event.email,
          event.department,
          event.eventType,
          event.device,
          event.location,
        ]
          .join(" ")
          .toLowerCase();

        return (
          searchable.includes(loginSearch.toLowerCase()) &&
          (loginRiskFilter === "All" || event.risk === loginRiskFilter) &&
          (loginStatusFilter === "All" || event.status === loginStatusFilter)
        );
      }),
    [loginEvents, loginSearch, loginRiskFilter, loginStatusFilter],
  );

  const filteredAccessEvents = useMemo(
    () =>
      accessEvents.filter((event) => {
        const searchable = [
          event.id,
          event.employee,
          event.email,
          event.department,
          event.attemptedDepartment,
          event.resource,
          event.eventType,
          event.description,
        ]
          .join(" ")
          .toLowerCase();

        return (
          searchable.includes(accessSearch.toLowerCase()) &&
          (accessSeverityFilter === "All" ||
            event.severity === accessSeverityFilter) &&
          (accessStatusFilter === "All" || event.status === accessStatusFilter)
        );
      }),
    [accessEvents, accessSearch, accessSeverityFilter, accessStatusFilter],
  );

  const filteredActivityEvents = useMemo(
    () =>
      activityEvents.filter((event) => {
        const searchable = [
          event.id,
          event.employee,
          event.email,
          event.department,
          event.activityType,
          event.resource,
          event.description,
          event.device,
        ]
          .join(" ")
          .toLowerCase();

        return (
          searchable.includes(activitySearch.toLowerCase()) &&
          (activityRiskFilter === "All" || event.risk === activityRiskFilter) &&
          (activityStatusFilter === "All" ||
            event.status === activityStatusFilter)
        );
      }),
    [activityEvents, activitySearch, activityRiskFilter, activityStatusFilter],
  );

  const filteredAccountEvents = useMemo(
    () =>
      accountEvents.filter((event) => {
        const searchable = [
          event.id,
          event.employee,
          event.email,
          event.department,
          event.eventType,
          event.description,
          event.accountStatus,
          event.previousValue,
          event.newValue,
        ]
          .join(" ")
          .toLowerCase();

        return (
          searchable.includes(accountSearch.toLowerCase()) &&
          (accountRiskFilter === "All" || event.risk === accountRiskFilter) &&
          (accountStatusFilter === "All" ||
            event.status === accountStatusFilter)
        );
      }),
    [accountEvents, accountSearch, accountRiskFilter, accountStatusFilter],
  );

  const updateEvent = (setter, id, status, category, selectSetter) => {
    setter((previous) =>
      previous.map((event) => (event.id === id ? { ...event, status } : event)),
    );

    selectSetter((previous) =>
      previous?.id === id ? { ...previous, status } : previous,
    );

    addAuditLog(`${id} marked as ${status}`, category);
  };

  const saveEventNote = (
    setter,
    selected,
    setSelected,
    noteText,
    setNote,
    category,
  ) => {
    if (!noteText.trim() || !selected) return;

    const note = createNote(noteText);
    const id = selected.id;

    setter((previous) =>
      previous.map((event) =>
        event.id === id
          ? { ...event, notes: [...(event.notes || []), note] }
          : event,
      ),
    );

    setSelected((previous) =>
      previous?.id === id
        ? { ...previous, notes: [...(previous.notes || []), note] }
        : previous,
    );

    addAuditLog(`Investigation note added to ${id}`, category);
    setNote("");
  };

  const updateAlertStatus = (id, status) => {
    setAlerts((previous) =>
      previous.map((alert) => (alert.id === id ? { ...alert, status } : alert)),
    );

    setSelectedAlert((previous) =>
      previous?.id === id ? { ...previous, status } : previous,
    );

    addAuditLog(`Alert ${id} status changed to ${status}`);
  };

  const saveAlertNote = () => {
    if (!incidentNote.trim() || !selectedAlert) return;

    const note = createNote(incidentNote);
    const id = selectedAlert.id;

    setAlerts((previous) =>
      previous.map((alert) =>
        alert.id === id
          ? { ...alert, notes: [...(alert.notes || []), note] }
          : alert,
      ),
    );

    setSelectedAlert((previous) =>
      previous?.id === id
        ? { ...previous, notes: [...(previous.notes || []), note] }
        : previous,
    );

    addAuditLog(
      `Investigation note added to security alert ${id}`,
      "Incident Management",
    );

    setIncidentNote("");
  };

  const updateLoginStatus = (id, status) =>
    updateEvent(
      setLoginEvents,
      id,
      status,
      "Login Monitoring",
      setSelectedLoginEvent,
    );

  const saveLoginNote = () =>
    saveEventNote(
      setLoginEvents,
      selectedLoginEvent,
      setSelectedLoginEvent,
      loginNote,
      setLoginNote,
      "Login Monitoring",
    );

  const updateAccessStatus = (id, status) =>
    updateEvent(
      setAccessEvents,
      id,
      status,
      "Access Violations",
      setSelectedAccessEvent,
    );

  const saveAccessNote = () =>
    saveEventNote(
      setAccessEvents,
      selectedAccessEvent,
      setSelectedAccessEvent,
      accessNote,
      setAccessNote,
      "Access Violations",
    );

  const updateActivityStatus = (id, status) =>
    updateEvent(
      setActivityEvents,
      id,
      status,
      "Activity Monitoring",
      setSelectedActivityEvent,
    );

  const saveActivityNote = () =>
    saveEventNote(
      setActivityEvents,
      selectedActivityEvent,
      setSelectedActivityEvent,
      activityNote,
      setActivityNote,
      "Activity Monitoring",
    );

  const updateAccountStatus = (id, status) =>
    updateEvent(
      setAccountEvents,
      id,
      status,
      "Account Security",
      setSelectedAccountEvent,
    );

  const saveAccountNote = () =>
    saveEventNote(
      setAccountEvents,
      selectedAccountEvent,
      setSelectedAccountEvent,
      accountNote,
      setAccountNote,
      "Account Security",
    );

  const handleCreateAlert = (event) => {
    event.preventDefault();

    const alert = {
      ...newAlert,
      id: createId("SEC"),
      status: "Open",
      date: new Date().toLocaleString(),
      assignedTo: "IT Security",
      notes: [],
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

  const updateSetting = (key) => {
    setSettings((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));

    addAuditLog(`Security setting changed: ${key}`, "Settings");
  };

  // SYSTEM PROTECTION ACTIONS

  const toggleProtectionPolicy = (id) => {
    const policy = protectionPolicies.find((item) => item.id === id);

    setProtectionPolicies((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item,
      ),
    );

    addAuditLog(
      `${policy?.title || id} protection policy ${
        policy?.enabled ? "disabled" : "enabled"
      }`,
      "System Protection",
    );
  };

  const updateSessionStatus = (id, status) => {
    setSessions((previous) =>
      previous.map((session) =>
        session.id === id ? { ...session, status } : session,
      ),
    );

    addAuditLog(`Session ${id} marked as ${status}`, "Session Protection");
  };

  // Corrected: backup descriptions are stored separately from notes.
  const handleCreateBackup = (event) => {
    event.preventDefault();

    const record = {
      ...backupForm,
      id: createId("BKP"),
      date: new Date().toLocaleString(),
      status: "Recorded",
      owner: "Technology & IT",
      description: backupForm.notes,
      notes: [],
    };

    setBackupRecords((previous) => [record, ...previous]);

    addAuditLog(`Backup record created: ${record.name}`, "Backup Protection");

    setBackupForm({
      name: "",
      scope: "Company-wide",
      type: "Manual",
      notes: "",
    });
  };

  const updateBackupStatus = (id, status) => {
    setBackupRecords((previous) =>
      previous.map((record) =>
        record.id === id ? { ...record, status } : record,
      ),
    );

    setSelectedBackup((previous) =>
      previous?.id === id ? { ...previous, status } : previous,
    );

    addAuditLog(`Backup record ${id} marked as ${status}`, "Backup Protection");
  };

  const handleCreateRecovery = (event) => {
    event.preventDefault();

    const request = {
      ...recoveryForm,
      id: createId("REC"),
      status: "Pending Approval",
      date: new Date().toLocaleDateString(),
      notes: [],
    };

    setRecoveryRequests((previous) => [request, ...previous]);

    addAuditLog(
      `Recovery request created: ${request.title}`,
      "Recovery Protection",
    );

    setRecoveryForm({
      title: "",
      department: "",
      requestedBy: "",
      reason: "",
      priority: "Medium",
    });
  };

  const updateRecoveryStatus = (id, status) => {
    setRecoveryRequests((previous) =>
      previous.map((request) =>
        request.id === id ? { ...request, status } : request,
      ),
    );

    setSelectedRecovery((previous) =>
      previous?.id === id ? { ...previous, status } : previous,
    );

    addAuditLog(
      `Recovery request ${id} marked as ${status}`,
      "Recovery Protection",
    );
  };

  // Corrected: backup notes are always handled as an array.
  const saveBackupNote = () => {
    if (!backupNote.trim() || !selectedBackup) return;

    const note = createNote(backupNote);
    const id = selectedBackup.id;

    setBackupRecords((previous) =>
      previous.map((record) =>
        record.id === id
          ? { ...record, notes: [...(record.notes || []), note] }
          : record,
      ),
    );

    setSelectedBackup((previous) =>
      previous?.id === id
        ? { ...previous, notes: [...(previous.notes || []), note] }
        : previous,
    );

    addAuditLog(`Backup note added to ${id}`, "Backup Protection");
    setBackupNote("");
  };

  const saveRecoveryNote = () => {
    if (!recoveryNote.trim() || !selectedRecovery) return;

    const note = createNote(recoveryNote);
    const id = selectedRecovery.id;

    setRecoveryRequests((previous) =>
      previous.map((request) =>
        request.id === id
          ? { ...request, notes: [...(request.notes || []), note] }
          : request,
      ),
    );

    setSelectedRecovery((previous) =>
      previous?.id === id
        ? { ...previous, notes: [...(previous.notes || []), note] }
        : previous,
    );

    addAuditLog(`Recovery note added to ${id}`, "Recovery Protection");
    setRecoveryNote("");
  };

  const menuItems = [
    { id: "overview", label: "Security Overview", icon: "🛡️" },
    { id: "login", label: "Login Monitoring", icon: "🔐" },
    { id: "access", label: "Access Violations", icon: "🚫" },
    { id: "activity", label: "Activity Monitoring", icon: "📊" },
    { id: "account", label: "Account Security", icon: "👤" },
    { id: "protection", label: "System Protection", icon: "🛡️" },
    { id: "alerts", label: "Security Alerts", icon: "🚨" },
    { id: "incidents", label: "Incident Management", icon: "📝" },
    { id: "audit", label: "Security Audit Trail", icon: "📋" },
    { id: "settings", label: "Security Settings", icon: "⚙️" },
  ];

  const clearSelections = () => {
    setSelectedAlert(null);
    setSelectedLoginEvent(null);
    setSelectedAccessEvent(null);
    setSelectedActivityEvent(null);
    setSelectedAccountEvent(null);
    setSelectedBackup(null);
    setSelectedRecovery(null);
  };

  return (
    <div className="security-monitoring">
      <div className="security-header">
        <div>
          <span className="security-eyebrow">
            {isCompanyWide
              ? "COMPANY-WIDE SECURITY OVERSIGHT"
              : "TECHNOLOGY & IT DEPARTMENT"}
          </span>

          <h2>
            {isCompanyWide
              ? "IT Security Centre"
              : "Security Monitoring Centre"}
          </h2>

          <p>
            {isCompanyWide
              ? "Monitor security events, access risks and incidents across all nine ÉLAN HOMES departments."
              : "Monitor security events, investigate incidents and manage company security controls."}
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
                clearSelections();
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
              <SectionHeading
                title="Security Overview"
                description="A central view of recorded security alerts and monitoring activities."
              />

              <div className="security-stats">
                <Stat label="Total Alerts" value={alerts.length} />
                <Stat
                  label="Critical Incidents"
                  value={criticalCount}
                  critical
                />
                <Stat label="Open Alerts" value={openCount} />
                <Stat label="Under Investigation" value={investigatingCount} />
              </div>

              <section className="security-panel">
                <PanelHeading
                  title="Monitoring Areas"
                  subtitle="Company-wide IT oversight"
                />

                <div className="monitoring-grid">
                  {monitoringAreas.map((area) => (
                    <button
                      type="button"
                      className="monitoring-card"
                      key={area.title}
                      onClick={() => setActiveSection(area.section)}
                    >
                      <span>{area.icon}</span>
                      <h4>{area.title}</h4>
                      <p>{area.description}</p>
                      <small>Open workspace →</small>
                    </button>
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
            <EventWorkspace
              title="Login Monitoring"
              description="Review recorded login events, identify suspicious activity and document investigations."
              events={filteredLoginEvents}
              allEvents={loginEvents}
              selectedEvent={selectedLoginEvent}
              onSelect={setSelectedLoginEvent}
              search={loginSearch}
              onSearch={setLoginSearch}
              filter={loginRiskFilter}
              onFilter={setLoginRiskFilter}
              filterLabel="All risk levels"
              filterOptions={["Critical", "High", "Medium", "Low"]}
              statusFilter={loginStatusFilter}
              onStatusFilter={setLoginStatusFilter}
              onUpdateStatus={updateLoginStatus}
              note={loginNote}
              onNoteChange={setLoginNote}
              onSaveNote={saveLoginNote}
              type="login"
            />
          )}

          {activeSection === "access" && (
            <EventWorkspace
              title="Access Violation Monitoring"
              description="Review attempted access to restricted departments, confidential records and functions outside assigned permissions."
              events={filteredAccessEvents}
              allEvents={accessEvents}
              selectedEvent={selectedAccessEvent}
              onSelect={setSelectedAccessEvent}
              search={accessSearch}
              onSearch={setAccessSearch}
              filter={accessSeverityFilter}
              onFilter={setAccessSeverityFilter}
              filterLabel="All severity levels"
              filterOptions={["Critical", "High", "Medium", "Low"]}
              statusFilter={accessStatusFilter}
              onStatusFilter={setAccessStatusFilter}
              onUpdateStatus={updateAccessStatus}
              note={accessNote}
              onNoteChange={setAccessNote}
              onSaveNote={saveAccessNote}
              type="access"
            />
          )}

          {activeSection === "activity" && (
            <EventWorkspace
              title="Activity Monitoring"
              description="Review unusual employee activity involving company records, downloads, exports, sharing and repeated changes."
              events={filteredActivityEvents}
              allEvents={activityEvents}
              selectedEvent={selectedActivityEvent}
              onSelect={setSelectedActivityEvent}
              search={activitySearch}
              onSearch={setActivitySearch}
              filter={activityRiskFilter}
              onFilter={setActivityRiskFilter}
              filterLabel="All risk levels"
              filterOptions={["Critical", "High", "Medium", "Low"]}
              statusFilter={activityStatusFilter}
              onStatusFilter={setActivityStatusFilter}
              onUpdateStatus={updateActivityStatus}
              note={activityNote}
              onNoteChange={setActivityNote}
              onSaveNote={saveActivityNote}
              type="activity"
            />
          )}

          {activeSection === "account" && (
            <EventWorkspace
              title="Account Security Monitoring"
              description="Review password recovery requests, suspended-account activity, account status changes, role changes and permission updates."
              events={filteredAccountEvents}
              allEvents={accountEvents}
              selectedEvent={selectedAccountEvent}
              onSelect={setSelectedAccountEvent}
              search={accountSearch}
              onSearch={setAccountSearch}
              filter={accountRiskFilter}
              onFilter={setAccountRiskFilter}
              filterLabel="All risk levels"
              filterOptions={["Critical", "High", "Medium", "Low"]}
              statusFilter={accountStatusFilter}
              onStatusFilter={setAccountStatusFilter}
              onUpdateStatus={updateAccountStatus}
              note={accountNote}
              onNoteChange={setAccountNote}
              onSaveNote={saveAccountNote}
              type="account"
            />
          )}

          {activeSection === "protection" && (
            <SystemProtection
              policies={protectionPolicies}
              onTogglePolicy={toggleProtectionPolicy}
              sessions={sessions}
              onUpdateSession={updateSessionStatus}
              timeout={sessionTimeoutMinutes}
              onTimeoutChange={setSessionTimeoutMinutes}
              backupFrequency={backupFrequency}
              onBackupFrequencyChange={setBackupFrequency}
              backupRetention={backupRetention}
              onBackupRetentionChange={setBackupRetention}
              backupForm={backupForm}
              onBackupFormChange={setBackupForm}
              onCreateBackup={handleCreateBackup}
              backups={backupRecords}
              selectedBackup={selectedBackup}
              onSelectBackup={setSelectedBackup}
              onUpdateBackup={updateBackupStatus}
              backupNote={backupNote}
              onBackupNoteChange={setBackupNote}
              onSaveBackupNote={saveBackupNote}
              recoveryForm={recoveryForm}
              onRecoveryFormChange={setRecoveryForm}
              onCreateRecovery={handleCreateRecovery}
              recoveryRequests={recoveryRequests}
              selectedRecovery={selectedRecovery}
              onSelectRecovery={setSelectedRecovery}
              onUpdateRecovery={updateRecoveryStatus}
              recoveryNote={recoveryNote}
              onRecoveryNoteChange={setRecoveryNote}
              onSaveRecoveryNote={saveRecoveryNote}
            />
          )}

          {activeSection === "alerts" && (
            <>
              <SectionHeading
                title="Security Alerts"
                description="Search, filter and review recorded security alerts."
              />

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

                  <select
                    required
                    value={newAlert.department}
                    onChange={(event) =>
                      setNewAlert({
                        ...newAlert,
                        department: event.target.value,
                      })
                    }
                  >
                    <option value="">Select affected department</option>
                    {DEPARTMENTS.map((department) => (
                      <option key={department}>{department}</option>
                    ))}
                  </select>

                  <button type="submit">Create Security Alert</button>
                </form>
              </section>
            </>
          )}

          {activeSection === "incidents" && (
            <>
              <SectionHeading
                title="Incident Management"
                description="Investigate alerts, record findings and update incident status."
              />

              <div className="security-panel">
                <AlertTable
                  alerts={alerts.filter((alert) => alert.status !== "Resolved")}
                  onSelect={setSelectedAlert}
                />
              </div>

              {selectedAlert && (
                <section className="security-panel incident-detail">
                  <PanelHeading
                    title={selectedAlert.title}
                    subtitle={selectedAlert.id}
                  />

                  <p>{selectedAlert.description}</p>

                  <div className="incident-information">
                    <Info label="Department" value={selectedAlert.department} />
                    <Info label="Severity" value={selectedAlert.severity} />
                    <Info label="Status" value={selectedAlert.status} />
                    <Info
                      label="Assigned to"
                      value={selectedAlert.assignedTo}
                    />
                  </div>

                  <InvestigationNotes
                    id="incident-note"
                    note={incidentNote}
                    onNoteChange={setIncidentNote}
                    onSaveNote={saveAlertNote}
                    notes={selectedAlert.notes}
                    actions={
                      <>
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
                      </>
                    }
                  />
                </section>
              )}
            </>
          )}

          {activeSection === "audit" && (
            <>
              <SectionHeading
                title="Security Audit Trail"
                description="Review actions recorded during this frontend session."
              />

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
              <SectionHeading
                title="Security Settings"
                description="Configure the intended security policies for the company system."
              />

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
              This is a frontend preview. All events, session records, backup
              entries, recovery requests and policy settings are illustrative or
              locally managed in the current page state. They do not perform
              real security enforcement, authentication, encryption, backups or
              data restoration. Real monitoring, session termination, policy
              enforcement, backup execution, recovery, persistent audit records
              and access controls require the secure backend.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

function SystemProtection({
  policies,
  onTogglePolicy,
  sessions,
  onUpdateSession,
  timeout,
  onTimeoutChange,
  backupFrequency,
  onBackupFrequencyChange,
  backupRetention,
  onBackupRetentionChange,
  backupForm,
  onBackupFormChange,
  onCreateBackup,
  backups,
  selectedBackup,
  onSelectBackup,
  onUpdateBackup,
  backupNote,
  onBackupNoteChange,
  onSaveBackupNote,
  recoveryForm,
  onRecoveryFormChange,
  onCreateRecovery,
  recoveryRequests,
  selectedRecovery,
  onSelectRecovery,
  onUpdateRecovery,
  recoveryNote,
  onRecoveryNoteChange,
  onSaveRecoveryNote,
}) {
  const enabledPolicies = policies.filter((policy) => policy.enabled).length;

  const activeSessions = sessions.filter(
    (session) => session.status === "Active",
  ).length;

  const pendingBackups = backups.filter((backup) =>
    ["Recorded", "Under Review", "Failed"].includes(backup.status),
  ).length;

  const pendingRecovery = recoveryRequests.filter(
    (request) => request.status === "Pending Approval",
  ).length;

  return (
    <>
      <SectionHeading
        title="System Protection"
        description="Manage protection policies, employee sessions, backup records and recovery requests."
      />

      <div className="security-stats">
        <Stat
          label="Enabled Policies"
          value={`${enabledPolicies}/${policies.length}`}
        />
        <Stat label="Active Sessions" value={activeSessions} />
        <Stat label="Backup Records Requiring Review" value={pendingBackups} />
        <Stat label="Pending Recovery Approvals" value={pendingRecovery} />
      </div>

      <section className="security-panel">
        <PanelHeading
          title="Protection Policies"
          subtitle="Proposed company security controls"
        />

        <div className="protection-policy-list">
          {policies.map((policy) => (
            <article className="protection-policy" key={policy.id}>
              <div>
                <span className="protection-category">{policy.category}</span>
                <h4>{policy.title}</h4>
                <p>{policy.description}</p>
                <small>
                  {policy.id} · {policy.priority} priority
                </small>
              </div>

              <label className="security-toggle">
                <input
                  type="checkbox"
                  checked={policy.enabled}
                  onChange={() => onTogglePolicy(policy.id)}
                />
                <span />
              </label>
            </article>
          ))}
        </div>
      </section>

      <section className="security-panel">
        <PanelHeading
          title="Session Protection"
          subtitle="Illustrative session register"
        />

        <div className="protection-settings-row">
          <label>
            Inactive session timeout
            <select
              value={timeout}
              onChange={(event) => onTimeoutChange(event.target.value)}
            >
              <option value="5">5 minutes</option>
              <option value="10">10 minutes</option>
              <option value="15">15 minutes</option>
              <option value="20">20 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
            </select>
          </label>

          <p>
            This is a proposed policy setting. It does not currently terminate
            real employee sessions.
          </p>
        </div>

        <div className="security-table-wrap">
          <table className="security-table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Device / Location</th>
                <th>Last Activity</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td>{session.id}</td>
                  <td>{session.employee}</td>
                  <td>{session.department}</td>
                  <td>
                    <strong>{session.device}</strong>
                    <small>{session.location}</small>
                  </td>
                  <td>{session.lastActivity}</td>
                  <td>
                    <Status value={session.status} />
                  </td>
                  <td>
                    {session.status !== "Terminated" ? (
                      <SmallButton
                        onClick={() =>
                          onUpdateSession(session.id, "Terminated")
                        }
                      >
                        End Session
                      </SmallButton>
                    ) : (
                      <span>Ended</span>
                    )}

                    {session.status === "Flagged" && (
                      <SmallButton
                        onClick={() => onUpdateSession(session.id, "Reviewed")}
                      >
                        Review
                      </SmallButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="security-panel">
        <PanelHeading
          title="Backup Configuration"
          subtitle="Proposed backup policy settings"
        />

        <div className="protection-settings-row">
          <label>
            Backup frequency
            <select
              value={backupFrequency}
              onChange={(event) => onBackupFrequencyChange(event.target.value)}
            >
              <option>Daily</option>
              <option>Weekly</option>
              <option>Monthly</option>
            </select>
          </label>

          <label>
            Retention period
            <select
              value={backupRetention}
              onChange={(event) => onBackupRetentionChange(event.target.value)}
            >
              <option value="7">7 days</option>
              <option value="14">14 days</option>
              <option value="30">30 days</option>
              <option value="60">60 days</option>
              <option value="90">90 days</option>
              <option value="180">180 days</option>
              <option value="365">1 year</option>
            </select>
          </label>

          <p>
            These settings document the intended backup schedule. Actual backup
            execution and retention require backend services.
          </p>
        </div>
      </section>

      <section className="security-panel">
        <PanelHeading
          title="Backup Register"
          subtitle="Record and review backup activity"
        />

        <form className="security-form" onSubmit={onCreateBackup}>
          <input
            required
            placeholder="Backup name"
            value={backupForm.name}
            onChange={(event) =>
              onBackupFormChange({
                ...backupForm,
                name: event.target.value,
              })
            }
          />

          <select
            value={backupForm.scope}
            onChange={(event) =>
              onBackupFormChange({
                ...backupForm,
                scope: event.target.value,
              })
            }
          >
            <option>Company-wide</option>
            {DEPARTMENTS.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>

          <select
            value={backupForm.type}
            onChange={(event) =>
              onBackupFormChange({
                ...backupForm,
                type: event.target.value,
              })
            }
          >
            <option>Manual</option>
            <option>Scheduled</option>
            <option>Verification</option>
          </select>

          <textarea
            placeholder="Backup description or reference"
            value={backupForm.notes}
            onChange={(event) =>
              onBackupFormChange({
                ...backupForm,
                notes: event.target.value,
              })
            }
          />

          <button type="submit">Add Backup Record</button>
        </form>

        <div className="security-table-wrap">
          <table className="security-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Backup</th>
                <th>Scope</th>
                <th>Type</th>
                <th>Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {backups.map((backup) => (
                <tr key={backup.id}>
                  <td>{backup.id}</td>
                  <td>
                    <strong>{backup.name}</strong>
                    <small>{backup.owner}</small>
                  </td>
                  <td>{backup.scope}</td>
                  <td>{backup.type}</td>
                  <td>{backup.date}</td>
                  <td>
                    <Status value={backup.status} />
                  </td>
                  <td>
                    <SmallButton onClick={() => onSelectBackup(backup)}>
                      Review
                    </SmallButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedBackup && (
          <div className="protection-detail">
            <PanelHeading
              title={selectedBackup.name}
              subtitle={selectedBackup.id}
            />

            <div className="incident-information">
              <Info label="Scope" value={selectedBackup.scope} />
              <Info label="Type" value={selectedBackup.type} />
              <Info label="Date" value={selectedBackup.date} />
              <Info label="Status" value={selectedBackup.status} />
              <Info
                label="Description"
                value={selectedBackup.description || "No description recorded"}
              />
            </div>

            <div className="security-actions">
              <button
                type="button"
                onClick={() => onUpdateBackup(selectedBackup.id, "Completed")}
              >
                Mark Completed
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateBackup(selectedBackup.id, "Under Review")
                }
              >
                Under Review
              </button>

              <button
                type="button"
                onClick={() => onUpdateBackup(selectedBackup.id, "Failed")}
              >
                Mark Failed
              </button>
            </div>

            <InvestigationNotes
              id="backup-note"
              note={backupNote}
              onNoteChange={onBackupNoteChange}
              onSaveNote={onSaveBackupNote}
              notes={selectedBackup.notes || []}
            />
          </div>
        )}
      </section>

      <section className="security-panel">
        <PanelHeading
          title="Data Recovery Requests"
          subtitle="Record and track recovery approvals"
        />

        <form className="security-form" onSubmit={onCreateRecovery}>
          <input
            required
            placeholder="Recovery request title"
            value={recoveryForm.title}
            onChange={(event) =>
              onRecoveryFormChange({
                ...recoveryForm,
                title: event.target.value,
              })
            }
          />

          <select
            required
            value={recoveryForm.department}
            onChange={(event) =>
              onRecoveryFormChange({
                ...recoveryForm,
                department: event.target.value,
              })
            }
          >
            <option value="">Select department</option>
            {DEPARTMENTS.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>

          <input
            required
            placeholder="Requested by"
            value={recoveryForm.requestedBy}
            onChange={(event) =>
              onRecoveryFormChange({
                ...recoveryForm,
                requestedBy: event.target.value,
              })
            }
          />

          <select
            value={recoveryForm.priority}
            onChange={(event) =>
              onRecoveryFormChange({
                ...recoveryForm,
                priority: event.target.value,
              })
            }
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>

          <textarea
            required
            placeholder="Explain what needs to be recovered and why"
            value={recoveryForm.reason}
            onChange={(event) =>
              onRecoveryFormChange({
                ...recoveryForm,
                reason: event.target.value,
              })
            }
          />

          <button type="submit">Create Recovery Request</button>
        </form>

        <div className="security-table-wrap">
          <table className="security-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Request</th>
                <th>Department</th>
                <th>Requested By</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {recoveryRequests.map((request) => (
                <tr key={request.id}>
                  <td>{request.id}</td>
                  <td>
                    <strong>{request.title}</strong>
                    <small>{request.date}</small>
                  </td>
                  <td>{request.department}</td>
                  <td>{request.requestedBy}</td>
                  <td>
                    <Severity value={request.priority} />
                  </td>
                  <td>
                    <Status value={request.status} />
                  </td>
                  <td>
                    <SmallButton onClick={() => onSelectRecovery(request)}>
                      Review
                    </SmallButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedRecovery && (
          <div className="protection-detail">
            <PanelHeading
              title={selectedRecovery.title}
              subtitle={selectedRecovery.id}
            />

            <p>{selectedRecovery.reason}</p>

            <div className="incident-information">
              <Info label="Department" value={selectedRecovery.department} />
              <Info label="Requested by" value={selectedRecovery.requestedBy} />
              <Info label="Priority" value={selectedRecovery.priority} />
              <Info label="Status" value={selectedRecovery.status} />
            </div>

            <div className="security-actions">
              <button
                type="button"
                onClick={() =>
                  onUpdateRecovery(selectedRecovery.id, "Approved")
                }
              >
                Approve Request
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateRecovery(selectedRecovery.id, "In Progress")
                }
              >
                Mark In Progress
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateRecovery(selectedRecovery.id, "Completed")
                }
              >
                Mark Completed
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateRecovery(selectedRecovery.id, "Rejected")
                }
              >
                Reject Request
              </button>
            </div>

            <InvestigationNotes
              id="recovery-note"
              note={recoveryNote}
              onNoteChange={onRecoveryNoteChange}
              onSaveNote={onSaveRecoveryNote}
              notes={selectedRecovery.notes || []}
            />
          </div>
        )}
      </section>
    </>
  );
}

function EventWorkspace({
  title,
  description,
  events,
  allEvents,
  selectedEvent,
  onSelect,
  search,
  onSearch,
  filter,
  onFilter,
  filterLabel,
  filterOptions,
  statusFilter,
  onStatusFilter,
  onUpdateStatus,
  note,
  onNoteChange,
  onSaveNote,
  type,
}) {
  const riskKey = type === "access" ? "severity" : "risk";

  const highRiskCount = allEvents.filter((event) =>
    ["High", "Critical"].includes(event[riskKey]),
  ).length;

  const unresolvedCount = allEvents.filter(
    (event) => !["Reviewed", "Resolved"].includes(event.status),
  ).length;

  const criticalCount = allEvents.filter(
    (event) => event[riskKey] === "Critical",
  ).length;

  const failedCount = allEvents.filter((event) =>
    event.eventType?.toLowerCase().includes("failed"),
  ).length;

  const accountTypes = allEvents.filter((event) =>
    /password|suspended|permission|role|account/i.test(event.eventType),
  ).length;

  const newCount = allEvents.filter((event) => event.status === "New").length;

  const exportCount = allEvents.filter((event) =>
    /export|download/i.test(event.activityType || ""),
  ).length;

  const columns =
    type === "login"
      ? [
          ["Reference", (event) => event.id],
          ["Employee", (event) => employeeCell(event)],
          ["Department", (event) => event.department],
          [
            "Login Event",
            (event) => (
              <>
                <strong>{event.eventType}</strong>
                <small>{event.timestamp}</small>
              </>
            ),
          ],
          ["Risk", (event) => <Severity value={event.risk} />],
        ]
      : type === "access"
        ? [
            ["Reference", (event) => event.id],
            ["Employee", (event) => employeeCell(event)],
            ["Assigned Department", (event) => event.department],
            [
              "Attempted Access",
              (event) => (
                <>
                  <strong>{event.attemptedDepartment}</strong>
                  <small>{event.resource}</small>
                </>
              ),
            ],
            ["Severity", (event) => <Severity value={event.severity} />],
          ]
        : type === "activity"
          ? [
              ["Reference", (event) => event.id],
              ["Employee", (event) => employeeCell(event)],
              ["Department", (event) => event.department],
              [
                "Activity",
                (event) => (
                  <>
                    <strong>{event.activityType}</strong>
                    <small>{event.date}</small>
                  </>
                ),
              ],
              ["Records", (event) => event.recordsAffected],
              ["Risk", (event) => <Severity value={event.risk} />],
            ]
          : [
              ["Reference", (event) => event.id],
              ["Employee", (event) => employeeCell(event)],
              ["Department", (event) => event.department],
              [
                "Account Event",
                (event) => (
                  <>
                    <strong>{event.eventType}</strong>
                    <small>{event.date}</small>
                  </>
                ),
              ],
              [
                "Account Status",
                (event) => <Status value={event.accountStatus} />,
              ],
              ["Risk", (event) => <Severity value={event.risk} />],
            ];

  const details = (event) => {
    if (type === "login")
      return [
        ["Employee", event.employee],
        ["Email", event.email],
        ["Department", event.department],
        ["Event", event.eventType],
        ["Source", event.source],
        ["Device", event.device],
        ["Location", event.location],
        ["Attempts", event.attempts],
        ["Risk", event.risk],
        ["Date", event.timestamp],
        ["Status", event.status],
      ];

    if (type === "access")
      return [
        ["Employee", event.employee],
        ["Email", event.email],
        ["Assigned Department", event.department],
        ["Attempted Department", event.attemptedDepartment],
        ["Restricted Resource", event.resource],
        ["Event Type", event.eventType],
        ["Device", event.device],
        ["IP Address", event.ipAddress],
        ["Date", event.date],
        ["Severity", event.severity],
        ["Status", event.status],
      ];

    if (type === "activity")
      return [
        ["Employee", event.employee],
        ["Email", event.email],
        ["Department", event.department],
        ["Activity Type", event.activityType],
        ["Affected Resource", event.resource],
        ["Records Affected", event.recordsAffected],
        ["Device", event.device],
        ["IP Address", event.ipAddress],
        ["Date & Time", event.date],
        ["Risk Level", event.risk],
        ["Status", event.status],
      ];

    return [
      ["Employee", event.employee],
      ["Email", event.email],
      ["Department", event.department],
      ["Account Event", event.eventType],
      ["Account Status", event.accountStatus],
      ["Previous Value", event.previousValue],
      ["New Value", event.newValue],
      ["Date & Time", event.date],
      ["Risk Level", event.risk],
      ["Review Status", event.status],
    ];
  };

  return (
    <>
      <SectionHeading title={title} description={description} />

      <div className="security-stats">
        <Stat label="Recorded Events" value={allEvents.length} />

        <Stat
          label={
            type === "access" ? "Critical Violations" : "High / Critical Risk"
          }
          value={type === "access" ? criticalCount : highRiskCount}
          critical
        />

        <Stat
          label={
            type === "login"
              ? "Failed Login Events"
              : type === "account"
                ? "Account-related Events"
                : type === "activity"
                  ? "Bulk Export Events"
                  : "New Violations"
          }
          value={
            type === "login"
              ? failedCount
              : type === "account"
                ? accountTypes
                : type === "activity"
                  ? exportCount
                  : newCount
          }
        />

        <Stat label="Unresolved Cases" value={unresolvedCount} />
      </div>

      <section className="security-panel">
        <PanelHeading
          title={
            type === "login"
              ? "Login Event Register"
              : type === "access"
                ? "Access Violation Register"
                : type === "activity"
                  ? "Employee Activity Register"
                  : "Account Security Event Register"
          }
          subtitle="Illustrative sample records"
        />

        <div className="security-filters">
          <input
            type="search"
            placeholder="Search employee, department or event..."
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />

          <select
            value={filter}
            onChange={(event) => onFilter(event.target.value)}
          >
            <option value="All">{filterLabel}</option>
            {filterOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => onStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="New">New</option>
            <option value="Under Investigation">Under Investigation</option>
            <option value="Reviewed">Reviewed</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="security-table-wrap">
          <table className="security-table">
            <thead>
              <tr>
                {columns.map(([label]) => (
                  <th key={label}>{label}</th>
                ))}
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  {columns.map(([label, render]) => (
                    <td key={label}>{render(event)}</td>
                  ))}

                  <td>
                    <Status value={event.status} />
                  </td>

                  <td>
                    <SmallButton onClick={() => onSelect(event)}>
                      Review
                    </SmallButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!events.length && (
            <Empty>No records match the selected filters.</Empty>
          )}
        </div>
      </section>

      {selectedEvent && (
        <section className="security-panel incident-detail">
          <PanelHeading
            title={
              type === "account"
                ? "Account Security Investigation"
                : type === "access"
                  ? "Access Violation Investigation"
                  : type === "activity"
                    ? "Activity Investigation"
                    : "Login Event Investigation"
            }
            subtitle={selectedEvent.id}
          />

          <p>{selectedEvent.description}</p>

          <div className="incident-information">
            {details(selectedEvent).map(([label, value]) => (
              <Info key={label} label={label} value={value} />
            ))}
          </div>

          <InvestigationNotes
            id={`${type}-investigation-note`}
            note={note}
            onNoteChange={onNoteChange}
            onSaveNote={onSaveNote}
            notes={selectedEvent.notes}
            actions={
              <>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateStatus(selectedEvent.id, "Under Investigation")
                  }
                >
                  Investigate
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateStatus(selectedEvent.id, "Reviewed")}
                >
                  Mark Reviewed
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateStatus(selectedEvent.id, "Resolved")}
                >
                  Resolve
                </button>
              </>
            }
          />
        </section>
      )}
    </>
  );
}

function employeeCell(event) {
  return (
    <>
      <strong>{event.employee}</strong>
      <small>{event.email}</small>
    </>
  );
}

function InvestigationNotes({
  id,
  note,
  onNoteChange,
  onSaveNote,
  notes = [],
  actions,
}) {
  return (
    <>
      <label htmlFor={id}>Investigation notes</label>

      <textarea
        id={id}
        value={note}
        onChange={(event) => onNoteChange(event.target.value)}
        placeholder="Record what was investigated, findings and action taken..."
      />

      <div className="security-actions">
        <button type="button" onClick={onSaveNote} disabled={!note.trim()}>
          Save Investigation Note
        </button>

        {actions}
      </div>

      <div className="login-investigation-notes">
        <h4>Investigation History</h4>

        {notes.length ? (
          notes.map((item) => (
            <article key={item.id}>
              <p>{item.text}</p>
              <small>
                {item.author} · {item.date}
              </small>
            </article>
          ))
        ) : (
          <Empty>No investigation notes recorded.</Empty>
        )}
      </div>
    </>
  );
}

function SectionHeading({ title, description }) {
  return (
    <div className="security-section-heading">
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}

function PanelHeading({ title, subtitle }) {
  return (
    <div className="security-panel-heading">
      <h3>{title}</h3>
      {subtitle && <span>{subtitle}</span>}
    </div>
  );
}

function Stat({ label, value, critical = false }) {
  return (
    <div className={`security-stat ${critical ? "critical" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <span>
      <strong>{label}:</strong> {value ?? "Not recorded"}
    </span>
  );
}

function Severity({ value }) {
  return (
    <span className={`security-severity ${severityClass(value)}`}>{value}</span>
  );
}

function Status({ value }) {
  return (
    <span className={`security-status ${severityClass(value)}`}>{value}</span>
  );
}

function SmallButton({ children, onClick }) {
  return (
    <button type="button" className="security-small-button" onClick={onClick}>
      {children}
    </button>
  );
}

function Empty({ children }) {
  return <p className="security-empty">{children}</p>;
}

function AlertTable({ alerts, onSelect }) {
  if (!alerts.length) {
    return <Empty>No alerts match the selected filters.</Empty>;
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
                <Severity value={alert.severity} />
              </td>

              <td>
                <Status value={alert.status} />
              </td>

              {onSelect && (
                <td>
                  <SmallButton onClick={() => onSelect(alert)}>
                    Investigate
                  </SmallButton>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SecurityMonitoring;
