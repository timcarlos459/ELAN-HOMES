import { useState } from "react";
import { Link } from "react-router-dom";
import "./TechnologyIT.css";

import StaffAccounts from "./StaffAccounts";
import TechnologyBudget from "./TechnologyBudget";
import SecurityMonitoring from "./SecurityMonitoring";
import SystemManagement from "./SystemManagement";
import RolePermissionMatrix from "./RolePermissionMatrix";
import DepartmentAccessControl from "./DepartmentAccessControl";
import SharedRecordsPermissions from "./SharedRecordsPermissions";
import PrivilegedAccessManagement from "./PrivilegedAccessManagement";
import AccessChangeRequests from "./AccessChangeRequests";
import PermissionHistory from "./PermissionHistory";
import DepartmentCoordination from "./DepartmentCoordination";

function TechnologyIT() {
  const [activeTab, setActiveTab] = useState("overview");

  const menuItems = [
    { id: "overview", label: "Overview", icon: "▦" },
    { id: "staff", label: "Staff Accounts", icon: "♙" },
    { id: "permissions", label: "Access & Permissions", icon: "♧" },
    {
      id: "shared-records",
      label: "Shared Records Permissions",
      icon: "⇄",
    },
    {
      id: "communication",
      label: "Internal Communication & Shared Records",
      icon: "✉",
    },
    {
      id: "privileged-access",
      label: "Privileged Access Management",
      icon: "🔒",
    },
    {
      id: "access-requests",
      label: "Access Change Requests",
      icon: "📝",
    },
    {
      id: "permission-history",
      label: "Permission History",
      icon: "📜",
    },
    {
      id: "department-access",
      label: "Department Access Control",
      icon: "▣",
    },
    {
      id: "security",
      label: "Security Monitoring",
      icon: "◈",
    },
    {
      id: "systems",
      label: "System Management",
      icon: "⚙",
    },
    {
      id: "budget",
      label: "Budget & Weekly Expenditure",
      icon: "▤",
    },
  ];

  return (
    <div className="technology-it-page">
      <aside className="technology-sidebar">
        <div className="technology-brand">
          <h2>ÉLAN</h2>
          <span>H O M E S</span>
          <small>TECHNOLOGY & IT</small>
        </div>

        <div className="technology-menu">
          <p className="technology-menu-heading">DEPARTMENT</p>

          {menuItems.map((item) => (
            <button
              type="button"
              key={item.id}
              className={activeTab === item.id ? "active" : ""}
              onClick={() => setActiveTab(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div className="technology-sidebar-bottom">
          <Link to="/company/dashboard">← Company Dashboard</Link>
          <Link to="/company/login">Sign Out</Link>
        </div>
      </aside>

      <main className="technology-main">
        <header className="technology-header">
          <div>
            <span className="technology-eyebrow">COMPANY DEPARTMENT</span>
            <h1>Technology & IT</h1>
            <p>
              Technology infrastructure, employee access and security
              management.
            </p>
          </div>

          <div className="technology-header-profile">
            <span className="technology-profile-avatar">IT</span>
            <div>
              <strong>IT Department</strong>
              <small>Department Portal Preview</small>
            </div>
          </div>
        </header>

        {activeTab === "overview" && (
          <section className="technology-content">
            <div className="technology-welcome">
              <span>DEPARTMENT CONTROL CENTRE</span>
              <h2>Technology & Information Systems</h2>
              <p>
                Manage employee access, monitor system security and maintain the
                company's technology infrastructure. The Technology & IT
                Department supports secure and reliable operations across ÉLAN
                HOMES.
              </p>
            </div>

            <div className="technology-stat-grid">
              <div className="technology-stat-card">
                <span>Company Departments</span>
                <h3>08</h3>
                <small>Departments supported by IT</small>
              </div>

              <div className="technology-stat-card">
                <span>Access Management</span>
                <h3>06</h3>
                <small>Access governance workspaces</small>
              </div>

              <div className="technology-stat-card">
                <span>Security</span>
                <h3>01</h3>
                <small>Security monitoring workspace</small>
              </div>

              <div className="technology-stat-card">
                <span>System Management</span>
                <h3>01</h3>
                <small>Infrastructure management workspace</small>
              </div>
            </div>

            <div className="technology-section-heading">
              <div>
                <span>IT RESPONSIBILITIES</span>
                <h2>Department Operations</h2>
                <p>Select an operation to access its management workspace.</p>
              </div>
            </div>

            <div className="technology-operation-grid">
              <button type="button" onClick={() => setActiveTab("staff")}>
                <span>♙</span>
                <strong>Employee Accounts</strong>
                <small>
                  Create and manage individual employee account records, company
                  email assignments and account status.
                </small>
              </button>

              <button type="button" onClick={() => setActiveTab("permissions")}>
                <span>♧</span>
                <strong>Access Management</strong>
                <small>
                  Review organisational roles, permissions and access
                  governance.
                </small>
              </button>

              <button type="button" onClick={() => setActiveTab("security")}>
                <span>◈</span>
                <strong>Security Monitoring</strong>
                <small>
                  Review security alerts, access violations and incident
                  management.
                </small>
              </button>

              <button type="button" onClick={() => setActiveTab("systems")}>
                <span>⚙</span>
                <strong>System Management</strong>
                <small>
                  Manage company email records, backup requests and system
                  maintenance.
                </small>
              </button>

              <button type="button" onClick={() => setActiveTab("budget")}>
                <span>▤</span>
                <strong>Budget & Weekly Expenditure</strong>
                <small>
                  Monitor the approved departmental budget, record expenditure
                  and submit weekly reports to Finance.
                </small>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("communication")}
              >
                <span>✉</span>
                <strong>Internal Communication & Shared Records</strong>
                <small>
                  Exchange authorised technical information and selected records
                  with other company departments.
                </small>
              </button>
            </div>
          </section>
        )}

        {activeTab === "staff" && <StaffAccounts />}
        {activeTab === "permissions" && <RolePermissionMatrix />}
        {activeTab === "department-access" && <DepartmentAccessControl />}
        {activeTab === "shared-records" && <SharedRecordsPermissions />}
        {activeTab === "communication" && <DepartmentCoordination />}
        {activeTab === "privileged-access" && <PrivilegedAccessManagement />}
        {activeTab === "access-requests" && <AccessChangeRequests />}
        {activeTab === "permission-history" && <PermissionHistory />}
        {activeTab === "security" && <SecurityMonitoring />}
        {activeTab === "systems" && <SystemManagement />}
        {activeTab === "budget" && <TechnologyBudget />}
      </main>
    </div>
  );
}

export default TechnologyIT;
