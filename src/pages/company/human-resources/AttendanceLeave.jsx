import { useEffect, useMemo, useState } from "react";
import "./AttendanceLeave.css";

const STORAGE_KEY = "elanHRAttendanceLeave";
const ATTENDANCE_KEY = `${STORAGE_KEY}_daily`;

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

const leaveTypes = [
  "Annual Leave",
  "Sick Leave",
  "Compassionate Leave",
  "Maternity Leave",
  "Paternity Leave",
  "Unpaid Leave",
  "Other",
];

const attendanceStatuses = [
  "Present",
  "Absent",
  "Late",
  "Half Day",
  "Off Duty",
];

const createEmptyLeaveForm = () => ({
  employeeName: "",
  employeeId: "",
  department: "",
  type: "Annual Leave",
  startDate: "",
  endDate: "",
  reason: "",
});

const createEmptyAttendanceForm = () => ({
  employeeName: "",
  employeeId: "",
  department: "",
  date: new Date().toLocaleDateString("en-CA"),
  clockIn: "",
  clockOut: "",
  status: "Present",
  notes: "",
});

function createId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `hr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normaliseStatus(value) {
  return String(value || "Pending")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function formatStatus(value) {
  const status = normaliseStatus(value);

  return status.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function safeReadRecords(key) {
  try {
    if (typeof window === "undefined") {
      return { records: [], error: false };
    }

    const saved = window.localStorage.getItem(key);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    return {
      records: parsed.filter(
        (record) =>
          record && typeof record === "object" && !Array.isArray(record),
      ),
      error: false,
    };
  } catch {
    return { records: [], error: true };
  }
}

function safeWriteRecords(key, records) {
  try {
    if (typeof window === "undefined") {
      return false;
    }

    window.localStorage.setItem(key, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

// Remove only the exact old demonstration leave application.
// All other saved leave applications are preserved.
function readLeaveRecords() {
  const result = safeReadRecords(STORAGE_KEY);

  if (result.error) {
    return result;
  }

  const cleanedRecords = result.records.filter((record) => {
    const isDemoRecord =
      String(record.employeeName || "").trim() === "Sample Employee" &&
      String(record.employeeId || "").trim() === "ELAN-001" &&
      String(record.department || "").trim() === "Human Resources" &&
      String(record.type || "").trim() === "Annual Leave" &&
      record.startDate === "2026-12-10" &&
      record.endDate === "2026-12-15";

    return !isDemoRecord;
  });

  if (
    cleanedRecords.length !== result.records.length &&
    !safeWriteRecords(STORAGE_KEY, cleanedRecords)
  ) {
    return {
      records: cleanedRecords,
      error: true,
    };
  }

  return {
    records: cleanedRecords,
    error: false,
  };
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T12:00:00`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function countDays(start, end) {
  if (!isValidDate(start) || !isValidDate(end) || end < start) {
    return 0;
  }

  let count = 0;
  const date = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);

  while (date <= last) {
    const day = date.getDay();

    if (day !== 0 && day !== 6) {
      count += 1;
    }

    date.setDate(date.getDate() + 1);
  }

  return count;
}

function safeText(value, fallback = "—") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function getEmployeeName(record) {
  return safeText(record?.employeeName, "Unnamed employee");
}

function getEmployeeId(record) {
  return safeText(record?.employeeId, "No employee ID");
}

function getDepartment(record) {
  return safeText(record?.department, "Not specified");
}

function getRecordHistory(record) {
  return Array.isArray(record?.history)
    ? record.history.filter(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      )
    : [];
}

