import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./CuratorRelations.css";

import Overview from "./Overview";
import CuratorDirectory from "./CuratorDirectory";
import CuratorApplications from "./CuratorApplications";
import CuratorVerification from "./CuratorVerification";
import CuratorAgreements from "./CuratorAgreements";
import CuratorPerformance from "./CuratorPerformance";
import CuratorSupport from "./CuratorSupport";
import DepartmentCoordination from "./DepartmentCoordination";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

const sections = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "directory", label: "Curator Directory", icon: "♙" },
  { id: "applications", label: "Curator Applications", icon: "▣" },
  { id: "verification", label: "Curator Verification", icon: "✓" },
  { id: "agreements", label: "Agreements & Contracts", icon: "▤" },
  { id: "performance", label: "Performance & Activity", icon: "▥" },
  { id: "support", label: "Curator Support", icon: "♡" },
  { id: "coordination", label: "Department Coordination", icon: "⇄" },
  { id: "budget", label: "Department Budget", icon: "▧" },
  { id: "expenditure", label: "Weekly Expenditure", icon: "▨" },
];

function CuratorRelations() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const handleDepartmentNavigation = (event) => {
      const requestedSection = event.detail?.section;

      const sectionExists = sections.some(
        (section) => section.id === requestedSection,
      );

      if (sectionExists) {
        setActiveSection(requestedSection);
        setSidebarOpen(false);
      }
    };

    window.addEventListener(
      "elanCuratorRelationsNavigate",
      handleDepartmentNavigation,
    );

    return () => {
      window.removeEventListener(
        "elanCuratorRelationsNavigate",
        handleDepartmentNavigation,
      );
    };
  }, []);

  const activeItem =
    sections.find((section) => section.id === activeSection) || sections[0];

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return <Overview />;

      case "directory":
        return <CuratorDirectory />;

      case "applications":
        return <CuratorApplications />;

      case "verification":
        return <CuratorVerification />;

      case "agreements":
        return <CuratorAgreements />;

      case "performance":
        return <CuratorPerformance />;

      case "support":
        return <CuratorSupport />;

      case "coordination":
        return <DepartmentCoordination />;

      case "budget":
        return <DepartmentBudget />;

      case "expenditure":
        return <WeeklyExpenditure />;

      default:
        return <Overview />;
    }
  };

  const handleSectionChange = (sectionId) => {
    setActiveSection(sectionId);
    setSidebarOpen(false);
  };

  return (
    <div className="curator-relations-dashboard">
      {sidebarOpen && (
        <button
          type="button"
          className="cr-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close department navigation"
          tabIndex={-1}
        />
      )}

      <aside
        className={`cr-sidebar ${sidebarOpen ? "cr-sidebar-open" : ""}`}
        aria-label="Curator Relations navigation"
      >
        <div className="cr-brand">
          <span className="cr-brand-name">ÉLAN</span>
          <span className="cr-brand-subtitle">H O M E S</span>
        </div>

        <div className="cr-department-heading">
          <span>DEPARTMENT WORKSPACE</span>
          <h2>Curator Relations</h2>
        </div>

        <nav className="cr-navigation" aria-label="Department sections">
          {sections.map((section) => (
            <button
              type="button"
              key={section.id}
              className={`cr-nav-item ${
                activeSection === section.id ? "active" : ""
              }`}
              onClick={() => handleSectionChange(section.id)}
              aria-current={activeSection === section.id ? "page" : undefined}
            >
              <span className="cr-nav-icon" aria-hidden="true">
                {section.icon}
              </span>

              <span>{section.label}</span>
            </button>
          ))}
        </nav>

        <div className="cr-sidebar-footer">
          <Link to="/company/dashboard">← Company Dashboard</Link>
          <small>ÉLAN HOMES · Curator Relations</small>
        </div>
      </aside>

      <main className="cr-main">
        <header className="cr-topbar">
          <button
            type="button"
            className="cr-menu-toggle"
            onClick={() => setSidebarOpen((previous) => !previous)}
            aria-label={
              sidebarOpen
                ? "Close department navigation"
                : "Open department navigation"
            }
            aria-expanded={sidebarOpen}
            aria-controls="cr-department-navigation"
          >
            ☰
          </button>

          <div className="cr-breadcrumb" aria-label="Breadcrumb">
            <span>Company</span>
            <span aria-hidden="true">/</span>
            <strong>Curator Relations</strong>
            <span aria-hidden="true">/</span>
            <strong>{activeItem.label}</strong>
          </div>

          <div className="cr-user-label">
            <span className="cr-user-indicator" aria-hidden="true" />
            <span>Department Workspace</span>
          </div>
        </header>

        <section
          className="cr-content"
          aria-label={`${activeItem.label} workspace`}
        >
          {renderSection()}
        </section>
      </main>
    </div>
  );
}

export default CuratorRelations;
