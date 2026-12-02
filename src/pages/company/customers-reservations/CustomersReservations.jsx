import { useEffect, useState } from "react";
import "./CustomersReservations.css";

import CustomerRecords from "./CustomerRecords";
import Overview from "./Overview";
import ViewingRequestsWorkspace from "./ViewingRequestsWorkspace";
import StayReservationsWorkspace from "./StayReservationsWorkspace";
import CustomerChangesWorkspace from "./CustomerChangesWorkspace";
import DepartmentCoordinationWorkspace from "./DepartmentCoordinationWorkspace";
import CustomerSupportWorkspace from "./CustomerSupportWorkspace";
import CustomerFollowUpsWorkspace from "./CustomerFollowUpsWorkspace";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

import {
  readEnquiries,
  isViewingRequest,
  isStayReservation,
  getCustomerRequests,
  getCustomerName,
  getCustomerEmail,
  getCustomerPhone,
  getListingTitle,
  getListingLocation,
} from "./customerReservationsUtils";

import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

import {
  readCustomers,
  subscribeToCustomerUpdates,
} from "../../../data/customerStore";

const sections = [
  { id: "overview", label: "Department Overview" },
  { id: "customers", label: "Customer Records" },
  { id: "viewings", label: "Property Viewings" },
  { id: "reservations", label: "Stay Reservations" },
  { id: "changes", label: "Changes & Cancellations" },
  { id: "coordination", label: "Department Coordination" },
  { id: "support", label: "Customer Support Referrals" },
  { id: "followups", label: "Customer Follow-ups" },
  { id: "budget", label: "Department Budget" },
  { id: "reports", label: "Weekly Expenditure" },
];

