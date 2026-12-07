import "./CustomerFollowUpsWorkspace.css";

import {
  getCustomerName,
  getCustomerEmail,
  getCustomerPhone,
  getListingTitle,
  getListingLocation,
  formatRequestDate,
} from "./customerReservationsUtils";

const getFollowUps = (record) =>
  Array.isArray(record?.followUps) ? record.followUps : [];

const normalizeStatus = (status) =>
  String(status || "Pending")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const getFollowUpStatus = (followUp) => followUp.status || "Pending";

const getFollowUpType = (followUp) => followUp.type || "General Follow-Up";

const isCompleted = (followUp) =>
  ["completed", "closed", "cancelled"].includes(
    normalizeStatus(getFollowUpStatus(followUp)),
  );

const getValidDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const isOverdue = (followUp, now = new Date()) => {
  if (isCompleted(followUp)) return false;

  const dueDate = getValidDate(followUp.dueAt);

  return Boolean(dueDate && dueDate < now);
};

const getStatusClass = (status) =>
  normalizeStatus(status).replace(/[^a-z0-9]+/g, "-");

function StatCard({ label, value, description }) {
  return (
    <div className="cfw-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </div>
  );
}

function CustomerFollowUpsWorkspace({ records = [] }) {
  const now = new Date();

  const followUpItems = records.flatMap((record) =>
    getFollowUps(record).map((followUp) => ({
      ...followUp,
      enquiryId: record.id,
      customerName:
        followUp.customerName ||
        getCustomerName(record) ||
        "Customer not identified",
      customerEmail:
        followUp.customerEmail || getCustomerEmail(record) || "Not provided",
      customerPhone:
        followUp.customerPhone || getCustomerPhone(record) || "Not provided",
      listingTitle:
        followUp.listingTitle || getListingTitle(record) || "Not specified",
      listingLocation:
        followUp.listingLocation ||
        getListingLocation(record) ||
        "Not specified",
      reference:
        followUp.reference || record.reference || record.id || "No reference",
    })),
  );

  const pendingItems = followUpItems.filter((item) => !isCompleted(item));

  const completedItems = followUpItems.filter(isCompleted);

  const overdueItems = pendingItems.filter((item) => isOverdue(item, now));

  return (
    <section className="cfw-section">
      <div className="cfw-heading">
        <div>
          <span className="cfw-eyebrow">CUSTOMER RELATIONSHIP MANAGEMENT</span>

          <h2>Customer Follow-Ups</h2>

          <p>
            Keep track of customers who require further contact, reminders,
            reservation updates or assistance.
          </p>
        </div>
      </div>

      <div className="cfw-stat-grid">
        <StatCard
          label="Total Follow-Ups"
          value={followUpItems.length}
          description="All recorded follow-ups"
        />

        <StatCard
          label="Pending"
          value={pendingItems.length}
          description="Awaiting contact or action"
        />

        <StatCard
          label="Overdue"
          value={overdueItems.length}
          description="Past their scheduled date"
        />

        <StatCard
          label="Completed"
          value={completedItems.length}
          description="Successfully completed"
        />
      </div>

      <div className="cfw-information">
        <strong>Follow-up responsibility</strong>

        <p>
          Customers & Reservations coordinates customer communication and
          follow-up activities. Customer Service may receive a selected referral
          when additional assistance or complaint resolution is required.
        </p>
      </div>

      <div className="cfw-panel">
        <h3>Follow-Up Records</h3>

        {followUpItems.length === 0 ? (
          <div className="cfw-empty">
            <h4>No Follow-Ups Recorded</h4>

            <p>
              Follow-up records linked to customer enquiries will appear here.
            </p>
          </div>
        ) : (
          <div className="cfw-list">
            {followUpItems.map((item, index) => {
              const status = getFollowUpStatus(item);
              const overdue = isOverdue(item, now);

              return (
                <article
                  className="cfw-card"
                  key={item.id || `${item.enquiryId}-${index}`}
                >
                  <div className="cfw-card-header">
                    <div>
                      <span className="cfw-reference">{item.reference}</span>

                      <h4>{item.title || getFollowUpType(item)}</h4>
                    </div>

                    <span
                      className={`cfw-status status-${getStatusClass(status)}`}
                      aria-label={`Follow-up status: ${status}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="cfw-details-grid">
                    <div className="cfw-detail">
                      <span>Customer</span>
                      <strong>{item.customerName}</strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Email</span>
                      <strong>{item.customerEmail}</strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Phone</span>
                      <strong>{item.customerPhone}</strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Related Listing</span>
                      <strong>{item.listingTitle}</strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Location</span>
                      <strong>{item.listingLocation}</strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Follow-Up Type</span>
                      <strong>{getFollowUpType(item)}</strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Due Date</span>
                      <strong>
                        {item.dueAt
                          ? formatRequestDate(item.dueAt)
                          : "Not scheduled"}
                      </strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Assigned To</span>
                      <strong>{item.assignedTo || "Not assigned"}</strong>
                    </div>

                    <div className="cfw-detail">
                      <span>Created</span>
                      <strong>
                        {item.createdAt
                          ? formatRequestDate(item.createdAt)
                          : "Not recorded"}
                      </strong>
                    </div>
                  </div>

                  {overdue && (
                    <div className="cfw-overdue" role="status">
                      This follow-up is overdue and requires attention.
                    </div>
                  )}

                  <div className="cfw-description">
                    <span>Follow-Up Notes</span>

                    <p>
                      {item.description ||
                        item.notes ||
                        "No additional notes provided."}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="cfw-notice">
        This workspace currently displays follow-ups already recorded against
        customer enquiries. Creating, assigning and completing follow-ups will
        be connected to the customer records workflow.
      </div>
    </section>
  );
}

export default CustomerFollowUpsWorkspace;
