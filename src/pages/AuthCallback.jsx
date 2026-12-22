import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../components/SEO";
import { supabase } from "../lib/supabaseClient";
import "./Register.css";

export default function AuthCallback() {
  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState(
    "Please wait while we verify your email address.",
  );

  useEffect(() => {
    let active = true;

    const verifyConfirmation = async () => {
      try {
        const url = new URL(window.location.href);
        const hashParams = new URLSearchParams(
          url.hash.startsWith("#") ? url.hash.slice(1) : url.hash,
        );

        const authError =
          url.searchParams.get("error_description") ||
          url.searchParams.get("error") ||
          hashParams.get("error_description") ||
          hashParams.get("error");

        if (authError) {
          throw new Error(
            "This confirmation link could not be completed. Please return to registration and request a new confirmation email.",
          );
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session?.user) {
          throw new Error(
            "No authenticated session was established. The confirmation link may have expired or already been used.",
          );
        }

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user?.email_confirmed_at) {
          throw new Error(
            "Your email address has not yet been confirmed. Please use the confirmation link sent to your email.",
          );
        }

        const metadata = user.user_metadata || {};
        const firstName =
          typeof metadata.first_name === "string"
            ? metadata.first_name.trim()
            : "";
        const lastName =
          typeof metadata.last_name === "string"
            ? metadata.last_name.trim()
            : "";
        const phone =
          typeof metadata.phone === "string" ? metadata.phone : "";
        const accountType = metadata.account_type;
        const categories = metadata.curator_categories;
        const allowedCategories = ["land", "properties", "stays"];
        const phonePattern = /^(?:\+254|254|0)(?:7\d{8}|1\d{8})$/;

        if (
          !firstName ||
          firstName.length > 80 ||
          !lastName ||
          lastName.length > 80 ||
          phone.length > 15 ||
          !phonePattern.test(phone) ||
          !["explorer", "curator"].includes(accountType) ||
          !Array.isArray(categories)
        ) {
          throw new Error(
            "Your email is verified, but the registration details are incomplete or invalid. Please contact support before continuing.",
          );
        }

        if (
          (accountType === "curator" &&
            (categories.length === 0 ||
              categories.some(
                (category) => !allowedCategories.includes(category),
              ) ||
              new Set(categories).size !== categories.length)) ||
          (accountType === "explorer" && categories.length !== 0)
        ) {
          throw new Error(
            "Your email is verified, but your selected account categories are invalid. Please contact support before continuing.",
          );
        }

        const termsVersion =
          typeof metadata.terms_version === "string"
            ? metadata.terms_version.trim()
            : "";
        const privacyVersion =
          typeof metadata.privacy_version === "string"
            ? metadata.privacy_version.trim()
            : "";

        if (
          !termsVersion ||
          termsVersion.length > 50 ||
          !privacyVersion ||
          privacyVersion.length > 50 ||
          metadata.terms_accepted !== true ||
          metadata.privacy_acknowledged !== true
        ) {
          throw new Error(
            "Your email is verified, but the required policy acknowledgements are incomplete. Please contact support.",
          );
        }

        if (!active) return;

        const { data: customerNumber, error: registrationError } =
          await supabase.rpc("complete_customer_registration", {
            p_first_name: firstName,
            p_last_name: lastName,
            p_phone: phone,
            p_account_type: accountType,
            p_curator_categories: categories,
            p_terms_version: termsVersion,
            p_terms_accepted: true,
            p_privacy_version: privacyVersion,
            p_privacy_acknowledged: true,
          });

        if (registrationError) {
          console.error("Customer registration RPC error:", registrationError);
          throw new Error(
            "Your email is verified, but we could not complete your account creation. Please try again or contact support.",
          );
        }

        if (typeof customerNumber !== "string" || !customerNumber.trim()) {
          throw new Error(
            "Your email is verified, but account creation could not be confirmed. Please contact support.",
          );
        }

        if (!active) return;

        setStatus("verified");
        setMessage(
          accountType === "curator"
            ? "Your email is verified and your customer profile is active. Your Curator application has been submitted for review."
            : "Your email is verified and your customer profile is active. You can now sign in to ÉLAN HOMES.",
        );
      } catch (error) {
        if (!active) return;

        console.error("Email confirmation error:", error);

        setStatus("error");
        setMessage(
          error.message ||
            "We could not complete email verification. Please try again or contact support.",
        );
      }
    };

    verifyConfirmation();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="register-page">
      <SEO
        title="Email Confirmation | ÉLAN HOMES"
        description="Confirm your ÉLAN HOMES account email address."
        noindex={true}
      />

      <div className="register-container">
        <div className="register-brand">
          <Link to="/" className="register-logo">
            ÉLAN <span>HOMES</span>
          </Link>

          <p className="register-eyebrow">ACCOUNT VERIFICATION</p>

          <h1>
            {status === "checking"
              ? "Verifying your email"
              : status === "verified"
                ? "Email verified"
                : "Verification incomplete"}
          </h1>

          <p className="register-subtitle" role="status" aria-live="polite">
            {message}
          </p>
        </div>

        {status === "checking" && (
          <p className="register-category-note">
            Please keep this page open while verification is completed.
          </p>
        )}

        {status === "verified" && (
          <p className="register-category-note">
            Your customer profile is active. If you registered as a Curator,
            listing permissions remain unavailable until your application is approved.
          </p>
        )}

        {status === "error" && (
          <p className="register-category-note" role="alert">
            If your link has expired, return to registration to begin again.
          </p>
        )}

        {status !== "checking" && (
          <Link to="/register" className="register-signin">
            RETURN TO REGISTRATION
          </Link>
        )}

        <Link to="/" className="register-back-home">
          BACK TO HOME
        </Link>
      </div>
    </main>
  );
}
