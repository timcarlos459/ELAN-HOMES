import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./HumanResources.css";

import Overview from "./Overview";
import EmployeeDirectory from "./EmployeeDirectory";
import Recruitment from "./Recruitment";
import EmployeeOnboarding from "./EmployeeOnboarding";
import AttendanceLeave from "./AttendanceLeave";
import PerformanceDevelopment from "./PerformanceDevelopment";
import EmployeeRelations from "./EmployeeRelations";
import TrainingDevelopment from "./TrainingDevelopment";
import StaffRecords from "./StaffRecords";
import EmployeeExit from "./EmployeeExit";
import DepartmentCoordination from "./DepartmentCoordination";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

const sections = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "employees", label: "Employee Directory", icon: "♙" },
  { id: "recruitment", label: "Recruitment & Applications", icon: "▣" },
  { id: "onboarding", label: "Employee Onboarding", icon: "＋" },
  { id: "attendance", label: "Attendance & Leave", icon: "◷" },
  { id: "performance", label: "Performance & Development", icon: "▥" },
  { id: "relations", label: "Employee Relations & Cases", icon: "♡" },
  { id: "training", label: "Training & Development", icon: "▤" },
  { id: "records", label: "Staff Records & Documents", icon: "▧" },
  { id: "exit", label: "Employee Exit & Clearance", icon: "↗" },
  { id: "coordination", label: "Department Coordination", icon: "⇄" },
  { id: "budget", label: "Department Budget", icon: "▨" },
  { id: "expenditure", label: "Weekly Expenditure", icon: "▧" },
];

function HumanResources() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const handleNavigate = (event) => {
      const section = event.detail?.section;

      if (sections.some((item) => item.id === section)) {
        setActiveSection(section);
        setSidebarOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("elanHumanResourcesNavigate", handleNavigate);

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("elanHumanResourcesNavigate", handleNavigate);

      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const activeItem =
    sections.find((section) => section.id === activeSection) || sections[0];

  const handleSectionChange = (sectionId) => {
    setActiveSection(sectionId);
    setSidebarOpen(false);
  };

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return <Overview />;

      case "employees":
        return <EmployeeDirectory />;

      case "recruitment":
        return <Recruitment />;

      case "onboarding":
        return <EmployeeOnboarding />;

      case "attendance":
        return <AttendanceLeave />;

      case "performance":
        return <PerformanceDevelopment />;

      case "relations":
        return <EmployeeRelations />;

      case "training":
        return <TrainingDevelopment />;

      case "records":
        return <StaffRecords />;

      case "exit":
        return <EmployeeExit />;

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

  return (
    <div className="hr-dashboard">
      {sidebarOpen && (
        <button
          type="button"
          className="hr-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
          tabIndex={-1}
        />
      )}

      <aside
        id="hr-sidebar"
        className={`hr-sidebar ${sidebarOpen ? "hr-sidebar-open" : ""}`}
        aria-label="Human Resources department navigation"
      >
        <div className="hr-brand">
          <span className="hr-brand-name">ÉLAN</span>
          <span className="hr-brand-subtitle">H O M E S</span>
        </div>

        <div className="hr-department-heading">
          <span>DEPARTMENT WORKSPACE</span>
          <h2>Human Resources</h2>
        </div>

        <nav className="hr-navigation" aria-label="HR workspace sections">
          {sections.map((section) => {
            const isActive = activeSection === section.id;

            return (
              <button
                type="button"
                key={section.id}
                className={`hr-nav-item ${isActive ? "active" : ""}`}
                onClick={() => handleSectionChange(section.id)}
                aria-current={isActive ? "page" : undefined}
                aria-controls="hr-active-content"
              >
                <span className="hr-nav-icon" aria-hidden="true">
                  {section.icon}
                </span>

                <span>{section.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hr-sidebar-footer">
          <Link to="/company/dashboard">← Company Dashboard</Link>

          <small>ÉLAN HOMES · Human Resources</small>
        </div>
      </aside>

      <main className="hr-main">
        <header className="hr-topbar">
          <button
            type="button"
            className="hr-menu-toggle"
            onClick={() => setSidebarOpen((previous) => !previous)}
            aria-label={
              sidebarOpen
                ? "Close department navigation"
                : "Open department navigation"
            }
            aria-expanded={sidebarOpen}
            aria-controls="hr-sidebar"
          >
            ☰
          </button>

          <div className="hr-breadcrumb" aria-label="Breadcrumb">
            <span>Company</span>
            <span aria-hidden="true">/</span>
            <strong>Human Resources</strong>
            <span aria-hidden="true">/</span>
            <strong aria-current="page">{activeItem.label}</strong>
          </div>

          <div className="hr-user-label">
            <span className="hr-user-indicator" aria-hidden="true" />
            <span>Department Workspace</span>
          </div>
        </header>

        <section
          className="hr-content"
          id="hr-active-content"
          aria-label={`${activeItem.label} workspace`}
        >
          {renderSection()}
        </section>
      </main>
    </div>
  );
}

export default HumanResources;
