import "./Overview.css";

const stats = [
  {
    label: "Registered Curators",
    description: "Curators in the directory",
    icon: "♙",
  },
  {
    label: "Pending Applications",
    description: "Applications awaiting review",
    icon: "▣",
  },
  {
    label: "Pending Verification",
    description: "Profiles requiring verification",
    icon: "✓",
  },
  {
    label: "Active Agreements",
    description: "Current curator agreements",
    icon: "▤",
  },
];

const responsibilities = [
  {
    title: "Curator Directory",
    description:
      "Maintain curator records, contact information, profile details and account status.",
    icon: "♙",
    section: "directory",
  },
  {
    title: "Applications",
    description:
      "Review new curator applications and manage application progress.",
    icon: "▣",
    section: "applications",
  },
  {
    title: "Verification",
    description:
      "Review submitted profile information and supporting documents before verification.",
    icon: "✓",
    section: "verification",
  },
  {
    title: "Agreements & Contracts",
    description:
      "Manage curator agreements, contract records, renewals and outstanding signatures.",
    icon: "▤",
    section: "agreements",
  },
  {
    title: "Performance & Activity",
    description:
      "Monitor curator activity, listing contributions and service performance.",
    icon: "▥",
    section: "performance",
  },
  {
    title: "Curator Support",
    description:
      "Coordinate curator assistance, concerns and departmental follow-ups.",
    icon: "♡",
    section: "support",
  },
];

function Overview() {
  const openWorkspace = (section) => {
    if (typeof window === "undefined") return;

    window.dispatchEvent(
      new CustomEvent("elanCuratorRelationsNavigate", {
        detail: { section },
      }),
    );
  };

  return (
    <div className="cro-overview">
      <div className="cro-page-heading">
        <div>
          <span className="cro-eyebrow">CURATOR RELATIONS DEPARTMENT</span>

          <h1>Department Overview</h1>

          <p>
            Manage curator relationships, applications, verification, agreements
            and ongoing support across ÉLAN HOMES.
          </p>
        </div>
      </div>

      <section className="cro-welcome" aria-labelledby="cro-welcome-heading">
        <span>DEPARTMENT CONTROL CENTRE</span>

        <h2 id="cro-welcome-heading">Building Strong Curator Relationships</h2>

        <p>
          The Curator Relations Department manages the relationship between ÉLAN
          HOMES and its registered curators. It oversees curator onboarding,
          profile verification, agreements, performance and ongoing assistance.
        </p>

        <p>
          Property & Accommodation remains responsible for property and stay
          inventory, listing approvals and availability. Curator Relations
          focuses on the people and professional relationships behind those
          listings.
        </p>
      </section>

      <section
        className="cro-stats-grid"
        aria-label="Curator Relations statistics"
      >
        {stats.map((stat) => (
          <article className="cro-stat-card" key={stat.label}>
            <div className="cro-stat-top">
              <span>{stat.label}</span>

              <span className="cro-stat-icon" aria-hidden="true">
                {stat.icon}
              </span>
            </div>

            <h3 aria-label={`${stat.label}: not yet connected`}>—</h3>

            <small>{stat.description}</small>
          </article>
        ))}
      </section>

      <section
        className="cro-responsibilities"
        aria-labelledby="cro-responsibilities-heading"
      >
        <div className="cro-section-heading">
          <span>DEPARTMENT OPERATIONS</span>

          <h2 id="cro-responsibilities-heading">
            Curator Management Workspaces
          </h2>

          <p>Select a workspace to manage its responsibilities.</p>
        </div>

        <div className="cro-operation-grid">
          {responsibilities.map((item) => (
            <button
              type="button"
              className="cro-operation-card"
              key={item.section}
              onClick={() => openWorkspace(item.section)}
              aria-label={`Open ${item.title} workspace`}
            >
              <span className="cro-operation-icon" aria-hidden="true">
                {item.icon}
              </span>

              <strong>{item.title}</strong>

              <p>{item.description}</p>

              <span className="cro-operation-link">Open Workspace →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="cro-notice" aria-labelledby="cro-notice-heading">
        <span id="cro-notice-heading">DEPARTMENT RESPONSIBILITY</span>

        <p>
          Curator Relations manages curator accounts and professional
          relationships. Property listing records and stay inventory remain
          under Property & Accommodation. Customer enquiries and reservations
          remain with their respective departments.
        </p>
      </section>

      <p className="cro-data-note">
        Department statistics will display once connected to verified
        departmental records.
      </p>
    </div>
  );
}

export default Overview;
