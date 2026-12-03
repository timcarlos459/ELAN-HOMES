import { useEffect, useMemo, useState } from "react";
import "./PerformanceDevelopment.css";

const STORAGE_KEY = "elanHRPerformance";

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

const initialReviews = [
  {
    id: 1,
    employeeName: "Sample Employee",
    employeeId: "ELAN-001",
    department: "Human Resources",
    role: "HR Officer",
    reviewPeriod: "2026 Q4",
    reviewDate: "2026-12-04",
    reviewer: "HR Manager",
    rating: 4,
    performance: "Good",
    goals: "Improve employee record management and reporting.",
    strengths: "Good communication and organisation.",
    improvements: "Improve reporting turnaround time.",
    developmentPlan: "Advanced HR management training.",
    status: "Scheduled",
    history: [],
    createdAt: new Date().toISOString(),
  },
];

const ratings = [
  { value: "1", label: "1 - Unsatisfactory" },
  { value: "2", label: "2 - Needs Improvement" },
  { value: "3", label: "3 - Meets Expectations" },
  { value: "4", label: "4 - Good" },
  { value: "5", label: "5 - Excellent" },
];

function readReviews() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialReviews;
  } catch {
    return initialReviews;
  }
}

function PerformanceDevelopment() {
  const [reviews, setReviews] = useState(readReviews);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [message, setMessage] = useState("");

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

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
  }, [reviews]);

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
      (review) => review.status === "Completed" && Number(review.rating) > 0,
    );

    if (!completed.length) return "—";

    const average =
      completed.reduce((total, review) => total + Number(review.rating), 0) /
      completed.length;

    return average.toFixed(1);
  }, [reviews]);

  const filteredReviews = reviews.filter((review) => {
    const term = search.toLowerCase();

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

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function submitReview(event) {
    event.preventDefault();

    if (
      !form.employeeName.trim() ||
      !form.employeeId.trim() ||
      !form.department ||
      !form.role.trim() ||
      !form.reviewPeriod.trim() ||
      !form.reviewer.trim()
    ) {
      setMessage("Complete all required employee and review details.");
      return;
    }

    const newReview = {
      ...form,
      id: Date.now(),
      rating: Number(form.rating),
      history: [
        {
          action: "Performance review created",
          date: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };

    setReviews((previous) => [newReview, ...previous]);
    setForm(emptyForm);
    setShowForm(false);
    setMessage("Performance review created successfully.");
  }

  

  function updateSelectedReview(field, value) {
    setSelectedReview((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function saveReviewChanges() {
    if (!selectedReview) return;

    const updatedReview = {
      ...selectedReview,
      rating: Number(selectedReview.rating),
      updatedAt: new Date().toISOString(),
      history: [
        ...(selectedReview.history || []),
        {
          action: "Performance review details updated",
          date: new Date().toISOString(),
        },
      ],
    };

    setReviews((previous) =>
      previous.map((review) =>
        review.id === updatedReview.id ? updatedReview : review,
      ),
    );

    setSelectedReview(updatedReview);
    setMessage("Performance review updated successfully.");
  }

  return (
    <div className="hr-performance">
      <div className="hrp-header">
        <div>
          <span className="hrp-eyebrow">PEOPLE DEVELOPMENT</span>
          <h2>Performance & Development</h2>
          <p>
            Manage employee performance reviews, goals, feedback and
            professional development plans.
          </p>
        </div>

        <button
          className="hrp-primary"
          onClick={() => {
            setMessage("");
            setForm(emptyForm);
            setShowForm(true);
          }}
        >
          + Create Performance Review
        </button>
      </div>

      {message && (
        <div className="hrp-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>×</button>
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
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="All">All departments</option>
            {departments.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All review statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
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
                    <strong>{review.employeeName}</strong>
                    <small>{review.employeeId}</small>
                  </td>
                  <td>{review.department}</td>
                  <td>{review.reviewPeriod}</td>
                  <td>{review.reviewDate || "Not set"}</td>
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
                      className="hrp-view"
                      onClick={() => setSelectedReview({ ...review })}
                    >
                      View Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredReviews.length === 0 && (
            <div className="hrp-empty">No performance reviews found.</div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="hrp-overlay">
          <div className="hrp-modal">
            <div className="hrp-modal-heading">
              <div>
                <span className="hrp-eyebrow">NEW REVIEW</span>
                <h3>Create Performance Review</h3>
              </div>
              <button className="hrp-close" onClick={() => setShowForm(false)}>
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
                      <option key={department}>{department}</option>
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
                    <option>Scheduled</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </label>

                <label>
                  Performance Rating
                  <select
                    value={form.rating}
                    onChange={(event) => {
                      const rating = event.target.value;
                      updateForm("rating", rating);
                      updateForm(
                        "performance",
                        [
                          "",
                          "Unsatisfactory",
                          "Needs Improvement",
                          "Meets Expectations",
                          "Good",
                          "Excellent",
                        ][Number(rating)],
                      );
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
                  Strengths & Achievements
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
                <button type="submit" className="hrp-primary">
                  Save Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedReview && (
        <div className="hrp-overlay">
          <div className="hrp-modal hrp-review-modal">
            <div className="hrp-modal-heading">
              <div>
                <span className="hrp-eyebrow">EMPLOYEE REVIEW</span>
                <h3>{selectedReview.employeeName}</h3>
                <p>{selectedReview.employeeId}</p>
              </div>
              <button
                className="hrp-close"
                onClick={() => setSelectedReview(null)}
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
                  <option>Scheduled</option>
                  <option>In Progress</option>
                  <option>Completed</option>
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
                Strengths & Achievements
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
              {(selectedReview.history || []).map((item, index) => (
                <p key={index}>
                  {item.action} — {new Date(item.date).toLocaleString()}
                </p>
              ))}
            </div>

            <div className="hrp-modal-actions">
              <button
                className="hrp-secondary"
                onClick={() => setSelectedReview(null)}
              >
                Close
              </button>
              <button className="hrp-primary" onClick={saveReviewChanges}>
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
