import { useState } from "react";
import "./WebsiteSEO.css";

const initialTasks = [
  {
    id: 1,
    title: "Review property page descriptions",
    category: "Website Content",
    priority: "High",
    assignedTo: "Marketing Team",
    dueDate: "2026-12-12",
    status: "In Progress",
    notes: "Ensure property descriptions are clear and accurate.",
  },
  {
    id: 2,
    title: "Improve destination page search visibility",
    category: "SEO",
    priority: "Medium",
    assignedTo: "Marketing Team",
    dueDate: "2026-12-18",
    status: "Pending",
    notes: "Review destination titles and page descriptions.",
  },
];

const emptyForm = {
  title: "",
  category: "SEO",
  priority: "Medium",
  assignedTo: "",
  dueDate: "",
  status: "Pending",
  notes: "",
};

export default function WebsiteSEO() {
  const [tasks, setTasks] = useState(initialTasks);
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

    if (!formData.title.trim()) {
      alert("Please enter a task title.");
      return;
    }

    if (editingId) {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === editingId ? { ...formData, id: editingId } : task,
        ),
      );
    } else {
      setTasks((previous) => [
        {
          ...formData,
          id: crypto.randomUUID(),
        },
        ...previous,
      ]);
    }

    resetForm();
  };

  const handleEdit = (task) => {
    setEditingId(task.id);
    setFormData({ ...task });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    setTasks((previous) =>
      previous.map((task) => (task.id === id ? { ...task, status } : task)),
    );
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.category.toLowerCase().includes(search.toLowerCase()) ||
      task.assignedTo.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const completedCount = tasks.filter(
    (task) => task.status === "Completed",
  ).length;

  const pendingCount = tasks.filter((task) => task.status === "Pending").length;

  const inProgressCount = tasks.filter(
    (task) => task.status === "In Progress",
  ).length;

  return (
    <div className="wseo-workspace">
      <div className="wseo-heading">
        <div>
          <span className="wseo-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Website & SEO</h1>
          <p>
            Coordinate website content quality, search visibility and digital
            presence for ÉLAN HOMES.
          </p>
        </div>

        <button
          type="button"
          className="wseo-primary-button"
          onClick={() => {
            setEditingId(null);
            setFormData(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "CLOSE FORM" : "+ ADD TASK"}
        </button>
      </div>

      <div className="wseo-notice">
        <strong>Website Management</strong>
        <p>
          This workspace tracks marketing website tasks and SEO activities.
          Website code changes, technical deployments and infrastructure
          management remain subject to Technology & IT procedures.
        </p>
      </div>

      <div className="wseo-stats">
        <article className="wseo-stat-card">
          <span>Total Tasks</span>
          <strong>{tasks.length}</strong>
        </article>

        <article className="wseo-stat-card">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </article>

        <article className="wseo-stat-card">
          <span>In Progress</span>
          <strong>{inProgressCount}</strong>
        </article>

        <article className="wseo-stat-card">
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </article>
      </div>

      <section className="wseo-overview">
        <div className="wseo-section-heading">
          <span>WEBSITE & SEARCH VISIBILITY</span>
          <h2>Marketing Responsibilities</h2>
        </div>

        <div className="wseo-responsibility-grid">
          <article>
            <span>01</span>
            <h3>Website Content</h3>
            <p>
              Maintain accurate property descriptions, destination content,
              company information and promotional copy.
            </p>
          </article>

          <article>
            <span>02</span>
            <h3>Search Engine Optimisation</h3>
            <p>
              Coordinate page titles, descriptions, keywords and useful
              destination content to improve organic visibility.
            </p>
          </article>

          <article>
            <span>03</span>
            <h3>Digital Performance</h3>
            <p>
              Review available website traffic, search performance and customer
              engagement reports.
            </p>
          </article>
        </div>
      </section>

      {showForm && (
        <form className="wseo-form" onSubmit={handleSubmit}>
          <div className="wseo-section-heading">
            <span>TASK MANAGEMENT</span>
            <h2>{editingId ? "Edit Website Task" : "Add Website Task"}</h2>
          </div>

          <div className="wseo-form-grid">
            <label>
              Task Title *
              <input
                name="title"
                value={formData.title}
                onChange={updateField}
                placeholder="Enter task title"
                required
              />
            </label>

            <label>
              Task Category
              <select
                name="category"
                value={formData.category}
                onChange={updateField}
              >
                <option>SEO</option>
                <option>Website Content</option>
                <option>Destination Pages</option>
                <option>Property Pages</option>
                <option>Search Performance</option>
                <option>Website Analytics</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Priority
              <select
                name="priority"
                value={formData.priority}
                onChange={updateField}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Urgent</option>
              </select>
            </label>

            <label>
              Assigned To
              <input
                name="assignedTo"
                value={formData.assignedTo}
                onChange={updateField}
                placeholder="Enter responsible employee"
              />
            </label>

            <label>
              Due Date
              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={updateField}
              />
            </label>

            <label>
              Task Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
              >
                <option>Pending</option>
                <option>In Progress</option>
                <option>Under Review</option>
                <option>Completed</option>
                <option>On Hold</option>
              </select>
            </label>

            <label className="wseo-full-width">
              Task Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={updateField}
                rows={4}
                placeholder="Add task details and instructions..."
              />
            </label>
          </div>

          <div className="wseo-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button type="submit" className="wseo-primary-button">
              {editingId ? "SAVE CHANGES" : "SAVE TASK"}
            </button>
          </div>
        </form>
      )}

      <section className="wseo-task-section">
        <div className="wseo-section-heading">
          <span>WORK REGISTER</span>
          <h2>Website & SEO Tasks</h2>
        </div>

        <div className="wseo-filters">
          <input
            type="search"
            placeholder="Search tasks..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>Pending</option>
            <option>In Progress</option>
            <option>Under Review</option>
            <option>Completed</option>
            <option>On Hold</option>
          </select>
        </div>

        <div className="wseo-task-list">
          {filteredTasks.length === 0 ? (
            <div className="wseo-empty">
              No website tasks match your search.
            </div>
          ) : (
            filteredTasks.map((task) => (
              <article className="wseo-task-card" key={task.id}>
                <div className="wseo-task-top">
                  <div>
                    <span className="wseo-task-category">{task.category}</span>
                    <h3>{task.title}</h3>
                    {task.notes && <p>{task.notes}</p>}
                  </div>

                  <span
                    className={`wseo-status wseo-status-${task.status
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {task.status}
                  </span>
                </div>

                <div className="wseo-task-details">
                  <span>
                    Priority: <strong>{task.priority}</strong>
                  </span>
                  <span>
                    Assigned to:{" "}
                    <strong>{task.assignedTo || "Unassigned"}</strong>
                  </span>
                  <span>
                    Due date: <strong>{task.dueDate || "Not set"}</strong>
                  </span>
                </div>

                <div className="wseo-task-actions">
                  <button type="button" onClick={() => handleEdit(task)}>
                    EDIT TASK
                  </button>

                  <label>
                    Update Status
                    <select
                      value={task.status}
                      onChange={(event) =>
                        updateStatus(task.id, event.target.value)
                      }
                    >
                      <option>Pending</option>
                      <option>In Progress</option>
                      <option>Under Review</option>
                      <option>Completed</option>
                      <option>On Hold</option>
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="wseo-demo-note">
        Sample tasks are temporary demonstration records. Task changes currently
        remain in component state and are not permanently saved.
      </p>
    </div>
  );
}
