import { useState } from "react";
import "./PropertyAccommodation.css";

import PropertiesManagement from "./PropertiesManagement";
import StaysManagement from "./StaysManagement";
import CuratorSubmissions from "./CuratorSubmissions";
import LandManagement from "./LandManagement";
import ViewingRequests from "./ViewingRequests";
import Transactions from "./Transactions";
import Enquiries from "./Enquiries";
import OwnersManagement from "./OwnersManagement";
import DepartmentCoordination from "./DepartmentCoordination";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

const sections = [
  { id: "overview", label: "Department Overview" },
  { id: "properties", label: "Properties for Sale" },
  { id: "stays", label: "Stays & Reservations" },
  { id: "curator-submissions", label: "Curator Submissions" },
  { id: "land", label: "Land Listings" },
  {
    id: "viewing-requests",
    label: "Viewing Requests",
  },
  { id: "transactions", label: "Transactions" },
  { id: "enquiries", label: "Enquiries" },
  { id: "owners", label: "Curator Management" },
  {
    id: "coordination",
    label: "Internal Communication & Shared Records",
  },
  { id: "budget", label: "Department Budget" },
  { id: "reports", label: "Weekly Expenditure" },
];

function PropertyAccommodation() {
  const [activeSection, setActiveSection] = useState("overview");

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return (
          <section className="pa-section">
            <div className="pa-section-heading">
              <div>
                <span className="pa-eyebrow">PROPERTY & ACCOMMODATION</span>
                <h2>Department Overview</h2>
                <p>
                  Manage property sales, short-stay accommodation, land listings
                  and department operations.
                </p>
              </div>
            </div>

            <div className="pa-stat-grid">
              <article className="pa-stat-card">
                <span>Properties for Sale</span>
                <strong>0</strong>
                <small>Active sales listings</small>
              </article>

              <article className="pa-stat-card">
                <span>Available Stays</span>
                <strong>0</strong>
                <small>Short-stay listings</small>
              </article>

              <article className="pa-stat-card">
                <span>Reservations</span>
                <strong>0</strong>
                <small>Accommodation reservations</small>
              </article>

              <article className="pa-stat-card">
                <span>Open Enquiries</span>
                <strong>0</strong>
                <small>Awaiting follow-up</small>
              </article>
            </div>

            <div className="pa-content-card">
              <h3>Department Responsibilities</h3>

              <div className="pa-responsibility-grid">
                <div>
                  <h4>Property Sales</h4>
                  <p>
                    Manage houses, villas, apartments and other properties
                    offered for sale.
                  </p>
                </div>

                <div>
                  <h4>Short-Stay Accommodation</h4>
                  <p>
                    Manage BNBs, Airbnb-style accommodation, availability and
                    guest reservations.
                  </p>
                </div>

                <div>
                  <h4>Land Listings</h4>
                  <p>
                    Manage a limited number of land listings where available.
                  </p>
                </div>

                <div>
                  <h4>Client Relations</h4>
                  <p>
                    Coordinate enquiries, property viewings, reservations and
                    owner communication.
                  </p>
                </div>
              </div>
            </div>

            <div className="pa-content-card">
              <h3>Department Operations</h3>
              <p>
                Use the navigation menu to manage each area of the department.
                Department records and financial information will be connected
                to the company systems during backend development.
              </p>
            </div>
          </section>
        );

      case "properties":
        return <PropertiesManagement />;

      case "stays":
        return <StaysManagement />;

      case "curator-submissions":
        return <CuratorSubmissions />;

      case "viewing-requests":
        return <ViewingRequests />;

      case "land":
        return <LandManagement />;
      case "transactions":
        return <Transactions />;

      case "enquiries":
        return <Enquiries />;

      case "owners":
        return <OwnersManagement />;

      case "coordination":
        return <DepartmentCoordination />;

      case "budget":
        return <DepartmentBudget />;

      case "reports":
        return <WeeklyExpenditure />;

      default:
        return null;
    }
  };

  return (
    <div className="pa-dashboard">
      <aside className="pa-sidebar">
        <div className="pa-sidebar-brand">
          <span className="pa-brand-name">ÉLAN</span>
          <span className="pa-brand-subtitle">H O M E S</span>
        </div>

        <div className="pa-sidebar-heading">DEPARTMENT</div>
        <h2 className="pa-department-name">Property & Accommodation</h2>

        <nav className="pa-navigation">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={
                activeSection === section.id
                  ? "pa-nav-item active"
                  : "pa-nav-item"
              }
              onClick={() => setActiveSection(section.id)}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <div className="pa-sidebar-footer">
          <span>ÉLAN HOMES</span>
          <small>Company Portal</small>
        </div>
      </aside>

      <main className="pa-main">
        <header className="pa-topbar">
          <div>
            <span className="pa-topbar-label">COMPANY PORTAL</span>
            <h1>Property & Accommodation</h1>
          </div>

          <div className="pa-user-placeholder">Department Workspace</div>
        </header>

        {renderSection()}
      </main>
    </div>
  );
}

export default PropertyAccommodation;
