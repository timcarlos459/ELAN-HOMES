import { useEffect, useMemo, useState } from "react";
import "./EmployeeRelations.css";

const STORAGE_KEY = "elanHREmployeeRelations";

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

const initialCases = [
  {
    id: 1,
    reference: "HR-CASE-001",
    employeeName: "Sample Employee",
    employeeId: "ELAN-001",
    department: "Human Resources",
    caseType: "Workplace Concern",
    subject: "Workplace communication concern",
    description: "Sample confidential employee relations record.",
    priority: "Medium",
    status: "Under Review",
    assignedTo: "HR Manager",
    openedDate: "2026-12-04",
    resolution: "",
    history: [],
    createdAt: new Date().toISOString(),
  },
];

function readCases() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialCases;
  } catch {
    return initialCases;
  }
}

function EmployeeRelations() {
  const [cases, setCases] = useState(readCases);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [message, setMessage] = useState("");

  const emptyForm = {
    employeeName: "",
    employeeId: "",
    department: "",
    caseType: "Workplace Concern",
    subject: "",
    description: "",
    priority: "Medium",
    assignedTo: "",
    openedDate: new Date().toISOString().slice(0, 10),
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  }, [cases]);

  const openCases = cases.filter(
    (item) => !["Resolved", "Closed"].includes(item.status),
  ).length;

  const urgentCases = cases.filter(
    (item) =>
      item.priority === "Urgent" &&
      !["Resolved", "Closed"].includes(item.status),
  ).length;

  const resolvedCases = cases.filter(
    (item) => item.status === "Resolved",
  ).length;

  const filteredCases = useMemo(() => {
    const term = search.toLowerCase();

    return cases.filter((item) => {
      const matchesSearch =
        item.reference.toLowerCase().includes(term) ||
        item.employeeName.toLowerCase().includes(term) ||
        item.employeeId.toLowerCase().includes(term) ||
        item.subject.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesType = typeFilter === "All" || item.caseType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [cases, search, statusFilter, typeFilter]);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function submitCase(event) {
    event.preventDefault();

    if (
      !form.employeeName.trim() ||
      !form.employeeId.trim() ||
      !form.department ||
      !form.subject.trim() ||
      !form.description.trim() ||
      !form.assignedTo.trim()
    ) {
      setMessage("Complete all required case details.");
      return;
    }

    const now = new Date().toISOString();

    const newCase = {
      ...form,
      id: Date.now(),
      reference: `HR-CASE-${Date.now().toString().slice(-6)}`,
      status: "Open",
      resolution: "",
      history: [
        {
          action: "Employee relations case opened",
          date: now,
          by: form.assignedTo,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setCases((previous) => [newCase, ...previous]);
    setForm(emptyForm);
    setShowForm(false);
    setMessage("Employee relations case created.");
  }

  function updateSelectedCase(field, value) {
    setSelectedCase((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function saveCaseChanges() {
    if (!selectedCase) return;

    if (
      ["Resolved", "Closed"].includes(selectedCase.status) &&
      !selectedCase.resolution.trim()
    ) {
      setMessage("Add a resolution note before resolving or closing a case.");
      return;
    }

    const now = new Date().toISOString();

    const updatedCase = {
      ...selectedCase,
      updatedAt: now,
      history: [
        ...(selectedCase.history || []),
        {
          action: `Case updated: ${selectedCase.status}`,
          date: now,
          by: selectedCase.assignedTo,
        },
      ],
    };

    setCases((previous) =>
      previous.map((item) => (item.id === updatedCase.id ? updatedCase : item)),
    );

    setSelectedCase(updatedCase);
    setMessage("Employee relations case updated.");
  }

  return (
    <div className="hr-relations">
      <div className="hre-header">
        <div>
          <span className="hre-eyebrow">
            EMPLOYEE WELLBEING & WORKPLACE MATTERS
          </span>
          <h2>Employee Relations & Cases</h2>
          <p>
            Record, review and manage confidential workplace concerns,
            grievances and employee relations matters.
          </p>
        </div>

        <button
          className="hre-primary"
          onClick={() => {
            setMessage("");
            setForm(emptyForm);
            setShowForm(true);
          }}
        >
          + Open New Case
        </button>
      </div>

      {message && (
        <div className="hre-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      <div className="hre-notice">
        <strong>Confidential employee information</strong>
        <p>
          Employee relations records should only be accessed by authorised
          personnel. Share information with another department only when
          necessary and authorised. This frontend workspace does not yet enforce
          backend access restrictions.
        </p>
      </div>

      <div className="hre-stats">
        <div className="hre-stat">
          <span>Total Cases</span>
          <strong>{cases.length}</strong>
        </div>
        <div className="hre-stat">
          <span>Open Cases</span>
          <strong>{openCases}</strong>
        </div>
        <div className="hre-stat">
          <span>Urgent Cases</span>
          <strong>{urgentCases}</strong>
        </div>
        <div className="hre-stat">
          <span>Resolved Cases</span>
          <strong>{resolvedCases}</strong>
        </div>
      </div>

      <div className="hre-panel">
        <div className="hre-panel-heading">
          <div>
            <h3>Employee Relations Register</h3>
            <p>Workplace concerns and case management records.</p>
          </div>
        </div>

        <div className="hre-filters">
          <input
            type="search"
            placeholder="Search employee, case reference or subject..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Open">Open</option>
            <option value="Under Review">Under Review</option>
            <option value="Awaiting Response">Awaiting Response</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All case types</option>
            <option value="Workplace Concern">Workplace Concern</option>
            <option value="Grievance">Grievance</option>
            <option value="Disciplinary Matter">Disciplinary Matter</option>
            <option value="Harassment Report">Harassment Report</option>
            <option value="Workplace Conflict">Workplace Conflict</option>
            <option value="Welfare Concern">Welfare Concern</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="hre-table-wrap">
          <table className="hre-table">
            <thead>
              <tr>
                <th>Case Reference</th>
                <th>Employee</th>
                <th>Case Type</th>
                <th>Priority</th>
                <th>Date Opened</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredCases.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.reference}</strong>
                    <small>{item.subject}</small>
                  </td>
                  <td>
                    <strong>{item.employeeName}</strong>
                    <small>{item.employeeId}</small>
                  </td>
                  <td>{item.caseType}</td>
                  <td>
                    <span
                      className={`hre-priority ${item.priority
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {item.priority}
                    </span>
                  </td>
                  <td>{item.openedDate || "Not set"}</td>
                  <td>
                    <span
                      className={`hre-status ${item.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="hre-view"
                      onClick={() => {
                        setMessage("");
                        setSelectedCase({ ...item });
                      }}
                    >
                      View Case
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredCases.length === 0 && (
            <div className="hre-empty">No employee relations cases found.</div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="hre-overlay">
          <div className="hre-modal">
            <div className="hre-modal-heading">
              <div>
                <span className="hre-eyebrow">CONFIDENTIAL RECORD</span>
                <h3>Open Employee Relations Case</h3>
              </div>
              <button className="hre-close" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <form onSubmit={submitCase}>
              <div className="hre-form-grid">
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
                  Case Type *
                  <select
                    value={form.caseType}
                    onChange={(event) =>
                      updateForm("caseType", event.target.value)
                    }
                  >
                    <option>Workplace Concern</option>
                    <option>Grievance</option>
                    <option>Disciplinary Matter</option>
                    <option>Harassment Report</option>
                    <option>Workplace Conflict</option>
                    <option>Welfare Concern</option>
                    <option>Other</option>
                  </select>
                </label>

                <label className="hre-full">
                  Case Subject *
                  <input
                    value={form.subject}
                    onChange={(event) =>
                      updateForm("subject", event.target.value)
                    }
                    required
                  />
                </label>

                <label className="hre-full">
                  Case Description *
                  <textarea
                    rows="5"
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Record relevant facts and the concern raised..."
                    required
                  />
                </label>

                <label>
                  Priority
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      updateForm("priority", event.target.value)
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Urgent</option>
                  </select>
                </label>

                <label>
                  Date Opened
                  <input
                    type="date"
                    value={form.openedDate}
                    onChange={(event) =>
                      updateForm("openedDate", event.target.value)
                    }
                  />
                </label>

                <label className="hre-full">
                  Assigned HR Officer *
                  <input
                    value={form.assignedTo}
                    onChange={(event) =>
                      updateForm("assignedTo", event.target.value)
                    }
                    required
                  />
                </label>
              </div>

              <div className="hre-modal-actions">
                <button
                  type="button"
                  className="hre-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="hre-primary">
                  Save Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCase && (
        <div className="hre-overlay">
          <div className="hre-modal hre-case-modal">
            <div className="hre-modal-heading">
              <div>
                <span className="hre-eyebrow">CASE DETAILS</span>
                <h3>{selectedCase.reference}</h3>
                <p>
                  {selectedCase.employeeName} · {selectedCase.employeeId}
                </p>
              </div>
              <button
                className="hre-close"
                onClick={() => setSelectedCase(null)}
              >
                ×
              </button>
            </div>

            <div className="hre-detail-grid">
              <div>
                <span>Department</span>
                <strong>{selectedCase.department}</strong>
              </div>
              <div>
                <span>Case Type</span>
                <strong>{selectedCase.caseType}</strong>
              </div>
              <div>
                <span>Priority</span>
                <strong>{selectedCase.priority}</strong>
              </div>
              <div>
                <span>Date Opened</span>
                <strong>{selectedCase.openedDate}</strong>
              </div>
              <div className="hre-detail-full">
                <span>Subject</span>
                <strong>{selectedCase.subject}</strong>
              </div>
              <div className="hre-detail-full">
                <span>Description</span>
                <p>{selectedCase.description}</p>
              </div>
            </div>

            <div className="hre-edit-section">
              <label>
                Assigned HR Officer
                <input
                  value={selectedCase.assignedTo}
                  onChange={(event) =>
                    updateSelectedCase("assignedTo", event.target.value)
                  }
                />
              </label>

              <label>
                Case Status
                <select
                  value={selectedCase.status}
                  onChange={(event) =>
                    updateSelectedCase("status", event.target.value)
                  }
                >
                  <option>Open</option>
                  <option>Under Review</option>
                  <option>Awaiting Response</option>
                  <option>Resolved</option>
                  <option>Closed</option>
                </select>
              </label>

              <label>
                Resolution / Action Taken
                <textarea
                  rows="4"
                  value={selectedCase.resolution}
                  onChange={(event) =>
                    updateSelectedCase("resolution", event.target.value)
                  }
                  placeholder="Record actions taken and resolution..."
                />
              </label>
            </div>

            <div className="hre-history">
              <h4>Case Activity History</h4>
              {(selectedCase.history || []).map((item, index) => (
                <p key={index}>
                  {item.action} — {new Date(item.date).toLocaleString()}
                  {item.by ? ` · ${item.by}` : ""}
                </p>
              ))}
            </div>

            <div className="hre-modal-actions">
              <button
                className="hre-secondary"
                onClick={() => setSelectedCase(null)}
              >
                Close
              </button>
              <button className="hre-primary" onClick={saveCaseChanges}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeeRelations;
