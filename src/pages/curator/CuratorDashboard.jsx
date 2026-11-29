import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import "./CuratorDashboard.css";

const STORAGE_KEY = "elanCuratorApplication";

const CURATOR_AGREEMENT_KEY = "elanCuratorAgreementAcceptance";
const CLIENT_AGREEMENT_KEY = "elanCuratorClientAgreementAcceptance";

const CURATOR_AGREEMENT_VERSION = "1.1";
const CLIENT_AGREEMENT_VERSION = "1.4";

const CURATOR_AGREEMENT_NAME = "ELAN HOMES Curator Agreement";
const CLIENT_AGREEMENT_NAME = "ELAN HOMES Curator–Client Agreement";

const dashboardSections = [
  {
    title: "My Listings",
    description: "Manage your land, properties and stays listings.",
    link: "/curator/listings",
    type: "operational",
  },
  {
    title: "Customer Enquiries",
    description:
      "View enquiry updates and provide information to the ÉLAN HOMES team.",
    link: "/curator/enquiries",
    type: "operational",
  },
  {
    title: "Stay Bookings",
    description: "View booking updates and provide availability information.",
    link: "/curator/bookings",
    type: "operational",
  },
  {
    title: "Earnings & Payouts",
    description: "Track your earnings, commissions and payment history.",
    link: "/curator/earnings",
    type: "operational",
  },
  {
    title: "My Wallet",
    description: "View your commission balance and withdrawal information.",
    link: "/curator/wallet",
    type: "operational",
  },
  {
    title: "My Boosts",
    description:
      "Choose optional promotion packages and track boosted listings.",
    link: "/curator/boosts",
    type: "boost",
  },
  {
    title: "My Profile",
    description: "Complete and manage your curator information.",
    link: "/curator/profile",
    type: "onboarding",
  },
  {
    title: "Curator Agreement",
    description:
      "Read and revisit your agreement with ÉLAN HOMES whenever needed.",
    link: "/curator/agreement",
    type: "agreement",
  },
  {
    title: "Curator–Client Agreement",
    description:
      "Review the agreement governing client services whenever needed.",
    link: "/curator/client-agreement",
    type: "agreement",
  },
  {
    title: "Request Client Agreement",
    description:
      "Submit transaction details to ÉLAN HOMES for preparation of a client agreement.",
    link: "/curator/agreement-requests",
    type: "operational",
  },
];

const approvalSteps = [
  {
    number: "01",
    title: "Complete your profile",
    description:
      "Provide your contact information, business details and selected categories.",
  },
  {
    number: "02",
    title: "Review both agreements",
    description:
      "Read the Curator–ÉLAN HOMES Agreement and the Curator–Client Agreement.",
  },
  {
    number: "03",
    title: "Confirm and submit agreements",
    description:
      "Complete the required acknowledgements and submit your agreement records.",
  },
  {
    number: "04",
    title: "Submit your application",
    description:
      "Submit your completed profile and information for verification.",
  },
  {
    number: "05",
    title: "Receive approval",
    description:
      "The ÉLAN HOMES team reviews your application and activates operational access after approval.",
  },
];

function readStorage(key) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getSavedApplication() {
  const application = readStorage(STORAGE_KEY);

  if (!isPlainObject(application)) {
    return null;
  }

  return application;
}

function isValidAgreement(record, expectedVersion, expectedName) {
  if (!isPlainObject(record)) {
    return false;
  }

  if (
    record.agreementVersion !== expectedVersion ||
    record.agreement !== expectedName ||
    typeof record.fullName !== "string" ||
    record.fullName.trim().length < 3 ||
    typeof record.acceptedAt !== "string"
  ) {
    return false;
  }

  return !Number.isNaN(new Date(record.acceptedAt).getTime());
}

function getAgreementSubmissions() {
  const curatorAgreement = readStorage(CURATOR_AGREEMENT_KEY);
  const clientAgreement = readStorage(CLIENT_AGREEMENT_KEY);

  return {
    curatorAgreementSubmitted: isValidAgreement(
      curatorAgreement,
      CURATOR_AGREEMENT_VERSION,
      CURATOR_AGREEMENT_NAME,
    ),
    clientAgreementSubmitted: isValidAgreement(
      clientAgreement,
      CLIENT_AGREEMENT_VERSION,
      CLIENT_AGREEMENT_NAME,
    ),
  };
}

