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

const overviewStatistics = [
  {
    label: "Company Departments",
    value: "09",
    description: "Departments supported by Technology & IT",
  },
  {
    label: "Access Governance",
    value: "07",
    description: "Access and permission management workspaces",
  },
  {
    label: "Security Monitoring",
    value: "01",
    description: "Security monitoring workspace",
  },
  {
    label: "System Management",
    value: "01",
    description: "Technology infrastructure workspace",
  },
];

const operations = [
  {
    id: "staff",
    icon: "♙",
    title: "Employee Accounts",
    description:
      "Create and manage employee account records, company email assignments and account status.",
  },
  {
    id: "permissions",
    icon: "♧",
    title: "Access Management",
    description:
      "Review organisational roles, permissions and access governance.",
  },
  {
    id: "security",
    icon: "◈",
    title: "Security Monitoring",
    description:
      "Review security alerts, access violations and incident management records.",
  },
  {
    id: "systems",
    icon: "⚙",
    title: "System Management",
    description:
      "Manage company email records, backup requests and system maintenance.",
  },
  {
    id: "budget",
    icon: "▤",
    title: "Budget & Weekly Expenditure",
    description:
      "Monitor the departmental budget, record expenditure and submit weekly reports to Finance.",
  },
  {
    id: "communication",
    icon: "✉",
    title: "Internal Communication & Shared Records",
    description:
      "Exchange authorised technical information and selected records with other company departments.",
  },
];

function TechnologyIT() {
  const [activeTab, setActiveTab] = useState("overview");

  const activeItem =
    menuItems.find((item) => item.id === activeTab) || menuItems[0];

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
  };

  const renderWorkspace = () => {
    switch (activeTab) {
      case "overview":
        return (
          <section
            className="technology-content"
            aria-labelledby="technology-overview-title"
          >
            <div className="technology-welcome">
              <span>DEPARTMENT CONTROL CENTRE</span>

              <h2 id="technology-overview-title">
                Technology & Information Systems
              </h2>

              <p>
                Manage employee access, monitor system security and maintain the
                company's technology infrastructure. The Technology & IT
                Department supports secure and reliable operations across ÉLAN
                HOMES.
              </p>
            </div>

            <div className="technology-stat-grid">
              {overviewStatistics.map((statistic) => (
                <div className="technology-stat-card" key={statistic.label}>
                  <span>{statistic.label}</span>
                  <h3>{statistic.value}</h3>
                  <small>{statistic.description}</small>
                </div>
              ))}
            </div>

            <div className="technology-section-heading">
              <div>
                <span>IT RESPONSIBILITIES</span>
                <h2>Department Operations</h2>
                <p>Select an operation to access its management workspace.</p>
              </div>
            </div>

            <div className="technology-operation-grid">
              {operations.map((operation) => (
                <button
                  type="button"
                  key={operation.id}
                  onClick={() => handleTabChange(operation.id)}
                  aria-label={`Open ${operation.title}`}
                >
                  <span aria-hidden="true">{operation.icon}</span>
                  <strong>{operation.title}</strong>
                  <small>{operation.description}</small>
                </button>
              ))}
            </div>
          </section>
        );

      case "staff":
        return <StaffAccounts />;

      case "permissions":
        return <RolePermissionMatrix />;

      case "department-access":
        return <DepartmentAccessControl />;

      case "shared-records":
        return <SharedRecordsPermissions />;

      case "communication":
        return <DepartmentCoordination />;

      case "privileged-access":
        return <PrivilegedAccessManagement />;

      case "access-requests":
        return <AccessChangeRequests />;

      case "permission-history":
        return <PermissionHistory />;

      case "security":
        return <SecurityMonitoring />;

      case "systems":
        return <SystemManagement />;

      case "budget":
        return <TechnologyBudget />;

      default:
        return (
          <section className="technology-content">
            <h2>Workspace unavailable</h2>
            <p>Please select another Technology & IT workspace.</p>
          </section>
        );
    }
  };

  return (
    <div className="technology-it-page">
      <aside
        className="technology-sidebar"
        aria-label="Technology and IT department sidebar"
      >
        <div className="technology-brand">
          <h2>ÉLAN</h2>
          <span>H O M E S</span>
          <small>TECHNOLOGY & IT</small>
        </div>

        <nav
          className="technology-menu"
          aria-label="Technology department navigation"
        >
          <p className="technology-menu-heading">DEPARTMENT</p>

          {menuItems.map((item) => (
            <button
              type="button"
              key={item.id}
              className={activeTab === item.id ? "active" : ""}
              onClick={() => handleTabChange(item.id)}
              aria-current={activeTab === item.id ? "page" : undefined}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="technology-sidebar-bottom">
          <Link to="/company/dashboard">← Company Dashboard</Link>

          <Link to="/company/login">Company Login</Link>
        </div>
      </aside>

      <main
        className="technology-main"
        aria-label="Technology and IT workspace"
      >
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
            <span className="technology-profile-avatar" aria-hidden="true">
              IT
            </span>

            <div>
              <strong>IT Department</strong>
              <small>Department Portal Preview</small>
            </div>
          </div>
        </header>

        <div
          className="technology-workspace"
          aria-label={`${activeItem.label} workspace`}
          key={activeTab}
        >
          {renderWorkspace()}
        </div>
      </main>
    </div>
  );
}

export default TechnologyIT;
