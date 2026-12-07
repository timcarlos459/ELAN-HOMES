import { useEffect, useState } from "react";
import "./ContentBrandManagement.css";

const STORAGE_KEY = "elanMarketingContent";
const UPDATE_EVENT = "elanMarketingContentUpdated";

const emptyForm = {
  title: "",
  type: "Website Content",
  platform: "Website",
  author: "",
  publishDate: "",
  status: "Draft",
  description: "",
};

const allowedStatuses = [
  "Draft",
  "Under Review",
  "Approved",
  "Published",
  "Archived",
];

const legacySamples = [
  { id: 1, title: "Welcome to ÉLAN HOMES" },
  { id: 2, title: "Discover Coastal Living" },
];

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `content-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normaliseContent(item) {
  return {
    ...item,
    id: item.id,
    title: String(item.title || ""),
    type: String(item.type || "Other"),
    platform: String(item.platform || "Website"),
    author: String(item.author || ""),
    publishDate: String(item.publishDate || ""),
    status: allowedStatuses.includes(item.status) ? item.status : "Draft",
    description: String(item.description || ""),
  };
}

function readContentStore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return { items: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { items: [], error: true };
    }

    const items = parsed
      .filter(
        (item) =>
          item &&
          typeof item === "object" &&
          item.id !== undefined &&
          item.id !== null,
      )
      .filter(
        (item) =>
          !legacySamples.some(
            (sample) =>
              String(item.id) === String(sample.id) &&
              item.title === sample.title,
          ),
      )
      .map(normaliseContent);

    return { items, error: false };
  } catch {
    return { items: [], error: true };
  }
}

function saveContentStore(items) {
  try {
    if (!Array.isArray(items)) return false;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!Array.isArray(saved)) return false;

    window.dispatchEvent(new Event(UPDATE_EVENT));

    return true;
  } catch {
    return false;
  }
}

export default function ContentBrandManagement() {
  const [initialStore] = useState(() => readContentStore());
  const [contentItems, setContentItems] = useState(initialStore.items);
  const [storageError, setStorageError] = useState(initialStore.error);

  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  useEffect(() => {
    function refreshContent() {
      const result = readContentStore();
      setContentItems(result.items);
      setStorageError(result.error);
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY) {
        refreshContent();
      }
    }

    window.addEventListener(UPDATE_EVENT, refreshContent);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshContent);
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

  const showFeedback = (message, type = "success") => {
    setFeedback(message);
    setFeedbackType(type);
  };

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

  const persistContent = (nextItems, successMessage) => {
    if (!saveContentStore(nextItems)) {
      setStorageError(true);
      showFeedback(
        "Unable to save content records. Check browser storage and try again.",
        "error",
      );
      return false;
    }

    setContentItems(nextItems);
    setStorageError(false);
    showFeedback(successMessage);

    return true;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    if (storageError) {
      showFeedback(
        "Content storage is unavailable. Resolve the storage issue before making changes.",
        "error",
      );
      return;
    }

    const title = formData.title.trim();
    const description = formData.description.trim();

    if (!title || !description) {
      showFeedback("Enter a content title and description.", "error");
      return;
    }

    if (!allowedStatuses.includes(formData.status)) {
      showFeedback("Select a valid content status.", "error");
      return;
    }

    const itemData = {
      ...formData,
      title,
      description,
      author: formData.author.trim(),
    };

    let nextItems;

    if (editingId !== null) {
      if (!contentItems.some((item) => String(item.id) === String(editingId))) {
        showFeedback("The content record could not be found.", "error");
        return;
      }

      nextItems = contentItems.map((item) =>
        String(item.id) === String(editingId)
          ? { ...itemData, id: item.id }
          : item,
      );
    } else {
      nextItems = [{ ...itemData, id: createId() }, ...contentItems];
    }

    const saved = persistContent(
      nextItems,
      editingId !== null
        ? "Content changes saved successfully."
        : "Content record created successfully.",
    );

    if (saved) resetForm();
  };

  const handleEdit = (item) => {
    if (storageError) {
      showFeedback("Content storage is unavailable.", "error");
      return;
    }

    setFeedback("");
    setEditingId(item.id);
    setFormData({ ...item });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    if (storageError) {
      showFeedback("Content storage is unavailable.", "error");
      return;
    }

    if (!allowedStatuses.includes(status)) {
      showFeedback("Select a valid content status.", "error");
      return;
    }

    if (!contentItems.some((item) => String(item.id) === String(id))) {
      showFeedback("The content record could not be found.", "error");
      return;
    }

    const nextItems = contentItems.map((item) =>
      String(item.id) === String(id) ? { ...item, status } : item,
    );

    persistContent(nextItems, "Content status updated successfully.");
  };

  const normalizedSearch = search.trim().toLowerCase();

  const filteredContent = contentItems.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(normalizedSearch) ||
      item.type.toLowerCase().includes(normalizedSearch) ||
      item.platform.toLowerCase().includes(normalizedSearch) ||
      item.description.toLowerCase().includes(normalizedSearch);

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const publishedCount = contentItems.filter(
    (item) => item.status === "Published",
  ).length;

  const draftCount = contentItems.filter(
    (item) => item.status === "Draft",
  ).length;

  const reviewCount = contentItems.filter(
    (item) => item.status === "Under Review",
  ).length;

  return (
    <div className="cbm-workspace">
      <div className="cbm-heading">
        <div>
          <span className="cbm-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Content & Brand Management</h1>
          <p>
            Manage brand identity, marketing content and publishing standards
            across ÉLAN HOMES.
          </p>
        </div>

        <button
          type="button"
          className="cbm-primary-button"
          disabled={storageError}
          onClick={() => {
            setFeedback("");
            setEditingId(null);
            setFormData(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "CLOSE FORM" : "+ ADD CONTENT"}
        </button>
      </div>

      <div className="cbm-brand-panel">
        <div className="cbm-brand-mark">
          <span>ÉLAN</span>
          <small>H O M E S</small>
        </div>

        <div className="cbm-brand-description">
          <span>BRAND IDENTITY</span>
          <h2>Premium Property. Exceptional Living.</h2>
          <p>
            ÉLAN HOMES presents property sales and distinctive short-stay
            experiences through a refined, trustworthy and consistent brand.
          </p>
        </div>
      </div>

      {storageError && (
        <div className="cbm-feedback cbm-error" role="alert">
          Content records could not be read or saved. Existing stored data has
          been preserved. Check browser storage before continuing.
        </div>
      )}

      {feedback && (
        <div
          className={`cbm-feedback cbm-${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
        >
          {feedback}
        </div>
      )}

      <div className="cbm-stats">
        <article className="cbm-stat-card">
          <span>Total Content Items</span>
          <strong>{contentItems.length}</strong>
        </article>

        <article className="cbm-stat-card">
          <span>Published</span>
          <strong>{publishedCount}</strong>
        </article>

        <article className="cbm-stat-card">
          <span>Drafts</span>
          <strong>{draftCount}</strong>
        </article>

        <article className="cbm-stat-card">
          <span>Under Review</span>
          <strong>{reviewCount}</strong>
        </article>
      </div>

      <section className="cbm-guidelines">
        <div className="cbm-section-heading">
          <span>BRAND STANDARDS</span>
          <h2>Content Guidelines</h2>
        </div>

        <div className="cbm-guideline-grid">
          <article>
            <span className="cbm-guideline-number">01</span>
            <h3>Visual Identity</h3>
            <p>
              Maintain consistent use of the ÉLAN HOMES logo, colours,
              typography and approved imagery.
            </p>
          </article>

          <article>
            <span className="cbm-guideline-number">02</span>
            <h3>Brand Voice</h3>
            <p>
              Use clear, professional, welcoming and trustworthy language in all
              customer-facing content.
            </p>
          </article>

          <article>
            <span className="cbm-guideline-number">03</span>
            <h3>Content Accuracy</h3>
            <p>
              Verify property details, prices, availability and promotional
              claims with the responsible departments before publishing.
            </p>
          </article>
        </div>
      </section>

      {showForm && (
        <form className="cbm-form" onSubmit={handleSubmit}>
          <div className="cbm-section-heading">
            <span>CONTENT REGISTER</span>
            <h2>{editingId !== null ? "Edit Content" : "Add New Content"}</h2>
          </div>

          <div className="cbm-form-grid">
            <label>
              Content Title *
              <input
                name="title"
                value={formData.title}
                onChange={updateField}
                placeholder="Enter content title"
                maxLength={180}
                required
              />
            </label>

            <label>
              Content Type
              <select name="type" value={formData.type} onChange={updateField}>
                <option>Website Content</option>
                <option>Promotional Content</option>
                <option>Brand Material</option>
                <option>Blog Article</option>
                <option>Property Description</option>
                <option>Stay Description</option>
                <option>Newsletter</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Publishing Platform
              <select
                name="platform"
                value={formData.platform}
                onChange={updateField}
              >
                <option>Website</option>
                <option>Social Media</option>
                <option>Email</option>
                <option>Print</option>
                <option>Multiple Platforms</option>
              </select>
            </label>

            <label>
              Responsible Person
              <input
                name="author"
                value={formData.author}
                onChange={updateField}
                placeholder="Enter responsible person"
                maxLength={120}
              />
            </label>

            <label>
              Planned Publishing Date
              <input
                type="date"
                name="publishDate"
                value={formData.publishDate}
                onChange={updateField}
              />
            </label>

            <label>
              Content Status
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

            <label className="cbm-full-width">
              Content Description *
              <textarea
                name="description"
                value={formData.description}
                onChange={updateField}
                rows={4}
                maxLength={3000}
                placeholder="Describe the content and its intended purpose..."
                required
              />
            </label>
          </div>

          <div className="cbm-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button
              type="submit"
              className="cbm-primary-button"
              disabled={storageError}
            >
              {editingId !== null ? "SAVE CHANGES" : "SAVE CONTENT"}
            </button>
          </div>
        </form>
      )}

      <section className="cbm-content-section">
        <div className="cbm-section-heading">
          <span>CONTENT LIBRARY</span>
          <h2>Managed Content</h2>
        </div>

        <div className="cbm-filters">
          <input
            type="search"
            placeholder="Search content..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search content"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter content by status"
          >
            <option>All</option>
            {allowedStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="cbm-content-list">
          {filteredContent.length === 0 ? (
            <div className="cbm-empty">
              {contentItems.length === 0
                ? "No content records have been added yet."
                : "No content items match your search."}
            </div>
          ) : (
            filteredContent.map((item) => (
              <article className="cbm-content-card" key={item.id}>
                <div className="cbm-content-top">
                  <div>
                    <span className="cbm-content-type">{item.type}</span>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>

                  <span
                    className={`cbm-status cbm-status-${item.status
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="cbm-content-details">
                  <span>
                    Platform: <strong>{item.platform}</strong>
                  </span>
                  <span>
                    Responsible: <strong>{item.author || "Unassigned"}</strong>
                  </span>
                  <span>
                    Publishing date:{" "}
                    <strong>{item.publishDate || "Not scheduled"}</strong>
                  </span>
                </div>

                <div className="cbm-content-actions">
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    disabled={storageError}
                  >
                    EDIT CONTENT
                  </button>

                  <label>
                    Update Status
                    <select
                      value={item.status}
                      onChange={(event) =>
                        updateStatus(item.id, event.target.value)
                      }
                      disabled={storageError}
                    >
                      {allowedStatuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
