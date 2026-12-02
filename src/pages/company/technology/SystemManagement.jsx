import { useState } from "react";
import "./SystemManagement.css";

const initialEmails = [
  {
    id: 1,
    employee: "Sample Employee",
    department: "Finance & Accounts",
    email: "finance.employee@elanhomes.co.ke",
    status: "Active",
  },
  {
    id: 2,
    employee: "Sample Assistant",
    department: "Marketing",
    email: "marketing.assistant@elanhomes.co.ke",
    status: "Active",
  },
];

const initialBackups = [
  {
    id: 1,
    name: "Company Data Backup",
    type: "Full Backup",
    date: "2026-12-01",
    status: "Completed",
    size: "2.4 GB",
  },
  {
    id: 2,
    name: "Department Records Backup",
    type: "Incremental Backup",
    date: "2026-11-30",
    status: "Completed",
    size: "850 MB",
  },
];

const initialMaintenance = [
  {
    id: 1,
    title: "Routine System Review",
    category: "System Maintenance",
    date: "2026-12-05",
    status: "Scheduled",
    notes: "Review company portal performance.",
  },
  {
    id: 2,
    title: "Security Updates",
    category: "Software Updates",
    date: "2026-12-08",
    status: "Scheduled",
    notes: "Review pending software and security updates.",
  },
];

const initialAccessRecords = [
  {
    id: 1,
    employee: "Sample Employee",
    action: "Account Created",
    department: "Finance & Accounts",
    date: "2026-11-28",
    performedBy: "IT Administrator",
  },
  {
    id: 2,
    employee: "Sample Assistant",
    action: "Department Access Assigned",
    department: "Marketing",
    date: "2026-11-29",
    performedBy: "IT Administrator",
  },
];

const menuItems = [
  { id: "overview", label: "System Overview" },
  { id: "email", label: "Company Email Management" },
  { id: "backups", label: "Backup & Recovery" },
  { id: "maintenance", label: "System Maintenance" },
  { id: "access", label: "Access Records" },
];

