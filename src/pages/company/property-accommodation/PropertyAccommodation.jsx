import { useEffect, useState } from "react";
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

import {
  readProperties,
  subscribeToPropertyUpdates,
} from "../../../data/propertyStore";

import { readStays, subscribeToStayUpdates } from "../../../data/staysStore";

const sections = [
  { id: "overview", label: "Department Overview" },
  { id: "properties", label: "Properties for Sale" },
  { id: "stays", label: "Stays & Reservations" },
  { id: "curator-submissions", label: "Curator Submissions" },
  { id: "land", label: "Land Listings" },
  { id: "viewing-requests", label: "Viewing Requests" },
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

function readLocalRecords(key) {
  try {
    if (typeof window === "undefined") return [];

    const stored = window.localStorage.getItem(key);
    const records = stored ? JSON.parse(stored) : [];

    return Array.isArray(records) ? records : [];
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return [];
  }
}

function isApproved(record) {
  return String(record?.approvalStatus || "").toLowerCase() === "approved";
}

function isAvailable(record) {
  const status = String(
    record?.availabilityStatus || record?.status || "available",
  )
    .trim()
    .toLowerCase()
    .replaceAll(" ", "_")
    .replaceAll("-", "_");

  return !["sold", "unavailable", "inactive", "archived"].includes(status);
}

function isActiveReservation(booking) {
  const status = String(booking?.bookingStatus || booking?.status || "")
    .trim()
    .toLowerCase()
    .replaceAll(" ", "_")
    .replaceAll("-", "_");

  return ![
    "cancelled",
    "canceled",
    "completed",
    "checked_out",
    "rejected",
  ].includes(status);
}

function isOpenEnquiry(enquiry) {
  const status = String(enquiry?.status || "")
    .trim()
    .toUpperCase()
    .replaceAll(" ", "_")
    .replaceAll("-", "_");

  return !["COMPLETED", "CANCELLED", "CANCELED", "REJECTED"].includes(status);
}

function readOverviewRecords() {
  let properties = [];
  let stays = [];

  try {
    const records = readProperties();
    properties = Array.isArray(records) ? records : [];
  } catch (error) {
    console.error("Unable to read property inventory:", error);
  }

  try {
    const records = readStays();
    stays = Array.isArray(records) ? records : [];
  } catch (error) {
    console.error("Unable to read stay inventory:", error);
  }

  const bookings = readLocalRecords("elanBookings");
  const enquiries = readLocalRecords("elanEnquiries");

  return {
    properties: properties.filter(
      (property) => isApproved(property) && isAvailable(property),
    ).length,

    stays: stays.filter((stay) => isApproved(stay) && isAvailable(stay)).length,

    reservations: bookings.filter(isActiveReservation).length,

    enquiries: enquiries.filter(isOpenEnquiry).length,
  };
}

function PropertyAccommodation() {
  const [activeSection, setActiveSection] = useState("overview");
  const [overview, setOverview] = useState(readOverviewRecords);

  useEffect(() => {
    const refreshOverview = () => {
      setOverview(readOverviewRecords());
    };

    const unsubscribeProperties = subscribeToPropertyUpdates(refreshOverview);

    const unsubscribeStays = subscribeToStayUpdates(refreshOverview);

    const eventNames = [
      "elanBookingsUpdated",
      "elanEnquiriesUpdated",
      "storage",
    ];

    eventNames.forEach((eventName) => {
      window.addEventListener(eventName, refreshOverview);
    });

    return () => {
      if (typeof unsubscribeProperties === "function") {
        unsubscribeProperties();
      }

      if (typeof unsubscribeStays === "function") {
        unsubscribeStays();
      }

      eventNames.forEach((eventName) => {
        window.removeEventListener(eventName, refreshOverview);
      });
    };
  }, []);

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
                  Manage property sales, short-stay accommodation, limited land
                  listings and department operations.
                </p>
              </div>
            </div>

            <div className="pa-stat-grid">
              <article className="pa-stat-card">
                <span>Approved Properties for Sale</span>
                <strong>{overview.properties}</strong>
                <small>Approved and available sales listings</small>
              </article>

              <article className="pa-stat-card">
                <span>Approved Stays</span>
                <strong>{overview.stays}</strong>
                <small>Approved short-stay listings</small>
              </article>

              <article className="pa-stat-card">
                <span>Active Reservations</span>
                <strong>{overview.reservations}</strong>
                <small>Reservations not cancelled or completed</small>
              </article>

              <article className="pa-stat-card">
                <span>Open Enquiries</span>
                <strong>{overview.enquiries}</strong>
                <small>Enquiries awaiting completion</small>
              </article>
            </div>

            <div className="pa-content-card">
              <h3>Department Responsibilities</h3>

              <div className="pa-responsibility-grid">
                <div>
                  <h4>Property Sales</h4>
                  <p>
                    Manage houses, villas, apartments and other residential
                    properties offered for sale.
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
                  <h4>Curator Relations</h4>
                  <p>
                    Review curator submissions, manage curator records and
                    coordinate property owners.
                  </p>
                </div>

                <div>
                  <h4>Client Relations</h4>
                  <p>
                    Coordinate enquiries, property viewings, reservations and
                    owner communication.
                  </p>
                </div>

                <div>
                  <h4>Department Operations</h4>
                  <p>
                    Manage internal coordination, departmental budgets and
                    weekly expenditure reports.
                  </p>
                </div>
              </div>
            </div>

            <div className="pa-content-card">
              <h3>Department Operations</h3>

              <p>
                Use the navigation menu to manage each area of the department.
                Shared records and financial information currently use the
                frontend data stores. Secure access, database transactions and
                authoritative reporting will be implemented during backend
                development.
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

        <nav
          className="pa-navigation"
          aria-label="Property and Accommodation navigation"
        >
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={
                activeSection === section.id
                  ? "pa-nav-item active"
                  : "pa-nav-item"
              }
              aria-current={activeSection === section.id ? "page" : undefined}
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
