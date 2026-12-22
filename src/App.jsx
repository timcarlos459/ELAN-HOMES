import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

import ScrollToTop from "./components/ScrollToTop";
import SEO from "./components/SEO";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ExploreCategories from "./components/ExploreCategories";
import FeaturedProperties from "./components/FeaturedProperties";
import FeaturedStays from "./components/FeaturedStays";
import ExploreDestinations from "./components/ExploreDestinations";
import PropertyOwnerCTA from "./components/PropertyOwnerCTA";
import Footer from "./components/Footer";

import "./App.css";

// LAZY-LOADED PAGES
const About = lazy(() => import("./pages/About"));

const Properties = lazy(() => import("./pages/Properties"));
const PropertyDetails = lazy(() => import("./pages/PropertyDetails"));
const RequestViewing = lazy(() => import("./pages/RequestViewing"));

const Stays = lazy(() => import("./pages/Stays"));
const StayDetails = lazy(() => import("./pages/StayDetails"));

const Land = lazy(() => import("./pages/Land"));
const LandDetails = lazy(() => import("./pages/LandDetails"));
const RequestLandViewing = lazy(() => import("./pages/RequestLandViewing"));

// CENTRAL ENQUIRY SYSTEM
const Enquiry = lazy(() => import("./pages/Enquiry"));

// CUSTOMER ENQUIRY TRACKING
const TrackEnquiry = lazy(() => import("./pages/TrackEnquiry"));

// CUSTOMER PAYMENTS AND RECEIPTS
const Payment = lazy(() => import("./pages/Payment"));
const Receipt = lazy(() => import("./pages/Receipt"));

// LIVE CUSTOMER SUPPORT
const SupportChat = lazy(() => import("./components/SupportChat"));

const Contact = lazy(() => import("./pages/Contact"));
const Search = lazy(() => import("./pages/Search"));
const ListProperty = lazy(() => import("./pages/ListProperty"));
const Destination = lazy(() => import("./pages/Destination"));