function SystemManagement() {
  const [activeSection, setActiveSection] = useState("overview");

  const [emails, setEmails] = useState(initialEmails);
  const [backups, setBackups] = useState(initialBackups);
  const [maintenance, setMaintenance] = useState(initialMaintenance);
  const [accessRecords, setAccessRecords] = useState(initialAccessRecords);

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);

  const [emailForm, setEmailForm] = useState({
    employee: "",
    department: "Property & Accommodation",
    email: "",
  });

  const [maintenanceForm, setMaintenanceForm] = useState({
    title: "",
    category: "System Maintenance",
    date: "",
    notes: "",
  });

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

  const addEmail = (event) => {
    event.preventDefault();

    const emailAddress = emailForm.email.trim().toLowerCase();

    if (!emailAddress || !emailForm.employee.trim()) return;

    if (emails.some((item) => item.email.toLowerCase() === emailAddress)) {
      alert("This company email address already exists.");
      return;
    }

    const newEmail = {
      id: crypto.randomUUID(),
      employee: emailForm.employee.trim(),
      department: emailForm.department,
      email: emailAddress,
      status: "Active",
    };

    setEmails((previous) => [...previous, newEmail]);

    setAccessRecords((previous) => [
      {
        id: crypto.randomUUID(),
        employee: emailForm.employee.trim(),
        action: "Company Email Account Created",
        department: emailForm.department,
        date: new Date().toISOString().slice(0, 10),
        performedBy: "IT Administrator",
      },
      ...previous,
    ]);

    setEmailForm({
      employee: "",
      department: "Property & Accommodation",
      email: "",
    });

    setShowEmailForm(false);
  };

  const toggleEmailStatus = (id) => {
    setEmails((previous) =>
      previous.map((item) => {
        if (item.id !== id) return item;

        const newStatus = item.status === "Active" ? "Suspended" : "Active";

        setAccessRecords((records) => [
          {
            id: crypto.randomUUID(),
            employee: item.employee,
            action:
              newStatus === "Suspended"
                ? "Company Email Suspended"
                : "Company Email Reactivated",
            department: item.department,
            date: new Date().toISOString().slice(0, 10),
            performedBy: "IT Administrator",
          },
          ...records,
        ]);

        return { ...item, status: newStatus };
      }),
    );
  };

  const addMaintenance = (event) => {
    event.preventDefault();

    if (!maintenanceForm.title.trim() || !maintenanceForm.date) return;

    setMaintenance((previous) => [
      {
        id: crypto.randomUUID(),
        title: maintenanceForm.title.trim(),
        category: maintenanceForm.category,
        date: maintenanceForm.date,
        status: "Scheduled",
        notes: maintenanceForm.notes.trim(),
      },
      ...previous,
    ]);

    setMaintenanceForm({
      title: "",
      category: "System Maintenance",
      date: "",
      notes: "",
    });

    setShowMaintenanceForm(false);
  };

  const updateMaintenanceStatus = (id, status) => {
    setMaintenance((previous) =>
      previous.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  };

  const createBackupRecord = () => {
    const newBackup = {
      id: crypto.randomUUID(),
      name: "Manual Company Backup",
      type: "Manual Backup",
      date: new Date().toISOString().slice(0, 10),
      status: "Requested",
      size: "Pending",
    };

    setBackups((previous) => [newBackup, ...previous]);
  };

  const completedBackups = backups.filter(
    (item) => item.status === "Completed",
  ).length;

  const activeEmails = emails.filter((item) => item.status === "Active").length;

  return (
    <div className="system-management">
      <div className="system-management-header">
        <div>
          <span className="system-management-eyebrow">TECHNOLOGY & IT</span>
          <h2>System Management</h2>
          <p>
            Manage company email accounts, backup records, system maintenance
            and employee access history.
          </p>
        </div>

        <span className="system-management-status">IT CONTROL CENTRE</span>
      </div>

      <div className="system-management-layout">
        <aside className="system-management-sidebar">
          <h3>MANAGEMENT</h3>

          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={activeSection === item.id ? "active" : ""}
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
                  <p>
                    A summary of the company's technology management records.
                  </p>
                </div>
              </div>

              <div className="system-overview-stats">
                <div className="system-overview-card">
                  <span>Active Email Accounts</span>
                  <strong>{activeEmails}</strong>
                </div>

                <div className="system-overview-card">
                  <span>Backup Records</span>
                  <strong>{backups.length}</strong>
                </div>

                <div className="system-overview-card">
                  <span>Completed Backups</span>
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
                      Coordinate employee email account creation, suspension,
                      reactivation and account changes.
                    </p>
                  </div>

                  <div>
                    <h4>Data Backup & Recovery</h4>
                    <p>
                      Maintain backup schedules, backup records and recovery
                      procedures.
                    </p>
                  </div>

                  <div>
                    <h4>System Maintenance</h4>
                    <p>
                      Coordinate maintenance activities, software updates and
                      system reviews.
                    </p>
                  </div>

                  <div>
                    <h4>Access Administration</h4>
                    <p>
                      Maintain records of employee account and access-related
                      changes.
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
                    Maintain company email account records for authorised
                    employees.
                  </p>
                </div>

                <button
                  type="button"
                  className="system-primary-button"
                  onClick={() => setShowEmailForm(!showEmailForm)}
                >
                  {showEmailForm ? "Close Form" : "Add Email Account"}
                </button>
              </div>

              {showEmailForm && (
                <form className="system-management-form" onSubmit={addEmail}>
                  <h4>Create Company Email Record</h4>

                  <label>Employee Name</label>
                  <input
                    value={emailForm.employee}
                    onChange={(event) =>
                      setEmailForm({
                        ...emailForm,
                        employee: event.target.value,
                      })
                    }
                    placeholder="Enter employee name"
                    required
                  />

                  <label>Department</label>
                  <select
                    value={emailForm.department}
                    onChange={(event) =>
                      setEmailForm({
                        ...emailForm,
                        department: event.target.value,
                      })
                    }
                  >
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>

                  <label>Company Email Address</label>
                  <input
                    type="email"
                    value={emailForm.email}
                    onChange={(event) =>
                      setEmailForm({
                        ...emailForm,
                        email: event.target.value,
                      })
                    }
                    placeholder="employee@elanhomes.co.ke"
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
                    {emails.map((item) => (
                      <tr key={item.id}>
                        <td>{item.employee}</td>
                        <td>{item.department}</td>
                        <td>{item.email}</td>
                        <td>
                          <span
                            className={`system-status ${item.status.toLowerCase()}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="system-table-button"
                            onClick={() => toggleEmailStatus(item.id)}
                          >
                            {item.status === "Active"
                              ? "Suspend"
                              : "Reactivate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="system-management-note">
                Email account records and status changes are currently
                demonstrations. Actual company mailbox creation, suspension and
                administration will require integration with the company's email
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
                    Maintain records of company data backup activities and
                    recovery planning.
                  </p>
                </div>

                <button
                  type="button"
                  className="system-primary-button"
                  onClick={createBackupRecord}
                >
                  Request Backup
                </button>
              </div>

              <div className="system-management-panel">
                <h3>Backup & Recovery Responsibilities</h3>
                <ul className="system-management-list">
                  <li>Maintain regular backup schedules.</li>
                  <li>Protect company records against data loss.</li>
                  <li>Maintain backup completion records.</li>
                  <li>Document recovery procedures and responsibilities.</li>
                  <li>
                    Coordinate recovery testing and restoration activities.
                  </li>
                </ul>
              </div>

              <div className="system-management-table-wrapper">
                <table className="system-management-table">
                  <thead>
                    <tr>
                      <th>Backup Name</th>
                      <th>Backup Type</th>
                      <th>Date</th>
                      <th>Size</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {backups.map((item) => (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td>{item.type}</td>
                        <td>{item.date}</td>
                        <td>{item.size}</td>
                        <td>
                          <span
                            className={`system-status ${item.status
                              .toLowerCase()
                              .replaceAll(" ", "-")}`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="system-management-note">
                Requesting a backup here creates a demonstration record only. It
                does not copy, store or protect actual company files. Automated
                backups and recovery will be connected during backend
                development.
              </p>
            </section>
          )}

          {activeSection === "maintenance" && (
            <section>
              <div className="system-section-heading">
                <div>
                  <h3>System Maintenance</h3>
                  <p>
                    Schedule and track company technology maintenance
                    activities.
                  </p>
                </div>

                <button
                  type="button"
                  className="system-primary-button"
                  onClick={() => setShowMaintenanceForm(!showMaintenanceForm)}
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

                  <label>Task Title</label>
                  <input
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

                  <label>Category</label>
                  <select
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

                  <label>Scheduled Date</label>
                  <input
                    type="date"
                    value={maintenanceForm.date}
                    onChange={(event) =>
                      setMaintenanceForm({
                        ...maintenanceForm,
                        date: event.target.value,
                      })
                    }
                    required
                  />

                  <label>Notes</label>
                  <textarea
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
                    {maintenance.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.title}</strong>
                          <small className="system-table-description">
                            {item.notes}
                          </small>
                        </td>
                        <td>{item.category}</td>
                        <td>{item.date}</td>
                        <td>
                          <span
                            className={`system-status ${item.status.toLowerCase()}`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td>
                          <select
                            className="system-inline-select"
                            value={item.status}
                            onChange={(event) =>
                              updateMaintenanceStatus(
                                item.id,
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
                    Review recorded employee account and access administration
                    activities.
                  </p>
                </div>
              </div>

              <div className="system-management-panel">
                <h3>Access Administration</h3>
                <p>
                  Technology & IT maintains employee access records in
                  coordination with Human Resources and authorised company
                  leadership.
                </p>

                <ul className="system-management-list">
                  <li>Employee account creation and department assignment.</li>
                  <li>Role and permission changes.</li>
                  <li>Account suspension and reactivation.</li>
                  <li>Employee departure and access termination.</li>
                  <li>Account recovery and authorised password resets.</li>
                </ul>
              </div>

              <div className="system-management-table-wrapper">
                <table className="system-management-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Action</th>
                      <th>Department</th>
                      <th>Date</th>
                      <th>Performed By</th>
                    </tr>
                  </thead>

                  <tbody>
                    {accessRecords.map((record) => (
                      <tr key={record.id}>
                        <td>{record.employee}</td>
                        <td>{record.action}</td>
                        <td>{record.department}</td>
                        <td>{record.date}</td>
                        <td>{record.performedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="system-management-note">
                These are demonstration records. A secure backend audit system
                will preserve actual access events, timestamps, responsible
                accounts and authorised changes. Records must not be editable or
                deletable by ordinary employees.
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
          Frontend demonstration only. Live email administration, backups,
          maintenance monitoring and permanent audit records will be implemented
          through the secure backend.
        </small>
      </div>
    </div>
  );
}

export default SystemManagement;
