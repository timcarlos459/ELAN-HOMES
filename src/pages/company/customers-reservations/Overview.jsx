import "./Overview.css";

function Overview({
  totalCustomers = 0,
  totalViewings = 0,
  totalGeneralEnquiries = 0,
  totalReservations = 0,
  totalFollowUps = 0,
}) {
  return (
    <section className="cr-overview">
      <div className="cr-overview-heading">
        <div>
          <span className="cr-overview-eyebrow">DEPARTMENT OVERVIEW</span>

          <h2>Customers & Reservations</h2>

          <p>
            Coordinate customer relationships, general enquiries, property
            viewings and short-stay reservations while working closely with
            Property & Accommodation and Customer Service.
          </p>
        </div>
      </div>

      <div className="cr-overview-stats">
        <StatCard
          label="Total Customers"
          value={totalCustomers}
          description="Registered customer records"
        />

        <StatCard
          label="Viewing Requests"
          value={totalViewings}
          description="Property viewing enquiries"
        />

        <StatCard
          label="General Enquiries"
          value={totalGeneralEnquiries}
          description="Property and land enquiries"
        />

        <StatCard
          label="Stay Reservations"
          value={totalReservations}
          description="BNB and short-stay requests"
        />

        <StatCard
          label="Pending Follow-ups"
          value={totalFollowUps}
          description="Outstanding customer follow-up tasks"
        />
      </div>

      <div className="cr-overview-card">
        <h3>Department Responsibilities</h3>

        <div className="cr-overview-responsibilities">
          <Responsibility
            title="Customer Management"
            description="Maintain customer records, contact information and customer interaction history."
          />

          <Responsibility
            title="General Enquiries"
            description="Review property and land enquiries, coordinate responses and keep customers informed."
          />

          <Responsibility
            title="Property Viewings"
            description="Coordinate viewing requests and schedules with Property & Accommodation."
          />

          <Responsibility
            title="Stay Reservations"
            description="Handle BNB and short-stay reservation requests, confirmations and changes."
          />

          <Responsibility
            title="Customer Support"
            description="Refer complaints and assistance requests to Customer Service and follow their progress."
          />
        </div>
      </div>

      <div className="cr-overview-card">
        <h3>Department Connections</h3>

        <div className="cr-overview-connections">
          <div>
            <span className="cr-overview-tag">PROPERTY CONNECTION</span>

            <h4>Property & Accommodation</h4>

            <p>
              Receives selected property details, listing information and
              availability updates for enquiries, viewings and reservations.
            </p>
          </div>

          <div>
            <span className="cr-overview-tag">CUSTOMER SUPPORT CONNECTION</span>

            <h4>Customer Service</h4>

            <p>
              Receives authorised customer complaints, service issues and
              assistance referrals for resolution.
            </p>
          </div>
        </div>
      </div>

      <div className="cr-overview-notice">
        This department has its own workspace. Information from other
        departments will only be accessible when specifically shared through
        authorised internal records.
      </div>
    </section>
  );
}

function StatCard({ label, value, description }) {
  return (
    <div className="cr-overview-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}

function Responsibility({ title, description }) {
  return (
    <div className="cr-overview-responsibility">
      <span className="cr-overview-dot" aria-hidden="true" />
      <div>
        <h4>{title}</h4>
        <p>{description}</p>
      </div>
    </div>
  );
}

export default Overview;
