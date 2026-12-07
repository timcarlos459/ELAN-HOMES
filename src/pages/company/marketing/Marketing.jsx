import { useEffect, useState } from "react";
import "./Marketing.css";

import Overview from "./Overview";
import MarketingCampaigns from "./MarketingCampaigns";
import ContentBrandManagement from "./ContentBrandManagement";
import SocialMediaManagement from "./SocialMediaManagement";
import WebsiteSEO from "./WebsiteSEO";
import PromotionsAdvertising from "./PromotionsAdvertising";
import MarketingLeads from "./MarketingLeads";
import MarketingAnalytics from "./MarketingAnalytics";
import DepartmentCoordination from "./DepartmentCoordination";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

const sections = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "campaigns", label: "Marketing Campaigns", icon: "▣" },
  { id: "content", label: "Content & Brand Management", icon: "✎" },
  { id: "social", label: "Social Media Management", icon: "◎" },
  { id: "seo", label: "Website & SEO", icon: "⌕" },
  { id: "promotions", label: "Promotions & Advertising", icon: "◇" },
  { id: "leads", label: "Leads & Marketing Enquiries", icon: "♧" },
  { id: "analytics", label: "Marketing Analytics & Reports", icon: "▥" },
  { id: "coordination", label: "Department Coordination", icon: "🔗" },
  { id: "budget", label: "Department Budget", icon: "▤" },
  { id: "expenditure", label: "Weekly Expenditure", icon: "▧" },
];

export default function Marketing() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeItem =
    sections.find((section) => section.id === activeSection) || sections[0];

  // Close the mobile sidebar using Escape.
  useEffect(() => {
    if (!sidebarOpen) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen]);

  // Prevent background scrolling while the mobile sidebar is open.
  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  const handleSectionChange = (sectionId) => {
    setActiveSection(sectionId);
    setSidebarOpen(false);
  };

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return <Overview />;

      case "campaigns":
        return <MarketingCampaigns />;

      case "content":
        return <ContentBrandManagement />;

      case "social":
        return <SocialMediaManagement />;

      case "seo":
        return <WebsiteSEO />;

      case "promotions":
        return <PromotionsAdvertising />;

      case "leads":
        return <MarketingLeads />;

      case "analytics":
        return <MarketingAnalytics />;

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
    <div className="marketing-dashboard">
      {sidebarOpen && (
        <button
          type="button"
          className="marketing-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close department navigation"
          tabIndex={-1}
        />
      )}

      <aside
        id="marketing-sidebar"
        className={`marketing-sidebar ${
          sidebarOpen ? "marketing-sidebar-open" : ""
        }`}
        aria-label="Marketing department sidebar"
      >
        <div className="marketing-brand">
          <span className="marketing-brand-name">ÉLAN</span>
          <span className="marketing-brand-subtitle">H O M E S</span>
        </div>

        <div className="marketing-department-heading">
          <span>DEPARTMENT WORKSPACE</span>
          <h2>Marketing</h2>
        </div>

        <nav
          className="marketing-navigation"
          aria-label="Marketing workspace sections"
        >
          {sections.map((section) => (
            <button
              type="button"
              key={section.id}
              className={`marketing-nav-item ${
                activeSection === section.id ? "active" : ""
              }`}
              onClick={() => handleSectionChange(section.id)}
              aria-current={activeSection === section.id ? "page" : undefined}
            >
              <span className="marketing-nav-icon" aria-hidden="true">
                {section.icon}
              </span>

              <span>{section.label}</span>
            </button>
          ))}
        </nav>

        <div className="marketing-sidebar-footer">
          <span>ÉLAN HOMES</span>
          <small>Marketing Department</small>
        </div>
      </aside>

      <main
        className="marketing-main"
        aria-label="Marketing department workspace"
      >
        <header className="marketing-topbar">
          <button
            type="button"
            className="marketing-menu-toggle"
            onClick={() => setSidebarOpen((previous) => !previous)}
            aria-label={
              sidebarOpen
                ? "Close department navigation"
                : "Open department navigation"
            }
            aria-expanded={sidebarOpen}
            aria-controls="marketing-sidebar"
          >
            <span aria-hidden="true">☰</span>
          </button>

          <div className="marketing-breadcrumb" aria-label="Breadcrumb">
            <span>Company</span>
            <span aria-hidden="true">/</span>
            <strong>Marketing</strong>
            <span aria-hidden="true">/</span>
            <strong aria-current="page">{activeItem.label}</strong>
          </div>

          <div className="marketing-user-label">
            <span className="marketing-user-indicator" aria-hidden="true" />
            <span>Department Workspace</span>
          </div>
        </header>

        <section
          className="marketing-content"
          aria-label={`${activeItem.label} workspace`}
          key={activeSection}
        >
          {renderSection()}
        </section>
      </main>
    </div>
  );
}
