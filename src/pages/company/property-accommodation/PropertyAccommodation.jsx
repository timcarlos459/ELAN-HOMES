import { useState } from "react";
import "./PropertyAccommodation.css";

import PropertiesManagement from "./PropertiesManagement";
import StaysManagement from "./StaysManagement";
import CuratorSubmissions from "./CuratorSubmissions";
import LandManagement from "./LandManagement";
import ViewingRequests from "./ViewingRequests";
import Transactions from "./Transactions";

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
  { id: "owners", label: "Owners & Providers" },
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
        return (
          <PlaceholderSection
            title="Client Enquiries"
            description="Coordinate enquiries relating to property sales and accommodation."
            features={[
              "Record new enquiries",
              "Assign follow-up responsibility",
              "Track enquiry status",
              "Maintain communication history",
            ]}
          />
        );

      case "owners":
        return (
          <PlaceholderSection
            title="Owners & Providers"
            description="Maintain records of property owners and accommodation providers."
            features={[
              "Maintain owner and provider profiles",
              "Link owners to their listings",
              "Record agreements and documents",
              "Track listing relationships",
            ]}
          />
        );

      case "budget":
        return (
          <PlaceholderSection
            title="Department Budget"
            description="Department financial management will be developed using the company's shared Finance records."
            features={[
              "View approved departmental allocation",
              "Record authorised expenditure",
              "Monitor remaining budget",
              "Submit budget change requests",
            ]}
          />
        );

      case "reports":
        return (
          <PlaceholderSection
            title="Weekly Expenditure Reports"
            description="Prepare and submit the department's weekly expenditure reports to Finance & Accounts."
            features={[
              "Prepare weekly expenditure summaries",
              "Include expense details and receipt references",
              "Submit reports to Finance",
              "Track report review status",
            ]}
          />
        );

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

function PlaceholderSection({ title, description, features }) {
  return (
    <section className="pa-section">
      <div className="pa-section-heading">
        <div>
          <span className="pa-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>

      <div className="pa-content-card">
        <h3>Workspace</h3>

        <p className="pa-placeholder-notice">
          This workspace has been created. Its detailed management functions
          will be added in the next development steps.
        </p>

        <div className="pa-feature-list">
          {features.map((feature) => (
            <div className="pa-feature-item" key={feature}>
              <span className="pa-feature-dot" />
              {feature}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PropertyAccommodation;
