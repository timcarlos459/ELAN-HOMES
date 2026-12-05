import { useState } from "react";
import "./CustomerService.css";

import Overview from "./Overview";
import LiveSupportWorkspace from "./LiveSupportWorkspace";
import CustomerInquiries from "./CustomerInquiries";
import ComplaintsIssues from "./ComplaintsIssues";
import CustomerServiceCases from "./CustomerServiceCases";
import Escalations from "./Escalations";
import CustomerCommunications from "./CustomerCommunications";
import CustomerFollowUps from "./CustomerFollowUps";
import DepartmentCoordination from "./DepartmentCoordination";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

const sections = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "livesupport", label: "Live Support", icon: "💬" },
  { id: "inquiries", label: "Customer Inquiries", icon: "✉" },
  { id: "complaints", label: "Complaints & Issues", icon: "⚑" },
  { id: "cases", label: "Customer Service Cases", icon: "▤" },
  { id: "escalations", label: "Escalations", icon: "↗" },
  { id: "communications", label: "Customer Communications", icon: "☏" },
  { id: "followups", label: "Customer Follow-ups", icon: "◷" },
  {
    id: "coordination",
    label: "Internal Communication & Shared Records",
    icon: "⇄",
  },
  { id: "budget", label: "Department Budget", icon: "₦" },
  { id: "reports", label: "Weekly Expenditure", icon: "▥" },
];

function CustomerService() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeItem = sections.find((section) => section.id === activeSection);

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return <Overview />;

      case "livesupport":
        return <LiveSupportWorkspace />;

      case "inquiries":
        return <CustomerInquiries />;

      case "complaints":
        return <ComplaintsIssues />;

      case "cases":
        return <CustomerServiceCases />;

      case "escalations":
        return <Escalations />;

      case "communications":
        return <CustomerCommunications />;

      case "followups":
        return <CustomerFollowUps />;

      case "coordination":
        return <DepartmentCoordination />;

      case "budget":
        return <DepartmentBudget />;

      case "reports":
        return <WeeklyExpenditure />;

      default:
        return (
          <div className="cs-coming-soon">
            <span className="cs-eyebrow">{activeItem?.label}</span>
            <h2>{activeItem?.label}</h2>
            <p>
              This workspace will be built and connected to the department's
              shared company records.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="cs-layout">
      {sidebarOpen && (
        <button
          className="cs-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`cs-sidebar ${sidebarOpen ? "cs-sidebar-open" : ""}`}>
        <div className="cs-brand">
          <h1>
            ÉLAN <span>HOMES</span>
          </h1>
          <p>COMPANY PORTAL</p>
        </div>

        <div className="cs-department-heading">
          <span>DEPARTMENT</span>
          <h2>Customer Service</h2>
        </div>

        <nav className="cs-navigation">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={`cs-nav-item ${
                activeSection === section.id ? "active" : ""
              }`}
              onClick={() => {
                setActiveSection(section.id);
                setSidebarOpen(false);
              }}
            >
              <span className="cs-nav-icon">{section.icon}</span>
              <span>{section.label}</span>
            </button>
          ))}
        </nav>

        <div className="cs-sidebar-footer">
          <span>ÉLAN HOMES</span>
          <small>Customer Service Portal</small>
        </div>
      </aside>

      <main className="cs-main">
        <header className="cs-topbar">
          <button
            className="cs-menu-button"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            ☰
          </button>

          <div>
            <span className="cs-topbar-label">COMPANY DEPARTMENT</span>
            <h2>Customer Service</h2>
          </div>

          <div className="cs-user-label">
            <span className="cs-user-dot" />
            Department Workspace
          </div>
        </header>

        <div className="cs-content">
          <div className="cs-page-heading">
            <div>
              <span className="cs-eyebrow">ÉLAN HOMES / CUSTOMER SERVICE</span>
              <h1>{activeItem?.label}</h1>
            </div>
          </div>

          {renderSection()}
        </div>
      </main>
    </div>
  );
}

export default CustomerService;
