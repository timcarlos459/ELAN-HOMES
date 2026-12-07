import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./LegalCompliance.css";

import Overview from "./Overview";
import LegalDocuments from "./LegalDocuments";
import ContractsAgreements from "./ContractsAgreements";
import RegulatoryCompliance from "./RegulatoryCompliance";
import LicencesPermits from "./LicencesPermits";
import PoliciesProcedures from "./PoliciesProcedures";
import LegalCases from "./LegalCases";
import RiskManagement from "./RiskManagement";
import DataProtection from "./DataProtection";
import LegalRequests from "./LegalRequests";
import DepartmentCoordination from "./DepartmentCoordination";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

const sections = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "documents", label: "Legal Documents & Records", icon: "▤" },
  { id: "contracts", label: "Contracts & Agreements", icon: "▧" },
  { id: "compliance", label: "Regulatory Compliance", icon: "✓" },
  { id: "licences", label: "Licences & Permits", icon: "▣" },
  { id: "policies", label: "Policies & Procedures", icon: "≡" },
  { id: "cases", label: "Legal Cases & Disputes", icon: "⚖" },
  { id: "risks", label: "Risk Management", icon: "△" },
  { id: "data-protection", label: "Data Protection & Privacy", icon: "◇" },
  { id: "requests", label: "Legal Requests & Approvals", icon: "↗" },
  { id: "coordination", label: "Department Coordination", icon: "⇄" },
  { id: "budget", label: "Department Budget", icon: "▨" },
  { id: "expenditure", label: "Weekly Expenditure", icon: "▧" },
];

function LegalCompliance() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Listen for navigation requests from department shortcuts.
  useEffect(() => {
    const handleNavigation = (event) => {
      const requestedSection = event.detail?.section;

      const sectionExists = sections.some(
        (section) => section.id === requestedSection,
      );

      if (sectionExists) {
        setActiveSection(requestedSection);
        setSidebarOpen(false);
      }
    };

    window.addEventListener("elanLegalComplianceNavigate", handleNavigation);

    return () => {
      window.removeEventListener(
        "elanLegalComplianceNavigate",
        handleNavigation,
      );
    };
  }, []);

  // Allow the mobile sidebar to close with Escape.
  useEffect(() => {
    if (!sidebarOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen]);

  const activeItem =
    sections.find((section) => section.id === activeSection) || sections[0];

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return <Overview />;

      case "documents":
        return <LegalDocuments />;

      case "contracts":
        return <ContractsAgreements />;

      case "compliance":
        return <RegulatoryCompliance />;

      case "licences":
        return <LicencesPermits />;

      case "policies":
        return <PoliciesProcedures />;

      case "cases":
        return <LegalCases />;

      case "risks":
        return <RiskManagement />;

      case "data-protection":
        return <DataProtection />;

      case "requests":
        return <LegalRequests />;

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
    <div className="lc-dashboard">
      {sidebarOpen && (
        <button
          type="button"
          className="lc-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close department navigation"
          tabIndex={-1}
        />
      )}

      <aside
        id="lc-department-sidebar"
        className={`lc-sidebar ${sidebarOpen ? "lc-sidebar-open" : ""}`}
        aria-label="Legal and Compliance department navigation"
      >
        <div className="lc-brand">
          <span className="lc-brand-name">ÉLAN</span>
          <span className="lc-brand-subtitle">H O M E S</span>
        </div>

        <div className="lc-department-heading">
          <span>DEPARTMENT WORKSPACE</span>
          <h2>Legal & Compliance</h2>
        </div>

        <nav className="lc-navigation" aria-label="Department sections">
          {sections.map((section) => {
            const isActive = activeSection === section.id;

            return (
              <button
                type="button"
                key={section.id}
                className={`lc-nav-item ${isActive ? "active" : ""}`}
                onClick={() => handleSectionChange(section.id)}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="lc-nav-icon" aria-hidden="true">
                  {section.icon}
                </span>

                <span>{section.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="lc-sidebar-footer">
          <Link to="/company/dashboard">← Company Dashboard</Link>

          <small>ÉLAN HOMES · Legal & Compliance</small>
        </div>
      </aside>

      <main className="lc-main">
        <header className="lc-topbar">
          <button
            type="button"
            className="lc-menu-toggle"
            onClick={() => setSidebarOpen((previous) => !previous)}
            aria-label={
              sidebarOpen
                ? "Close department navigation"
                : "Open department navigation"
            }
            aria-expanded={sidebarOpen}
            aria-controls="lc-department-sidebar"
          >
            ☰
          </button>

          <div className="lc-breadcrumb" aria-label="Breadcrumb">
            <span>Company</span>
            <span aria-hidden="true">/</span>
            <strong>Legal & Compliance</strong>
            <span aria-hidden="true">/</span>
            <strong>{activeItem.label}</strong>
          </div>

          <div className="lc-user-label">
            <span className="lc-user-indicator" aria-hidden="true" />
            <span>Department Workspace</span>
          </div>
        </header>

        <section className="lc-content" aria-label={activeItem.label}>
          {renderSection()}
        </section>
      </main>
    </div>
  );
}

export default LegalCompliance;
