import { Link } from "react-router-dom";
import "./CompanyDashboard.css";

const departments = [
  {
    name: "Property & Accommodation",
    description: "Property sales, stays and land",
    icon: "⌂",
    path: "/company/departments/property-accommodation",
  },
  {
    name: "Curator Relations",
    description: "Curators, agreements and commissions",
    icon: "◇",
    path: "/company/departments/curator-relations",
  },
  {
    name: "Finance & Accounts",
    description: "Transactions, accounts and financial reports",
    icon: "KSh",
    path: "/company/finance",
  },
  {
    name: "Customers & Reservations",
    description: "Customer records, property viewings and stay reservations",
    icon: "▣",
    path: "/company/departments/customers-reservations",
  },
  {
    name: "Customer Service",
    description: "Customer enquiries, complaints and support",
    icon: "✉",
    path: "/company/departments/customer-service",
  },
  {
    name: "Marketing",
    description: "Campaigns, promotions and brand management",
    icon: "✧",
    path: "/company/departments/marketing",
  },
  {
    name: "Technology & IT",
    description: "Employee accounts, systems and cybersecurity",
    icon: "⌘",
    path: "/company/technology",
  },
  {
    name: "Human Resources",
    description: "Employees, recruitment and staff records",
    icon: "♙",
    path: "/company/departments/human-resources",
  },
  {
    name: "Legal & Compliance",
    description: "Contracts, policies and compliance",
    icon: "§",
    path: "/company/departments/legal-compliance",
  },
];

const overviewItems = [
  {
    label: "Departments",
    value: "09",
    description: "Company departments",
    icon: "▦",
  },
  {
    label: "Company Employees",
    value: "—",
    description: "Connected to employee records",
    icon: "♙",
  },
  {
    label: "Pending Approvals",
    value: "—",
    description: "Awaiting authorised review",
    icon: "◷",
  },
  {
    label: "Security Alerts",
    value: "—",
    description: "Connected to IT monitoring",
    icon: "◇",
  },
];

function CompanyDashboard() {
  return (
    <div className="company-dashboard">
      <aside className="company-sidebar">
        <Link to="/" className="company-sidebar-brand">
          <span>ÉLAN</span>
          <small>H O M E S</small>
        </Link>

        <div className="company-sidebar-label">COMPANY MANAGEMENT</div>

        <nav className="company-sidebar-nav">
          <a href="#company-overview" className="active">
            <span>⌂</span>
            Overview
          </a>

          <a href="#company-departments">
            <span>▦</span>
            Departments
          </a>

          <a href="#company-communication">
            <span>✉</span>
            Internal Communication
          </a>

          <a href="#company-security">
            <span>◇</span>
            Security Centre
          </a>
        </nav>

        <div className="company-sidebar-bottom">
          <span>INTERNAL MANAGEMENT SYSTEM</span>
          <Link to="/company/login">Sign Out</Link>
        </div>
      </aside>

      <main className="company-dashboard-main">
        <header className="company-dashboard-header">
          <div>
            <span className="company-eyebrow">
              ÉLAN HOMES / COMPANY MANAGEMENT
            </span>
            <h1>Company Overview</h1>
            <p>Manage and oversee the operations of ÉLAN HOMES.</p>
          </div>

          <div className="company-dashboard-user">
            <div className="company-user-avatar">E</div>
            <div>
              <strong>Company Management</strong>
              <span>Company Director / CEO access</span>
            </div>
          </div>
        </header>

        <section className="company-welcome-banner">
          <div>
            <span>COMPANY MANAGEMENT PORTAL</span>
            <h2>Welcome to ÉLAN HOMES</h2>
            <p>
              Your central workspace for company oversight, departmental
              coordination and business management.
            </p>
          </div>

          <div className="company-welcome-mark">É</div>
        </section>

        <section className="company-overview-section" id="company-overview">
          <div className="company-section-heading">
            <div>
              <span>BUSINESS AT A GLANCE</span>
              <h2>Company Overview</h2>
            </div>
            <small>System structure</small>
          </div>

          <div className="company-overview-grid">
            {overviewItems.map((item) => (
              <article className="company-overview-card" key={item.label}>
                <div className="company-overview-card-top">
                  <span>{item.label}</span>
                  <div>{item.icon}</div>
                </div>

                <strong>{item.value}</strong>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="company-departments-section"
          id="company-departments"
        >
          <div className="company-section-heading">
            <div>
              <span>THE ORGANISATION</span>
              <h2>Company Departments</h2>
            </div>
            <small>09 Departments</small>
          </div>

          <div className="company-departments-grid">
            {departments.map((department) => (
              <article
                className="company-department-card"
                key={department.name}
              >
                <div className="company-department-icon">{department.icon}</div>

                <h3>{department.name}</h3>
                <p>{department.description}</p>

                <Link to={department.path} className="company-department-link">
                  Open Department <span>→</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="company-tools-section" id="company-communication">
          <div className="company-section-heading">
            <div>
              <span>WORKPLACE COORDINATION</span>
              <h2>Internal Company Operations</h2>
            </div>
          </div>

          <div className="company-tools-grid">
            <article className="company-tool-card">
              <div className="company-tool-icon">✉</div>
              <h3>Internal Communication</h3>
              <p>
                Share approved information between departments without exposing
                their private records.
              </p>
              <Link
                to="/company/operations/communication"
                className="company-department-link"
              >
                Open Internal Communication <span>→</span>
              </Link>
            </article>

            <article className="company-tool-card">
              <div className="company-tool-icon">♙</div>
              <h3>Employee Management</h3>
              <p>
                Oversee employee records, department assignments and authorised
                account administration.
              </p>
              <Link
                to="/company/operations/employees"
                className="company-department-link"
              >
                Open Employee Management <span>→</span>
              </Link>
            </article>

            <article className="company-tool-card" id="company-security">
              <div className="company-tool-icon">◇</div>
              <h3>IT Security Centre</h3>
              <p>
                Monitor suspicious activities, security incidents and
                unauthorised access attempts.
              </p>

              <Link
                to="/company/operations/security"
                className="company-department-link"
              >
                Open IT Security Centre <span>→</span>
              </Link>
            </article>
          </div>
        </section>

        <footer className="company-dashboard-footer">
          <span>ÉLAN HOMES COMPANY MANAGEMENT</span>
          <span>Internal use only</span>
        </footer>
      </main>
    </div>
  );
}

export default CompanyDashboard;
