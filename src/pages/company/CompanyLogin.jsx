import { useState } from "react";
import { Link } from "react-router-dom";
import "./CompanyLogin.css";

function CompanyLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    alert(
      "Company authentication will be connected when the secure backend is implemented.",
    );
  };

  return (
    <div className="company-login-page">
      <div className="company-login-background"></div>

      <div className="company-login-container">
        <div className="company-login-brand">
          <Link to="/" className="company-login-logo">
            <span>ÉLAN</span>
            <small>H O M E S</small>
          </Link>

          <span className="company-login-label">INTERNAL COMPANY PORTAL</span>
        </div>

        <div className="company-login-card">
          <div className="company-login-icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="10" width="18" height="11" rx="2" />
              <path d="M7 10V7a5 5 0 0 1 10 0v3" />
              <circle cx="12" cy="15" r="1" />
              <path d="M12 16v2" />
            </svg>
          </div>

          <div className="company-login-heading">
            <span>WELCOME BACK</span>
            <h1>Company Sign In</h1>
            <p>Access your assigned ÉLAN HOMES department portal.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="company-login-field">
              <label htmlFor="company-email">Company Email Address</label>

              <div className="company-login-input">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>

                <input
                  id="company-email"
                  type="email"
                  placeholder="Enter your assigned company email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="company-login-field">
              <label htmlFor="company-password">Password</label>

              <div className="company-login-input">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <rect x="3" y="10" width="18" height="11" rx="2" />
                  <path d="M7 10V7a5 5 0 0 1 10 0v3" />
                </svg>

                <input
                  id="company-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="company-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            <div className="company-login-options">
              <span>Authorised employees only</span>
              <span>Secure access</span>
            </div>

            <button type="submit" className="company-login-submit">
              SIGN IN
              <span>→</span>
            </button>
          </form>

          <div className="company-login-security">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>

            <p>
              This portal is restricted to authorised ÉLAN HOMES personnel. All
              access will be subject to company security policies.
            </p>
          </div>
        </div>

        <div className="company-login-footer">
          <p>ÉLAN HOMES INTERNAL SYSTEMS</p>
          <span>
            © {new Date().getFullYear()} ÉLAN HOMES. All rights reserved.
          </span>

          <Link to="/">Return to Main Website</Link>
        </div>
      </div>
    </div>
  );
}

export default CompanyLogin;
