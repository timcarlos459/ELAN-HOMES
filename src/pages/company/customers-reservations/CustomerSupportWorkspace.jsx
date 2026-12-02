import "./CustomerSupportWorkspace.css";
import {
  getCustomerName,
  getCustomerEmail,
  getCustomerPhone,
  getListingTitle,
  getListingLocation,
  formatRequestDate,
} from "./customerReservationsUtils";

const getSupportDetails = (record) => record?.supportDetails || {};

const isSupportRecord = (record) => {
  const details = getSupportDetails(record);
  const requests = Array.isArray(record?.customerRequests)
    ? record.customerRequests
    : [];

  return (
    details.required === true ||
    details.referred === true ||
    requests.some((request) =>
      String(request?.type || "")
        .toLowerCase()
        .includes("support"),
    )
  );
};

const getSupportStatus = (record) =>
  getSupportDetails(record).status ||
  record?.supportStatus ||
  "Awaiting Support";

const getSupportCategory = (record) =>
  getSupportDetails(record).category || "General Customer Support";

const getSupportDescription = (record) =>
  getSupportDetails(record).description ||
  record?.message ||
  "No additional details provided.";

const getStatusClass = (status) =>
  String(status).toLowerCase().replaceAll(" ", "-");

function StatCard({ label, value, description }) {
  return (
    <div className="csw-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}

function CustomerSupportWorkspace({ records = [] }) {
  const supportRecords = records.filter(isSupportRecord);

  const openCases = supportRecords.filter((record) => {
    const status = getSupportStatus(record).toLowerCase();

    return !["resolved", "closed"].includes(status);
  });

  const resolvedCases = supportRecords.filter((record) => {
    const status = getSupportStatus(record).toLowerCase();

    return ["resolved", "closed"].includes(status);
  });

  return (
    <section className="csw-section">
      <div className="csw-heading">
        <div>
          <span className="csw-eyebrow">CUSTOMER CARE OPERATIONS</span>
          <h2>Customer Support</h2>
          <p>
            Review customer issues, complaints and assistance referrals
            requiring attention from the Customer Service department.
          </p>
        </div>
      </div>

      <div className="csw-stat-grid">
        <StatCard
          label="Total Support Cases"
          value={supportRecords.length}
          description="Recorded support cases"
        />

        <StatCard
          label="Open Cases"
          value={openCases.length}
          description="Awaiting resolution"
        />

        <StatCard
          label="Resolved Cases"
          value={resolvedCases.length}
          description="Completed support cases"
        />

        <StatCard
          label="Awaiting Support"
          value={
            supportRecords.filter(
              (record) => getSupportStatus(record) === "Awaiting Support",
            ).length
          }
          description="Requiring attention"
        />
      </div>

      <div className="csw-information">
        <strong>Department responsibilities</strong>
        <p>
          Customers & Reservations records and coordinates customer support
          referrals. Customer Service handles complaints, customer assistance
          and service resolution. Only information deliberately shared with
          Customer Service should be accessible to that department.
        </p>
      </div>

      <div className="csw-panel">
        <div className="csw-panel-heading">
          <div>
            <h3>Customer Support Cases</h3>
            <p>Support referrals associated with customer records.</p>
          </div>

          <span className="csw-count">{supportRecords.length} cases</span>
        </div>

        {supportRecords.length === 0 ? (
          <div className="csw-empty">
            <h4>No Support Cases Yet</h4>
            <p>
              Customer support referrals will appear here when they are recorded
              and linked to a customer enquiry.
            </p>
          </div>
        ) : (
          <div className="csw-case-list">
            {supportRecords.map((record) => {
              const details = getSupportDetails(record);
              const status = getSupportStatus(record);

              return (
                <article className="csw-case-card" key={record.id}>
                  <div className="csw-case-header">
                    <div>
                      <span className="csw-reference">
                        {record.reference || record.id}
                      </span>

                      <h4>{details.title || getSupportCategory(record)}</h4>
                    </div>

                    <span
                      className={`csw-status status-${getStatusClass(status)}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="csw-details-grid">
                    <div className="csw-detail">
                      <span>Customer</span>
                      <strong>{getCustomerName(record)}</strong>
                    </div>

                    <div className="csw-detail">
                      <span>Email</span>
                      <strong>{getCustomerEmail(record)}</strong>
                    </div>

                    <div className="csw-detail">
                      <span>Phone</span>
                      <strong>{getCustomerPhone(record)}</strong>
                    </div>

                    <div className="csw-detail">
                      <span>Related Listing</span>
                      <strong>{getListingTitle(record)}</strong>
                    </div>

                    <div className="csw-detail">
                      <span>Location</span>
                      <strong>{getListingLocation(record)}</strong>
                    </div>

                    <div className="csw-detail">
                      <span>Referred On</span>
                      <strong>
                        {formatRequestDate(
                          details.referredAt || record.createdAt,
                        )}
                      </strong>
                    </div>
                  </div>

                  <div className="csw-description">
                    <span>Customer Issue / Support Details</span>
                    <p>{getSupportDescription(record)}</p>
                  </div>

                  <div className="csw-referral">
                    <span>Referral Information</span>
                    <p>Referred to: {details.referredTo || "Not specified"}</p>
                    <p>
                      Assigned to: {details.assignedTo || "Not yet assigned"}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="csw-notice">
        This workspace displays support referrals linked to customer records.
        Case handling and final resolution will be connected to the Customer
        Service workflow.
      </div>
    </section>
  );
}

export default CustomerSupportWorkspace;
