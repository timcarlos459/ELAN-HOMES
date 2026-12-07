import { useEffect, useState } from "react";
import "./MarketingCampaigns.css";

const STORAGE_KEY = "elanMarketingCampaigns";
const UPDATE_EVENT = "elanMarketingCampaignsUpdated";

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

const allowedStatuses = [
  "Planned",
  "Active",
  "Paused",
  "Completed",
  "Cancelled",
];

const legacySamples = [
  { id: 1, name: "Kenya Property Discovery" },
  { id: 2, name: "Holiday Stays Campaign" },
];

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `campaign-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normaliseCampaign(campaign) {
  return {
    ...campaign,
    id: campaign.id,
    name: String(campaign.name || ""),
    objective: String(campaign.objective || ""),
    channel: String(campaign.channel || "Other"),
    audience: String(campaign.audience || ""),
    startDate: String(campaign.startDate || ""),
    endDate: String(campaign.endDate || ""),
    budget: Number(campaign.budget || 0),
    status: allowedStatuses.includes(campaign.status)
      ? campaign.status
      : "Planned",
    notes: String(campaign.notes || ""),
  };
}

function readCampaignStore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return { campaigns: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { campaigns: [], error: true };
    }

    const campaigns = parsed
      .filter(
        (campaign) =>
          campaign &&
          typeof campaign === "object" &&
          campaign.id !== undefined &&
          campaign.id !== null,
      )
      .filter(
        (campaign) =>
          !legacySamples.some(
            (sample) =>
              String(campaign.id) === String(sample.id) &&
              campaign.name === sample.name,
          ),
      )
      .map(normaliseCampaign);

    return { campaigns, error: false };
  } catch {
    return { campaigns: [], error: true };
  }
}

function saveCampaignStore(campaigns) {
  try {
    if (!Array.isArray(campaigns)) return false;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!Array.isArray(saved)) return false;

    window.dispatchEvent(new Event(UPDATE_EVENT));

    return true;
  } catch {
    return false;
  }
}

const formatMoney = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

export default function MarketingCampaigns() {
  const [initialStore] = useState(() => readCampaignStore());
  const [campaigns, setCampaigns] = useState(initialStore.campaigns);
  const [storageError, setStorageError] = useState(initialStore.error);
  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  useEffect(() => {
    function refreshCampaigns() {
      const result = readCampaignStore();

      setCampaigns(result.campaigns);
      setStorageError(result.error);
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY) {
        refreshCampaigns();
      }
    }

    window.addEventListener(UPDATE_EVENT, refreshCampaigns);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshCampaigns);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!showForm) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setShowForm(false);
        setEditingId(null);
        setFormData(emptyForm);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const showFeedback = (message, type = "success") => {
    setFeedback(message);
    setFeedbackType(type);
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const persistCampaigns = (nextCampaigns, successMessage) => {
    if (!saveCampaignStore(nextCampaigns)) {
      setStorageError(true);
      showFeedback(
        "Unable to save campaign records. Check browser storage and try again.",
        "error",
      );
      return false;
    }

    setCampaigns(nextCampaigns);
    setStorageError(false);
    showFeedback(successMessage);

    return true;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    if (storageError) {
      showFeedback(
        "Campaign storage is unavailable. Resolve the storage issue before making changes.",
        "error",
      );
      return;
    }

    const name = formData.name.trim();
    const objective = formData.objective.trim();
    const budget = Number(formData.budget);

    if (!name || !objective) {
      showFeedback("Enter the campaign name and objective.", "error");
      return;
    }

    if (!formData.startDate || !formData.endDate) {
      showFeedback("Enter both campaign dates.", "error");
      return;
    }

    if (formData.endDate < formData.startDate) {
      showFeedback(
        "The end date cannot be earlier than the start date.",
        "error",
      );
      return;
    }

    if (!Number.isSafeInteger(budget) || budget <= 0) {
      showFeedback(
        "Enter a valid positive campaign budget in Kenyan shillings.",
        "error",
      );
      return;
    }

    if (!allowedStatuses.includes(formData.status)) {
      showFeedback("Select a valid campaign status.", "error");
      return;
    }

    const campaignData = {
      ...formData,
      name,
      objective,
      audience: formData.audience.trim(),
      notes: formData.notes.trim(),
      budget,
    };

    let nextCampaigns;

    if (editingId !== null) {
      nextCampaigns = campaigns.map((campaign) =>
        String(campaign.id) === String(editingId)
          ? { ...campaignData, id: campaign.id }
          : campaign,
      );

      if (
        !campaigns.some((campaign) => String(campaign.id) === String(editingId))
      ) {
        showFeedback("The campaign could not be found.", "error");
        return;
      }
    } else {
      const newCampaign = {
        ...campaignData,
        id: createId(),
      };

      nextCampaigns = [newCampaign, ...campaigns];
    }

    const saved = persistCampaigns(
      nextCampaigns,
      editingId !== null
        ? "Campaign changes saved successfully."
        : "Campaign created successfully.",
    );

    if (saved) {
      resetForm();
    }
  };

  const handleEdit = (campaign) => {
    if (storageError) {
      showFeedback("Campaign storage is unavailable.", "error");
      return;
    }

    setFeedback("");
    setEditingId(campaign.id);

    setFormData({
      ...campaign,
      budget: String(campaign.budget),
    });

    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    if (storageError) {
      showFeedback("Campaign storage is unavailable.", "error");
      return;
    }

    if (!allowedStatuses.includes(status)) {
      showFeedback("Select a valid campaign status.", "error");
      return;
    }

    const nextCampaigns = campaigns.map((campaign) =>
      String(campaign.id) === String(id) ? { ...campaign, status } : campaign,
    );

    if (!campaigns.some((campaign) => String(campaign.id) === String(id))) {
      showFeedback("The campaign could not be found.", "error");
      return;
    }

    persistCampaigns(nextCampaigns, "Campaign status updated successfully.");
  };

  const normalizedSearch = search.trim().toLowerCase();

  const filteredCampaigns = campaigns.filter((campaign) => {
    const matchesSearch =
      campaign.name.toLowerCase().includes(normalizedSearch) ||
      campaign.objective.toLowerCase().includes(normalizedSearch) ||
      campaign.channel.toLowerCase().includes(normalizedSearch) ||
      campaign.audience.toLowerCase().includes(normalizedSearch);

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
    (total, campaign) => total + campaign.budget,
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
          disabled={storageError}
          onClick={() => {
            setFeedback("");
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

      {storageError && (
        <div className="mc-feedback mc-error" role="alert">
          Campaign records could not be read or saved. Existing stored data has
          been preserved. Check browser storage before continuing.
        </div>
      )}

      {feedback && (
        <div
          className={`mc-feedback mc-${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
        >
          {feedback}
        </div>
      )}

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
              <h2>
                {editingId !== null ? "Edit Campaign" : "Create Campaign"}
              </h2>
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
                maxLength={150}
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
                maxLength={250}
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
                maxLength={150}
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
                {allowedStatuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>

            <label className="mc-full-width">
              Campaign Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={updateField}
                rows={3}
                maxLength={2000}
                placeholder="Add campaign details, activities and instructions..."
              />
            </label>
          </div>

          <div className="mc-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button
              type="submit"
              className="mc-primary-button"
              disabled={storageError}
            >
              {editingId !== null ? "SAVE CHANGES" : "SAVE CAMPAIGN"}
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
            aria-label="Search campaigns"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter campaigns by status"
          >
            <option>All</option>
            {allowedStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="mc-campaign-list">
          {filteredCampaigns.length === 0 ? (
            <div className="mc-empty">
              {campaigns.length === 0
                ? "No campaigns have been recorded yet."
                : "No campaigns match your search."}
            </div>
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
                    <button
                      type="button"
                      onClick={() => handleEdit(campaign)}
                      disabled={storageError}
                    >
                      EDIT CAMPAIGN
                    </button>

                    <label>
                      Update Status
                      <select
                        value={campaign.status}
                        onChange={(event) =>
                          updateStatus(campaign.id, event.target.value)
                        }
                        disabled={storageError}
                      >
                        {allowedStatuses.map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
