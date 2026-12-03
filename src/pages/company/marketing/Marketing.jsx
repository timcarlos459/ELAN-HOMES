import { useState } from "react";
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
  {
    id: "coordination",
    label: "Department Coordination",
    icon: "🔗",
  },
  { id: "budget", label: "Department Budget", icon: "▤" },
  { id: "expenditure", label: "Weekly Expenditure", icon: "▧" },
];

export default function Marketing() {
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeItem =
    sections.find((section) => section.id === activeSection) || sections[0];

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
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`marketing-sidebar ${
          sidebarOpen ? "marketing-sidebar-open" : ""
        }`}
      >
        <div className="marketing-brand">
          <span className="marketing-brand-name">ÉLAN</span>
          <span className="marketing-brand-subtitle">H O M E S</span>
        </div>

        <div className="marketing-department-heading">
          <span>DEPARTMENT WORKSPACE</span>
          <h2>Marketing</h2>
        </div>

        <nav className="marketing-navigation">
          {sections.map((section) => (
            <button
              type="button"
              key={section.id}
              className={`marketing-nav-item ${
                activeSection === section.id ? "active" : ""
              }`}
              onClick={() => {
                setActiveSection(section.id);
                setSidebarOpen(false);
              }}
            >
              <span className="marketing-nav-icon">{section.icon}</span>
              <span>{section.label}</span>
            </button>
          ))}
        </nav>

        <div className="marketing-sidebar-footer">
          <span>ÉLAN HOMES</span>
          <small>Marketing Department</small>
        </div>
      </aside>

      <main className="marketing-main">
        <header className="marketing-topbar">
          <button
            type="button"
            className="marketing-menu-toggle"
            onClick={() => setSidebarOpen((previous) => !previous)}
            aria-label="Toggle department navigation"
          >
            ☰
          </button>

          <div className="marketing-breadcrumb">
            <span>Company</span>
            <span>/</span>
            <strong>Marketing</strong>
            <span>/</span>
            <strong>{activeItem.label}</strong>
          </div>

          <div className="marketing-user-label">
            <span className="marketing-user-indicator" />
            <span>Department Workspace</span>
          </div>
        </header>

        <section className="marketing-content">{renderSection()}</section>
      </main>
    </div>
  );
}
