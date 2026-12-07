import "./Overview.css";

const overviewStats = [
  {
    label: "Active Campaigns",
    description:
      "Campaign activity will appear here when records are available.",
    icon: "▣",
  },
  {
    label: "Marketing Leads",
    description:
      "Marketing enquiries will appear here when records are available.",
    icon: "♧",
  },
  {
    label: "Published Content",
    description: "Published content records will appear here.",
    icon: "✎",
  },
  {
    label: "Active Promotions",
    description:
      "Promotional activities will appear here when records are available.",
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
    description:
      "Manage company branding, creative materials and marketing content.",
  },
  {
    number: "03",
    title: "Social Media",
    description: "Coordinate social media content, publishing and engagement.",
  },
  {
    number: "04",
    title: "Website & SEO",
    description:
      "Manage website visibility, search optimisation and digital presence.",
  },
  {
    number: "05",
    title: "Promotions & Advertising",
    description:
      "Coordinate promotional activities, advertising and marketing placements.",
  },
  {
    number: "06",
    title: "Marketing Leads",
    description: "Monitor marketing enquiries and coordinate lead follow-ups.",
  },
  {
    number: "07",
    title: "Marketing Analytics",
    description: "Review campaign performance, marketing activity and reports.",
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

        <div className="marketing-welcome-symbol" aria-hidden="true">
          É
        </div>
      </section>

      <section
        className="marketing-stats-grid"
        aria-label="Marketing department statistics"
      >
        {overviewStats.map((stat) => (
          <article className="marketing-stat-card" key={stat.label}>
            <div className="marketing-stat-top">
              <span>{stat.label}</span>
              <span className="marketing-stat-icon" aria-hidden="true">
                {stat.icon}
              </span>
            </div>

            <strong aria-label="Data not yet available">—</strong>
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
            Expenditure for Finance review. Marketing activities requiring
            additional funding must follow the established departmental budget
            approval process.
          </p>
        </div>
      </section>
    </div>
  );
}
