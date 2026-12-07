import { useEffect, useState } from "react";
import "./SocialMediaManagement.css";

const STORAGE_KEY = "elanMarketingSocialPosts";
const UPDATE_EVENT = "elanMarketingSocialPostsUpdated";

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

const platformNames = platforms.map((platform) => platform.name);

const contentTypes = [
  "Property Promotion",
  "Stay Promotion",
  "Destination Feature",
  "Brand Awareness",
  "Educational Content",
  "Company Update",
  "Other",
];

const allowedStatuses = [
  "Draft",
  "Under Review",
  "Approved",
  "Scheduled",
  "Published",
  "Cancelled",
];

const statusTransitions = {
  Draft: ["Under Review", "Cancelled"],
  "Under Review": ["Draft", "Approved", "Cancelled"],
  Approved: ["Draft", "Scheduled", "Cancelled"],
  Scheduled: ["Approved", "Published", "Cancelled"],
  Published: [],
  Cancelled: ["Draft"],
};

const legacySamples = [
  { id: 1, title: "Discover Exceptional Homes" },
  { id: 2, title: "Experience Coastal Living" },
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

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `social-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isValidDate(value) {
  if (!value) return true;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function normalisePost(post) {
  return {
    id: post.id,
    title: String(post.title || ""),
    platform: platformNames.includes(post.platform)
      ? post.platform
      : "Instagram",
    contentType: contentTypes.includes(post.contentType)
      ? post.contentType
      : "Other",
    scheduledDate: String(post.scheduledDate || ""),
    status: allowedStatuses.includes(post.status) ? post.status : "Draft",
    responsible: String(post.responsible || ""),
    caption: String(post.caption || ""),
  };
}

function readPostStore() {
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
        (post) =>
          post &&
          typeof post === "object" &&
          post.id !== undefined &&
          post.id !== null &&
          String(post.title || "").trim() &&
          String(post.caption || "").trim(),
      )
      .filter(
        (post) =>
          !legacySamples.some(
            (sample) =>
              String(post.id) === String(sample.id) &&
              post.title === sample.title,
          ),
      )
      .map(normalisePost);

    return { items, error: false };
  } catch {
    return { items: [], error: true };
  }
}

function savePostStore(items) {
  try {
    if (!Array.isArray(items)) return false;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!Array.isArray(saved) || saved.length !== items.length) {
      return false;
    }

    window.dispatchEvent(new Event(UPDATE_EVENT));

    return true;
  } catch {
    return false;
  }
}

function getAvailableTransitions(status) {
  return statusTransitions[status] || [];
}

export default function SocialMediaManagement() {
  const [initialStore] = useState(() => readPostStore());
  const [posts, setPosts] = useState(initialStore.items);
  const [storageError, setStorageError] = useState(initialStore.error);

  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  useEffect(() => {
    function refreshPosts() {
      const result = readPostStore();

      setPosts(result.items);
      setStorageError(result.error);
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY) {
        refreshPosts();
      }
    }

    window.addEventListener(UPDATE_EVENT, refreshPosts);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshPosts);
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

  const showMessage = (message, type = "success") => {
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

  const persistPosts = (nextPosts, message) => {
    if (!savePostStore(nextPosts)) {
      setStorageError(true);

      showMessage(
        "Unable to save social media records. Check browser storage and try again.",
        "error",
      );

      return false;
    }

    setPosts(nextPosts);
    setStorageError(false);
    showMessage(message);

    return true;
  };

  const openCreateForm = () => {
    if (storageError) {
      showMessage("Post storage is unavailable.", "error");
      return;
    }

    if (showForm) {
      resetForm();
      return;
    }

    setFeedback("");
    setEditingId(null);
    setFormData(emptyForm);
    setShowForm(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    if (storageError) {
      showMessage(
        "Post storage is unavailable. Resolve the storage issue before making changes.",
        "error",
      );
      return;
    }

    const title = formData.title.trim();
    const caption = formData.caption.trim();

    if (!title || !caption) {
      showMessage("Enter a post title and caption.", "error");
      return;
    }

    if (title.length > 180 || caption.length > 5000) {
      showMessage(
        "The title or caption exceeds the permitted length.",
        "error",
      );
      return;
    }

    if (!platformNames.includes(formData.platform)) {
      showMessage("Select a valid social media platform.", "error");
      return;
    }

    if (!contentTypes.includes(formData.contentType)) {
      showMessage("Select a valid content type.", "error");
      return;
    }

    if (!allowedStatuses.includes(formData.status)) {
      showMessage("Select a valid post status.", "error");
      return;
    }

    if (!isValidDate(formData.scheduledDate)) {
      showMessage("Enter a valid publishing date.", "error");
      return;
    }

    if (
      ["Scheduled", "Published"].includes(formData.status) &&
      !formData.scheduledDate
    ) {
      showMessage(
        "A publishing date is required for scheduled or published posts.",
        "error",
      );
      return;
    }

    const currentPost =
      editingId !== null
        ? posts.find((post) => String(post.id) === String(editingId))
        : null;

    if (editingId !== null && !currentPost) {
      showMessage("The post record could not be found.", "error");
      return;
    }

    if (currentPost && formData.status !== currentPost.status) {
      const allowedNext = getAvailableTransitions(currentPost.status);

      if (!allowedNext.includes(formData.status)) {
        showMessage(
          `A post with status "${currentPost.status}" cannot move directly to "${formData.status}".`,
          "error",
        );
        return;
      }
    }

    if (!currentPost && formData.status !== "Draft") {
      showMessage(
        "New posts must start as Draft before entering the approval process.",
        "error",
      );
      return;
    }

    const postData = {
      ...formData,
      title,
      caption,
      responsible: formData.responsible.trim(),
    };

    let nextPosts;

    if (currentPost) {
      nextPosts = posts.map((post) =>
        String(post.id) === String(editingId)
          ? { ...postData, id: post.id }
          : post,
      );
    } else {
      nextPosts = [
        {
          ...postData,
          id: createId(),
        },
        ...posts,
      ];
    }

    const saved = persistPosts(
      nextPosts,
      currentPost
        ? "Social media post updated successfully."
        : "Social media post created successfully.",
    );

    if (saved) resetForm();
  };

  const handleEdit = (post) => {
    if (storageError) {
      showMessage("Post storage is unavailable.", "error");
      return;
    }

    setFeedback("");
    setEditingId(post.id);
    setFormData({ ...post });
    setShowForm(true);
  };

  const updateStatus = (id, nextStatus) => {
    if (storageError) {
      showMessage("Post storage is unavailable.", "error");
      return;
    }

    const currentPost = posts.find((post) => String(post.id) === String(id));

    if (!currentPost) {
      showMessage("The post record could not be found.", "error");
      return;
    }

    if (!allowedStatuses.includes(nextStatus)) {
      showMessage("Select a valid post status.", "error");
      return;
    }

    if (!getAvailableTransitions(currentPost.status).includes(nextStatus)) {
      showMessage(
        `A post with status "${currentPost.status}" cannot move to "${nextStatus}".`,
        "error",
      );
      return;
    }

    if (
      ["Scheduled", "Published"].includes(nextStatus) &&
      !currentPost.scheduledDate
    ) {
      showMessage(
        "Add a publishing date before scheduling or recording publication.",
        "error",
      );
      return;
    }

    const nextPosts = posts.map((post) =>
      String(post.id) === String(id) ? { ...post, status: nextStatus } : post,
    );

    const message =
      nextStatus === "Published"
        ? "Publication recorded. Confirm that the post was actually published on its platform."
        : "Post status updated successfully.";

    persistPosts(nextPosts, message);
  };

  const normalizedSearch = search.trim().toLowerCase();

  const filteredPosts = posts.filter((post) => {
    const matchesSearch =
      post.title.toLowerCase().includes(normalizedSearch) ||
      post.caption.toLowerCase().includes(normalizedSearch) ||
      post.contentType.toLowerCase().includes(normalizedSearch) ||
      post.responsible.toLowerCase().includes(normalizedSearch);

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
          onClick={openCreateForm}
          disabled={storageError}
          aria-expanded={showForm}
          aria-controls="smm-post-form"
        >
          {showForm ? "CLOSE FORM" : "+ CREATE POST"}
        </button>
      </div>

      <div className="smm-notice">
        <strong>Social Media Workspace</strong>
        <p>
          This workspace organises content and publishing plans. Actual
          publishing to social media accounts requires authorised platform
          integrations. A post should only be marked Published after it has
          actually been posted and verified on the relevant platform.
        </p>
      </div>

      {storageError && (
        <div className="smm-feedback smm-error" role="alert">
          Social media records could not be read or saved. Existing stored data
          has been preserved. Check browser storage before continuing.
        </div>
      )}

      {feedback && (
        <div
          className={`smm-feedback smm-${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
        >
          {feedback}
        </div>
      )}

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
              <span className="smm-platform-icon" aria-hidden="true">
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
        <form id="smm-post-form" className="smm-form" onSubmit={handleSubmit}>
          <div className="smm-section-heading">
            <span>CONTENT PLANNING</span>
            <h2>
              {editingId !== null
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
                maxLength={180}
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
                {platformNames.map((platform) => (
                  <option key={platform}>{platform}</option>
                ))}
              </select>
            </label>

            <label>
              Content Type
              <select
                name="contentType"
                value={formData.contentType}
                onChange={updateField}
              >
                {contentTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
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
                maxLength={120}
              />
            </label>

            <label>
              Post Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
                disabled={
                  editingId !== null &&
                  getAvailableTransitions(
                    posts.find((post) => String(post.id) === String(editingId))
                      ?.status,
                  ).length === 0
                }
              >
                {editingId === null ? (
                  <option>Draft</option>
                ) : (
                  [
                    posts.find((post) => String(post.id) === String(editingId))
                      ?.status,
                    ...getAvailableTransitions(
                      posts.find(
                        (post) => String(post.id) === String(editingId),
                      )?.status,
                    ),
                  ]
                    .filter(Boolean)
                    .map((status) => <option key={status}>{status}</option>)
                )}
              </select>
            </label>

            <label className="smm-full-width">
              Post Caption *
              <textarea
                name="caption"
                value={formData.caption}
                onChange={updateField}
                rows={5}
                maxLength={5000}
                placeholder="Write the proposed social media caption..."
                required
              />
            </label>
          </div>

          <div className="smm-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button
              type="submit"
              className="smm-primary-button"
              disabled={storageError}
            >
              {editingId !== null ? "SAVE CHANGES" : "SAVE POST"}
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
            aria-label="Search social media posts"
          />

          <select
            value={platformFilter}
            onChange={(event) => setPlatformFilter(event.target.value)}
            aria-label="Filter posts by platform"
          >
            <option>All</option>
            {platformNames.map((platform) => (
              <option key={platform}>{platform}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter posts by status"
          >
            <option>All</option>
            {allowedStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="smm-post-list">
          {filteredPosts.length === 0 ? (
            <div className="smm-empty">
              {posts.length === 0
                ? "No social media posts have been added yet."
                : "No social media posts match your search."}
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
                  <button
                    type="button"
                    onClick={() => handleEdit(post)}
                    disabled={storageError}
                  >
                    EDIT POST
                  </button>

                  <label>
                    Update Status
                    <select
                      value={post.status}
                      onChange={(event) =>
                        updateStatus(post.id, event.target.value)
                      }
                      disabled={
                        storageError ||
                        getAvailableTransitions(post.status).length === 0
                      }
                      aria-label={`Update status for ${post.title}`}
                    >
                      <option value={post.status}>{post.status}</option>

                      {getAvailableTransitions(post.status).map((status) => (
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