function AttendanceLeave() {
  const [initialLeaveResult] = useState(() => readLeaveRecords());

  const [initialAttendanceResult] = useState(() =>
    safeReadRecords(ATTENDANCE_KEY),
  );

  const [records, setRecords] = useState(initialLeaveResult.records);

  const [attendanceRecords, setAttendanceRecords] = useState(
    initialAttendanceResult.records,
  );

  const [leaveStorageError, setLeaveStorageError] = useState(
    initialLeaveResult.error,
  );

  const [attendanceStorageError, setAttendanceStorageError] = useState(
    initialAttendanceResult.error,
  );

  const [activeTab, setActiveTab] = useState("leave");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [form, setForm] = useState(createEmptyLeaveForm);
  const [attendanceForm, setAttendanceForm] = useState(
    createEmptyAttendanceForm,
  );

  // Keep records synchronised with changes made in other browser tabs.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        const result = readLeaveRecords();

        if (!result.error) {
          setRecords(result.records);
        }

        setLeaveStorageError(result.error);
      }

      if (event.key === ATTENDANCE_KEY || event.key === null) {
        const result = safeReadRecords(ATTENDANCE_KEY);

        if (!result.error) {
          setAttendanceRecords(result.records);
        }

        setAttendanceStorageError(result.error);
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Close open dialogs with Escape.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedRecord(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const leaveDays = useMemo(
    () => countDays(form.startDate, form.endDate),
    [form.startDate, form.endDate],
  );

  const pendingCount = records.filter(
    (record) => normaliseStatus(record.status) === "pending",
  ).length;

  const approvedCount = records.filter(
    (record) => normaliseStatus(record.status) === "approved",
  ).length;

  const rejectedCount = records.filter(
    (record) => normaliseStatus(record.status) === "rejected",
  ).length;

  const filteredLeaves = records.filter((record) => {
    const term = search.trim().toLowerCase();

    const matchesSearch = [
      getEmployeeName(record),
      getEmployeeId(record),
      getDepartment(record),
      safeText(record.type, ""),
    ].some((value) => value.toLowerCase().includes(term));

    const matchesStatus =
      statusFilter === "All" ||
      normaliseStatus(record.status) === normaliseStatus(statusFilter);

    return matchesSearch && matchesStatus;
  });

  const filteredAttendance = attendanceRecords.filter((record) => {
    const term = search.trim().toLowerCase();

    return [
      getEmployeeName(record),
      getEmployeeId(record),
      getDepartment(record),
    ].some((value) => value.toLowerCase().includes(term));
  });

  function showFeedback(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateAttendanceForm(field, value) {
    setAttendanceForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function submitLeave(event) {
    event.preventDefault();

    if (leaveStorageError) {
      showFeedback(
        "Leave records cannot be changed because the saved data could not be read.",
        "error",
      );
      return;
    }

    const cleanForm = {
      ...form,
      employeeName: form.employeeName.trim(),
      employeeId: form.employeeId.trim(),
      reason: form.reason.trim(),
    };

    if (!cleanForm.employeeName || !cleanForm.employeeId) {
      showFeedback("Enter the employee name and employee ID.", "error");
      return;
    }

    if (
      !departments.includes(cleanForm.department) ||
      !leaveTypes.includes(cleanForm.type)
    ) {
      showFeedback("Select a valid department and leave type.", "error");
      return;
    }

    if (!isValidDate(cleanForm.startDate) || !isValidDate(cleanForm.endDate)) {
      showFeedback("Enter valid leave dates.", "error");
      return;
    }

    if (cleanForm.endDate < cleanForm.startDate || leaveDays < 1) {
      showFeedback(
        "Enter a valid date range containing working days.",
        "error",
      );
      return;
    }

    const now = new Date().toISOString();

    const newRecord = {
      ...cleanForm,
      id: createId(),
      days: leaveDays,
      status: "Pending",
      submittedAt: now,
      history: [
        {
          action: "Leave application submitted",
          date: now,
          by: "HR",
        },
      ],
    };

    const updatedRecords = [newRecord, ...records];

    if (!safeWriteRecords(STORAGE_KEY, updatedRecords)) {
      setLeaveStorageError(true);
      showFeedback(
        "Unable to save the leave application. Check browser storage and try again.",
        "error",
      );
      return;
    }

    setRecords(updatedRecords);
    setForm(createEmptyLeaveForm());
    setShowForm(false);
    showFeedback("Leave application recorded successfully.");
  }

  function submitAttendance(event) {
    event.preventDefault();

    if (attendanceStorageError) {
      showFeedback(
        "Attendance records cannot be changed because the saved data could not be read.",
        "error",
      );
      return;
    }

    const cleanForm = {
      ...attendanceForm,
      employeeName: attendanceForm.employeeName.trim(),
      employeeId: attendanceForm.employeeId.trim(),
      notes: attendanceForm.notes.trim(),
    };

    if (
      !cleanForm.employeeName ||
      !cleanForm.employeeId ||
      !departments.includes(cleanForm.department) ||
      !isValidDate(cleanForm.date)
    ) {
      showFeedback(
        "Complete the employee details and enter a valid date.",
        "error",
      );
      return;
    }

    if (!attendanceStatuses.includes(cleanForm.status)) {
      showFeedback("Select a valid attendance status.", "error");
      return;
    }

    if (
      cleanForm.clockIn &&
      cleanForm.clockOut &&
      cleanForm.clockOut < cleanForm.clockIn
    ) {
      showFeedback(
        "Clock-out time cannot be earlier than clock-in time.",
        "error",
      );
      return;
    }

    const duplicate = attendanceRecords.some(
      (item) =>
        String(item.employeeId || "")
          .trim()
          .toLowerCase() === cleanForm.employeeId.toLowerCase() &&
        item.date === cleanForm.date,
    );

    if (duplicate) {
      showFeedback(
        "An attendance record already exists for this employee on this date.",
        "error",
      );
      return;
    }

    const newRecord = {
      ...cleanForm,
      id: createId(),
      recordedAt: new Date().toISOString(),
    };

    const updatedRecords = [newRecord, ...attendanceRecords];

    if (!safeWriteRecords(ATTENDANCE_KEY, updatedRecords)) {
      setAttendanceStorageError(true);
      showFeedback(
        "Unable to save attendance. Check browser storage and try again.",
        "error",
      );
      return;
    }

    setAttendanceRecords(updatedRecords);
    setAttendanceForm(createEmptyAttendanceForm());
    showFeedback("Attendance record saved successfully.");
  }

  function updateLeaveStatus(id, status) {
    if (leaveStorageError) {
      showFeedback(
        "Leave records cannot be changed because the saved data could not be read.",
        "error",
      );
      return;
    }

    const allowedStatuses = ["Approved", "Rejected"];

    if (!allowedStatuses.includes(status)) return;

    const record = records.find((item) => item.id === id);

    if (!record) {
      showFeedback("The selected application could not be found.", "error");
      return;
    }

    if (normaliseStatus(record.status) !== "pending") {
      showFeedback(
        "This leave application has already been reviewed.",
        "error",
      );
      return;
    }

    const now = new Date().toISOString();

    const historyEntry = {
      action: `Leave application ${status.toLowerCase()}`,
      date: now,
      by: "HR",
    };

    const updatedRecords = records.map((item) =>
      item.id === id
        ? {
            ...item,
            status,
            history: [...getRecordHistory(item), historyEntry],
          }
        : item,
    );

    if (!safeWriteRecords(STORAGE_KEY, updatedRecords)) {
      setLeaveStorageError(true);
      showFeedback(
        "Unable to save the review decision. Please try again.",
        "error",
      );
      return;
    }

    setRecords(updatedRecords);

    setSelectedRecord((previous) =>
      previous?.id === id
        ? {
            ...previous,
            status,
            history: [...getRecordHistory(previous), historyEntry],
          }
        : previous,
    );

    showFeedback(`Leave application ${status.toLowerCase()}.`);
  }

  return (
    <div className="hr-attendance">
      <div className="hra-header">
        <div>
          <span className="hra-eyebrow">PEOPLE MANAGEMENT</span>
          <h2>Attendance & Leave Management</h2>
          <p>
            Maintain employee attendance records and manage leave applications
            across the company.
          </p>
        </div>

        <button
          type="button"
          className="hra-primary"
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
          disabled={leaveStorageError}
        >
          + New Leave Application
        </button>
      </div>

      {leaveStorageError && (
        <div className="hra-message" role="alert">
          Leave records could not be read or cleaned correctly. Leave
          application changes are disabled to protect existing records.
        </div>
      )}

      {attendanceStorageError && (
        <div className="hra-message" role="alert">
          Attendance records could not be read correctly. Attendance changes are
          disabled to protect existing records.
        </div>
      )}

      {message && (
        <div
          className="hra-message"
          role={messageType === "error" ? "alert" : "status"}
          aria-live="polite"
        >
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

      <div className="hra-stats">
        <div className="hra-stat">
          <span>Leave Applications</span>
          <strong>{records.length}</strong>
        </div>

        <div className="hra-stat">
          <span>Pending Approval</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="hra-stat">
          <span>Approved</span>
          <strong>{approvedCount}</strong>
        </div>

        <div className="hra-stat">
          <span>Rejected</span>
          <strong>{rejectedCount}</strong>
        </div>
      </div>

      <div className="hra-panel">
        <div className="hra-tabs" role="tablist" aria-label="HR records">
          <button
            type="button"
            role="tab"
            id="hra-leave-tab"
            aria-selected={activeTab === "leave"}
            aria-controls="hra-leave-panel"
            className={activeTab === "leave" ? "active" : ""}
            onClick={() => setActiveTab("leave")}
          >
            Leave Applications
          </button>

          <button
            type="button"
            role="tab"
            id="hra-attendance-tab"
            aria-selected={activeTab === "attendance"}
            aria-controls="hra-attendance-panel"
            className={activeTab === "attendance" ? "active" : ""}
            onClick={() => setActiveTab("attendance")}
          >
            Daily Attendance
          </button>
        </div>

        <div className="hra-toolbar">
          <input
            type="search"
            aria-label="Search employee records"
            placeholder="Search employee, ID or department..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {activeTab === "leave" && (
            <select
              aria-label="Filter leave applications by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          )}
        </div>

        {activeTab === "leave" ? (
          <div
            id="hra-leave-panel"
            role="tabpanel"
            aria-labelledby="hra-leave-tab"
          >
            <div className="hra-table-wrap">
              <table className="hra-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Leave Type</th>
                    <th>Period</th>
                    <th>Days</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLeaves.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <strong>{getEmployeeName(record)}</strong>
                        <small>{getEmployeeId(record)}</small>
                      </td>

                      <td>{getDepartment(record)}</td>
                      <td>{safeText(record.type)}</td>

                      <td>
                        {safeText(record.startDate)}
                        <small>to {safeText(record.endDate)}</small>
                      </td>

                      <td>
                        {Number.isFinite(Number(record.days))
                          ? record.days
                          : "—"}
                      </td>

                      <td>
                        <span
                          className={`hra-status ${normaliseStatus(
                            record.status,
                          ).replace(/\s+/g, "-")}`}
                        >
                          {formatStatus(record.status)}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="hra-view"
                          onClick={() => setSelectedRecord(record)}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredLeaves.length === 0 && (
                <div className="hra-empty">No leave applications found.</div>
              )}
            </div>
          </div>
        ) : (
          <div
            id="hra-attendance-panel"
            role="tabpanel"
            aria-labelledby="hra-attendance-tab"
          >
            <form className="hra-attendance-form" onSubmit={submitAttendance}>
              <h3>Record Daily Attendance</h3>

              <div className="hra-form-grid">
                <label>
                  Employee Name *
                  <input
                    value={attendanceForm.employeeName}
                    onChange={(event) =>
                      updateAttendanceForm("employeeName", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    value={attendanceForm.employeeId}
                    onChange={(event) =>
                      updateAttendanceForm("employeeId", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Department *
                  <select
                    value={attendanceForm.department}
                    onChange={(event) =>
                      updateAttendanceForm("department", event.target.value)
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
                  Date *
                  <input
                    type="date"
                    value={attendanceForm.date}
                    onChange={(event) =>
                      updateAttendanceForm("date", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Clock In
                  <input
                    type="time"
                    value={attendanceForm.clockIn}
                    onChange={(event) =>
                      updateAttendanceForm("clockIn", event.target.value)
                    }
                  />
                </label>

                <label>
                  Clock Out
                  <input
                    type="time"
                    value={attendanceForm.clockOut}
                    onChange={(event) =>
                      updateAttendanceForm("clockOut", event.target.value)
                    }
                  />
                </label>

                <label>
                  Attendance Status
                  <select
                    value={attendanceForm.status}
                    onChange={(event) =>
                      updateAttendanceForm("status", event.target.value)
                    }
                  >
                    {attendanceStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Notes
                  <input
                    value={attendanceForm.notes}
                    onChange={(event) =>
                      updateAttendanceForm("notes", event.target.value)
                    }
                    placeholder="Optional notes"
                  />
                </label>
              </div>

              <button
                className="hra-primary"
                type="submit"
                disabled={attendanceStorageError}
              >
                Save Attendance
              </button>
            </form>

            <div className="hra-table-wrap">
              <table className="hra-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Date</th>
                    <th>Clock In</th>
                    <th>Clock Out</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAttendance.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <strong>{getEmployeeName(record)}</strong>
                        <small>{getEmployeeId(record)}</small>
                      </td>

                      <td>{getDepartment(record)}</td>
                      <td>{safeText(record.date)}</td>
                      <td>{safeText(record.clockIn)}</td>
                      <td>{safeText(record.clockOut)}</td>

                      <td>
                        <span
                          className={`hra-status ${normaliseStatus(
                            record.status,
                          ).replace(/\s+/g, "-")}`}
                        >
                          {formatStatus(record.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredAttendance.length === 0 && (
                <div className="hra-empty">No attendance records found.</div>
              )}
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <div
          className="hra-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div
            className="hra-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hra-leave-modal-title"
          >
            <div className="hra-modal-heading">
              <div>
                <span className="hra-eyebrow">HUMAN RESOURCES</span>
                <h3 id="hra-leave-modal-title">New Leave Application</h3>
              </div>

              <button
                className="hra-close"
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close leave application"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitLeave}>
              <div className="hra-form-grid">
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
                  Leave Type
                  <select
                    value={form.type}
                    onChange={(event) => updateForm("type", event.target.value)}
                  >
                    {leaveTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Start Date *
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(event) =>
                      updateForm("startDate", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  End Date *
                  <input
                    type="date"
                    min={form.startDate || undefined}
                    value={form.endDate}
                    onChange={(event) =>
                      updateForm("endDate", event.target.value)
                    }
                    required
                  />
                </label>

                <label className="hra-full">
                  Reason / Additional Information
                  <textarea
                    rows="3"
                    value={form.reason}
                    onChange={(event) =>
                      updateForm("reason", event.target.value)
                    }
                    placeholder="Enter the reason for this leave application..."
                  />
                </label>
              </div>

              <div className="hra-days-preview">
                Requested working days: <strong>{leaveDays}</strong>
              </div>

              <div className="hra-modal-actions">
                <button
                  className="hra-secondary"
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  className="hra-primary"
                  type="submit"
                  disabled={leaveStorageError}
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div
          className="hra-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRecord(null);
            }
          }}
        >
          <div
            className="hra-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hra-review-modal-title"
          >
            <div className="hra-modal-heading">
              <div>
                <span className="hra-eyebrow">APPLICATION REVIEW</span>
                <h3 id="hra-review-modal-title">
                  {getEmployeeName(selectedRecord)}
                </h3>
              </div>

              <button
                className="hra-close"
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close application review"
              >
                ×
              </button>
            </div>

            <div className="hra-detail-grid">
              <div>
                <span>Employee ID</span>
                <strong>{getEmployeeId(selectedRecord)}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{getDepartment(selectedRecord)}</strong>
              </div>

              <div>
                <span>Leave Type</span>
                <strong>{safeText(selectedRecord.type)}</strong>
              </div>

              <div>
                <span>Requested Days</span>
                <strong>
                  {Number.isFinite(Number(selectedRecord.days))
                    ? selectedRecord.days
                    : "—"}
                </strong>
              </div>

              <div>
                <span>Start Date</span>
                <strong>{safeText(selectedRecord.startDate)}</strong>
              </div>

              <div>
                <span>End Date</span>
                <strong>{safeText(selectedRecord.endDate)}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{formatStatus(selectedRecord.status)}</strong>
              </div>
            </div>

            <div className="hra-reason">
              <strong>Reason / Additional Information</strong>
              <p>{safeText(selectedRecord.reason, "No reason provided.")}</p>
            </div>

            <div className="hra-history">
              <h4>Application History</h4>

              {getRecordHistory(selectedRecord).length > 0 ? (
                getRecordHistory(selectedRecord).map((item, index) => (
                  <p key={`${item.date || "history"}-${index}`}>
                    {safeText(item.action, "Application updated")}
                    {" — "}
                    {item.date && !Number.isNaN(Date.parse(item.date))
                      ? new Date(item.date).toLocaleString()
                      : "Date unavailable"}
                  </p>
                ))
              ) : (
                <p>No application history is available.</p>
              )}
            </div>

            {normaliseStatus(selectedRecord.status) === "pending" && (
              <div className="hra-modal-actions">
                <button
                  className="hra-secondary"
                  type="button"
                  onClick={() =>
                    updateLeaveStatus(selectedRecord.id, "Rejected")
                  }
                  disabled={leaveStorageError}
                >
                  Reject
                </button>

                <button
                  className="hra-primary"
                  type="button"
                  onClick={() =>
                    updateLeaveStatus(selectedRecord.id, "Approved")
                  }
                  disabled={leaveStorageError}
                >
                  Approve Leave
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AttendanceLeave;