function getDashboardData() {
  return {
    application: getSavedApplication(),
    agreements: getAgreementSubmissions(),
  };
}

function normalizeStatus(status) {
  if (typeof status !== "string") {
    return "not_submitted";
  }

  const normalized = status.trim().toLowerCase();

  const validStatuses = [
    "not_submitted",
    "draft",
    "pending",
    "under_review",
    "approved",
    "rejected",
    "suspended",
  ];

  return validStatuses.includes(normalized) ? normalized : "not_submitted";
}

function CuratorDashboard() {
  const [dashboardData, setDashboardData] = useState(getDashboardData);

  const refreshDashboard = useCallback(() => {
    setDashboardData(getDashboardData());
  }, []);

  useEffect(() => {
    window.addEventListener("storage", refreshDashboard);
    window.addEventListener("elanCuratorApplicationUpdated", refreshDashboard);
    window.addEventListener("elanCuratorAgreementUpdated", refreshDashboard);
    window.addEventListener("focus", refreshDashboard);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshDashboard();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("storage", refreshDashboard);
      window.removeEventListener(
        "elanCuratorApplicationUpdated",
        refreshDashboard,
      );
      window.removeEventListener(
        "elanCuratorAgreementUpdated",
        refreshDashboard,
      );
      window.removeEventListener("focus", refreshDashboard);

      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshDashboard]);

  const { application, agreements } = dashboardData;

  const applicationStatus = normalizeStatus(application?.status);

  const hasSavedApplication = Boolean(
    application &&
    (application.curatorId ||
      application.email ||
      application.profile ||
      application.accountType === "curator"),
  );

  const isApproved = applicationStatus === "approved";
  const hasDraft = applicationStatus === "draft";

  const hasSubmittedApplication = [
    "pending",
    "under_review",
    "approved",
    "rejected",
    "suspended",
  ].includes(applicationStatus);

  const bothAgreementsSubmitted =
    agreements.curatorAgreementSubmitted && agreements.clientAgreementSubmitted;

  const showOnboarding = !hasSubmittedApplication && !isApproved;

  const statusLabels = {
    not_submitted: "Application Not Submitted",
    draft: "Profile Draft",
    pending: "Pending Approval",
    under_review: "Under Review",
    approved: "Approved",
    rejected: "Application Requires Attention",
    suspended: "Account Suspended",
  };

  const getApplicationHeading = () => {
    switch (applicationStatus) {
      case "not_submitted":
        return "Your curator application has not been submitted yet.";

      case "draft":
        return "Your curator profile draft is saved.";

      case "pending":
        return "Your curator account is awaiting approval.";

      case "under_review":
        return "Your application is being reviewed.";

      case "rejected":
        return "Your application requires attention.";

      case "suspended":
        return "Your curator access is currently restricted.";

      default:
        return "";
    }
  };

  const getApplicationMessage = () => {
    switch (applicationStatus) {
      case "not_submitted":
        return "Complete your profile and submit the required information to begin verification.";

      case "draft":
        return "Your profile has been saved as a draft. Continue completing your details before submitting.";

      case "pending":
        return "Your application has been submitted and is awaiting review. Your profile and agreements remain accessible while operational permissions are pending.";

      case "under_review":
        return "The ÉLAN HOMES team is reviewing your application. We will provide an update when the review is complete.";

      case "rejected":
        return "Please contact the ÉLAN HOMES team for clarification about your application and the available next steps.";

      case "suspended":
        return "Please contact the ÉLAN HOMES team for information about your account status.";

      default:
        return "";
    }
  };

  return (
    <main className="curator-dashboard">
      <SEO
        title="Curator Dashboard | ÉLAN HOMES"
        description="Manage your ÉLAN HOMES curator profile, listings, bookings, enquiries, wallet and agreements."
        noindex={true}
      />

      {/* HEADER */}
      <section className="curator-dashboard-header">
        <span className="curator-eyebrow">ÉLAN HOMES PARTNER PORTAL</span>

        <h1>Curator Dashboard</h1>

        <p>
          Your workspace for managing property, land and accommodation listings
          in partnership with ÉLAN HOMES.
        </p>
      </section>

      <section className="curator-dashboard-content">
        {/* ACCOUNT OVERVIEW */}
        <div className="curator-dashboard-welcome">
          <div>
            <span className="curator-account-label">CURATOR ACCOUNT</span>

            <h2>
              Welcome
              {application?.profile?.firstName
                ? `, ${application.profile.firstName}`
                : " to ÉLAN HOMES"}
            </h2>

            <p>Your curator workspace and application information.</p>
          </div>

          {(hasSubmittedApplication || hasDraft || hasSavedApplication) && (
            <span
              className={`curator-status ${
                isApproved ? "approved" : "pending"
              }`}
            >
              {statusLabels[applicationStatus]}
            </span>
          )}
        </div>

        {/* COMMUNICATION POLICY */}
        <section className="curator-communication-notice">
          <span className="curator-notice-eyebrow">
            ÉLAN HOMES COMMUNICATION POLICY
          </span>

          <h2>All client communication is handled by ÉLAN HOMES.</h2>

          <p>
            ÉLAN HOMES is the central communication channel between clients and
            curators. All client enquiries, responses, viewing arrangements,
            booking confirmations, changes and complaints are handled directly
            by the ÉLAN HOMES team.
          </p>

          <p>
            Curators provide accurate listing information, availability, prices,
            viewing schedules and other relevant updates to the ÉLAN HOMES team.
          </p>
        </section>

        {/* ONBOARDING MESSAGE */}
        {showOnboarding && (
          <section className="curator-application-notice">
            <span className="curator-notice-eyebrow">CURATOR ONBOARDING</span>

            <h2>
              {hasSavedApplication
                ? getApplicationHeading()
                : "Complete your ÉLAN HOMES curator application."}
            </h2>

            <p>
              {hasSavedApplication
                ? getApplicationMessage()
                : "Complete your curator profile and review the required agreements before submitting your application for verification."}
            </p>

            <div className="curator-permissions">
              <div>
                <span className="curator-permission-icon">✓</span>
                <span>Complete and update your profile</span>
              </div>

              <div>
                <span className="curator-permission-icon">✓</span>
                <span>Read and submit the required agreements</span>
              </div>

              <div>
                <span className="curator-permission-icon">✓</span>
                <span>Submit your application for review</span>
              </div>

              <div>
                <span className="curator-permission-icon restricted">—</span>
                <span>Operational access requires company approval</span>
              </div>
            </div>

            <Link className="curator-application-link" to="/curator/profile">
              {hasDraft ? "CONTINUE PROFILE →" : "COMPLETE CURATOR PROFILE →"}
            </Link>
          </section>
        )}

        {/* APPLICATION STATUS */}
        {hasSubmittedApplication && !isApproved && (
          <section className="curator-application-notice">
            <span className="curator-notice-eyebrow">
              YOUR APPLICATION STATUS
            </span>

            <h2>{getApplicationHeading()}</h2>

            <p>{getApplicationMessage()}</p>

            {(applicationStatus === "pending" ||
              applicationStatus === "under_review") && (
              <div className="curator-permissions">
                <div>
                  <span className="curator-permission-icon">✓</span>
                  <span>Access your curator profile</span>
                </div>

                <div>
                  <span className="curator-permission-icon">✓</span>
                  <span>Review your agreements</span>
                </div>

                <div>
                  <span className="curator-permission-icon restricted">—</span>
                  <span>Publishing listings requires approval</span>
                </div>

                <div>
                  <span className="curator-permission-icon restricted">—</span>
                  <span>Managing bookings requires approval</span>
                </div>
              </div>
            )}
          </section>
        )}

        {/* AGREEMENT STATUS */}
        {!isApproved && hasSubmittedApplication && (
          <section className="curator-application-notice">
            <span className="curator-notice-eyebrow">AGREEMENT RECORDS</span>

            <h2>Your agreement acknowledgements</h2>

            <div className="curator-permissions">
              <div>
                <span
                  className={`curator-permission-icon ${
                    agreements.curatorAgreementSubmitted ? "" : "restricted"
                  }`}
                >
                  {agreements.curatorAgreementSubmitted ? "✓" : "—"}
                </span>

                <span>
                  Curator–ÉLAN HOMES Agreement:{" "}
                  {agreements.curatorAgreementSubmitted
                    ? "Submitted"
                    : "Not submitted"}
                </span>
              </div>

              <div>
                <span
                  className={`curator-permission-icon ${
                    agreements.clientAgreementSubmitted ? "" : "restricted"
                  }`}
                >
                  {agreements.clientAgreementSubmitted ? "✓" : "—"}
                </span>

                <span>
                  Curator–Client Agreement:{" "}
                  {agreements.clientAgreementSubmitted
                    ? "Submitted"
                    : "Not submitted"}
                </span>
              </div>
            </div>

            {bothAgreementsSubmitted && (
              <p>
                Both draft agreement acknowledgements have been recorded. You
                can revisit either agreement from your workspace at any time.
              </p>
            )}
          </section>
        )}

        {/* APPROVED STATUS */}
        {isApproved && (
          <section className="curator-application-notice approved">
            <span className="curator-notice-eyebrow">ACCOUNT APPROVED</span>

            <h2>Your ÉLAN HOMES Curator account is approved!</h2>

            <p>
              Congratulations! Your curator application has been approved. Your
              operational curator sections are now unlocked.
            </p>

            <p>
              All client communication remains the responsibility of ÉLAN HOMES.
              Please provide the team with timely and accurate information.
            </p>
          </section>
        )}

        {/* APPROVAL JOURNEY */}
        {showOnboarding && (
          <section className="curator-approval-journey">
            <div className="curator-section-heading">
              <span>YOUR JOURNEY</span>

              <h2>How to become an approved curator</h2>

              <p>
                Complete these steps before you begin operating on ÉLAN HOMES.
              </p>
            </div>

            <div className="curator-approval-steps">
              {approvalSteps.map((step) => (
                <article className="curator-approval-step" key={step.number}>
                  <span>{step.number}</span>

                  <div>
                    <h4>{step.title}</h4>
                    <p>{step.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* CURATOR SERVICES */}
        <section className="curator-dashboard-sections">
          <div className="curator-section-heading">
            <span>YOUR WORKSPACE</span>

            <h2>Curator Services</h2>

            <p>
              {isApproved
                ? "Your curator services are now available. Select a section to continue."
                : "Access your profile and agreement records. Operational features automatically unlock after company approval."}
            </p>
          </div>

          <div className="curator-dashboard-grid">
            {dashboardSections.map((section) => {
              const isOnboarding = section.type === "onboarding";
              const isAgreement = section.type === "agreement";
              const isOperational = section.type === "operational";
              const isBoost = section.type === "boost";

              const available =
                isAgreement ||
                isOnboarding ||
                (isApproved && (isOperational || isBoost));

              return (
                <article
                  className={`curator-dashboard-card ${
                    available ? "available" : "locked"
                  } ${isBoost ? "boost-card" : ""} ${
                    section.link === "/curator/agreement-requests"
                      ? "agreement-request-card"
                      : ""
                  }`}
                  key={section.link}
                >
                  <h3>{section.title}</h3>

                  <p>{section.description}</p>

                  {available ? (
                    <Link to={section.link}>Open section →</Link>
                  ) : (
                    <span className="curator-locked-label">
                      Available after approval
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* SUPPORT */}
        <section className="curator-dashboard-support">
          <h2>Need assistance?</h2>

          <p>
            Contact the ÉLAN HOMES team for application support, listing
            updates, client enquiries, booking coordination or other operational
            assistance.
          </p>

          <Link to="/contact">Contact ÉLAN HOMES →</Link>
        </section>
      </section>
    </main>
  );
}

export default CuratorDashboard;
