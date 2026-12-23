import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SEO from "../components/SEO";
import { supabase } from "../lib/supabaseClient";
import "./Account.css";

const emptyProfile = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  customerNumber: "",
  accountType: "",
  accountStatus: "",
};

export default function Account() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          navigate("/signin", { replace: true });
          return;
        }

        const { data, error: profileError } = await supabase
          .from("customer_profiles")
          .select(
            "customer_number, first_name, last_name, phone, account_type, account_status",
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!data) {
          throw new Error(
            "Your customer profile could not be found. Please contact customer support.",
          );
        }

        if (active) {
          setProfile({
            firstName: data.first_name ?? "",
            lastName: data.last_name ?? "",
            email: user.email ?? "",
            phone: data.phone ?? "",
            customerNumber: data.customer_number ?? "",
            accountType: data.account_type ?? "",
            accountStatus: data.account_status ?? "",
          });
        }
      } catch (err) {
        if (active) {
          console.error("Customer profile loading failed:", err);
          setError(
            err.message ||
              "We could not load your account information. Please try again.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [navigate]);

  const displayName =
    `${profile.firstName} ${profile.lastName}`.trim() || "Welcome";

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);
    setError("");

    try {
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) throw signOutError;

      navigate("/signin", { replace: true });
    } catch (err) {
      console.error("Sign out failed:", err);
      setError("We could not sign you out. Please try again.");
      setSigningOut(false);
    }
  };

  return (
    <main className="account-page">
      <SEO
        title="Customer Dashboard | ÉLAN HOMES"
        description="Manage your ÉLAN HOMES profile, saved listings, bookings and customer support."
        noindex={true}
      />

      {/* ACCOUNT HEADER */}
      <section className="account-header">
        <div>
          <p className="account-eyebrow">ÉLAN HOMES EXPLORER</p>
          <h1>Customer Dashboard</h1>
          <p>Manage your property journey and accommodation bookings.</p>
        </div>

        <Link to="/" className="account-home-link">
          Back to Home ↗
        </Link>
      </section>

      {/* ACCOUNT LAYOUT */}
      <section className="account-layout">
        {/* SIDEBAR */}
        <aside className="account-sidebar">
          <div className="account-avatar">ÉH</div>

          <h2>{loading ? "Loading..." : displayName}</h2>

          <p>ÉLAN EXPLORER</p>

          <nav className="account-side-nav" aria-label="Account navigation">
            <a href="#overview" className="active">
              Dashboard Overview
            </a>

            <a href="#profile">Personal Information</a>
            <Link to="/saved">Saved Listings</Link>
            <Link to="/bookings">My Bookings</Link>
            <a href="#viewing-requests">Viewing Requests</a>
            <a href="#support">Customer Support</a>
            <a href="#settings">Account Security</a>
          </nav>

          <button
            type="button"
            className="account-signout"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? "SIGNING OUT..." : "SIGN OUT ↗"}
          </button>
        </aside>

        {/* MAIN CONTENT */}
        <div className="account-content">
          {error && (
            <p role="alert" className="account-form-error">
              {error}
            </p>
          )}

          {/* DASHBOARD OVERVIEW */}
          <section className="account-welcome-card" id="overview">
            <div>
              <span>YOUR ACCOUNT OVERVIEW</span>

              <h2>
                {loading
                  ? "Welcome to ÉLAN HOMES."
                  : `${displayName}, welcome to ÉLAN HOMES.`}
              </h2>

              <p>
                Your personal space to discover properties, explore holiday
                stays, manage bookings and keep track of your property
                enquiries.
              </p>

              <Link to="/properties">EXPLORE PROPERTIES ↗</Link>
            </div>

            <div className="account-welcome-mark">É</div>
          </section>

          {/* QUICK ACCESS SHORTCUTS */}
          <section className="account-shortcuts">
            <Link to="/saved" className="account-shortcut">
              <span className="account-shortcut-icon">♡</span>
              <div>
                <h3>Saved Listings</h3>
                <p>Access your favourite properties, land and stays.</p>
              </div>
              <span className="account-shortcut-arrow">↗</span>
            </Link>

            <Link to="/bookings" className="account-shortcut">
              <span className="account-shortcut-icon">▣</span>
              <div>
                <h3>My Bookings</h3>
                <p>View your accommodation booking records.</p>
              </div>
              <span className="account-shortcut-arrow">↗</span>
            </Link>

            <Link to="/properties" className="account-shortcut">
              <span className="account-shortcut-icon">⌂</span>
              <div>
                <h3>Explore Properties</h3>
                <p>Discover available properties across Kenya.</p>
              </div>
              <span className="account-shortcut-arrow">↗</span>
            </Link>

            <Link to="/stays" className="account-shortcut">
              <span className="account-shortcut-icon">⌑</span>
              <div>
                <h3>Explore Stays</h3>
                <p>Find accommodation for your next trip.</p>
              </div>
              <span className="account-shortcut-arrow">↗</span>
            </Link>
          </section>

          {/* VIEWING REQUESTS */}
          <section className="account-profile-section" id="viewing-requests">
            <div className="account-section-heading">
              <div>
                <span>PROPERTY SERVICES</span>
                <h2>My Viewing Requests</h2>
              </div>
            </div>

            <div className="account-dashboard-notice">
              <div>
                <h3>Property and Land Viewings</h3>
                <p>
                  Your property and land viewing requests, scheduled
                  appointments and updates will appear here once customer
                  account services are connected.
                </p>
              </div>

              <Link to="/properties">EXPLORE PROPERTIES ↗</Link>
            </div>
          </section>

          {/* PERSONAL INFORMATION */}
          <section className="account-profile-section" id="profile">
            <div className="account-section-heading">
              <div>
                <span>PROFILE DETAILS</span>
                <h2>Personal Information</h2>
              </div>

              <p>Your registered customer account information.</p>
            </div>

            {loading ? (
              <p role="status">Loading your customer information...</p>
            ) : (
              <>
                <div className="account-form-grid">
                  <div className="account-field">
                    <label htmlFor="customerNumber">Customer Number</label>
                    <input
                      id="customerNumber"
                      type="text"
                      value={profile.customerNumber}
                      readOnly
                    />
                  </div>

                  <div className="account-field">
                    <label htmlFor="accountType">Account Type</label>
                    <input
                      id="accountType"
                      type="text"
                      value={profile.accountType}
                      readOnly
                    />
                  </div>

                  <div className="account-field">
                    <label htmlFor="firstName">First Name</label>
                    <input
                      id="firstName"
                      type="text"
                      value={profile.firstName}
                      autoComplete="given-name"
                      readOnly
                    />
                  </div>

                  <div className="account-field">
                    <label htmlFor="lastName">Last Name</label>
                    <input
                      id="lastName"
                      type="text"
                      value={profile.lastName}
                      autoComplete="family-name"
                      readOnly
                    />
                  </div>

                  <div className="account-field">
                    <label htmlFor="accountEmail">Email Address</label>
                    <input
                      id="accountEmail"
                      type="email"
                      value={profile.email}
                      autoComplete="email"
                      readOnly
                    />
                  </div>

                  <div className="account-field">
                    <label htmlFor="accountPhone">Phone Number</label>
                    <input
                      id="accountPhone"
                      type="tel"
                      value={profile.phone}
                      autoComplete="tel"
                      readOnly
                    />
                  </div>

                  <div className="account-field">
                    <label htmlFor="accountStatus">Account Status</label>
                    <input
                      id="accountStatus"
                      type="text"
                      value={profile.accountStatus}
                      readOnly
                    />
                  </div>
                </div>

                <p
                  role="status"
                  style={{
                    marginTop: "20px",
                    fontSize: "12px",
                    color: "#777",
                    lineHeight: 1.7,
                  }}
                >
                  Your registered details are securely displayed from your
                  customer account. Profile editing will be available through a
                  secure account update process.
                </p>
              </>
            )}
          </section>

          {/* CUSTOMER SUPPORT */}
          <section className="account-settings-section" id="support">
            <div>
              <span>ÉLAN HOMES ASSISTANCE</span>
              <h2>Customer Support</h2>
              <p>
                Get assistance with general questions or contact our team about
                your bookings, enquiries and viewing requests.
              </p>
            </div>

            <Link to="/contact">CONTACT ÉLAN HOMES ↗</Link>
          </section>

          {/* ACCOUNT SECURITY */}
          <section className="account-settings-section" id="settings">
            <div>
              <span>ACCOUNT SETTINGS</span>
              <h2>Account Security</h2>
              <p>
                Keep your account secure by managing your password and email
                verification settings.
              </p>
            </div>

            <Link to="/account/security">MANAGE ACCOUNT SECURITY ↗</Link>
          </section>
        </div>
      </section>
    </main>
  );
}
