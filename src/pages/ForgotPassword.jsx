import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SEO from "../components/SEO";
import { supabase } from "../lib/supabaseClient";
import "./ForgotPassword.css";

export default function ForgotPassword() {
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // REDIRECT PROTECTION
  const requestedRedirect = searchParams.get("redirect");

  const redirectTo =
    requestedRedirect &&
    requestedRedirect.startsWith("/") &&
    !requestedRedirect.startsWith("//") &&
    !requestedRedirect.includes("\\")
      ? requestedRedirect
      : "/account";

  const signInLink = `/signin?redirect=${encodeURIComponent(redirectTo)}`;

  // HANDLE FORM SUBMISSION
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const recoveryUrl = new URL(
        "/account/reset-password",
        window.location.origin,
      );

      recoveryUrl.searchParams.set("redirect", redirectTo);

      const { error: recoveryError } =
        await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: recoveryUrl.toString(),
        });

      if (recoveryError) {
        throw recoveryError;
      }

      setEmailSent(true);
    } catch (requestError) {
      console.error("Password recovery request failed:", requestError);

      setError(
        "We could not process your request right now. Please try again shortly.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="forgot-password-page">
      <SEO
        title="Forgot Password | ÉLAN HOMES"
        description="Reset your ÉLAN HOMES account password securely."
        noindex={true}
      />

      <div className="forgot-password-container">
        <Link to="/" className="forgot-password-logo">
          ÉLAN <span>HOMES</span>
        </Link>

        <div className="forgot-password-heading">
          <span>ACCOUNT SECURITY</span>

          <h1>
            {emailSent ? "Check your email" : "Forgot your password?"}
          </h1>

          <p>
            {emailSent
              ? "If an account exists for this email address, a password-reset link will be sent. Please check your inbox and follow the link to create a new password."
              : "Enter the email address associated with your ÉLAN HOMES account. We will send you a secure password-reset link."}
          </p>
        </div>

        {!emailSent && (
          <form onSubmit={handleSubmit}>
            <div className="forgot-password-field">
              <label htmlFor="email">Email Address</label>

              <input
                id="email"
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value.trimStart().toLowerCase());
                  setError("");
                }}
                autoComplete="email"
                required
                disabled={isSubmitting}
              />
            </div>

            {error && (
              <p className="forgot-password-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="forgot-password-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "SENDING..." : "SEND RESET LINK"}
            </button>
          </form>
        )}

        <Link to={signInLink} className="forgot-password-back">
          ← Back to Sign In
        </Link>
      </div>
    </main>
  );
}
