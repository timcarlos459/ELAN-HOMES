import { useState } from "react";
import "./SocialMediaManagement.css";

const initialPosts = [
  {
    id: 1,
    title: "Discover Exceptional Homes",
    platform: "Instagram",
    contentType: "Property Promotion",
    scheduledDate: "2026-12-10",
    status: "Scheduled",
    responsible: "Marketing Team",
    caption:
      "Discover exceptional properties with ÉLAN HOMES. Find a place that feels like home.",
  },
  {
    id: 2,
    title: "Experience Coastal Living",
    platform: "Facebook",
    contentType: "Stay Promotion",
    scheduledDate: "2026-12-15",
    status: "Draft",
    responsible: "Marketing Team",
    caption:
      "Explore beautiful coastal destinations and memorable short-stay experiences.",
  },
];

const emptyForm = {
  title: "",
  platform: "Instagram",
  contentType: "Property Promotion",
  scheduledDate: "",
  status: "Draft",
  responsible: "",
  caption: "",
};

export default function SocialMediaManagement() {
  const [posts, setPosts] = useState(initialPosts);
  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("All");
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

    if (!formData.title.trim() || !formData.caption.trim()) {
      alert("Please enter a post title and caption.");
      return;
    }

    if (editingId) {
      setPosts((previous) =>
        previous.map((post) =>
          post.id === editingId ? { ...formData, id: editingId } : post,
        ),
      );
    } else {
      setPosts((previous) => [
        {
          ...formData,
          id: crypto.randomUUID(),
        },
        ...previous,
      ]);
    }

    resetForm();
  };

  const handleEdit = (post) => {
    setEditingId(post.id);
    setFormData({ ...post });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    setPosts((previous) =>
      previous.map((post) => (post.id === id ? { ...post, status } : post)),
    );
  };

  const filteredPosts = posts.filter((post) => {
    const matchesSearch =
      post.title.toLowerCase().includes(search.toLowerCase()) ||
      post.caption.toLowerCase().includes(search.toLowerCase());

    const matchesPlatform =
      platformFilter === "All" || post.platform === platformFilter;

    const matchesStatus =
      statusFilter === "All" || post.status === statusFilter;

    return matchesSearch && matchesPlatform && matchesStatus;
  });

  const publishedCount = posts.filter(
    (post) => post.status === "Published",
  ).length;

  const scheduledCount = posts.filter(
    (post) => post.status === "Scheduled",
  ).length;

  const draftCount = posts.filter((post) => post.status === "Draft").length;

  const platforms = [
    { name: "Instagram", description: "Visual property and stay promotions" },
    { name: "Facebook", description: "Community engagement and campaigns" },
    { name: "TikTok", description: "Short-form video and destination content" },
    {
      name: "LinkedIn",
      description: "Corporate updates and brand credibility",
    },
    { name: "YouTube", description: "Property showcases and video features" },
  ];

  return (
    <div className="smm-workspace">
      <div className="smm-heading">
        <div>
          <span className="smm-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Social Media Management</h1>
          <p>
            Plan social media content, manage publishing schedules and maintain
            the ÉLAN HOMES online brand presence.
          </p>
        </div>

        <button
          type="button"
          className="smm-primary-button"
          onClick={() => {
            setEditingId(null);
            setFormData(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "CLOSE FORM" : "+ CREATE POST"}
        </button>
      </div>

      <div className="smm-notice">
        <strong>Social Media Workspace</strong>
        <p>
          This workspace organises content and publishing plans. Actual
          publishing to social media accounts will be connected through
          authorised platform integrations later.
        </p>
      </div>

      <div className="smm-stats">
        <article className="smm-stat-card">
          <span>Total Posts</span>
          <strong>{posts.length}</strong>
        </article>

        <article className="smm-stat-card">
          <span>Published</span>
          <strong>{publishedCount}</strong>
        </article>

        <article className="smm-stat-card">
          <span>Scheduled</span>
          <strong>{scheduledCount}</strong>
        </article>

        <article className="smm-stat-card">
          <span>Drafts</span>
          <strong>{draftCount}</strong>
        </article>
      </div>

      <section className="smm-platform-section">
        <div className="smm-section-heading">
          <span>PLATFORM DIRECTORY</span>
          <h2>Social Media Channels</h2>
        </div>

        <div className="smm-platform-grid">
          {platforms.map((platform) => (
            <article className="smm-platform-card" key={platform.name}>
              <span className="smm-platform-icon">
                {platform.name === "Instagram"
                  ? "◎"
                  : platform.name === "Facebook"
                    ? "f"
                    : platform.name === "TikTok"
                      ? "♪"
                      : platform.name === "LinkedIn"
                        ? "in"
                        : "▶"}
              </span>

              <div>
                <h3>{platform.name}</h3>
                <p>{platform.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {showForm && (
        <form className="smm-form" onSubmit={handleSubmit}>
          <div className="smm-section-heading">
            <span>CONTENT PLANNING</span>
            <h2>
              {editingId
                ? "Edit Social Media Post"
                : "Create Social Media Post"}
            </h2>
          </div>

          <div className="smm-form-grid">
            <label>
              Post Title *
              <input
                name="title"
                value={formData.title}
                onChange={updateField}
                placeholder="Enter post title"
                required
              />
            </label>

            <label>
              Social Media Platform
              <select
                name="platform"
                value={formData.platform}
                onChange={updateField}
              >
                <option>Instagram</option>
                <option>Facebook</option>
                <option>TikTok</option>
                <option>LinkedIn</option>
                <option>YouTube</option>
              </select>
            </label>

            <label>
              Content Type
              <select
                name="contentType"
                value={formData.contentType}
                onChange={updateField}
              >
                <option>Property Promotion</option>
                <option>Stay Promotion</option>
                <option>Destination Feature</option>
                <option>Brand Awareness</option>
                <option>Educational Content</option>
                <option>Company Update</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Planned Publishing Date
              <input
                type="date"
                name="scheduledDate"
                value={formData.scheduledDate}
                onChange={updateField}
              />
            </label>

            <label>
              Responsible Person
              <input
                name="responsible"
                value={formData.responsible}
                onChange={updateField}
                placeholder="Enter responsible person"
              />
            </label>

            <label>
              Post Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
              >
                <option>Draft</option>
                <option>Under Review</option>
                <option>Approved</option>
                <option>Scheduled</option>
                <option>Published</option>
                <option>Cancelled</option>
              </select>
            </label>

            <label className="smm-full-width">
              Post Caption *
              <textarea
                name="caption"
                value={formData.caption}
                onChange={updateField}
                rows={5}
                placeholder="Write the proposed social media caption..."
                required
              />
            </label>
          </div>

          <div className="smm-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button type="submit" className="smm-primary-button">
              {editingId ? "SAVE CHANGES" : "SAVE POST"}
            </button>
          </div>
        </form>
      )}

      <section className="smm-post-section">
        <div className="smm-section-heading">
          <span>CONTENT REGISTER</span>
          <h2>Social Media Posts</h2>
        </div>

        <div className="smm-filters">
          <input
            type="search"
            placeholder="Search posts..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={platformFilter}
            onChange={(event) => setPlatformFilter(event.target.value)}
          >
            <option>All</option>
            <option>Instagram</option>
            <option>Facebook</option>
            <option>TikTok</option>
            <option>LinkedIn</option>
            <option>YouTube</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>Draft</option>
            <option>Under Review</option>
            <option>Approved</option>
            <option>Scheduled</option>
            <option>Published</option>
            <option>Cancelled</option>
          </select>
        </div>

        <div className="smm-post-list">
          {filteredPosts.length === 0 ? (
            <div className="smm-empty">
              No social media posts match your search.
            </div>
          ) : (
            filteredPosts.map((post) => (
              <article className="smm-post-card" key={post.id}>
                <div className="smm-post-top">
                  <div>
                    <span className="smm-post-platform">
                      {post.platform} · {post.contentType}
                    </span>

                    <h3>{post.title}</h3>
                    <p>{post.caption}</p>
                  </div>

                  <span
                    className={`smm-status smm-status-${post.status
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {post.status}
                  </span>
                </div>

                <div className="smm-post-details">
                  <span>
                    Publishing date:{" "}
                    <strong>{post.scheduledDate || "Not scheduled"}</strong>
                  </span>

                  <span>
                    Responsible:{" "}
                    <strong>{post.responsible || "Unassigned"}</strong>
                  </span>
                </div>

                <div className="smm-post-actions">
                  <button type="button" onClick={() => handleEdit(post)}>
                    EDIT POST
                  </button>

                  <label>
                    Update Status
                    <select
                      value={post.status}
                      onChange={(event) =>
                        updateStatus(post.id, event.target.value)
                      }
                    >
                      <option>Draft</option>
                      <option>Under Review</option>
                      <option>Approved</option>
                      <option>Scheduled</option>
                      <option>Published</option>
                      <option>Cancelled</option>
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="smm-demo-note">
        Sample posts are temporary demonstration records. Changes currently
        remain in component state and are not permanently saved or published.
      </p>
    </div>
  );
}
