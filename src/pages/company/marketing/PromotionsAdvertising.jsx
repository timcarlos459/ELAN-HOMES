import { useState } from "react";
import "./PromotionsAdvertising.css";

const initialPromotions = [
  {
    id: 1,
    name: "Featured Property Promotion",
    type: "Property Promotion",
    channel: "Website",
    startDate: "2026-12-05",
    endDate: "2026-12-20",
    budget: 15000,
    status: "Active",
    description: "Promote selected properties on the website.",
  },
  {
    id: 2,
    name: "Holiday Stay Campaign",
    type: "Stay Promotion",
    channel: "Social Media",
    startDate: "2026-12-10",
    endDate: "2026-12-31",
    budget: 20000,
    status: "Scheduled",
    description: "Promote selected short stays during the holiday season.",
  },
];

const emptyForm = {
  name: "",
  type: "Property Promotion",
  channel: "Website",
  startDate: "",
  endDate: "",
  budget: "",
  status: "Planned",
  description: "",
};

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

export default function PromotionsAdvertising() {
  const [promotions, setPromotions] = useState(initialPromotions);
  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const updateField = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!formData.name.trim()) {
      alert("Please enter a promotion name.");
      return;
    }

    if (
      formData.startDate &&
      formData.endDate &&
      formData.endDate < formData.startDate
    ) {
      alert("The end date cannot be earlier than the start date.");
      return;
    }

    const promotionData = {
      ...formData,
      budget: Number(formData.budget) || 0,
    };

    if (editingId) {
      setPromotions((previous) =>
        previous.map((promotion) =>
          promotion.id === editingId
            ? { ...promotionData, id: editingId }
            : promotion,
        ),
      );
    } else {
      setPromotions((previous) => [
        {
          ...promotionData,
          id: crypto.randomUUID(),
        },
        ...previous,
      ]);
    }

    resetForm();
  };

  const handleEdit = (promotion) => {
    setEditingId(promotion.id);
    setFormData({
      ...promotion,
      budget: String(promotion.budget || ""),
    });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    setPromotions((previous) =>
      previous.map((promotion) =>
        promotion.id === id ? { ...promotion, status } : promotion,
      ),
    );
  };

  const filteredPromotions = promotions.filter((promotion) => {
    const matchesSearch =
      promotion.name.toLowerCase().includes(search.toLowerCase()) ||
      promotion.type.toLowerCase().includes(search.toLowerCase()) ||
      promotion.channel.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || promotion.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const activeCount = promotions.filter(
    (promotion) => promotion.status === "Active",
  ).length;

  const scheduledCount = promotions.filter(
    (promotion) => promotion.status === "Scheduled",
  ).length;

  const totalBudget = promotions.reduce(
    (total, promotion) => total + Number(promotion.budget || 0),
    0,
  );

  return (
    <div className="pa-promo-workspace">
      <div className="pa-promo-heading">
        <div>
          <span className="pa-promo-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Promotions & Advertising</h1>
          <p>
            Plan and coordinate advertising activities, property promotions and
            short-stay marketing offers.
          </p>
        </div>

        <button
          type="button"
          className="pa-promo-primary"
          onClick={() => {
            setEditingId(null);
            setFormData(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "CLOSE FORM" : "+ CREATE PROMOTION"}
        </button>
      </div>

      <div className="pa-promo-notice">
        <strong>Advertising coordination</strong>
        <p>
          Record planned campaigns, channels, budgets and schedules. Creating a
          promotion here does not automatically publish an advertisement or
          charge an advertising account.
        </p>
      </div>

      <div className="pa-promo-stats">
        <article>
          <span>Total Promotions</span>
          <strong>{promotions.length}</strong>
        </article>

        <article>
          <span>Active Promotions</span>
          <strong>{activeCount}</strong>
        </article>

        <article>
          <span>Scheduled</span>
          <strong>{scheduledCount}</strong>
        </article>

        <article>
          <span>Planned Promotion Budget</span>
          <strong>{formatMoney(totalBudget)}</strong>
        </article>
      </div>

      {showForm && (
        <form className="pa-promo-form" onSubmit={handleSubmit}>
          <div className="pa-promo-section-heading">
            <span>PROMOTION DETAILS</span>
            <h2>{editingId ? "Edit Promotion" : "Create Promotion"}</h2>
          </div>

          <div className="pa-promo-form-grid">
            <label>
              Promotion Name *
              <input
                name="name"
                value={formData.name}
                onChange={updateField}
                placeholder="Enter promotion name"
                required
              />
            </label>

            <label>
              Promotion Type
              <select name="type" value={formData.type} onChange={updateField}>
                <option>Property Promotion</option>
                <option>Stay Promotion</option>
                <option>Brand Awareness</option>
                <option>Seasonal Promotion</option>
                <option>Paid Advertising</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Advertising Channel
              <select
                name="channel"
                value={formData.channel}
                onChange={updateField}
              >
                <option>Website</option>
                <option>Instagram</option>
                <option>Facebook</option>
                <option>TikTok</option>
                <option>Google Ads</option>
                <option>Email Marketing</option>
                <option>Multiple Channels</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Planned Budget (KSh)
              <input
                type="number"
                min="0"
                name="budget"
                value={formData.budget}
                onChange={updateField}
                placeholder="Enter budget"
              />
            </label>

            <label>
              Start Date
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={updateField}
              />
            </label>

            <label>
              End Date
              <input
                type="date"
                name="endDate"
                min={formData.startDate || undefined}
                value={formData.endDate}
                onChange={updateField}
              />
            </label>

            <label>
              Promotion Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
              >
                <option>Planned</option>
                <option>Scheduled</option>
                <option>Active</option>
                <option>Paused</option>
                <option>Completed</option>
                <option>Cancelled</option>
              </select>
            </label>

            <label className="pa-promo-full">
              Description
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={updateField}
                placeholder="Describe the promotion and its objectives..."
              />
            </label>
          </div>

          <div className="pa-promo-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button type="submit" className="pa-promo-primary">
              {editingId ? "SAVE CHANGES" : "SAVE PROMOTION"}
            </button>
          </div>
        </form>
      )}

      <section className="pa-promo-list-section">
        <div className="pa-promo-section-heading">
          <span>ADVERTISING REGISTER</span>
          <h2>Promotions & Campaigns</h2>
        </div>

        <div className="pa-promo-filters">
          <input
            type="search"
            placeholder="Search promotions..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>Planned</option>
            <option>Scheduled</option>
            <option>Active</option>
            <option>Paused</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>

        <div className="pa-promo-list">
          {filteredPromotions.length === 0 ? (
            <div className="pa-promo-empty">
              No promotions match your search.
            </div>
          ) : (
            filteredPromotions.map((promotion) => (
              <article className="pa-promo-card" key={promotion.id}>
                <div className="pa-promo-card-top">
                  <div>
                    <span className="pa-promo-type">{promotion.type}</span>
                    <h3>{promotion.name}</h3>
                    <p>{promotion.description || "No description provided."}</p>
                  </div>

                  <span
                    className={`pa-promo-status pa-promo-status-${promotion.status
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {promotion.status}
                  </span>
                </div>

                <div className="pa-promo-details">
                  <span>
                    Channel: <strong>{promotion.channel}</strong>
                  </span>

                  <span>
                    Budget: <strong>{formatMoney(promotion.budget)}</strong>
                  </span>

                  <span>
                    Start: <strong>{promotion.startDate || "Not set"}</strong>
                  </span>

                  <span>
                    End: <strong>{promotion.endDate || "Not set"}</strong>
                  </span>
                </div>

                <div className="pa-promo-card-actions">
                  <button type="button" onClick={() => handleEdit(promotion)}>
                    EDIT PROMOTION
                  </button>

                  <label>
                    Update Status
                    <select
                      value={promotion.status}
                      onChange={(event) =>
                        updateStatus(promotion.id, event.target.value)
                      }
                    >
                      <option>Planned</option>
                      <option>Scheduled</option>
                      <option>Active</option>
                      <option>Paused</option>
                      <option>Completed</option>
                      <option>Cancelled</option>
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="pa-promo-demo-note">
        Sample promotions are temporary demonstration records. Changes currently
        remain in component state and are not permanently saved.
      </p>
    </div>
  );
}
