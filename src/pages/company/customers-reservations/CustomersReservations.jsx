import { useEffect, useState } from "react";
import "./CustomersReservations.css";

import CustomerRecords from "./CustomerRecords";
import Overview from "./Overview";
import ViewingRequestsWorkspace from "./ViewingRequestsWorkspace";
import GeneralEnquiriesWorkspace from "./GeneralEnquiriesWorkspace";
import StayReservationsWorkspace from "./StayReservationsWorkspace";
import CustomerChangesWorkspace from "./CustomerChangesWorkspace";
import DepartmentCoordinationWorkspace from "./DepartmentCoordinationWorkspace";
import CustomerSupportWorkspace from "./CustomerSupportWorkspace";
import CustomerFollowUpsWorkspace from "./CustomerFollowUpsWorkspace";
import InternalCommunication from "./InternalCommunication";
import DepartmentBudget from "./DepartmentBudget";
import WeeklyExpenditure from "./WeeklyExpenditure";

import {
  readEnquiries,
  isViewingRequest,
  isStayReservation,
  isGeneralEnquiry,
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

// READ THE CENTRAL STAY BOOKING STORE
const readStayBookings = () => {
  try {
    const records = JSON.parse(localStorage.getItem("elanBookings") || "[]");

    return Array.isArray(records) ? records : [];
  } catch (error) {
    console.error("Could not read stay bookings:", error);
    return [];
  }
};

const sections = [
  { id: "overview", label: "Department Overview" },
  { id: "customers", label: "Customer Records" },
  { id: "viewings", label: "Property Viewings" },
  { id: "general-enquiries", label: "General Enquiries" },
  { id: "reservations", label: "Stay Reservations" },
  { id: "changes", label: "Changes & Cancellations" },
  { id: "coordination", label: "Department Coordination" },
  { id: "support", label: "Customer Support Referrals" },
  { id: "followups", label: "Customer Follow-ups" },
  {
    id: "communication",
    label: "Internal Communication & Shared Records",
  },
  { id: "budget", label: "Department Budget" },
  { id: "reports", label: "Weekly Expenditure" },
];

function CustomersReservations() {
  const [activeSection, setActiveSection] = useState("overview");

  const [customers, setCustomers] = useState(() => readCustomers());

  const [enquiries, setEnquiries] = useState(() => readEnquiries());

  const [stayBookings, setStayBookings] = useState(() => readStayBookings());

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

  // CENTRAL STAY BOOKING UPDATES
  useEffect(() => {
    const refreshBookings = () => {
      setStayBookings(readStayBookings());
    };

    window.addEventListener("elanBookingsUpdated", refreshBookings);
    window.addEventListener("storage", refreshBookings);

    return () => {
      window.removeEventListener("elanBookingsUpdated", refreshBookings);
      window.removeEventListener("storage", refreshBookings);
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

  // GENERAL PROPERTY AND LAND ENQUIRIES
  const generalEnquiries = enquiries.filter(isGeneralEnquiry);

  // STAY RESERVATIONS
  // Customer and enquiry information comes from elanEnquiries.
  // Actual reservation status comes from elanBookings.
  const stayReservations = enquiries
    .filter(isStayReservation)
    .map((enquiry) => {
      const booking = stayBookings.find((item) => item.id === enquiry.id);

      return {
        ...enquiry,

        // Preserve enquiry workflow status separately.
        enquiryStatus: enquiry.status,

        // Reservation status must come from the booking record.
        status:
          booking?.bookingStatus ||
          booking?.status ||
          enquiry.bookingStatus ||
          "awaiting_confirmation",

        bookingStatus:
          booking?.bookingStatus ||
          booking?.status ||
          enquiry.bookingStatus ||
          "awaiting_confirmation",

        bookingReference:
          booking?.bookingReference ||
          enquiry.bookingReference ||
          enquiry.reference ||
          enquiry.id,

        invoiceReference: booking?.invoiceReference || enquiry.invoiceReference,

        invoiceStatus: booking?.invoiceStatus || enquiry.invoiceStatus,

        invoiceAmount: booking?.invoiceAmount ?? enquiry.invoiceAmount,

        paymentStatus: booking?.paymentStatus || enquiry.paymentStatus,

        paid: booking?.paid ?? enquiry.paid ?? false,

        checkIn: booking?.checkIn || enquiry.checkIn,

        checkOut: booking?.checkOut || enquiry.checkOut,

        guests: booking?.guests ?? enquiry.guests,

        bookingDetails: booking?.bookingDetails || enquiry.bookingDetails,
      };
    });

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

  // UPDATE CUSTOMER REQUEST IN THE ENQUIRY AND BOOKING STORES
  const updateCustomerRequest = (enquiryId, requestId, updates) => {
    const updateRecords = (storageKey, required = false) => {
      const savedRecords = (() => {
        try {
          const parsedRecords = JSON.parse(
            localStorage.getItem(storageKey) || "[]",
          );

          if (!Array.isArray(parsedRecords)) {
            console.error(`Invalid records in ${storageKey}`);
            return null;
          }

          return parsedRecords;
        } catch (error) {
          console.error(`Could not read ${storageKey}:`, error);
          return null;
        }
      })();

      if (!savedRecords) {
        return { success: false, matched: false };
      }

      let matched = false;

      const updatedRecords = savedRecords.map((record) => {
        if (record.id !== enquiryId) return record;

        matched = true;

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

      if (!matched && required) {
        console.error(`Matching record not found in ${storageKey}`);

        return { success: false, matched: false };
      }

      if (!matched) {
        return { success: true, matched: false };
      }

      try {
        localStorage.setItem(storageKey, JSON.stringify(updatedRecords));

        return { success: true, matched: true };
      } catch (error) {
        console.error(`Could not save ${storageKey}:`, error);

        return { success: false, matched: true };
      }
    };

    // UPDATE THE ORIGINAL ENQUIRY FIRST
    const enquiryResult = updateRecords("elanEnquiries", true);

    if (!enquiryResult.success) {
      window.alert(
        "The customer request could not be updated. Please try again.",
      );

      return false;
    }

    // IDENTIFY THE ORIGINAL ENQUIRY
    const originalEnquiry = readEnquiries().find(
      (record) => record.id === enquiryId,
    );

    // UPDATE THE MATCHING BOOKING'S CUSTOMER REQUEST DETAILS ONLY.
    // Do not copy enquiry workflow status into reservation status.
    if (originalEnquiry?.category === "stay") {
      const bookingResult = updateRecords("elanBookings", false);

      if (!bookingResult.success) {
        window.alert(
          "The enquiry was updated, but the booking record could not be synchronised. Please review it.",
        );

        window.dispatchEvent(new Event("elanEnquiriesUpdated"));

        return false;
      }
    }

    // NOTIFY OTHER WORKSPACES
    window.dispatchEvent(new Event("elanEnquiriesUpdated"));
    window.dispatchEvent(new Event("elanBookingsUpdated"));

    return true;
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
  const pendingFollowUps = enquiries.reduce((total, record) => {
    const followUps = Array.isArray(record.followUps) ? record.followUps : [];

    const pendingCount = followUps.filter((followUp) => {
      const status = String(followUp?.status || "pending")
        .trim()
        .toLowerCase();

      return !["completed", "done", "cancelled", "closed"].includes(status);
    }).length;

    return total + pendingCount;
  }, 0);

  // DEPARTMENT WORKSPACE CONTENT
  const renderSection = () => {
    switch (activeSection) {
      case "customers":
        return <CustomerRecords />;

      case "viewings":
        return <ViewingRequestsWorkspace requests={viewingRequests} />;

      case "general-enquiries":
        return (
          <GeneralEnquiriesWorkspace
            enquiries={generalEnquiries}
            onEnquiriesUpdated={setEnquiries}
          />
        );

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

      case "communication":
        return <InternalCommunication />;

      case "budget":
        return <DepartmentBudget />;

      case "reports":
        return <WeeklyExpenditure />;

      default:
        return (
          <Overview
            totalCustomers={customers.length}
            totalViewings={viewingRequests.length}
            totalGeneralEnquiries={generalEnquiries.length}
            totalReservations={stayReservations.length}
            totalFollowUps={pendingFollowUps}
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
