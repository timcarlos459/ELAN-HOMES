import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import SEO from "../components/SEO";
import { supabase } from "../lib/supabaseClient";
import "./ResetPassword.css";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const requestedRedirect = searchParams.get("redirect");

  const redirectTo =
    requestedRedirect &&
    requestedRedirect.startsWith("/") &&
    !requestedRedirect.startsWith("//") &&
    !requestedRedirect.includes("\\")
      ? requestedRedirect
      : "/account";

  const [email, setEmail] = useState("");
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    const updateSessionState = (session) => {
      if (!active) return;

      if (session?.user) {
        setHasRecoverySession(true);
        setEmail(session.user.email || "");
        setError("");
      } else {
        setHasRecoverySession(false);
        setEmail("");
      }

      setIsCheckingSession(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        updateSessionState(session);
      }
    });

    const checkSession = async () => {
      try {
        const { data, error: sessionError } =
          await supabase.auth.getSession();

        if (!active) return;

        if (sessionError || !data.session?.user) {
          updateSessionState(null);
          setError(
            "This password-reset link is invalid or has expired. Please request a new password-reset link.",
          );
          return;
        }

        updateSessionState(data.session);
      } catch (sessionError) {
        if (!active) return;

        console.error("Password recovery session check failed:", sessionError);

        updateSessionState(null);
        setError(
          "We could not verify your password-reset session. Please request a new reset link.",
        );
      }
    };

    checkSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const passwordChecks = {
    length: formData.password.length >= 8,
    uppercase: /[A-Z]/.test(formData.password),
    lowercase: /[a-z]/.test(formData.password),
    number: /\d/.test(formData.password),
    special: /[^A-Za-z0-9]/.test(formData.password),
  };

  const isPasswordStrong = Object.values(passwordChecks).every(Boolean);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    if (isCheckingSession || !hasRecoverySession) {
      setError(
        "Your password-reset session is unavailable. Please request a new reset link.",
      );
      return;
    }

    if (!isPasswordStrong) {
      setError("Please meet all the password requirements.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error: updateError } =
        await supabase.auth.updateUser({
          password: formData.password,
        });

      if (updateError) {
        throw updateError;
      }

      if (!data.user) {
        throw new Error("Supabase did not confirm the password update.");
      }

      const { error: signOutError } =
        await supabase.auth.signOut({ scope: "local" });

      if (signOutError) {
        console.warn(
          "The password was updated, but local sign-out could not be completed:",
          signOutError,
        );
      }

      setSuccess(true);
    } catch (requestError) {
      console.error("Password update failed:", requestError);

      setError(
        "We could not update your password. Your reset link may have expired. Please try again or request a new link.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReturnToSignIn = () => {
    navigate(`/signin?redirect=${encodeURIComponent(redirectTo)}`);
  };

  const forgotPasswordLink =
    `/forgot-password?redirect=${encodeURIComponent(redirectTo)}`;

  return (
    <main className="reset-password-page">
      <SEO
        title="Reset Password | ÉLAN HOMES"
        description="Create a new secure password for your ÉLAN HOMES account."
        noindex={true}
      />

      <div className="reset-password-container">
        <Link to="/" className="reset-password-logo">
          ÉLAN <span>HOMES</span>
        </Link>

        {!success ? (
          <>
            <div className="reset-password-heading">
              <span>ACCOUNT SECURITY</span>
              <h1>Create a New Password</h1>
              <p>
                Choose a strong password to secure your ÉLAN HOMES account.
              </p>

              {email && (
                <div className="reset-password-email">
                  {email}
                </div>
              )}
            </div>

            {isCheckingSession ? (
              <p role="status">
                Verifying your password-reset link...
              </p>
            ) : !hasRecoverySession ? (
              <>
                {error && (
                  <p className="reset-password-error" role="alert">
                    {error}
                  </p>
                )}

                <Link
                  to={forgotPasswordLink}
                  className="reset-password-back"
                >
                  REQUEST A NEW RESET LINK
                </Link>
              </>
            ) : (
              <>
                <form onSubmit={handleSubmit}>
                  <div className="reset-password-field">
                    <label htmlFor="password">New Password</label>

                    <div className="reset-password-input-wrapper">
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a new password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        required
                        disabled={isSubmitting}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword((previous) => !previous)
                        }
                        aria-label={
                          showPassword
                            ? "Hide new password"
                            : "Show new password"
                        }
                        aria-pressed={showPassword}
                        disabled={isSubmitting}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="reset-password-requirements">
                    <p>Your password must contain:</p>

                    <ul>
                      <li className={passwordChecks.length ? "valid" : ""}>
                        At least 8 characters
                      </li>
                      <li className={passwordChecks.uppercase ? "valid" : ""}>
                        One uppercase letter
                      </li>
                      <li className={passwordChecks.lowercase ? "valid" : ""}>
                        One lowercase letter
                      </li>
                      <li className={passwordChecks.number ? "valid" : ""}>
                        One number
                      </li>
                      <li className={passwordChecks.special ? "valid" : ""}>
                        One special character
                      </li>
                    </ul>
                  </div>

                  <div className="reset-password-field">
                    <label htmlFor="confirmPassword">
                      Confirm New Password
                    </label>

                    <div className="reset-password-input-wrapper">
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your new password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        required
                        disabled={isSubmitting}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((previous) => !previous)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirmation password"
                            : "Show confirmation password"
                        }
                        aria-pressed={showConfirmPassword}
                        disabled={isSubmitting}
                      >
                        {showConfirmPassword ? "Hide" : "Show"}
                      </button>
                    </div>

                    {formData.confirmPassword &&
                      formData.password !== formData.confirmPassword && (
                        <p className="reset-password-mismatch">
                          Passwords do not match.
                        </p>
                      )}
                  </div>

                  {error && (
                    <p className="reset-password-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="reset-password-submit"
                    disabled={isSubmitting || !isPasswordStrong}
                  >
                    {isSubmitting ? "UPDATING PASSWORD..." : "RESET PASSWORD"}
                  </button>
                </form>

                <Link
                  to={forgotPasswordLink}
                  className="reset-password-back"
                >
                  REQUEST A NEW RESET LINK
                </Link>
              </>
            )}
          </>
        ) : (
          <div className="reset-password-success">
            <span>ACCOUNT SECURITY</span>
            <h1>Password Reset Successful</h1>

            <p>
              Your password has been updated successfully. You can now sign
              in securely using your new password.
            </p>

            <button
              type="button"
              className="reset-password-submit"
              onClick={handleReturnToSignIn}
            >
              RETURN TO SIGN IN
            </button>
          </div>
        )}
      </div>
    </main>
  );
}