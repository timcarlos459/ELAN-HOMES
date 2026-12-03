import "./Overview.css";

const overviewStats = [
  {
    label: "Active Campaigns",
    value: "04",
    description: "Campaigns currently running",
    icon: "▣",
  },
  {
    label: "Marketing Leads",
    value: "28",
    description: "Enquiries generated",
    icon: "♧",
  },
  {
    label: "Published Content",
    value: "16",
    description: "Content pieces published",
    icon: "✎",
  },
  {
    label: "Promotions",
    value: "03",
    description: "Active promotional activities",
    icon: "◇",
  },
];

const quickActions = [
  {
    number: "01",
    title: "Campaign Management",
    description: "Plan, organise and monitor marketing campaigns.",
  },
  {
    number: "02",
    title: "Brand & Content",
    description: "Manage company branding and marketing content.",
  },
  {
    number: "03",
    title: "Social Media",
    description: "Coordinate social media content and publishing.",
  },
  {
    number: "04",
    title: "Marketing Analytics",
    description: "Review campaign performance and marketing results.",
  },
];

export default function Overview() {
  return (
    <div className="marketing-overview">
      <div className="marketing-overview-heading">
        <div>
          <span className="marketing-eyebrow">ÉLAN HOMES · COMPANY</span>
          <h1>Marketing Overview</h1>
          <p>
            Manage brand visibility, marketing campaigns, promotions and
            customer acquisition activities.
          </p>
        </div>

        <div className="marketing-overview-date">DEPARTMENT WORKSPACE</div>
      </div>

      <section className="marketing-overview-welcome">
        <div>
          <span>MARKETING DEPARTMENT</span>
          <h2>Building the ÉLAN HOMES Brand</h2>
          <p>
            Coordinate marketing activities that strengthen our brand, increase
            visibility and connect customers with exceptional properties and
            accommodation across Kenya.
          </p>
        </div>

        <div className="marketing-welcome-symbol">É</div>
      </section>

      <section className="marketing-stats-grid">
        {overviewStats.map((stat) => (
          <article className="marketing-stat-card" key={stat.label}>
            <div className="marketing-stat-top">
              <span>{stat.label}</span>
              <span className="marketing-stat-icon">{stat.icon}</span>
            </div>

            <strong>{stat.value}</strong>
            <p>{stat.description}</p>
          </article>
        ))}
      </section>

      <section className="marketing-overview-section">
        <div className="marketing-section-heading">
          <div>
            <span>DEPARTMENT ACTIVITIES</span>
            <h2>Marketing Workspaces</h2>
          </div>
        </div>

        <div className="marketing-quick-grid">
          {quickActions.map((action) => (
            <article className="marketing-quick-card" key={action.number}>
              <span>{action.number}</span>
              <h3>{action.title}</h3>
              <p>{action.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="marketing-overview-notice">
        <div>
          <span>IMPORTANT</span>
          <h3>Marketing Activity & Reporting</h3>
          <p>
            Campaign expenditure must follow approved departmental budgets.
            Marketing expenses should be documented and submitted through Weekly
            Expenditure for Finance review.
          </p>
        </div>
      </section>

      <p className="marketing-demo-note">
        Demonstration overview figures are temporary and will be replaced during
        the final pre-launch cleanup.
      </p>
    </div>
  );
}
