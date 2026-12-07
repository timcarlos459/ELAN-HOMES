import { useEffect, useMemo, useState } from "react";
import "./PromotionsAdvertising.css";

const STORAGE_KEY = "elanMarketingPromotions";

const PROMOTION_TYPES = [
  "Property Promotion",
  "Stay Promotion",
  "Brand Awareness",
  "Seasonal Promotion",
  "Paid Advertising",
  "Other",
];

const CHANNELS = [
  "Website",
  "Instagram",
  "Facebook",
  "TikTok",
  "Google Ads",
  "Email Marketing",
  "Multiple Channels",
  "Other",
];

const STATUSES = [
  "Planned",
  "Scheduled",
  "Active",
  "Paused",
  "Completed",
  "Cancelled",
];

const LEGACY_SAMPLES = [
  { id: 1, name: "Featured Property Promotion" },
  { id: 2, name: "Holiday Stay Campaign" },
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

function createId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `promo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function isLegacySample(promotion) {
  return LEGACY_SAMPLES.some(
    (sample) =>
      String(promotion.id) === String(sample.id) &&
      promotion.name === sample.name,
  );
}

function normalisePromotion(promotion) {
  if (!promotion || typeof promotion !== "object" || promotion.id == null) {
    return null;
  }

  const name = String(promotion.name || "").trim();
  if (!name) return null;

  const budget = Number(promotion.budget);

  return {
    id: promotion.id,
    name,
    type: PROMOTION_TYPES.includes(promotion.type) ? promotion.type : "Other",
    channel: CHANNELS.includes(promotion.channel) ? promotion.channel : "Other",
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(promotion.startDate || "")
      ? promotion.startDate
      : "",
    endDate: /^\d{4}-\d{2}-\d{2}$/.test(promotion.endDate || "")
      ? promotion.endDate
      : "",
    budget: Number.isSafeInteger(budget) && budget >= 0 ? budget : 0,
    status: STATUSES.includes(promotion.status) ? promotion.status : "Planned",
    description: String(promotion.description || ""),
  };
}

function readPromotionStore() {
  if (typeof window === "undefined") {
    return { promotions: [], error: false };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return { promotions: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { promotions: [], error: true };
    }

    return {
      promotions: parsed
        .map(normalisePromotion)
        .filter(Boolean)
        .filter((promotion) => !isLegacySample(promotion)),
      error: false,
    };
  } catch {
    return { promotions: [], error: true };
  }
}

function savePromotionStore(promotions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(promotions));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    return Array.isArray(saved) && saved.length === promotions.length;
  } catch {
    return false;
  }
}

function getAvailableTransitions(status) {
  const transitions = {
    Planned: ["Scheduled", "Cancelled"],
    Scheduled: ["Planned", "Active", "Cancelled"],
    Active: ["Paused", "Completed", "Cancelled"],
    Paused: ["Active", "Cancelled"],
    Completed: ["Active"],
    Cancelled: ["Planned"],
  };

  return transitions[status] || [];
}

export default function PromotionsAdvertising() {
  const [initialStore] = useState(() => readPromotionStore());

  const [promotions, setPromotions] = useState(initialStore.promotions);
  const [storageError, setStorageError] = useState(initialStore.error);

  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;

      const result = readPromotionStore();

      setPromotions(result.promotions);
      setStorageError(result.error);
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!showForm) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        resetForm();
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  function showMessage(message, type = "success") {
    setFeedback(message);
    setFeedbackType(type);
  }

  function resetForm() {
    setFormData(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  function updateField(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function persistPromotions(nextPromotions, successMessage) {
    if (storageError) {
      showMessage(
        "Saving is unavailable because stored promotion data could not be read. Please check browser storage.",
        "error",
      );
      return false;
    }

    if (!savePromotionStore(nextPromotions)) {
      setStorageError(true);
      showMessage(
        "The promotion could not be saved. Your current screen has not been updated.",
        "error",
      );
      return false;
    }

    setPromotions(nextPromotions);
    showMessage(successMessage);

    return true;
  }

  function handleSubmit(event) {
    event.preventDefault();

    const name = formData.name.trim();

    if (!name) {
      showMessage("Please enter a promotion name.", "error");
      return;
    }

    if (name.length > 150) {
      showMessage("Promotion names cannot exceed 150 characters.", "error");
      return;
    }

    if (
      !PROMOTION_TYPES.includes(formData.type) ||
      !CHANNELS.includes(formData.channel) ||
      !STATUSES.includes(formData.status)
    ) {
      showMessage("Please select valid promotion options.", "error");
      return;
    }

    if (
      formData.startDate &&
      formData.endDate &&
      formData.endDate < formData.startDate
    ) {
      showMessage(
        "The end date cannot be earlier than the start date.",
        "error",
      );
      return;
    }

    if (formData.budget !== "") {
      const budget = Number(formData.budget);

      if (!Number.isSafeInteger(budget) || budget < 0) {
        showMessage(
          "Enter a valid whole-number budget of zero or more.",
          "error",
        );
        return;
      }
    }

    if (formData.description.length > 2000) {
      showMessage(
        "The promotion description cannot exceed 2,000 characters.",
        "error",
      );
      return;
    }

    const promotionData = {
      ...formData,
      name,
      budget: formData.budget === "" ? 0 : Number(formData.budget),
      description: formData.description.trim(),
    };

    let nextPromotions;

    if (editingId !== null) {
      const exists = promotions.some((promotion) => promotion.id === editingId);

      if (!exists) {
        showMessage(
          "This promotion could not be found. Refresh and try again.",
          "error",
        );
        return;
      }

      nextPromotions = promotions.map((promotion) =>
        promotion.id === editingId
          ? { ...promotionData, id: editingId }
          : promotion,
      );
    } else {
      nextPromotions = [{ ...promotionData, id: createId() }, ...promotions];
    }

    const message =
      editingId !== null
        ? "Promotion updated successfully."
        : "Promotion created successfully.";

    if (persistPromotions(nextPromotions, message)) {
      resetForm();
    }
  }

  function handleEdit(promotion) {
    setEditingId(promotion.id);
    setFormData({
      ...promotion,
      budget: String(promotion.budget),
    });
    setShowForm(true);
    setFeedback("");
  }

  function updateStatus(id, nextStatus) {
    if (!STATUSES.includes(nextStatus)) {
      showMessage("Please select a valid promotion status.", "error");
      return;
    }

    const current = promotions.find((promotion) => promotion.id === id);

    if (!current) {
      showMessage("The selected promotion could not be found.", "error");
      return;
    }

    if (
      current.status !== nextStatus &&
      !getAvailableTransitions(current.status).includes(nextStatus)
    ) {
      showMessage(
        `A promotion cannot move directly from ${current.status} to ${nextStatus}.`,
        "error",
      );
      return;
    }

    if (current.status === nextStatus) return;

    const nextPromotions = promotions.map((promotion) =>
      promotion.id === id ? { ...promotion, status: nextStatus } : promotion,
    );

    persistPromotions(nextPromotions, "Promotion status updated successfully.");
  }

  const filteredPromotions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return promotions.filter((promotion) => {
      const matchesSearch =
        promotion.name.toLowerCase().includes(query) ||
        promotion.type.toLowerCase().includes(query) ||
        promotion.channel.toLowerCase().includes(query) ||
        promotion.description.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || promotion.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [promotions, search, statusFilter]);

  const activeCount = promotions.filter(
    (promotion) => promotion.status === "Active",
  ).length;

  const scheduledCount = promotions.filter(
    (promotion) => promotion.status === "Scheduled",
  ).length;

  const totalBudget = promotions.reduce(
    (total, promotion) => total + promotion.budget,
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
          aria-expanded={showForm}
          aria-controls="pa-promo-form"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setFormData(emptyForm);
              setShowForm(true);
              setFeedback("");
            }
          }}
        >
          {showForm ? "CLOSE FORM" : "+ CREATE PROMOTION"}
        </button>
      </div>

      {feedback && (
        <div
          className={`pa-promo-feedback pa-promo-${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {feedback}
        </div>
      )}

      {storageError && (
        <div className="pa-promo-feedback pa-promo-error" role="alert">
          Browser storage could not be read or updated. Promotion changes are
          disabled to protect existing records.
        </div>
      )}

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
        <form
          id="pa-promo-form"
          className="pa-promo-form"
          onSubmit={handleSubmit}
        >
          <div className="pa-promo-section-heading">
            <span>PROMOTION DETAILS</span>
            <h2>
              {editingId !== null ? "Edit Promotion" : "Create Promotion"}
            </h2>
          </div>

          <div className="pa-promo-form-grid">
            <label>
              Promotion Name *
              <input
                name="name"
                value={formData.name}
                onChange={updateField}
                placeholder="Enter promotion name"
                maxLength={150}
                required
              />
            </label>

            <label>
              Promotion Type
              <select name="type" value={formData.type} onChange={updateField}>
                {PROMOTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Advertising Channel
              <select
                name="channel"
                value={formData.channel}
                onChange={updateField}
              >
                {CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Planned Budget (KSh)
              <input
                type="number"
                min="0"
                step="1"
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
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="pa-promo-full">
              Description
              <textarea
                name="description"
                rows={4}
                maxLength={2000}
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

            <button
              type="submit"
              className="pa-promo-primary"
              disabled={storageError}
            >
              {editingId !== null ? "SAVE CHANGES" : "SAVE PROMOTION"}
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
            aria-label="Search promotions"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter promotions by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="pa-promo-list">
          {filteredPromotions.length === 0 ? (
            <div className="pa-promo-empty">
              {promotions.length === 0
                ? "No promotions have been created yet."
                : "No promotions match your search."}
            </div>
          ) : (
            filteredPromotions.map((promotion) => {
              const transitions = getAvailableTransitions(promotion.status);

              return (
                <article className="pa-promo-card" key={promotion.id}>
                  <div className="pa-promo-card-top">
                    <div>
                      <span className="pa-promo-type">{promotion.type}</span>
                      <h3>{promotion.name}</h3>
                      <p>
                        {promotion.description || "No description provided."}
                      </p>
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
                        aria-label={`Update status for ${promotion.name}`}
                        value={promotion.status}
                        disabled={storageError || transitions.length === 0}
                        onChange={(event) =>
                          updateStatus(promotion.id, event.target.value)
                        }
                      >
                        <option value={promotion.status}>
                          {promotion.status}
                        </option>

                        {transitions.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
