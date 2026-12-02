import "./Overview.css";

function Overview() {
  const responsibilities = [
    {
      number: "01",
      title: "Customer Assistance",
      description:
        "Respond to customer questions and provide guidance throughout their ÉLAN HOMES experience.",
    },
    {
      number: "02",
      title: "Complaints & Issues",
      description:
        "Receive, investigate, document and resolve customer complaints.",
    },
    {
      number: "03",
      title: "Service Cases",
      description:
        "Track customer cases from initial contact through resolution.",
    },
    {
      number: "04",
      title: "Escalations",
      description:
        "Refer complex or unresolved issues to the appropriate department or management.",
    },
    {
      number: "05",
      title: "Customer Follow-ups",
      description:
        "Follow up on unresolved cases and confirm that customers receive assistance.",
    },
  ];

  return (
    <div className="cs-overview">
      <section className="cso-welcome">
        <span className="cso-eyebrow">CUSTOMER EXPERIENCE</span>
        <h2>Delivering Excellent Customer Service</h2>
        <p>
          The Customer Service department supports customers before, during and
          after their interactions with ÉLAN HOMES. It coordinates assistance,
          handles complaints and ensures customer concerns receive appropriate
          attention.
        </p>
      </section>

      <section className="cso-section">
        <div className="cso-section-heading">
          <div>
            <span className="cso-eyebrow">DEPARTMENT FUNCTIONS</span>
            <h2>Our Responsibilities</h2>
          </div>
        </div>

        <div className="cso-responsibility-grid">
          {responsibilities.map((item) => (
            <article className="cso-responsibility-card" key={item.number}>
              <span className="cso-number">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cso-coordination">
        <span className="cso-eyebrow">INTERNAL COORDINATION</span>
        <h2>Working With Other Departments</h2>
        <p>
          Customer Service handles customer assistance and service issues while
          coordinating with the relevant departments when additional action is
          required.
        </p>

        <div className="cso-department-list">
          <div>
            <strong>Customers & Reservations</strong>
            <span>Customer records, viewing coordination and reservations</span>
          </div>

          <div>
            <strong>Property & Accommodation</strong>
            <span>Property, stay and listing-related issues</span>
          </div>

          <div>
            <strong>Curator Relations</strong>
            <span>Curator-related service matters and listing concerns</span>
          </div>

          <div>
            <strong>Technology & IT</strong>
            <span>Website, portal and technical issues</span>
          </div>

          <div>
            <strong>Management</strong>
            <span>Serious complaints and matters requiring escalation</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Overview;