// SUPPORT PAGES
const HelpCentre = lazy(() => import("./pages/HelpCentre"));
const BookingPolicy = lazy(() => import("./pages/BookingPolicy"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsConditions = lazy(() => import("./pages/TermsConditions"));
const Careers = lazy(() => import("./pages/Careers"));

// ACCOUNT PAGES
const SignIn = lazy(() => import("./pages/SignIn"));
const Register = lazy(() => import("./pages/Register"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const VerifyOTP = lazy(() => import("./pages/VerifyOTP"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Account = lazy(() => import("./pages/Account"));
const AccountSecurity = lazy(() => import("./pages/AccountSecurity"));
const Saved = lazy(() => import("./pages/Saved"));
const MyBookings = lazy(() => import("./pages/MyBookings"));

// CURATOR PAGES
const CuratorDashboard = lazy(() => import("./pages/curator/CuratorDashboard"));
const CuratorProfile = lazy(() => import("./pages/curator/CuratorProfile"));
const CuratorAgreement = lazy(() => import("./pages/curator/CuratorAgreement"));

const CuratorClientAgreement = lazy(
  () => import("./pages/curator/CuratorClientAgreement"),
);

const CuratorAgreementRequests = lazy(
  () => import("./pages/curator/CuratorAgreementRequests"),
);

const CuratorEarnings = lazy(() => import("./pages/curator/CuratorEarnings"));
const CuratorListings = lazy(() => import("./pages/curator/CuratorListings"));
const CuratorEnquiries = lazy(() => import("./pages/curator/CuratorEnquiries"));
const CuratorBookings = lazy(() => import("./pages/curator/CuratorBookings"));
const CuratorWallet = lazy(() => import("./pages/curator/CuratorWallet"));

// MY BOOSTS
const CuratorBoosts = lazy(() => import("./pages/curator/CuratorBoosts"));

// COMPANY LOGIN & DASHBOARD
const CompanyLogin = lazy(() => import("./pages/company/CompanyLogin"));
const CompanyDashboard = lazy(() => import("./pages/company/CompanyDashboard"));

// TECHNOLOGY & IT
const TechnologyIT = lazy(
  () => import("./pages/company/technology/TechnologyIT"),
);

// PROPERTY & ACCOMMODATION
const PropertyAccommodation = lazy(
  () => import("./pages/company/property-accommodation/PropertyAccommodation"),
);

// FINANCE & ACCOUNTS
const FinanceAccounts = lazy(
  () => import("./pages/company/finance/FinanceAccounts"),
);

// CUSTOMERS & RESERVATIONS
const CustomersReservations = lazy(
  () => import("./pages/company/customers-reservations/CustomersReservations"),
);

// CUSTOMER SERVICE
const CustomerService = lazy(
  () => import("./pages/company/customer-service/CustomerService"),
);

// MARKETING
const Marketing = lazy(() => import("./pages/company/marketing/Marketing"));

// CURATOR RELATIONS
const CuratorRelations = lazy(
  () => import("./pages/company/curator-relations/CuratorRelations"),
);

// HUMAN RESOURCES
const HumanResources = lazy(
  () => import("./pages/company/human-resources/HumanResources"),
);

// LEGAL & COMPLIANCE
const LegalCompliance = lazy(
  () => import("./pages/company/legal-compliance/LegalCompliance"),
);

// INTERNAL COMPANY OPERATIONS
const InternalCommunication = lazy(
  () => import("./pages/company/operations/InternalCommunication"),
);

const EmployeeManagement = lazy(
  () => import("./pages/company/operations/EmployeeManagement"),
);

const ITSecurityCentre = lazy(
  () => import("./pages/company/operations/ITSecurityCentre"),
);

// LOADING SCREEN
function PageLoader() {
  return (
    <div className="page-loader">
      <div className="page-loader-spinner"></div>
      <p>Loading ÉLAN HOMES...</p>
    </div>
  );
}

// HOME PAGE
function Home() {
  return (
    <>
      <SEO
        title="ÉLAN HOMES | Discover Properties & Holiday Stays in Kenya"
        description="Discover exceptional homes, villas, apartments, properties for sale and beautiful holiday stays across Kenya. Live, Stay and Invest with ÉLAN HOMES."
      />

      <Hero />
      <ExploreCategories />
      <FeaturedProperties />
      <FeaturedStays />
      <ExploreDestinations />
      <PropertyOwnerCTA />
    </>
  );
}

// APPLICATION LAYOUT
function AppLayout() {
  const location = useLocation();

  const isCompanyPortal = location.pathname.startsWith("/company");

  return (
    <div className={`app ${isCompanyPortal ? "company-app" : ""}`}>
      {!isCompanyPortal && <Navbar />}

      <main className="app-main">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* HOME */}
            <Route path="/" element={<Home />} />

            {/* GENERAL PAGES */}
            <Route path="/about" element={<About />} />

            {/* PROPERTIES */}
            <Route path="/properties" element={<Properties />} />
            <Route
              path="/properties/:id/request-viewing"
              element={<RequestViewing />}
            />
            <Route path="/properties/:id" element={<PropertyDetails />} />

            {/* STAYS */}
            <Route path="/stays" element={<Stays />} />
            <Route path="/stays/:id" element={<StayDetails />} />

            {/* LAND */}
            <Route path="/land" element={<Land />} />
            <Route
              path="/land/:id/request-viewing"
              element={<RequestLandViewing />}
            />
            <Route path="/land/:id" element={<LandDetails />} />

            {/* CENTRAL ENQUIRY SYSTEM */}
            <Route path="/enquiry/:category/:id" element={<Enquiry />} />

            {/* CUSTOMER ENQUIRY TRACKING */}
            <Route path="/track-enquiry" element={<TrackEnquiry />} />

            {/* CUSTOMER PAYMENTS AND RECEIPTS */}
            <Route path="/payment/:invoiceId" element={<Payment />} />
            <Route path="/receipt/:receiptId" element={<Receipt />} />

            {/* OTHER PAGES */}
            <Route path="/contact" element={<Contact />} />
            <Route path="/search" element={<Search />} />
            <Route path="/list-property" element={<ListProperty />} />

            {/* DESTINATIONS */}
            <Route path="/destinations" element={<ExploreDestinations />} />
            <Route path="/destinations/:slug" element={<Destination />} />
            <Route
              path="/destinations/:slug/:locationSlug"
              element={<Destination />}
            />
            <Route
              path="/destinations/:slug/:countySlug/:locationSlug"
              element={<Destination />}
            />

            {/* SUPPORT PAGES */}
            <Route path="/help-centre" element={<HelpCentre />} />
            <Route path="/booking-policy" element={<BookingPolicy />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-and-conditions" element={<TermsConditions />} />
            <Route path="/careers" element={<Careers />} />

            {/* ACCOUNT PAGES */}
            <Route path="/signin" element={<SignIn />} />
            <Route path="/register" element={<Register />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-otp" element={<VerifyOTP />} />
            <Route path="/account/reset-password" element={<ResetPassword />} />
            <Route path="/account" element={<Account />} />
            <Route path="/account/security" element={<AccountSecurity />} />
            <Route path="/saved" element={<Saved />} />
            <Route path="/bookings" element={<MyBookings />} />

            {/* CURATOR PAGES */}
            <Route path="/curator" element={<CuratorDashboard />} />
            <Route path="/curator/profile" element={<CuratorProfile />} />
            <Route path="/curator/agreement" element={<CuratorAgreement />} />
            <Route
              path="/curator/client-agreement"
              element={<CuratorClientAgreement />}
            />
            <Route
              path="/curator/agreement-requests"
              element={<CuratorAgreementRequests />}
            />
            <Route path="/curator/earnings" element={<CuratorEarnings />} />
            <Route path="/curator/listings" element={<CuratorListings />} />
            <Route path="/curator/enquiries" element={<CuratorEnquiries />} />
            <Route path="/curator/bookings" element={<CuratorBookings />} />
            <Route path="/curator/wallet" element={<CuratorWallet />} />
            <Route path="/curator/boosts" element={<CuratorBoosts />} />

            {/* COMPANY LOGIN & DASHBOARD */}
            <Route path="/company/login" element={<CompanyLogin />} />
            <Route path="/company/dashboard" element={<CompanyDashboard />} />

            {/* INTERNAL COMPANY OPERATIONS */}
            <Route
              path="/company/operations/communication"
              element={<InternalCommunication />}
            />
            <Route
              path="/company/operations/employees"
              element={<EmployeeManagement />}
            />

            {/* TECHNOLOGY & IT */}
            <Route path="/company/technology" element={<TechnologyIT />} />

            {/* FINANCE & ACCOUNTS */}
            <Route path="/company/finance" element={<FinanceAccounts />} />

            {/* PROPERTY & ACCOMMODATION */}
            <Route
              path="/company/departments/property-accommodation"
              element={<PropertyAccommodation />}
            />

            {/* CUSTOMERS & RESERVATIONS */}
            <Route
              path="/company/departments/customers-reservations"
              element={<CustomersReservations />}
            />

            {/* CUSTOMER SERVICE */}
            <Route
              path="/company/departments/customer-service"
              element={<CustomerService />}
            />

            {/* MARKETING */}
            <Route
              path="/company/departments/marketing"
              element={<Marketing />}
            />

            {/* CURATOR RELATIONS */}
            <Route
              path="/company/departments/curator-relations"
              element={<CuratorRelations />}
            />

            {/* HUMAN RESOURCES */}
            <Route
              path="/company/departments/human-resources"
              element={<HumanResources />}
            />

            {/* LEGAL & COMPLIANCE */}
            <Route
              path="/company/departments/legal-compliance"
              element={<LegalCompliance />}
            />

            <Route
              path="/company/operations/security"
              element={<ITSecurityCentre />}
            />
          </Routes>
        </Suspense>
      </main>

      {!isCompanyPortal && (
        <>
          <SupportChat />
          <Footer />
        </>
      )}
    </div>
  );
}

// MAIN APP
function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
