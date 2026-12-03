import { useState } from "react";
import "./ContentBrandManagement.css";

const initialContent = [
  {
    id: 1,
    title: "Welcome to ÉLAN HOMES",
    type: "Website Content",
    platform: "Website",
    author: "Marketing Team",
    publishDate: "2026-12-10",
    status: "Published",
    description: "Introduction to the ÉLAN HOMES brand and services.",
  },
  {
    id: 2,
    title: "Discover Coastal Living",
    type: "Promotional Content",
    platform: "Social Media",
    author: "Marketing Team",
    publishDate: "2026-12-15",
    status: "Draft",
    description: "Showcase coastal properties and short-stay experiences.",
  },
];

const emptyForm = {
  title: "",
  type: "Website Content",
  platform: "Website",
  author: "",
  publishDate: "",
  status: "Draft",
  description: "",
};

export default function ContentBrandManagement() {
  const [contentItems, setContentItems] = useState(initialContent);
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

    if (!formData.title.trim() || !formData.description.trim()) {
      alert("Please provide a content title and description.");
      return;
    }

    if (editingId) {
      setContentItems((previous) =>
        previous.map((item) =>
          item.id === editingId ? { ...formData, id: editingId } : item,
        ),
      );
    } else {
      setContentItems((previous) => [
        {
          ...formData,
          id: crypto.randomUUID(),
        },
        ...previous,
      ]);
    }

    resetForm();
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setFormData({ ...item });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    setContentItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  };

  const filteredContent = contentItems.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.type.toLowerCase().includes(search.toLowerCase()) ||
      item.platform.toLowerCase().includes(search.toLowerCase());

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
          onClick={() => {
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
            <h2>{editingId ? "Edit Content" : "Add New Content"}</h2>
          </div>

          <div className="cbm-form-grid">
            <label>
              Content Title *
              <input
                name="title"
                value={formData.title}
                onChange={updateField}
                placeholder="Enter content title"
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
                <option>Draft</option>
                <option>Under Review</option>
                <option>Approved</option>
                <option>Published</option>
                <option>Archived</option>
              </select>
            </label>

            <label className="cbm-full-width">
              Content Description *
              <textarea
                name="description"
                value={formData.description}
                onChange={updateField}
                rows={4}
                placeholder="Describe the content and its intended purpose..."
                required
              />
            </label>
          </div>

          <div className="cbm-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button type="submit" className="cbm-primary-button">
              {editingId ? "SAVE CHANGES" : "SAVE CONTENT"}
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
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>Draft</option>
            <option>Under Review</option>
            <option>Approved</option>
            <option>Published</option>
            <option>Archived</option>
          </select>
        </div>

        <div className="cbm-content-list">
          {filteredContent.length === 0 ? (
            <div className="cbm-empty">No content items match your search.</div>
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
                  <button type="button" onClick={() => handleEdit(item)}>
                    EDIT CONTENT
                  </button>

                  <label>
                    Update Status
                    <select
                      value={item.status}
                      onChange={(event) =>
                        updateStatus(item.id, event.target.value)
                      }
                    >
                      <option>Draft</option>
                      <option>Under Review</option>
                      <option>Approved</option>
                      <option>Published</option>
                      <option>Archived</option>
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="cbm-demo-note">
        Sample content records are temporary demonstration data. Content changes
        currently remain in component state and are not permanently saved.
      </p>
    </div>
  );
}
