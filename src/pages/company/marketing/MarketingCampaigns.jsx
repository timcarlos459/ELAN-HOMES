import { useState } from "react";
import "./MarketingCampaigns.css";

const initialCampaigns = [
  {
    id: 1,
    name: "Kenya Property Discovery",
    objective: "Increase property enquiries",
    channel: "Social Media",
    audience: "Property Buyers",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    budget: 50000,
    status: "Active",
    notes: "Promote approved properties across Kenya.",
  },
  {
    id: 2,
    name: "Holiday Stays Campaign",
    objective: "Increase short-stay enquiries",
    channel: "Digital Advertising",
    audience: "Holiday Travellers",
    startDate: "2026-12-05",
    endDate: "2026-12-28",
    budget: 30000,
    status: "Planned",
    notes: "Highlight available B&Bs and holiday accommodation.",
  },
];

const emptyForm = {
  name: "",
  objective: "",
  channel: "Social Media",
  audience: "",
  startDate: "",
  endDate: "",
  budget: "",
  status: "Planned",
  notes: "",
};

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

export default function MarketingCampaigns() {
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingId, setEditingId] = useState(null);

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

    if (!formData.name.trim() || !formData.objective.trim()) {
      alert("Please enter the campaign name and objective.");
      return;
    }

    if (
      !formData.startDate ||
      !formData.endDate ||
      formData.endDate < formData.startDate
    ) {
      alert("Please enter valid campaign dates.");
      return;
    }

    if (Number(formData.budget) < 0 || !formData.budget) {
      alert("Please enter a valid campaign budget.");
      return;
    }

    if (editingId) {
      setCampaigns((previous) =>
        previous.map((campaign) =>
          campaign.id === editingId
            ? { ...formData, id: editingId, budget: Number(formData.budget) }
            : campaign,
        ),
      );
    } else {
      const newCampaign = {
        ...formData,
        id: crypto.randomUUID(),
        budget: Number(formData.budget),
      };

      setCampaigns((previous) => [newCampaign, ...previous]);
    }

    resetForm();
  };

  const handleEdit = (campaign) => {
    setEditingId(campaign.id);
    setFormData({
      ...campaign,
      budget: String(campaign.budget),
    });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    setCampaigns((previous) =>
      previous.map((campaign) =>
        campaign.id === id ? { ...campaign, status } : campaign,
      ),
    );
  };

  const filteredCampaigns = campaigns.filter((campaign) => {
    const matchesSearch =
      campaign.name.toLowerCase().includes(search.toLowerCase()) ||
      campaign.objective.toLowerCase().includes(search.toLowerCase()) ||
      campaign.channel.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || campaign.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const activeCount = campaigns.filter(
    (campaign) => campaign.status === "Active",
  ).length;

  const plannedCount = campaigns.filter(
    (campaign) => campaign.status === "Planned",
  ).length;

  const completedCount = campaigns.filter(
    (campaign) => campaign.status === "Completed",
  ).length;

  const totalBudget = campaigns.reduce(
    (total, campaign) => total + Number(campaign.budget || 0),
    0,
  );

  return (
    <div className="mc-workspace">
      <div className="mc-heading">
        <div>
          <span className="mc-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Marketing Campaigns</h1>
          <p>
            Plan, organise, monitor and manage ÉLAN HOMES marketing campaigns.
          </p>
        </div>

        <button
          type="button"
          className="mc-primary-button"
          onClick={() => {
            setEditingId(null);
            setFormData(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "CLOSE FORM" : "+ CREATE CAMPAIGN"}
        </button>
      </div>

      <div className="mc-notice">
        <strong>Campaign Management</strong>
        <p>
          Record campaign objectives, audiences, channels, schedules and
          proposed budgets. Campaign expenditure remains subject to approved
          departmental budgets and Finance procedures.
        </p>
      </div>

      <div className="mc-stats">
        <article className="mc-stat-card">
          <span>Total Campaigns</span>
          <strong>{campaigns.length}</strong>
        </article>

        <article className="mc-stat-card">
          <span>Active Campaigns</span>
          <strong>{activeCount}</strong>
        </article>

        <article className="mc-stat-card">
          <span>Planned Campaigns</span>
          <strong>{plannedCount}</strong>
        </article>

        <article className="mc-stat-card">
          <span>Completed Campaigns</span>
          <strong>{completedCount}</strong>
        </article>

        <article className="mc-stat-card">
          <span>Total Planned Budget</span>
          <strong>{formatMoney(totalBudget)}</strong>
        </article>
      </div>

      {showForm && (
        <form className="mc-form" onSubmit={handleSubmit}>
          <div className="mc-form-heading">
            <div>
              <span>CAMPAIGN DETAILS</span>
              <h2>{editingId ? "Edit Campaign" : "Create Campaign"}</h2>
            </div>
          </div>

          <div className="mc-form-grid">
            <label>
              Campaign Name *
              <input
                name="name"
                value={formData.name}
                onChange={updateField}
                placeholder="Enter campaign name"
                required
              />
            </label>

            <label>
              Campaign Objective *
              <input
                name="objective"
                value={formData.objective}
                onChange={updateField}
                placeholder="What should this campaign achieve?"
                required
              />
            </label>

            <label>
              Marketing Channel
              <select
                name="channel"
                value={formData.channel}
                onChange={updateField}
              >
                <option>Social Media</option>
                <option>Digital Advertising</option>
                <option>Email Marketing</option>
                <option>Website</option>
                <option>Search Engine</option>
                <option>Print Advertising</option>
                <option>Events & Partnerships</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Target Audience
              <input
                name="audience"
                value={formData.audience}
                onChange={updateField}
                placeholder="e.g. Property buyers"
              />
            </label>

            <label>
              Start Date *
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={updateField}
                required
              />
            </label>

            <label>
              End Date *
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={updateField}
                min={formData.startDate || undefined}
                required
              />
            </label>

            <label>
              Proposed Budget (KSh) *
              <input
                type="number"
                name="budget"
                min="1"
                step="1"
                value={formData.budget}
                onChange={updateField}
                placeholder="Enter proposed budget"
                required
              />
            </label>

            <label>
              Campaign Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
              >
                <option>Planned</option>
                <option>Active</option>
                <option>Paused</option>
                <option>Completed</option>
                <option>Cancelled</option>
              </select>
            </label>

            <label className="mc-full-width">
              Campaign Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={updateField}
                rows={3}
                placeholder="Add campaign details, activities and instructions..."
              />
            </label>
          </div>

          <div className="mc-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button type="submit" className="mc-primary-button">
              {editingId ? "SAVE CHANGES" : "SAVE CAMPAIGN"}
            </button>
          </div>
        </form>
      )}

      <section className="mc-list-section">
        <div className="mc-list-heading">
          <div>
            <span>CAMPAIGN REGISTER</span>
            <h2>All Campaigns</h2>
          </div>
        </div>

        <div className="mc-filters">
          <input
            type="search"
            placeholder="Search campaigns..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>Planned</option>
            <option>Active</option>
            <option>Paused</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>

        <div className="mc-campaign-list">
          {filteredCampaigns.length === 0 ? (
            <div className="mc-empty">No campaigns match your search.</div>
          ) : (
            filteredCampaigns.map((campaign) => (
              <article className="mc-campaign-card" key={campaign.id}>
                <div className="mc-campaign-main">
                  <div className="mc-campaign-title">
                    <div>
                      <span className="mc-campaign-channel">
                        {campaign.channel}
                      </span>

                      <h3>{campaign.name}</h3>
                      <p>{campaign.objective}</p>
                    </div>

                    <span
                      className={`mc-status mc-status-${campaign.status
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {campaign.status}
                    </span>
                  </div>

                  <div className="mc-campaign-details">
                    <div>
                      <span>Target Audience</span>
                      <strong>{campaign.audience || "Not specified"}</strong>
                    </div>

                    <div>
                      <span>Campaign Period</span>
                      <strong>
                        {campaign.startDate} – {campaign.endDate}
                      </strong>
                    </div>

                    <div>
                      <span>Proposed Budget</span>
                      <strong>{formatMoney(campaign.budget)}</strong>
                    </div>
                  </div>

                  {campaign.notes && (
                    <p className="mc-campaign-notes">{campaign.notes}</p>
                  )}

                  <div className="mc-campaign-actions">
                    <button type="button" onClick={() => handleEdit(campaign)}>
                      EDIT CAMPAIGN
                    </button>

                    <label>
                      Update Status
                      <select
                        value={campaign.status}
                        onChange={(event) =>
                          updateStatus(campaign.id, event.target.value)
                        }
                      >
                        <option>Planned</option>
                        <option>Active</option>
                        <option>Paused</option>
                        <option>Completed</option>
                        <option>Cancelled</option>
                      </select>
                    </label>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="mc-demo-note">
        Demonstration campaign records are temporary. Changes are held in
        component state only and will not be retained after refreshing.
      </p>
    </div>
  );
}
