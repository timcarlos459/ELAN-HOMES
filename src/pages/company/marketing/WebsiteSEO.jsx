import { useEffect, useMemo, useState } from "react";
import "./WebsiteSEO.css";

const STORAGE_KEY = "elanMarketingWebsiteSEOTasks";

const TASK_STATUSES = [
  "Pending",
  "In Progress",
  "Under Review",
  "Completed",
  "On Hold",
];

const TASK_CATEGORIES = [
  "SEO",
  "Website Content",
  "Destination Pages",
  "Property Pages",
  "Search Performance",
  "Website Analytics",
  "Other",
];

const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const LEGACY_SAMPLES = [
  {
    id: 1,
    title: "Review property page descriptions",
  },
  {
    id: 2,
    title: "Improve destination page search visibility",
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

function createId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `wseo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function isLegacySample(task) {
  return LEGACY_SAMPLES.some(
    (sample) =>
      String(task.id) === String(sample.id) && task.title === sample.title,
  );
}

function normaliseTask(task) {
  if (!task || typeof task !== "object" || task.id == null) {
    return null;
  }

  const title = String(task.title || "").trim();

  if (!title) return null;

  return {
    id: task.id,
    title,
    category: TASK_CATEGORIES.includes(task.category) ? task.category : "Other",
    priority: PRIORITIES.includes(task.priority) ? task.priority : "Medium",
    assignedTo: String(task.assignedTo || ""),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate || "") ? task.dueDate : "",
    status: TASK_STATUSES.includes(task.status) ? task.status : "Pending",
    notes: String(task.notes || ""),
  };
}

function readTaskStore() {
  if (typeof window === "undefined") {
    return { tasks: [], error: false };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return { tasks: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { tasks: [], error: true };
    }

    const tasks = parsed
      .map(normaliseTask)
      .filter(Boolean)
      .filter((task) => !isLegacySample(task));

    return { tasks, error: false };
  } catch {
    return { tasks: [], error: true };
  }
}

function saveTaskStore(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    return Array.isArray(saved) && saved.length === tasks.length;
  } catch {
    return false;
  }
}

function getAvailableTransitions(status) {
  const transitions = {
    Pending: ["In Progress", "On Hold"],
    "In Progress": ["Pending", "Under Review", "Completed", "On Hold"],
    "Under Review": ["In Progress", "Completed", "On Hold"],
    Completed: ["In Progress"],
    "On Hold": ["Pending", "In Progress"],
  };

  return transitions[status] || [];
}

export default function WebsiteSEO() {
  const [initialStore] = useState(() => readTaskStore());

  const [tasks, setTasks] = useState(initialStore.tasks);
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

      const result = readTaskStore();

      setTasks(result.tasks);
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

  function persistTasks(nextTasks, successMessage) {
    if (storageError) {
      showMessage(
        "Saving is unavailable because the stored task data could not be read. Please check browser storage before continuing.",
        "error",
      );
      return false;
    }

    const saved = saveTaskStore(nextTasks);

    if (!saved) {
      setStorageError(true);
      showMessage(
        "The task could not be saved. Your current screen has not been updated.",
        "error",
      );
      return false;
    }

    setTasks(nextTasks);
    showMessage(successMessage);

    return true;
  }

  function handleSubmit(event) {
    event.preventDefault();

    const cleanedTitle = formData.title.trim();

    if (!cleanedTitle) {
      showMessage("Please enter a task title.", "error");
      return;
    }

    if (cleanedTitle.length > 150) {
      showMessage("The task title cannot exceed 150 characters.", "error");
      return;
    }

    if (
      !TASK_CATEGORIES.includes(formData.category) ||
      !PRIORITIES.includes(formData.priority) ||
      !TASK_STATUSES.includes(formData.status)
    ) {
      showMessage("Please select valid task options.", "error");
      return;
    }

    if (formData.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(formData.dueDate)) {
      showMessage("Please enter a valid due date.", "error");
      return;
    }

    if (formData.notes.length > 2000) {
      showMessage("Task notes cannot exceed 2,000 characters.", "error");
      return;
    }

    const cleanedTask = {
      ...formData,
      title: cleanedTitle,
      assignedTo: formData.assignedTo.trim(),
      notes: formData.notes.trim(),
    };

    let nextTasks;

    if (editingId !== null) {
      const exists = tasks.some((task) => task.id === editingId);

      if (!exists) {
        showMessage(
          "This task could not be found. Refresh the workspace and try again.",
          "error",
        );
        return;
      }

      nextTasks = tasks.map((task) =>
        task.id === editingId ? { ...cleanedTask, id: editingId } : task,
      );
    } else {
      nextTasks = [
        {
          ...cleanedTask,
          id: createId(),
        },
        ...tasks,
      ];
    }

    const message =
      editingId !== null
        ? "Website task updated successfully."
        : "Website task created successfully.";

    if (persistTasks(nextTasks, message)) {
      resetForm();
    }
  }

  function handleEdit(task) {
    setEditingId(task.id);
    setFormData({ ...task });
    setShowForm(true);
    setFeedback("");
  }

  function updateStatus(id, nextStatus) {
    if (!TASK_STATUSES.includes(nextStatus)) {
      showMessage("Please select a valid task status.", "error");
      return;
    }

    const currentTask = tasks.find((task) => task.id === id);

    if (!currentTask) {
      showMessage("The selected task could not be found.", "error");
      return;
    }

    if (
      currentTask.status !== nextStatus &&
      !getAvailableTransitions(currentTask.status).includes(nextStatus)
    ) {
      showMessage(
        `A task cannot move directly from ${currentTask.status} to ${nextStatus}.`,
        "error",
      );
      return;
    }

    if (currentTask.status === nextStatus) return;

    const nextTasks = tasks.map((task) =>
      task.id === id ? { ...task, status: nextStatus } : task,
    );

    persistTasks(nextTasks, "Task status updated successfully.");
  }

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(query) ||
        task.category.toLowerCase().includes(query) ||
        task.assignedTo.toLowerCase().includes(query) ||
        task.notes.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || task.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tasks, search, statusFilter]);

  const pendingCount = tasks.filter((task) => task.status === "Pending").length;

  const inProgressCount = tasks.filter(
    (task) => task.status === "In Progress",
  ).length;

  const completedCount = tasks.filter(
    (task) => task.status === "Completed",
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
          aria-expanded={showForm}
          aria-controls="wseo-task-form"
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
          {showForm ? "CLOSE FORM" : "+ ADD TASK"}
        </button>
      </div>

      {feedback && (
        <div
          className={`wseo-feedback wseo-${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {feedback}
        </div>
      )}

      {storageError && (
        <div className="wseo-feedback wseo-error" role="alert">
          Browser storage could not be read or updated. Task changes are
          temporarily disabled to protect existing records.
        </div>
      )}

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
            <span aria-hidden="true">01</span>
            <h3>Website Content</h3>
            <p>
              Maintain accurate property descriptions, destination content,
              company information and promotional copy.
            </p>
          </article>

          <article>
            <span aria-hidden="true">02</span>
            <h3>Search Engine Optimisation</h3>
            <p>
              Coordinate page titles, descriptions, keywords and useful
              destination content to improve organic visibility.
            </p>
          </article>

          <article>
            <span aria-hidden="true">03</span>
            <h3>Digital Performance</h3>
            <p>
              Review available website traffic, search performance and customer
              engagement reports.
            </p>
          </article>
        </div>
      </section>

      {showForm && (
        <form id="wseo-task-form" className="wseo-form" onSubmit={handleSubmit}>
          <div className="wseo-section-heading">
            <span>TASK MANAGEMENT</span>
            <h2>
              {editingId !== null ? "Edit Website Task" : "Add Website Task"}
            </h2>
          </div>

          <div className="wseo-form-grid">
            <label>
              Task Title *
              <input
                name="title"
                value={formData.title}
                onChange={updateField}
                placeholder="Enter task title"
                maxLength={150}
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
                {TASK_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Priority
              <select
                name="priority"
                value={formData.priority}
                onChange={updateField}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Assigned To
              <input
                name="assignedTo"
                value={formData.assignedTo}
                onChange={updateField}
                placeholder="Enter responsible employee"
                maxLength={100}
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
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="wseo-full-width">
              Task Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={updateField}
                rows={4}
                maxLength={2000}
                placeholder="Add task details and instructions..."
              />
            </label>
          </div>

          <div className="wseo-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button
              type="submit"
              className="wseo-primary-button"
              disabled={storageError}
            >
              {editingId !== null ? "SAVE CHANGES" : "SAVE TASK"}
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
            aria-label="Search website tasks"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter tasks by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="wseo-task-list">
          {filteredTasks.length === 0 ? (
            <div className="wseo-empty">
              {tasks.length === 0
                ? "No website tasks have been added yet."
                : "No website tasks match your search."}
            </div>
          ) : (
            filteredTasks.map((task) => {
              const availableTransitions = getAvailableTransitions(task.status);

              return (
                <article className="wseo-task-card" key={task.id}>
                  <div className="wseo-task-top">
                    <div>
                      <span className="wseo-task-category">
                        {task.category}
                      </span>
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
                        aria-label={`Update status for ${task.title}`}
                        value={task.status}
                        disabled={
                          storageError || availableTransitions.length === 0
                        }
                        onChange={(event) =>
                          updateStatus(task.id, event.target.value)
                        }
                      >
                        <option value={task.status}>{task.status}</option>
                        {availableTransitions.map((status) => (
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
