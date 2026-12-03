import { useMemo, useState } from "react";
import "./EmployeeOnboarding.css";

const initialOnboarding = [
  {
    id: "ONB-001",
    name: "Sample New Employee",
    email: "newemployee@example.com",
    department: "Marketing",
    position: "Marketing Assistant",
    startDate: "2026-12-01",
    status: "In Progress",
    tasks: {
      offer: true,
      contract: true,
      documents: false,
      orientation: false,
      policies: false,
      department: false,
      it: false,
    },
    notes: "",
  },
];

const onboardingTasks = [
  { id: "offer", label: "Employment offer accepted" },
  { id: "contract", label: "Employment contract completed" },
  { id: "documents", label: "Required documents collected" },
  { id: "orientation", label: "Company orientation completed" },
  { id: "policies", label: "Company policies acknowledged" },
  { id: "department", label: "Department induction completed" },
  { id: "it", label: "Technology & IT account setup requested" },
];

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

function EmployeeOnboarding() {
  const [records, setRecords] = useState(() => {
    try {
      const saved = localStorage.getItem("elanHROnboarding");
      return saved ? JSON.parse(saved) : initialOnboarding;
    } catch {
      return initialOnboarding;
    }
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [message, setMessage] = useState("");

  const emptyForm = {
    name: "",
    email: "",
    department: "",
    position: "",
    startDate: "",
    notes: "",
  };

  const [formData, setFormData] = useState(emptyForm);

  const saveRecords = (updated) => {
    setRecords(updated);
    localStorage.setItem("elanHROnboarding", JSON.stringify(updated));
  };

  const completeCount = records.filter(
    (record) => record.status === "Completed",
  ).length;

  const inProgressCount = records.filter(
    (record) => record.status === "In Progress",
  ).length;

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesSearch = [
        record.name,
        record.email,
        record.department,
        record.position,
        record.id,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All Statuses" || record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  const getProgress = (record) => {
    const completed = onboardingTasks.filter(
      (task) => record.tasks?.[task.id],
    ).length;

    return Math.round((completed / onboardingTasks.length) * 100);
  };

  const updateTask = (recordId, taskId, checked) => {
    const updated = records.map((record) => {
      if (record.id !== recordId) return record;

      const tasks = {
        ...record.tasks,
        [taskId]: checked,
      };

      const allComplete = onboardingTasks.every((task) => tasks[task.id]);

      return {
        ...record,
        tasks,
        status: allComplete ? "Completed" : "In Progress",
        updatedAt: new Date().toISOString(),
      };
    });

    saveRecords(updated);

    setSelectedRecord(updated.find((record) => record.id === recordId));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.department ||
      !formData.position.trim() ||
      !formData.startDate
    ) {
      setMessage("Please complete all required fields.");
      return;
    }

    const newRecord = {
      ...formData,
      id: `ONB-${Date.now()}`,
      status: "In Progress",
      tasks: Object.fromEntries(
        onboardingTasks.map((task) => [task.id, false]),
      ),
      createdAt: new Date().toISOString(),
    };

    saveRecords([newRecord, ...records]);
    setFormData(emptyForm);
    setShowForm(false);
    setMessage("");
  };

  return (
    <div className="hro-onboarding">
      <div className="hro-onboarding-header">
        <div>
          <p className="hro-onboarding-eyebrow">HUMAN RESOURCES</p>
          <h2>Employee Onboarding</h2>
          <p>
            Coordinate new employee induction, documentation and departmental
            integration.
          </p>
        </div>

        <button
          className="hro-onboarding-primary"
          onClick={() => {
            setMessage("");
            setFormData(emptyForm);
            setShowForm(true);
          }}
        >
          + Start Onboarding
        </button>
      </div>

      <div className="hro-onboarding-stats">
        <div>
          <span>Total Onboarding</span>
          <strong>{records.length}</strong>
        </div>

        <div>
          <span>In Progress</span>
          <strong>{inProgressCount}</strong>
        </div>

        <div>
          <span>Completed</span>
          <strong>{completeCount}</strong>
        </div>

        <div>
          <span>Awaiting Completion</span>
          <strong>{records.length - completeCount}</strong>
        </div>
      </div>

      <div className="hro-onboarding-panel">
        <div className="hro-onboarding-panel-heading">
          <div>
            <h3>New Employee Onboarding Records</h3>
            <p>Monitor induction progress and outstanding requirements.</p>
          </div>
        </div>

        <div className="hro-onboarding-filters">
          <input
            type="search"
            placeholder="Search employee, department or ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All Statuses</option>
            <option>In Progress</option>
            <option>Completed</option>
          </select>
        </div>

        <div className="hro-onboarding-table-wrap">
          <table className="hro-onboarding-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Position</th>
                <th>Start Date</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => {
                const progress = getProgress(record);

                return (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.name}</strong>
                      <small>{record.id}</small>
                    </td>
                    <td>{record.department}</td>
                    <td>{record.position}</td>
                    <td>{record.startDate}</td>
                    <td>
                      <div className="hro-onboarding-progress">
                        <div>
                          <span style={{ width: `${progress}%` }} />
                        </div>
                        <small>{progress}%</small>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`hro-onboarding-status ${
                          record.status === "Completed"
                            ? "completed"
                            : "progress"
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="hro-onboarding-view"
                        onClick={() => setSelectedRecord(record)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="7" className="hro-onboarding-empty">
                    No onboarding records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="hro-onboarding-overlay">
          <form className="hro-onboarding-modal" onSubmit={handleSubmit}>
            <div className="hro-onboarding-modal-heading">
              <div>
                <p className="hro-onboarding-eyebrow">NEW EMPLOYEE</p>
                <h3>Start Onboarding</h3>
              </div>

              <button
                type="button"
                className="hro-onboarding-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <div className="hro-onboarding-form-grid">
              <label>
                Employee Name *
                <input
                  value={formData.name}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      name: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Email Address *
                <input
                  type="email"
                  value={formData.email}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      email: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Department *
                <select
                  value={formData.department}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      department: event.target.value,
                    })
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
                Job Position *
                <input
                  value={formData.position}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      position: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Employment Start Date *
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      startDate: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label className="hro-onboarding-full">
                Initial Notes
                <textarea
                  value={formData.notes}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      notes: event.target.value,
                    })
                  }
                  rows="3"
                  placeholder="Optional onboarding notes..."
                />
              </label>
            </div>

            {message && <p className="hro-onboarding-message">{message}</p>}

            <div className="hro-onboarding-actions">
              <button
                type="button"
                className="hro-onboarding-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button type="submit" className="hro-onboarding-primary">
                Create Onboarding Record
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div className="hro-onboarding-overlay">
          <div className="hro-onboarding-modal">
            <div className="hro-onboarding-modal-heading">
              <div>
                <p className="hro-onboarding-eyebrow">ONBOARDING CHECKLIST</p>
                <h3>{selectedRecord.name}</h3>
                <p>{selectedRecord.department}</p>
              </div>

              <button
                className="hro-onboarding-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="hro-onboarding-checklist">
              {onboardingTasks.map((task) => (
                <label key={task.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedRecord.tasks?.[task.id])}
                    onChange={(event) =>
                      updateTask(
                        selectedRecord.id,
                        task.id,
                        event.target.checked,
                      )
                    }
                  />
                  <span>{task.label}</span>
                </label>
              ))}
            </div>

            <div className="hro-onboarding-detail-progress">
              <span>Completion</span>
              <strong>{getProgress(selectedRecord)}%</strong>
            </div>

            <p className="hro-onboarding-security">
              Technology & IT remains responsible for creating employee accounts
              and company email access. HR records the onboarding request but
              does not independently grant system access.
            </p>

            <div className="hro-onboarding-actions">
              <button
                className="hro-onboarding-primary"
                onClick={() => setSelectedRecord(null)}
              >
                Close Checklist
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeeOnboarding;
