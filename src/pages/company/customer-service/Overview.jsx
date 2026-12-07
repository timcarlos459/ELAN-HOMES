import "./Overview.css";

function Overview() {
  const responsibilities = [
    {
      number: "01",
      title: "Customer Assistance",
      description:
        "Respond to customer questions, provide guidance and support customers throughout their ÉLAN HOMES experience.",
    },
    {
      number: "02",
      title: "Complaints & Issues",
      description:
        "Receive, investigate, document and coordinate the resolution of customer complaints and service issues.",
    },
    {
      number: "03",
      title: "Service Cases",
      description:
        "Record and monitor customer service cases from initial contact through follow-up and resolution.",
    },
    {
      number: "04",
      title: "Escalations",
      description:
        "Refer complex, sensitive or unresolved customer issues to the appropriate department or management.",
    },
    {
      number: "05",
      title: "Customer Follow-ups",
      description:
        "Follow up on outstanding cases, communicate progress and confirm that customers receive appropriate assistance.",
    },
    {
      number: "06",
      title: "Customer Communications",
      description:
        "Manage customer support communications and maintain clear, professional records of service interactions.",
    },
  ];

  const departments = [
    {
      name: "Customers & Reservations",
      description:
        "Customer records, property viewing coordination and stay reservations.",
    },
    {
      name: "Property & Accommodation",
      description:
        "Property listings, accommodation information and listing-related issues.",
    },
    {
      name: "Curator Relations",
      description: "Curator-related service matters and listing concerns.",
    },
    {
      name: "Technology & IT",
      description: "Website, employee portal and technical issues.",
    },
    {
      name: "Management",
      description:
        "Serious complaints, sensitive matters and management-level escalations.",
    },
  ];

  return (
    <div className="cs-overview">
      <section className="cso-welcome">
        <span className="cso-eyebrow">CUSTOMER EXPERIENCE</span>

        <h2>Delivering Excellent Customer Service</h2>

        <p>
          The Customer Service department supports customers before, during and
          after their interactions with ÉLAN HOMES. It handles enquiries,
          complaints, service cases and follow-ups while ensuring that customer
          concerns receive appropriate attention.
        </p>
      </section>

      <section className="cso-section">
        <div className="cso-section-heading">
          <div>
            <span className="cso-eyebrow">DEPARTMENT FUNCTIONS</span>
            <h2>Our Responsibilities</h2>
            <p>
              The key responsibilities managed by the Customer Service team.
            </p>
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
          Customer Service remains responsible for customer assistance and
          service issues. When a concern requires action outside its authority,
          the team coordinates with the relevant department through approved
          internal communication and shared records.
        </p>

        <div className="cso-department-list">
          {departments.map((department) => (
            <div key={department.name}>
              <strong>{department.name}</strong>
              <span>{department.description}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="cso-boundary">
        <span className="cso-eyebrow">DEPARTMENT RESPONSIBILITY</span>

        <h2>Clear Operational Boundaries</h2>

        <p>
          Customers & Reservations manages property viewing arrangements, stay
          bookings, reservation changes and customer booking records. Customer
          Service handles the questions, complaints, assistance requests and
          follow-ups that may arise during those interactions.
        </p>
      </section>
    </div>
  );
}

export default Overview;
