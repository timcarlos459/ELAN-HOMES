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

const getFollowUpStatus = (followUp) => followUp.status || "Pending";

const getFollowUpType = (followUp) => followUp.type || "General Follow-Up";

const isCompleted = (followUp) =>
  ["completed", "closed"].includes(getFollowUpStatus(followUp).toLowerCase());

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
  const followUpItems = records.flatMap((record) =>
    getFollowUps(record).map((followUp) => ({
      ...followUp,
      enquiryId: record.id,
      customerName: followUp.customerName || getCustomerName(record),
      customerEmail: followUp.customerEmail || getCustomerEmail(record),
      customerPhone: followUp.customerPhone || getCustomerPhone(record),
      listingTitle: followUp.listingTitle || getListingTitle(record),
      listingLocation: followUp.listingLocation || getListingLocation(record),
      reference: followUp.reference || record.reference || record.id,
    })),
  );

  const pendingItems = followUpItems.filter((item) => !isCompleted(item));

  const completedItems = followUpItems.filter(isCompleted);

  const overdueItems = pendingItems.filter((item) => {
    if (!item.dueAt) return false;

    const dueDate = new Date(item.dueAt);

    return !Number.isNaN(dueDate.getTime()) && dueDate < new Date();
  });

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
              const overdue =
                !isCompleted(item) &&
                item.dueAt &&
                !Number.isNaN(new Date(item.dueAt).getTime()) &&
                new Date(item.dueAt) < new Date();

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
                      className={`cfw-status status-${status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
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
                      <strong>{formatRequestDate(item.createdAt)}</strong>
                    </div>
                  </div>

                  {overdue && (
                    <div className="cfw-overdue">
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
