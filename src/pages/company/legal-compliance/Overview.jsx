import "./Overview.css";

const responsibilities = [
  {
    icon: "▤",
    title: "Legal Documents & Records",
    description:
      "Maintain organised legal documents, corporate records and supporting evidence.",
  },
  {
    icon: "▧",
    title: "Contracts & Agreements",
    description:
      "Review, track and manage company contracts, agreements and renewal dates.",
  },
  {
    icon: "✓",
    title: "Regulatory Compliance",
    description:
      "Monitor applicable laws, regulatory obligations and compliance deadlines.",
  },
  {
    icon: "▣",
    title: "Licences & Permits",
    description:
      "Track company licences, permits, validity periods and renewal requirements.",
  },
  {
    icon: "≡",
    title: "Policies & Procedures",
    description:
      "Maintain company policies, internal procedures and policy review records.",
  },
  {
    icon: "⚖",
    title: "Legal Cases & Disputes",
    description:
      "Maintain records of legal matters, disputes, external counsel and case progress.",
  },
  {
    icon: "△",
    title: "Risk Management",
    description:
      "Identify legal and regulatory risks, assess exposure and monitor mitigation.",
  },
  {
    icon: "◇",
    title: "Data Protection & Privacy",
    description:
      "Oversee privacy documentation, data protection obligations and incident records.",
  },
  {
    icon: "↗",
    title: "Legal Requests & Approvals",
    description:
      "Review internal legal requests, provide guidance and document authorised decisions.",
  },
];

const shortcuts = [
  { label: "Legal Documents", section: "documents", icon: "▤" },
  { label: "Contracts & Agreements", section: "contracts", icon: "▧" },
  { label: "Regulatory Compliance", section: "compliance", icon: "✓" },
  { label: "Licences & Permits", section: "licences", icon: "▣" },
  { label: "Policies & Procedures", section: "policies", icon: "≡" },
  { label: "Legal Cases", section: "cases", icon: "⚖" },
  { label: "Risk Management", section: "risks", icon: "△" },
  { label: "Data Protection & Privacy", section: "data-protection", icon: "◇" },
  { label: "Legal Requests & Approvals", section: "requests", icon: "↗" },
  { label: "Department Coordination", section: "coordination", icon: "⇄" },
  { label: "Department Budget", section: "budget", icon: "▨" },
  { label: "Weekly Expenditure", section: "expenditure", icon: "▧" },
];

function Overview() {
  const navigateTo = (section) => {
    window.dispatchEvent(
      new CustomEvent("elanLegalComplianceNavigate", {
        detail: { section },
      }),
    );
  };

  return (
    <div className="lco-page">
      <div className="lco-heading">
        <div>
          <span className="lco-eyebrow">ÉLAN HOMES · COMPANY OPERATIONS</span>

          <h1>Legal & Compliance</h1>

          <p>
            Protecting the company through responsible legal management,
            regulatory compliance and effective risk oversight.
          </p>
        </div>

        <div className="lco-heading-mark" aria-hidden="true">
          ⚖
        </div>
      </div>

      <section className="lco-welcome">
        <div>
          <span className="lco-section-label">DEPARTMENT MANDATE</span>

          <h2>Legal responsibility. Corporate integrity.</h2>

          <p>
            The Legal & Compliance Department oversees the company's legal
            obligations, contractual responsibilities, regulatory requirements,
            policies and legal risks. It provides guidance and support to all
            nine departments while protecting confidential legal information and
            maintaining appropriate access controls.
          </p>
        </div>

        <div className="lco-welcome-symbol" aria-hidden="true">
          §
        </div>
      </section>

      <section className="lco-section">
        <div className="lco-section-heading">
          <div>
            <span className="lco-section-label">CORE RESPONSIBILITIES</span>

            <h2>What this department manages</h2>
          </div>
        </div>

        <div className="lco-responsibility-grid">
          {responsibilities.map((item) => (
            <article className="lco-responsibility-card" key={item.title}>
              <div className="lco-card-icon" aria-hidden="true">
                {item.icon}
              </div>

              <h3>{item.title}</h3>

              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lco-section">
        <div className="lco-section-heading">
          <div>
            <span className="lco-section-label">QUICK NAVIGATION</span>

            <h2>Department workspaces</h2>
          </div>
        </div>

        <div className="lco-shortcut-grid">
          {shortcuts.map((item) => (
            <button
              type="button"
              className="lco-shortcut"
              key={item.section}
              onClick={() => navigateTo(item.section)}
              aria-label={`Open ${item.label}`}
            >
              <span className="lco-shortcut-icon" aria-hidden="true">
                {item.icon}
              </span>

              <span>{item.label}</span>

              <span className="lco-shortcut-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="lco-confidentiality">
        <div className="lco-confidentiality-icon" aria-hidden="true">
          ◇
        </div>

        <div>
          <h3>Legal confidentiality & information sharing</h3>

          <p>
            Legal files, case details, privileged communications and sensitive
            company records must remain restricted to authorised personnel.
            Other departments should receive only the specific information
            approved for sharing through Internal Communication & Shared
            Records. Access to confidential legal material must be controlled
            and documented.
          </p>
        </div>
      </section>

      <section className="lco-coordination">
        <span className="lco-section-label">CORPORATE COORDINATION</span>

        <h2>Supporting all nine departments</h2>

        <p>
          Legal & Compliance works with Property & Accommodation, Curator
          Relations, Finance & Accounts, Customers & Reservations, Customer
          Service, Marketing, Technology & IT and Human Resources. It provides
          legal guidance where required without taking over the responsibilities
          of those departments.
        </p>

        <button type="button" onClick={() => navigateTo("coordination")}>
          Open Department Coordination →
        </button>
      </section>
    </div>
  );
}

export default Overview;
