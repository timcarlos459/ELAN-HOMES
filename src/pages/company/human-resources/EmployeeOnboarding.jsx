import { useEffect, useMemo, useState } from "react";
import "./EmployeeOnboarding.css";

const STORAGE_KEY = "elanHROnboarding";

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

const onboardingTasks = [
  { id: "offer", label: "Employment offer accepted" },
  { id: "contract", label: "Employment contract completed" },
  { id: "documents", label: "Required documents collected" },
  { id: "orientation", label: "Company orientation completed" },
  { id: "policies", label: "Company policies acknowledged" },
  { id: "department", label: "Department induction completed" },
  { id: "it", label: "Technology & IT account setup requested" },
];

const emptyForm = {
  name: "",
  email: "",
  department: "",
  position: "",
  startDate: "",
  notes: "",
};

const createId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `ONB-${crypto.randomUUID().toUpperCase()}`;
  }

  return `ONB-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;
};

const createEmptyTasks = () =>
  Object.fromEntries(onboardingTasks.map((task) => [task.id, false]));

const readRecords = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Onboarding records must be an array.");
    }

    const records = parsed
      .filter(
        (record) =>
          record && typeof record === "object" && !Array.isArray(record),
      )
      .map((record, index) => {
        const tasks =
          record.tasks && typeof record.tasks === "object" ? record.tasks : {};

        const normalisedTasks = Object.fromEntries(
          onboardingTasks.map((task) => [task.id, Boolean(tasks[task.id])]),
        );

        const allComplete = onboardingTasks.every(
          (task) => normalisedTasks[task.id],
        );

        return {
          ...record,
          id: String(record.id || `ONB-LEGACY-${index + 1}`),
          name: String(record.name || ""),
          email: String(record.email || ""),
          department: String(record.department || ""),
          position: String(record.position || ""),
          startDate: String(record.startDate || ""),
          notes: String(record.notes || ""),
          tasks: normalisedTasks,
          status: allComplete ? "Completed" : "In Progress",
          createdAt: String(record.createdAt || ""),
          updatedAt: String(record.updatedAt || ""),
        };
      });

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
};

function EmployeeOnboarding() {
  const [initialRead] = useState(() => readRecords());
  const [records, setRecords] = useState(initialRead.records);
  const [storageError, setStorageError] = useState(initialRead.error);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    const refreshRecords = () => {
      const result = readRecords();
      setRecords(result.records);
      setStorageError(result.error);
    };

    window.addEventListener("storage", refreshRecords);
    window.addEventListener("elanHROnboardingUpdated", refreshRecords);

    return () => {
      window.removeEventListener("storage", refreshRecords);
      window.removeEventListener("elanHROnboardingUpdated", refreshRecords);
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedRecord) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedRecord(null);
        setMessage("");
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRecord]);

  const showFeedback = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const saveRecords = (updatedRecords) => {
    if (storageError) {
      showFeedback(
        "Records cannot be changed because the saved data could not be read. Resolve the storage issue first.",
        "error",
      );
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));

      setRecords(updatedRecords);
      setStorageError(false);

      window.dispatchEvent(new Event("elanHROnboardingUpdated"));

      return true;
    } catch {
      showFeedback(
        "Unable to save onboarding records. Check available browser storage and try again.",
        "error",
      );
      return false;
    }
  };

  const completeCount = records.filter(
    (record) => record.status === "Completed",
  ).length;

  const inProgressCount = records.filter(
    (record) => record.status === "In Progress",
  ).length;

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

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
        .includes(query);

      const matchesStatus =
        statusFilter === "All Statuses" || record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  const getProgress = (record) => {
    const completedTasks = onboardingTasks.filter(
      (task) => record.tasks?.[task.id],
    ).length;

    return Math.round((completedTasks / onboardingTasks.length) * 100);
  };

  const updateTask = (recordId, taskId, checked) => {
    if (storageError) return;

    const currentRecord = records.find((record) => record.id === recordId);

    if (!currentRecord || currentRecord.status === "Completed") {
      return;
    }

    if (!onboardingTasks.some((task) => task.id === taskId)) {
      return;
    }

    const updatedTasks = {
      ...currentRecord.tasks,
      [taskId]: checked,
    };

    const allComplete = onboardingTasks.every((task) => updatedTasks[task.id]);

    const updatedRecord = {
      ...currentRecord,
      tasks: updatedTasks,
      status: allComplete ? "Completed" : "In Progress",
      updatedAt: new Date().toISOString(),
    };

    const updatedRecords = records.map((record) =>
      record.id === recordId ? updatedRecord : record,
    );

    if (saveRecords(updatedRecords)) {
      setSelectedRecord(updatedRecord);

      if (allComplete) {
        showFeedback("All onboarding requirements have been completed.");
      } else {
        showFeedback("Onboarding checklist updated.");
      }
    }
  };

  const openForm = () => {
    setFormData({ ...emptyForm });
    setSelectedRecord(null);
    setShowForm(true);
    showFeedback("");
  };

  const closeForm = () => {
    setShowForm(false);
    setFormData({ ...emptyForm });
    showFeedback("");
  };

  const closeChecklist = () => {
    setSelectedRecord(null);
    showFeedback("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleanForm = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      department: formData.department,
      position: formData.position.trim(),
      startDate: formData.startDate,
      notes: formData.notes.trim(),
    };

    if (
      !cleanForm.name ||
      !cleanForm.email ||
      !cleanForm.department ||
      !cleanForm.position ||
      !cleanForm.startDate
    ) {
      showFeedback("Please complete all required fields.", "error");
      return;
    }

    if (!departments.includes(cleanForm.department)) {
      showFeedback("Please select a valid department.", "error");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanForm.email)) {
      showFeedback("Enter a valid employee email address.", "error");
      return;
    }

    const duplicateRecord = records.some(
      (record) =>
        record.email.trim().toLowerCase() === cleanForm.email &&
        record.status !== "Completed",
    );

    if (duplicateRecord) {
      showFeedback(
        "An active onboarding record already exists for this email address.",
        "error",
      );
      return;
    }

    const timestamp = new Date().toISOString();

    const newRecord = {
      ...cleanForm,
      id: createId(),
      status: "In Progress",
      tasks: createEmptyTasks(),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    if (saveRecords([newRecord, ...records])) {
      setFormData({ ...emptyForm });
      setShowForm(false);
      showFeedback("New employee onboarding record created successfully.");
    }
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
          type="button"
          className="hro-onboarding-primary"
          onClick={openForm}
          disabled={storageError}
        >
          + Start Onboarding
        </button>
      </div>

      {storageError && (
        <div className="hro-onboarding-message error" role="alert">
          Saved onboarding records could not be read correctly. Changes are
          disabled to protect existing records.
        </div>
      )}

      {message && (
        <div
          className={`hro-onboarding-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </div>
      )}

      <div className="hro-onboarding-stats">
        <div className="hro-onboarding-stat">
          <span>Total Onboarding</span>
          <strong>{records.length}</strong>
        </div>

        <div className="hro-onboarding-stat">
          <span>In Progress</span>
          <strong>{inProgressCount}</strong>
        </div>

        <div className="hro-onboarding-stat">
          <span>Completed</span>
          <strong>{completeCount}</strong>
        </div>

        <div className="hro-onboarding-stat">
          <span>Awaiting Completion</span>
          <strong>{inProgressCount}</strong>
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
            aria-label="Search onboarding records"
            placeholder="Search employee, department or ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter onboarding status"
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
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record) => {
                  const progress = getProgress(record);

                  return (
                    <tr key={record.id}>
                      <td>
                        <strong>{record.name || "Name not recorded"}</strong>
                        <small>{record.id}</small>
                        <small>{record.email}</small>
                      </td>

                      <td>{record.department}</td>
                      <td>{record.position}</td>
                      <td>{record.startDate}</td>

                      <td>
                        <div className="hro-onboarding-progress">
                          <div
                            role="progressbar"
                            aria-label={`${record.name} onboarding progress`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress}
                          >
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
                              : "in-progress"
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="hro-onboarding-view"
                          onClick={() => {
                            setSelectedRecord(record);
                            setShowForm(false);
                            showFeedback("");
                          }}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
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
        <div
          className="hro-onboarding-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <form
            className="hro-onboarding-modal"
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="hro-onboarding-form-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="hro-onboarding-modal-heading">
              <div>
                <p className="hro-onboarding-eyebrow">NEW EMPLOYEE</p>
                <h3 id="hro-onboarding-form-title">Start Onboarding</h3>
              </div>

              <button
                type="button"
                className="hro-onboarding-close"
                onClick={closeForm}
                aria-label="Close onboarding form"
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
                    <option key={department} value={department}>
                      {department}
                    </option>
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

            {message && (
              <p
                className={`hro-onboarding-message ${messageType}`}
                role={messageType === "error" ? "alert" : "status"}
              >
                {message}
              </p>
            )}

            <div className="hro-onboarding-actions">
              <button
                type="button"
                className="hro-onboarding-secondary"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="hro-onboarding-primary"
                disabled={storageError}
              >
                Create Onboarding Record
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div
          className="hro-onboarding-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeChecklist();
          }}
        >
          <div
            className="hro-onboarding-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hro-onboarding-detail-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="hro-onboarding-modal-heading">
              <div>
                <p className="hro-onboarding-eyebrow">ONBOARDING CHECKLIST</p>
                <h3 id="hro-onboarding-detail-title">{selectedRecord.name}</h3>
                <p>{selectedRecord.department}</p>
              </div>

              <button
                type="button"
                className="hro-onboarding-close"
                onClick={closeChecklist}
                aria-label="Close onboarding checklist"
              >
                ×
              </button>
            </div>

            {message && (
              <p
                className={`hro-onboarding-message ${messageType}`}
                role={messageType === "error" ? "alert" : "status"}
              >
                {message}
              </p>
            )}

            <div className="hro-onboarding-checklist">
              {onboardingTasks.map((task) => (
                <label key={task.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedRecord.tasks?.[task.id])}
                    disabled={
                      storageError || selectedRecord.status === "Completed"
                    }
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
              <div>
                <span>Completion</span>
                <strong>{getProgress(selectedRecord)}%</strong>
              </div>

              <div className="hro-onboarding-progress">
                <div
                  role="progressbar"
                  aria-label="Employee onboarding completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={getProgress(selectedRecord)}
                >
                  <span
                    style={{
                      width: `${getProgress(selectedRecord)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <p className="hro-onboarding-security">
              Technology & IT remains responsible for creating employee accounts
              and company email access. HR records the onboarding request but
              does not independently grant system access. Completing the IT
              checklist item records that the request was made; it does not
              confirm that an account was created.
            </p>

            <div className="hro-onboarding-actions">
              <button
                type="button"
                className="hro-onboarding-primary"
                onClick={closeChecklist}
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