function CustomersReservations() {
  const [activeSection, setActiveSection] = useState("overview");

  const [customers, setCustomers] = useState(() => readCustomers());

  const [enquiries, setEnquiries] = useState(() => readEnquiries());

  const [sharedRecords, setSharedRecords] = useState(() =>
    readSharedRecords("Customers & Reservations"),
  );

  // CUSTOMER RECORD UPDATES
  useEffect(() => {
    const refreshCustomers = () => {
      setCustomers(readCustomers());
    };

    return subscribeToCustomerUpdates(refreshCustomers);
  }, []);

  // CENTRAL ENQUIRY UPDATES
  useEffect(() => {
    const refreshEnquiries = () => {
      setEnquiries(readEnquiries());
    };

    window.addEventListener("elanEnquiriesUpdated", refreshEnquiries);
    window.addEventListener("storage", refreshEnquiries);

    return () => {
      window.removeEventListener("elanEnquiriesUpdated", refreshEnquiries);
      window.removeEventListener("storage", refreshEnquiries);
    };
  }, []);

  // SHARED DEPARTMENT RECORD UPDATES
  useEffect(() => {
    const refreshSharedRecords = () => {
      setSharedRecords(readSharedRecords("Customers & Reservations"));
    };

    return subscribeToSharedRecords(refreshSharedRecords);
  }, []);

  // PROPERTY VIEWING REQUESTS
  const viewingRequests = enquiries.filter(isViewingRequest);

  // STAY RESERVATIONS
  const stayReservations = enquiries.filter(isStayReservation);

  // CUSTOMER CHANGE AND CANCELLATION REQUESTS
  const customerChangeRequests = enquiries.flatMap((record) =>
    getCustomerRequests(record).map((request) => ({
      ...request,
      enquiryId: record.id,
      category: record.category,
      listingTitle: getListingTitle(record),
      listingLocation: getListingLocation(record),
      customerName: request.customerName || getCustomerName(record),
      customerEmail: request.customerEmail || getCustomerEmail(record),
      customerPhone: request.customerPhone || getCustomerPhone(record),
      bookingReference:
        request.bookingReference ||
        record.bookingReference ||
        record.reference ||
        record.id,
    })),
  );

  // UPDATE A CUSTOMER REQUEST IN THE CENTRAL ENQUIRY STORE
  const updateCustomerRequest = (enquiryId, requestId, updates) => {
    const savedEnquiries = readEnquiries();

    const updatedEnquiries = savedEnquiries.map((record) => {
      if (record.id !== enquiryId) return record;

      const updatedRequests = getCustomerRequests(record).map((request) => {
        if (request.id !== requestId) return request;

        return {
          ...request,
          ...updates,
          updatedAt: new Date().toISOString(),
        };
      });

      return {
        ...record,
        customerRequests: updatedRequests,
      };
    });

    localStorage.setItem("elanEnquiries", JSON.stringify(updatedEnquiries));

    window.dispatchEvent(new Event("elanEnquiriesUpdated"));
  };

  // CUSTOMER SUPPORT REFERRALS
  const supportRecords = enquiries.filter((record) => {
    const supportDetails = record.supportDetails || {};

    const hasSupportDetails =
      supportDetails.required === true || supportDetails.referred === true;

    const hasSupportRequest = getCustomerRequests(record).some((request) =>
      String(request.type || request.requestType || "")
        .toLowerCase()
        .includes("support"),
    );

    return hasSupportDetails || hasSupportRequest;
  });

  // CUSTOMER FOLLOW-UP RECORDS
  const followUpRecords = enquiries.filter(
    (record) => Array.isArray(record.followUps) && record.followUps.length > 0,
  );

  // OVERVIEW FOLLOW-UP COUNT
  const pendingFollowUps = enquiries.filter((record) => {
    const status = String(
      record?.viewingDetails?.status || record?.status || "",
    ).toLowerCase();

    return !["confirmed", "declined", "cancelled", "completed"].includes(
      status,
    );
  });

  const renderSection = () => {
    switch (activeSection) {
      case "customers":
        return <CustomerRecords />;

      case "viewings":
        return <ViewingRequestsWorkspace requests={viewingRequests} />;

      case "reservations":
        return <StayReservationsWorkspace requests={stayReservations} />;

      case "changes":
        return (
          <CustomerChangesWorkspace
            requests={customerChangeRequests}
            onUpdateRequest={updateCustomerRequest}
          />
        );

      case "coordination":
        return (
          <DepartmentCoordinationWorkspace
            records={sharedRecords}
            onCreateRecord={createSharedRecord}
          />
        );

      case "support":
        return <CustomerSupportWorkspace records={supportRecords} />;

      case "followups":
        return <CustomerFollowUpsWorkspace records={followUpRecords} />;

      case "budget":
        return <DepartmentBudget />;

      case "reports":
        return <WeeklyExpenditure />;

      default:
        return (
          <Overview
            totalCustomers={customers.length}
            totalViewings={viewingRequests.length}
            totalReservations={stayReservations.length}
            totalFollowUps={pendingFollowUps.length}
          />
        );
    }
  };

  return (
    <div className="cr-dashboard">
      <aside className="cr-sidebar">
        <div className="cr-brand">
          <h2>ÉLAN</h2>
          <span>H O M E S</span>
        </div>

        <p className="cr-sidebar-label">COMPANY DEPARTMENT</p>

        <h3 className="cr-department-name">Customers & Reservations</h3>

        <nav className="cr-navigation">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={`cr-nav-item ${
                activeSection === section.id ? "active" : ""
              }`}
              onClick={() => setActiveSection(section.id)}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <div className="cr-sidebar-footer">
          <span>ÉLAN HOMES</span>
          <small>Internal Company Portal</small>
        </div>
      </aside>

      <main className="cr-main">
        <header className="cr-topbar">
          <div>
            <span className="cr-topbar-label">ÉLAN HOMES / COMPANY</span>

            <h1>Customers & Reservations</h1>
          </div>

          <div className="cr-user-label">Department Workspace</div>
        </header>

        {renderSection()}
      </main>
    </div>
  );
}

export default CustomersReservations;
