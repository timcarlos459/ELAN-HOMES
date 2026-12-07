import { useEffect, useMemo, useState } from "react";
import "./PerformanceDevelopment.css";

const STORAGE_KEY = "elanHRPerformance";
const UPDATE_EVENT = "elanHRPerformanceUpdated";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const ratings = [
  { value: "1", label: "1 - Unsatisfactory" },
  { value: "2", label: "2 - Needs Improvement" },
  { value: "3", label: "3 - Meets Expectations" },
  { value: "4", label: "4 - Good" },
  { value: "5", label: "5 - Excellent" },
];

const reviewStatuses = ["Scheduled", "In Progress", "Completed"];

const performanceLabels = [
  "",
  "Unsatisfactory",
  "Needs Improvement",
  "Meets Expectations",
  "Good",
  "Excellent",
];

const emptyForm = {
  employeeName: "",
  employeeId: "",
  department: "",
  role: "",
  reviewPeriod: "",
  reviewDate: "",
  reviewer: "",
  rating: "3",
  performance: "Meets Expectations",
  goals: "",
  strengths: "",
  improvements: "",
  developmentPlan: "",
  status: "Scheduled",
};

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `HRP-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normaliseStatus(status) {
  const value = String(status || "")
    .trim()
    .toLowerCase();

  if (value === "completed") return "Completed";

  if (value === "in progress" || value === "in-progress") {
    return "In Progress";
  }

  return "Scheduled";
}

function normaliseReview(review, index) {
  if (!review || typeof review !== "object" || Array.isArray(review)) {
    return null;
  }

  const rating = Number(review.rating);

  const validRating =
    Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : 3;

  const history = Array.isArray(review.history)
    ? review.history
        .filter(
          (item) => item && typeof item === "object" && !Array.isArray(item),
        )
        .map((item) => ({
          action: String(item.action || "Review updated"),
          date: item.date || null,
        }))
    : [];

  return {
    ...review,
    id: review.id ?? `legacy-review-${index}`,
    employeeName: String(review.employeeName || ""),
    employeeId: String(review.employeeId || ""),
    department: String(review.department || ""),
    role: String(review.role || ""),
    reviewPeriod: String(review.reviewPeriod || ""),
    reviewDate: String(review.reviewDate || ""),
    reviewer: String(review.reviewer || ""),
    rating: validRating,
    performance: performanceLabels[validRating],
    goals: String(review.goals || ""),
    strengths: String(review.strengths || ""),
    improvements: String(review.improvements || ""),
    developmentPlan: String(review.developmentPlan || ""),
    status: normaliseStatus(review.status),
    history,
    createdAt: review.createdAt || null,
  };
}

// Identify only the original demonstration performance review.
function isDemoReview(review) {
  return (
    String(review.id) === "1" &&
    review.employeeName.trim() === "Sample Employee" &&
    review.employeeId.trim() === "ELAN-001" &&
    review.department.trim() === "Human Resources" &&
    review.role.trim() === "HR Officer" &&
    review.reviewPeriod.trim() === "2026 Q4" &&
    review.reviewDate === "2026-12-04" &&
    review.reviewer.trim() === "HR Manager" &&
    Number(review.rating) === 4 &&
    review.performance === "Good" &&
    review.status === "Scheduled"
  );
}

function readReviews() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return { reviews: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { reviews: [], error: true };
    }

    const normalisedReviews = parsed
      .map((review, index) => normaliseReview(review, index))
      .filter(Boolean);

    // Remove only the original demonstration record.
    const cleanedReviews = normalisedReviews.filter(
      (review) => !isDemoReview(review),
    );

    let cleanupError = false;

    // Persist the cleaned list so the sample does not return.
    if (cleanedReviews.length !== normalisedReviews.length) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanedReviews));
      } catch {
        cleanupError = true;
      }
    }

    return {
      reviews: cleanedReviews,
      error: cleanupError,
    };
  } catch {
    return { reviews: [], error: true };
  }
}

function formatDate(date) {
  if (!date) return "Not set";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "Not set";

  return parsed.toLocaleDateString();
}

function PerformanceDevelopment() {
  const [initialData] = useState(() => readReviews());

  const [reviews, setReviews] = useState(initialData.reviews);
  const [storageError, setStorageError] = useState(initialData.error);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({ ...emptyForm });

  useEffect(() => {
    const refreshReviews = () => {
      const result = readReviews();

      setReviews(result.reviews);
      setStorageError(result.error);
    };

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        refreshReviews();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(UPDATE_EVENT, refreshReviews);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(UPDATE_EVENT, refreshReviews);
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedReview) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedReview(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedReview]);

  function persistReviews(nextReviews) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextReviews));

      setReviews(nextReviews);
      setStorageError(false);

      window.dispatchEvent(new Event(UPDATE_EVENT));

      return true;
    } catch {
      setStorageError(true);
      setMessage(
        "Unable to save performance reviews. Check browser storage and try again.",
      );

      return false;
    }
  }

  const completedCount = reviews.filter(
    (review) => review.status === "Completed",
  ).length;

  const scheduledCount = reviews.filter(
    (review) => review.status === "Scheduled",
  ).length;

  const inProgressCount = reviews.filter(
    (review) => review.status === "In Progress",
  ).length;

  const averageRating = useMemo(() => {
    const completed = reviews.filter(
      (review) =>
        review.status === "Completed" &&
        Number.isInteger(Number(review.rating)) &&
        Number(review.rating) >= 1 &&
        Number(review.rating) <= 5,
    );

    if (!completed.length) return "—";

    const average =
      completed.reduce((total, review) => total + Number(review.rating), 0) /
      completed.length;

    return average.toFixed(1);
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const term = search.trim().toLowerCase();

    return reviews.filter((review) => {
      const matchesSearch =
        review.employeeName.toLowerCase().includes(term) ||
        review.employeeId.toLowerCase().includes(term) ||
        review.role.toLowerCase().includes(term);

      const matchesDepartment =
        departmentFilter === "All" || review.department === departmentFilter;

      const matchesStatus =
        statusFilter === "All" || review.status === statusFilter;

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [reviews, search, departmentFilter, statusFilter]);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openCreateForm() {
    setMessage("");
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function submitReview(event) {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      setMessage(
        "Performance review storage needs attention before new records can be saved.",
      );
      return;
    }

    const employeeName = form.employeeName.trim();
    const employeeId = form.employeeId.trim();
    const role = form.role.trim();
    const reviewPeriod = form.reviewPeriod.trim();
    const reviewer = form.reviewer.trim();

    if (
      !employeeName ||
      !employeeId ||
      !form.department ||
      !role ||
      !reviewPeriod ||
      !reviewer
    ) {
      setMessage("Complete all required employee and review details.");
      return;
    }

    if (!departments.includes(form.department)) {
      setMessage("Select a valid department.");
      return;
    }

    const rating = Number(form.rating);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setMessage("Select a valid performance rating.");
      return;
    }

    if (!reviewStatuses.includes(form.status)) {
      setMessage("Select a valid review status.");
      return;
    }

    const duplicate = reviews.some(
      (review) =>
        review.employeeId.trim().toLowerCase() === employeeId.toLowerCase() &&
        review.reviewPeriod.trim().toLowerCase() === reviewPeriod.toLowerCase(),
    );

    if (duplicate) {
      setMessage(
        "A performance review already exists for this employee and review period.",
      );
      return;
    }

    const now = new Date().toISOString();

    const newReview = {
      ...form,
      id: createId(),
      employeeName,
      employeeId,
      role,
      reviewPeriod,
      reviewer,
      rating,
      performance: performanceLabels[rating],
      history: [
        {
          action: "Performance review created",
          date: now,
        },
      ],
      createdAt: now,
    };

    const saved = persistReviews([newReview, ...reviews]);

    if (!saved) return;

    setForm({ ...emptyForm });
    setShowForm(false);
    setMessage("Performance review created successfully.");
  }

  function updateSelectedReview(field, value) {
    setSelectedReview((previous) => {
      if (!previous) return previous;

      const updated = {
        ...previous,
        [field]: value,
      };

      if (field === "rating") {
        const rating = Number(value);

        updated.performance = performanceLabels[rating] || previous.performance;
      }

      return updated;
    });
  }

  function saveReviewChanges() {
    if (!selectedReview) return;

    setMessage("");

    if (storageError) {
      setMessage(
        "Performance review storage needs attention before changes can be saved.",
      );
      return;
    }

    const currentReview = reviews.find(
      (review) => review.id === selectedReview.id,
    );

    if (!currentReview) {
      setMessage(
        "This performance review could not be found. Refresh the records.",
      );
      setSelectedReview(null);
      return;
    }

    const rating = Number(selectedReview.rating);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setMessage("Select a valid performance rating.");
      return;
    }

    if (!reviewStatuses.includes(selectedReview.status)) {
      setMessage("Select a valid review status.");
      return;
    }

    const now = new Date().toISOString();

    const updatedReview = {
      ...currentReview,
      ...selectedReview,
      rating,
      performance: performanceLabels[rating],
      history: [
        ...(Array.isArray(currentReview.history) ? currentReview.history : []),
        {
          action: "Performance review details updated",
          date: now,
        },
      ],
      updatedAt: now,
    };

    const nextReviews = reviews.map((review) =>
      review.id === updatedReview.id ? updatedReview : review,
    );

    const saved = persistReviews(nextReviews);

    if (!saved) return;

    setSelectedReview(updatedReview);
    setMessage("Performance review updated successfully.");
  }

  function openReview(review) {
    setMessage("");

    setSelectedReview({
      ...review,
      history: Array.isArray(review.history) ? [...review.history] : [],
    });
  }

  return (
    <div className="hr-performance">
      <div className="hrp-header">
        <div>
          <span className="hrp-eyebrow">PEOPLE DEVELOPMENT</span>
          <h2>Performance &amp; Development</h2>
          <p>
            Manage employee performance reviews, goals, feedback and
            professional development plans.
          </p>
        </div>

        <button
          type="button"
          className="hrp-primary"
          onClick={openCreateForm}
          disabled={storageError}
        >
          + Create Performance Review
        </button>
      </div>

      {storageError && (
        <div className="hrp-message" role="alert">
          <span>
            Performance review storage could not be read or cleaned correctly.
            Existing records have not been replaced. Saving is disabled until
            storage is repaired.
          </span>
        </div>
      )}

      {message && (
        <div className="hrp-message" role="status">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="hrp-stats">
        <div className="hrp-stat">
          <span>Total Reviews</span>
          <strong>{reviews.length}</strong>
        </div>

        <div className="hrp-stat">
          <span>Scheduled</span>
          <strong>{scheduledCount}</strong>
        </div>

        <div className="hrp-stat">
          <span>In Progress</span>
          <strong>{inProgressCount}</strong>
        </div>

        <div className="hrp-stat">
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </div>

        <div className="hrp-stat">
          <span>Average Rating</span>
          <strong>{averageRating}</strong>
          <small>Out of 5</small>
        </div>
      </div>

      <div className="hrp-panel">
        <div className="hrp-panel-heading">
          <div>
            <h3>Performance Review Records</h3>
            <p>Employee reviews and development records.</p>
          </div>
        </div>

        <div className="hrp-filters">
          <input
            type="search"
            placeholder="Search employee, ID or role..."
            aria-label="Search performance reviews"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="All">All departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by review status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All review statuses</option>
            {reviewStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="hrp-table-wrap">
          <table className="hrp-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Review Period</th>
                <th>Review Date</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredReviews.map((review) => (
                <tr key={review.id}>
                  <td>
                    <strong>{review.employeeName || "Unnamed employee"}</strong>
                    <small>{review.employeeId || "No employee ID"}</small>
                  </td>

                  <td>{review.department || "Not specified"}</td>
                  <td>{review.reviewPeriod || "Not specified"}</td>
                  <td>{formatDate(review.reviewDate)}</td>

                  <td>
                    {review.status === "Completed"
                      ? `${review.rating}/5`
                      : "Pending"}
                  </td>

                  <td>
                    <span
                      className={`hrp-status ${review.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {review.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="hrp-view"
                      onClick={() => openReview(review)}
                    >
                      View Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredReviews.length === 0 && (
            <div className="hrp-empty">
              {reviews.length === 0
                ? "No performance reviews have been recorded yet."
                : "No performance reviews match your search or filters."}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div
          className="hrp-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div
            className="hrp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrp-create-title"
          >
            <div className="hrp-modal-heading">
              <div>
                <span className="hrp-eyebrow">NEW REVIEW</span>
                <h3 id="hrp-create-title">Create Performance Review</h3>
              </div>

              <button
                type="button"
                className="hrp-close"
                onClick={() => setShowForm(false)}
                aria-label="Close create performance review"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitReview}>
              <div className="hrp-form-grid">
                <label>
                  Employee Name *
                  <input
                    value={form.employeeName}
                    onChange={(event) =>
                      updateForm("employeeName", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    value={form.employeeId}
                    onChange={(event) =>
                      updateForm("employeeId", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Department *
                  <select
                    value={form.department}
                    onChange={(event) =>
                      updateForm("department", event.target.value)
                    }
                    required
                  >
                    <option value="">Select department</option>
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Job Title / Role *
                  <input
                    value={form.role}
                    onChange={(event) => updateForm("role", event.target.value)}
                    required
                  />
                </label>

                <label>
                  Review Period *
                  <input
                    value={form.reviewPeriod}
                    onChange={(event) =>
                      updateForm("reviewPeriod", event.target.value)
                    }
                    placeholder="e.g. 2026 Q4"
                    required
                  />
                </label>

                <label>
                  Review Date
                  <input
                    type="date"
                    value={form.reviewDate}
                    onChange={(event) =>
                      updateForm("reviewDate", event.target.value)
                    }
                  />
                </label>

                <label>
                  Reviewer *
                  <input
                    value={form.reviewer}
                    onChange={(event) =>
                      updateForm("reviewer", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Review Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm("status", event.target.value)
                    }
                  >
                    {reviewStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Performance Rating
                  <select
                    value={form.rating}
                    onChange={(event) => {
                      const rating = event.target.value;

                      setForm((previous) => ({
                        ...previous,
                        rating,
                        performance: performanceLabels[Number(rating)],
                      }));
                    }}
                  >
                    {ratings.map((rating) => (
                      <option key={rating.value} value={rating.value}>
                        {rating.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="hrp-full">
                  Performance Goals
                  <textarea
                    rows="3"
                    value={form.goals}
                    onChange={(event) =>
                      updateForm("goals", event.target.value)
                    }
                    placeholder="Record agreed performance goals..."
                  />
                </label>

                <label className="hrp-full">
                  Strengths &amp; Achievements
                  <textarea
                    rows="3"
                    value={form.strengths}
                    onChange={(event) =>
                      updateForm("strengths", event.target.value)
                    }
                    placeholder="Record strengths and achievements..."
                  />
                </label>

                <label className="hrp-full">
                  Areas for Improvement
                  <textarea
                    rows="3"
                    value={form.improvements}
                    onChange={(event) =>
                      updateForm("improvements", event.target.value)
                    }
                    placeholder="Record areas requiring improvement..."
                  />
                </label>

                <label className="hrp-full">
                  Development Plan
                  <textarea
                    rows="3"
                    value={form.developmentPlan}
                    onChange={(event) =>
                      updateForm("developmentPlan", event.target.value)
                    }
                    placeholder="Record training, coaching or development actions..."
                  />
                </label>
              </div>

              <div className="hrp-modal-actions">
                <button
                  type="button"
                  className="hrp-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hrp-primary"
                  disabled={storageError}
                >
                  Save Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedReview && (
        <div
          className="hrp-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedReview(null);
            }
          }}
        >
          <div
            className="hrp-modal hrp-review-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrp-review-title"
          >
            <div className="hrp-modal-heading">
              <div>
                <span className="hrp-eyebrow">EMPLOYEE REVIEW</span>
                <h3 id="hrp-review-title">{selectedReview.employeeName}</h3>
                <p>{selectedReview.employeeId}</p>
              </div>

              <button
                type="button"
                className="hrp-close"
                onClick={() => setSelectedReview(null)}
                aria-label="Close performance review"
              >
                ×
              </button>
            </div>

            <div className="hrp-detail-grid">
              <div>
                <span>Department</span>
                <strong>{selectedReview.department}</strong>
              </div>

              <div>
                <span>Role</span>
                <strong>{selectedReview.role}</strong>
              </div>

              <div>
                <span>Review Period</span>
                <strong>{selectedReview.reviewPeriod}</strong>
              </div>

              <div>
                <span>Reviewer</span>
                <strong>{selectedReview.reviewer}</strong>
              </div>
            </div>

            <div className="hrp-edit-section">
              <label>
                Review Status
                <select
                  value={selectedReview.status}
                  onChange={(event) =>
                    updateSelectedReview("status", event.target.value)
                  }
                >
                  {reviewStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Performance Rating
                <select
                  value={selectedReview.rating}
                  onChange={(event) =>
                    updateSelectedReview("rating", event.target.value)
                  }
                >
                  {ratings.map((rating) => (
                    <option key={rating.value} value={rating.value}>
                      {rating.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Performance Goals
                <textarea
                  rows="3"
                  value={selectedReview.goals}
                  onChange={(event) =>
                    updateSelectedReview("goals", event.target.value)
                  }
                />
              </label>

              <label>
                Strengths &amp; Achievements
                <textarea
                  rows="3"
                  value={selectedReview.strengths}
                  onChange={(event) =>
                    updateSelectedReview("strengths", event.target.value)
                  }
                />
              </label>

              <label>
                Areas for Improvement
                <textarea
                  rows="3"
                  value={selectedReview.improvements}
                  onChange={(event) =>
                    updateSelectedReview("improvements", event.target.value)
                  }
                />
              </label>

              <label>
                Development Plan
                <textarea
                  rows="3"
                  value={selectedReview.developmentPlan}
                  onChange={(event) =>
                    updateSelectedReview("developmentPlan", event.target.value)
                  }
                />
              </label>
            </div>

            <div className="hrp-history">
              <h4>Review History</h4>

              {selectedReview.history.length > 0 ? (
                selectedReview.history.map((item, index) => (
                  <p key={`${selectedReview.id}-history-${index}`}>
                    {item.action} —{" "}
                    {item.date
                      ? new Date(item.date).toLocaleString()
                      : "Date not recorded"}
                  </p>
                ))
              ) : (
                <p>No review history recorded.</p>
              )}
            </div>

            <div className="hrp-modal-actions">
              <button
                type="button"
                className="hrp-secondary"
                onClick={() => setSelectedReview(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="hrp-primary"
                onClick={saveReviewChanges}
                disabled={storageError}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PerformanceDevelopment;
