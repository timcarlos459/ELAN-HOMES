import { useEffect, useMemo, useState } from "react";
import "./AttendanceLeave.css";

const STORAGE_KEY = "elanHRAttendanceLeave";

const initialRecords = [
  {
    id: 1,
    employeeName: "Sample Employee",
    employeeId: "ELAN-001",
    department: "Human Resources",
    type: "Annual Leave",
    startDate: "2026-12-10",
    endDate: "2026-12-15",
    days: 4,
    reason: "Personal leave",
    status: "Pending",
    submittedAt: new Date().toISOString(),
    history: [],
  },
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

const leaveTypes = [
  "Annual Leave",
  "Sick Leave",
  "Compassionate Leave",
  "Maternity Leave",
  "Paternity Leave",
  "Unpaid Leave",
  "Other",
];

function readRecords() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialRecords;
  } catch {
    return initialRecords;
  }
}

function countDays(start, end) {
  if (!start || !end || end < start) return 0;

  let count = 0;
  const date = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);

  while (date <= last) {
    const day = date.getDay();
    if (day !== 0 && day !== 6) count += 1;
    date.setDate(date.getDate() + 1);
  }

  return count;
}

function AttendanceLeave() {
  const [records, setRecords] = useState(readRecords);
  const [activeTab, setActiveTab] = useState("leave");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    employeeName: "",
    employeeId: "",
    department: "",
    type: "Annual Leave",
    startDate: "",
    endDate: "",
    reason: "",
  });

  const [attendanceForm, setAttendanceForm] = useState({
    employeeName: "",
    employeeId: "",
    department: "",
    date: new Date().toISOString().slice(0, 10),
    clockIn: "",
    clockOut: "",
    status: "Present",
    notes: "",
  });

  const [attendanceRecords, setAttendanceRecords] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`${STORAGE_KEY}_daily`) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem(
      `${STORAGE_KEY}_daily`,
      JSON.stringify(attendanceRecords),
    );
  }, [attendanceRecords]);

  const leaveDays = useMemo(
    () => countDays(form.startDate, form.endDate),
    [form.startDate, form.endDate],
  );

  const pendingCount = records.filter(
    (record) => record.status === "Pending",
  ).length;

  const approvedCount = records.filter(
    (record) => record.status === "Approved",
  ).length;

  const rejectedCount = records.filter(
    (record) => record.status === "Rejected",
  ).length;

  const filteredLeaves = records.filter((record) => {
    const term = search.toLowerCase();

    const matchesSearch =
      record.employeeName.toLowerCase().includes(term) ||
      record.employeeId.toLowerCase().includes(term) ||
      record.department.toLowerCase().includes(term);

    const matchesStatus =
      statusFilter === "All" || record.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const filteredAttendance = attendanceRecords.filter((record) => {
    const term = search.toLowerCase();

    return (
      record.employeeName.toLowerCase().includes(term) ||
      record.employeeId.toLowerCase().includes(term) ||
      record.department.toLowerCase().includes(term)
    );
  });

  function updateForm(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function updateAttendanceForm(field, value) {
    setAttendanceForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function submitLeave(event) {
    event.preventDefault();

    if (!form.employeeName.trim() || !form.employeeId.trim()) {
      setMessage("Enter the employee name and employee ID.");
      return;
    }

    if (!form.department || !form.startDate || !form.endDate) {
      setMessage("Complete all required leave details.");
      return;
    }

    if (form.endDate < form.startDate || leaveDays < 1) {
      setMessage("Enter a valid date range containing working days.");
      return;
    }

    const newRecord = {
      ...form,
      id: Date.now(),
      days: leaveDays,
      status: "Pending",
      submittedAt: new Date().toISOString(),
      history: [
        {
          action: "Leave application submitted",
          date: new Date().toISOString(),
          by: "HR",
        },
      ],
    };

    setRecords((previous) => [newRecord, ...previous]);
    setForm({
      employeeName: "",
      employeeId: "",
      department: "",
      type: "Annual Leave",
      startDate: "",
      endDate: "",
      reason: "",
    });
    setShowForm(false);
    setMessage("Leave application recorded successfully.");
  }

  function submitAttendance(event) {
    event.preventDefault();

    if (
      !attendanceForm.employeeName.trim() ||
      !attendanceForm.employeeId.trim() ||
      !attendanceForm.department ||
      !attendanceForm.date
    ) {
      setMessage("Complete the required employee attendance details.");
      return;
    }

    if (
      attendanceForm.clockIn &&
      attendanceForm.clockOut &&
      attendanceForm.clockOut < attendanceForm.clockIn
    ) {
      setMessage("Clock-out time cannot be earlier than clock-in time.");
      return;
    }

    const newRecord = {
      ...attendanceForm,
      id: Date.now(),
      recordedAt: new Date().toISOString(),
    };

    setAttendanceRecords((previous) => [
      newRecord,
      ...previous.filter(
        (item) =>
          !(
            item.employeeId === newRecord.employeeId &&
            item.date === newRecord.date
          ),
      ),
    ]);

    setAttendanceForm({
      employeeName: "",
      employeeId: "",
      department: "",
      date: new Date().toISOString().slice(0, 10),
      clockIn: "",
      clockOut: "",
      status: "Present",
      notes: "",
    });

    setMessage("Attendance record saved successfully.");
  }

  function updateLeaveStatus(id, status) {
    const record = records.find((item) => item.id === id);
    if (!record) return;

    const historyEntry = {
      action: `Leave application ${status.toLowerCase()}`,
      date: new Date().toISOString(),
      by: "HR",
    };

    setRecords((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              history: [...(item.history || []), historyEntry],
            }
          : item,
      ),
    );

    setSelectedRecord((previous) =>
      previous?.id === id
        ? {
            ...previous,
            status,
            history: [...(previous.history || []), historyEntry],
          }
        : previous,
    );

    setMessage(`Leave application ${status.toLowerCase()}.`);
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
          className="hra-primary"
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
        >
          + New Leave Application
        </button>
      </div>

      {message && (
        <div className="hra-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>×</button>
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
        <div className="hra-tabs">
          <button
            className={activeTab === "leave" ? "active" : ""}
            onClick={() => setActiveTab("leave")}
          >
            Leave Applications
          </button>
          <button
            className={activeTab === "attendance" ? "active" : ""}
            onClick={() => setActiveTab("attendance")}
          >
            Daily Attendance
          </button>
        </div>

        <div className="hra-toolbar">
          <input
            type="search"
            placeholder="Search employee, ID or department..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {activeTab === "leave" && (
            <select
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
                      <strong>{record.employeeName}</strong>
                      <small>{record.employeeId}</small>
                    </td>
                    <td>{record.department}</td>
                    <td>{record.type}</td>
                    <td>
                      {record.startDate}
                      <small>to {record.endDate}</small>
                    </td>
                    <td>{record.days}</td>
                    <td>
                      <span
                        className={`hra-status ${record.status.toLowerCase()}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <button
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
        ) : (
          <>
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
                      <option key={department}>{department}</option>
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
                    <option>Present</option>
                    <option>Absent</option>
                    <option>Late</option>
                    <option>Half Day</option>
                    <option>Off Duty</option>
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

              <button className="hra-primary" type="submit">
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
                        <strong>{record.employeeName}</strong>
                        <small>{record.employeeId}</small>
                      </td>
                      <td>{record.department}</td>
                      <td>{record.date}</td>
                      <td>{record.clockIn || "—"}</td>
                      <td>{record.clockOut || "—"}</td>
                      <td>
                        <span
                          className={`hra-status ${record.status
                            .toLowerCase()
                            .replace(" ", "-")}`}
                        >
                          {record.status}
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
          </>
        )}
      </div>

      {showForm && (
        <div
          className="hra-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowForm(false);
          }}
        >
          <div className="hra-modal">
            <div className="hra-modal-heading">
              <div>
                <span className="hra-eyebrow">HUMAN RESOURCES</span>
                <h3>New Leave Application</h3>
              </div>
              <button
                className="hra-close"
                onClick={() => setShowForm(false)}
                type="button"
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
                      <option key={department}>{department}</option>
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
                      <option key={type}>{type}</option>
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
                <button className="hra-primary" type="submit">
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div className="hra-overlay">
          <div className="hra-modal">
            <div className="hra-modal-heading">
              <div>
                <span className="hra-eyebrow">APPLICATION REVIEW</span>
                <h3>{selectedRecord.employeeName}</h3>
              </div>
              <button
                className="hra-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="hra-detail-grid">
              <div>
                <span>Employee ID</span>
                <strong>{selectedRecord.employeeId}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>
              <div>
                <span>Leave Type</span>
                <strong>{selectedRecord.type}</strong>
              </div>
              <div>
                <span>Requested Days</span>
                <strong>{selectedRecord.days}</strong>
              </div>
              <div>
                <span>Start Date</span>
                <strong>{selectedRecord.startDate}</strong>
              </div>
              <div>
                <span>End Date</span>
                <strong>{selectedRecord.endDate}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{selectedRecord.status}</strong>
              </div>
            </div>

            <div className="hra-reason">
              <strong>Reason / Additional Information</strong>
              <p>{selectedRecord.reason || "No reason provided."}</p>
            </div>

            <div className="hra-history">
              <h4>Application History</h4>
              {(selectedRecord.history || []).map((item, index) => (
                <p key={index}>
                  {item.action} — {new Date(item.date).toLocaleString()}
                </p>
              ))}
            </div>

            {selectedRecord.status === "Pending" && (
              <div className="hra-modal-actions">
                <button
                  className="hra-secondary"
                  onClick={() =>
                    updateLeaveStatus(selectedRecord.id, "Rejected")
                  }
                >
                  Reject
                </button>
                <button
                  className="hra-primary"
                  onClick={() =>
                    updateLeaveStatus(selectedRecord.id, "Approved")
                  }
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
