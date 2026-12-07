import "./Overview.css";

const responsibilities = [
  {
    icon: "♙",
    title: "Employee Management",
    description:
      "Maintain employee profiles, departmental assignments and employment information.",
  },
  {
    icon: "▣",
    title: "Recruitment & Onboarding",
    description:
      "Coordinate recruitment, applications, selection and the onboarding of new employees.",
  },
  {
    icon: "◷",
    title: "Attendance & Leave",
    description:
      "Manage attendance records, leave applications, approvals and staff availability.",
  },
  {
    icon: "▥",
    title: "Performance & Development",
    description:
      "Coordinate performance reviews, employee development and professional growth.",
  },
  {
    icon: "♡",
    title: "Employee Relations",
    description:
      "Handle workplace concerns, employee cases, grievances and disciplinary processes.",
  },
  {
    icon: "▤",
    title: "Staff Records & Exit",
    description:
      "Maintain staff documents and coordinate employee clearance and departure procedures.",
  },
];

const shortcuts = [
  { label: "Employee Directory", section: "employees", icon: "♙" },
  { label: "Recruitment", section: "recruitment", icon: "▣" },
  { label: "Attendance & Leave", section: "attendance", icon: "◷" },
  { label: "Training & Development", section: "training", icon: "▤" },
  { label: "Department Budget", section: "budget", icon: "▧" },
  { label: "Weekly Expenditure", section: "expenditure", icon: "▨" },
];

function Overview() {
  const navigateToSection = (section) => {
    window.dispatchEvent(
      new CustomEvent("elanHumanResourcesNavigate", {
        detail: { section },
      }),
    );
  };

  return (
    <div className="hro-workspace">
      <section className="hro-welcome">
        <div>
          <span className="hro-eyebrow">ÉLAN HOMES · PEOPLE &amp; CULTURE</span>

          <h2>Human Resources Overview</h2>

          <p>
            Manage our people, support employee development and maintain
            effective human resource operations across ÉLAN HOMES.
          </p>
        </div>

        <div className="hro-welcome-icon" aria-hidden="true">
          ♙
        </div>
      </section>

      <section className="hro-notice" aria-labelledby="hro-mandate-heading">
        <strong id="hro-mandate-heading">Department mandate</strong>

        <p>
          Human Resources oversees the employee lifecycle, from recruitment and
          onboarding to performance, staff welfare and employee exit. Technology
          &amp; IT remains responsible for company accounts, system access and
          email administration.
        </p>
      </section>

      <section aria-labelledby="hro-responsibilities-heading">
        <div className="hro-section-heading">
          <div>
            <h3 id="hro-responsibilities-heading">
              Human Resources Responsibilities
            </h3>
            <p>Core functions managed by this department.</p>
          </div>
        </div>

        <div className="hro-responsibilities">
          {responsibilities.map((item) => (
            <article className="hro-responsibility-card" key={item.title}>
              <div className="hro-card-icon" aria-hidden="true">
                {item.icon}
              </div>

              <h4>{item.title}</h4>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="hro-shortcuts-heading">
        <div className="hro-section-heading hro-shortcut-heading">
          <div>
            <h3 id="hro-shortcuts-heading">Department Workspaces</h3>
            <p>Quick access to important Human Resources functions.</p>
          </div>
        </div>

        <div className="hro-shortcuts">
          {shortcuts.map((item) => (
            <button
              type="button"
              className="hro-shortcut"
              key={item.section}
              onClick={() => navigateToSection(item.section)}
              aria-label={`Open ${item.label}`}
            >
              <span className="hro-shortcut-icon" aria-hidden="true">
                {item.icon}
              </span>

              <span>{item.label}</span>

              <span className="hro-shortcut-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="hro-coordination">
        <div>
          <span className="hro-eyebrow">INTERNAL COLLABORATION</span>

          <h3>Working Across Departments</h3>

          <p>
            Coordinate employee-related matters with other departments through
            approved internal communication and explicitly shared records.
            Sensitive employee information must only be shared when authorised
            and necessary.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateToSection("coordination")}
          aria-label="Open Human Resources Department Coordination"
        >
          Open Department Coordination →
        </button>
      </section>

      <section
        className="hro-footer-note"
        aria-labelledby="hro-privacy-heading"
      >
        <strong id="hro-privacy-heading">Privacy &amp; confidentiality</strong>

        <p>
          Employee records, personal information, disciplinary matters and
          employment documents must be handled confidentially and accessed only
          by authorised personnel.
        </p>
      </section>
    </div>
  );
}

export default Overview;
