import { useEffect, useState } from "react";
import "./RegulatoryCompliance.css";

const STORAGE_KEY = "elanLegalRegulatoryCompliance";

const departments = [
  "Legal & Compliance",
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
];

const initialRecords = [
  {
    id: "REG-001",
    requirement: "Business registration records review",
    category: "Corporate Governance",
    authority: "Business Registration Service",
    department: "Legal & Compliance",
    description: "Maintain and review relevant company registration records.",
    responsible: "Legal Department",
    dueDate: "2027-01-15",
    reviewDate: "2026-12-01",
    status: "Under Review",
    priority: "High",
    evidenceReference: "CORP-001",
    actionRequired: "Review company records and identify any required updates.",
    notes:
      "Sample tracking entry. Confirm requirements with the relevant authority.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "REG-002",
    requirement: "Personal data protection review",
    category: "Data Protection",
    authority: "Office of the Data Protection Commissioner",
    department: "Technology & IT",
    description:
      "Review personal data handling practices and relevant obligations.",
    responsible: "Technology & IT",
    dueDate: "2027-02-15",
    reviewDate: "2026-12-02",
    status: "Pending",
    priority: "Critical",
    evidenceReference: "DATA-001",
    actionRequired:
      "Document data handling practices and identify review actions.",
    notes:
      "Sample tracking entry. Legal applicability requires proper assessment.",
    createdAt: new Date().toISOString(),
  },
];

const categories = [
  "Corporate Governance",
  "Business Registration",
  "Tax & Financial",
  "Employment & Labour",
  "Data Protection",
  "Consumer Protection",
  "Property & Accommodation",
  "Licensing & Permits",
  "Health & Safety",
  "Other",
];

const emptyForm = {
  requirement: "",
  category: "Corporate Governance",
  authority: "",
  department: "Legal & Compliance",
  description: "",
  responsible: "",
  dueDate: "",
  reviewDate: "",
  status: "Pending",
  priority: "Medium",
  evidenceReference: "",
  actionRequired: "",
  notes: "",
};

function RegulatoryCompliance() {
  const [records, setRecords] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialRecords;
    } catch {
      return initialRecords;
    }
  });

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const today = new Date().toISOString().slice(0, 10);

  const getEffectiveStatus = (record) => {
    if (
      record.dueDate &&
      record.dueDate < today &&
      !["Completed", "Not Applicable"].includes(record.status)
    ) {
      return "Overdue";
    }

    return record.status;
  };

  const filteredRecords = records.filter((record) => {
    const text = [
      record.requirement,
      record.authority,
      record.department,
      record.responsible,
      record.evidenceReference,
    ]
      .join(" ")
      .toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (statusFilter === "All" || getEffectiveStatus(record) === statusFilter) &&
      (priorityFilter === "All" || record.priority === priorityFilter)
    );
  });

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const openNewForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  const openEditForm = (record) => {
    setForm({ ...emptyForm, ...record });
    setEditingId(record.id);
    setSelectedRecord(null);
    setShowForm(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.requirement.trim() || !form.authority.trim()) {
      alert("Enter the compliance requirement and relevant authority.");
      return;
    }

    if (form.dueDate && form.reviewDate && form.reviewDate > form.dueDate) {
      alert("The review date cannot be after the compliance due date.");
      return;
    }

    if (editingId) {
      setRecords((previous) =>
        previous.map((record) =>
          record.id === editingId
            ? {
                ...record,
                ...form,
                updatedAt: new Date().toISOString(),
              }
            : record,
        ),
      );
    } else {
      setRecords((previous) => [
        {
          ...form,
          id: `REG-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...previous,
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const updateStatus = (record, status) => {
    setRecords((previous) =>
      previous.map((item) =>
        item.id === record.id
          ? {
              ...item,
              status,
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );

    setSelectedRecord((previous) =>
      previous?.id === record.id ? { ...previous, status } : previous,
    );
  };

  const deleteRecord = (id) => {
    if (!window.confirm("Remove this compliance register entry?")) return;

    setRecords((previous) => previous.filter((record) => record.id !== id));
    setSelectedRecord(null);
  };

  const statusClass = (status) => status.toLowerCase().replace(/\s+/g, "-");

  const overdueCount = records.filter(
    (record) => getEffectiveStatus(record) === "Overdue",
  ).length;

  const completedCount = records.filter(
    (record) => record.status === "Completed",
  ).length;

  const pendingCount = records.filter(
    (record) =>
      ["Pending", "Under Review"].includes(record.status) &&
      getEffectiveStatus(record) !== "Overdue",
  ).length;

  return (
    <div className="lrc-page">
      <div className="lrc-header">
        <div>
          <span className="lrc-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Regulatory Compliance</h1>
          <p>
            Monitor regulatory obligations, compliance reviews and corrective
            actions across ÉLAN HOMES.
          </p>
        </div>

        <button className="lrc-primary-button" onClick={openNewForm}>
          + Add Requirement
        </button>
      </div>

      <div className="lrc-notice">
        <strong>Compliance tracking notice</strong>
        <p>
          This register helps organise internal compliance reviews. It does not
          establish that a requirement applies to the company or certify legal
          compliance. Confirm applicable obligations, deadlines and filings with
          the relevant authorities and qualified professionals.
        </p>
      </div>

      <div className="lrc-stats">
        <article>
          <span>Total Requirements</span>
          <strong>{records.length}</strong>
        </article>
        <article>
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </article>
        <article>
          <span>Pending Review</span>
          <strong>{pendingCount}</strong>
        </article>
        <article>
          <span>Overdue</span>
          <strong>{overdueCount}</strong>
        </article>
      </div>

      <section className="lrc-panel">
        <div className="lrc-panel-heading">
          <div>
            <h2>Compliance Register</h2>
            <p>Track requirements, ownership and review progress.</p>
          </div>
          <span>{filteredRecords.length} records</span>
        </div>

        <div className="lrc-filters">
          <input
            type="search"
            placeholder="Search requirements, authority or department..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option>Pending</option>
            <option>Under Review</option>
            <option>Completed</option>
            <option>Overdue</option>
            <option>Not Applicable</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
          >
            <option value="All">All Priorities</option>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>
        </div>

        <div className="lrc-table-wrapper">
          <table className="lrc-table">
            <thead>
              <tr>
                <th>Requirement</th>
                <th>Category</th>
                <th>Department</th>
                <th>Responsible</th>
                <th>Due Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => {
                const status = getEffectiveStatus(record);

                return (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.requirement}</strong>
                      <small>{record.id}</small>
                    </td>
                    <td>{record.category}</td>
                    <td>{record.department}</td>
                    <td>{record.responsible || "Not assigned"}</td>
                    <td>{record.dueDate || "Not set"}</td>
                    <td>
                      <span
                        className={`lrc-priority ${statusClass(record.priority)}`}
                      >
                        {record.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`lrc-status ${statusClass(status)}`}>
                        {status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="lrc-view-button"
                        onClick={() => setSelectedRecord(record)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="8" className="lrc-empty">
                    No matching compliance requirements found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="lrc-backdrop">
          <form className="lrc-modal" onSubmit={handleSubmit}>
            <div className="lrc-modal-heading">
              <div>
                <span className="lrc-eyebrow">COMPLIANCE REGISTER</span>
                <h2>{editingId ? "Edit Requirement" : "Add Requirement"}</h2>
              </div>
              <button
                type="button"
                className="lrc-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <div className="lrc-form-grid">
              <label>
                Requirement *
                <input
                  value={form.requirement}
                  onChange={(event) =>
                    updateField("requirement", event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Relevant Authority *
                <input
                  value={form.authority}
                  onChange={(event) =>
                    updateField("authority", event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label>
                Responsible Department
                <select
                  value={form.department}
                  onChange={(event) =>
                    updateField("department", event.target.value)
                  }
                >
                  {departments.map((department) => (
                    <option key={department}>{department}</option>
                  ))}
                </select>
              </label>

              <label>
                Responsible Person / Team
                <input
                  value={form.responsible}
                  onChange={(event) =>
                    updateField("responsible", event.target.value)
                  }
                />
              </label>

              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={(event) =>
                    updateField("priority", event.target.value)
                  }
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>
              </label>

              <label>
                Due Date
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    updateField("dueDate", event.target.value)
                  }
                />
              </label>

              <label>
                Next Review Date
                <input
                  type="date"
                  value={form.reviewDate}
                  onChange={(event) =>
                    updateField("reviewDate", event.target.value)
                  }
                />
              </label>

              <label>
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    updateField("status", event.target.value)
                  }
                >
                  <option>Pending</option>
                  <option>Under Review</option>
                  <option>Completed</option>
                  <option>Not Applicable</option>
                </select>
              </label>

              <label>
                Evidence Reference
                <input
                  value={form.evidenceReference}
                  onChange={(event) =>
                    updateField("evidenceReference", event.target.value)
                  }
                  placeholder="Document or record reference"
                />
              </label>

              <label className="lrc-full-width">
                Description
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                />
              </label>

              <label className="lrc-full-width">
                Required Corrective Action
                <textarea
                  rows="3"
                  value={form.actionRequired}
                  onChange={(event) =>
                    updateField("actionRequired", event.target.value)
                  }
                />
              </label>

              <label className="lrc-full-width">
                Internal Notes
                <textarea
                  rows="3"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                />
              </label>
            </div>

            <div className="lrc-modal-actions">
              <button
                type="button"
                className="lrc-secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="lrc-primary-button">
                {editingId ? "Save Changes" : "Save Requirement"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div className="lrc-backdrop">
          <div className="lrc-modal lrc-detail-modal">
            <div className="lrc-modal-heading">
              <div>
                <span className="lrc-eyebrow">COMPLIANCE DETAILS</span>
                <h2>{selectedRecord.requirement}</h2>
              </div>
              <button
                className="lrc-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="lrc-detail-grid">
              <div>
                <span>Record ID</span>
                <strong>{selectedRecord.id}</strong>
              </div>
              <div>
                <span>Authority</span>
                <strong>{selectedRecord.authority}</strong>
              </div>
              <div>
                <span>Category</span>
                <strong>{selectedRecord.category}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>
              <div>
                <span>Responsible</span>
                <strong>{selectedRecord.responsible || "Not assigned"}</strong>
              </div>
              <div>
                <span>Priority</span>
                <strong>{selectedRecord.priority}</strong>
              </div>
              <div>
                <span>Due Date</span>
                <strong>{selectedRecord.dueDate || "Not set"}</strong>
              </div>
              <div>
                <span>Next Review</span>
                <strong>{selectedRecord.reviewDate || "Not set"}</strong>
              </div>
              <div>
                <span>Evidence Reference</span>
                <strong>
                  {selectedRecord.evidenceReference || "Not recorded"}
                </strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{getEffectiveStatus(selectedRecord)}</strong>
              </div>
            </div>

            <div className="lrc-detail-section">
              <span>Description</span>
              <p>{selectedRecord.description || "No description recorded."}</p>
            </div>

            <div className="lrc-detail-section">
              <span>Required Corrective Action</span>
              <p>{selectedRecord.actionRequired || "No action recorded."}</p>
            </div>

            <div className="lrc-detail-section">
              <span>Internal Notes</span>
              <p>{selectedRecord.notes || "No notes recorded."}</p>
            </div>

            <div className="lrc-status-actions">
              <label>
                Update Status
                <select
                  value={selectedRecord.status}
                  onChange={(event) =>
                    updateStatus(selectedRecord, event.target.value)
                  }
                >
                  <option>Pending</option>
                  <option>Under Review</option>
                  <option>Completed</option>
                  <option>Not Applicable</option>
                </select>
              </label>
            </div>

            <div className="lrc-modal-actions">
              <button
                className="lrc-danger-button"
                onClick={() => deleteRecord(selectedRecord.id)}
              >
                Remove Entry
              </button>
              <button
                className="lrc-primary-button"
                onClick={() => openEditForm(selectedRecord)}
              >
                Edit Requirement
              </button>
            </div>

            <p className="lrc-disclaimer">
              This register is an internal tracking tool, not a legal opinion,
              regulatory filing or certification. Verify legal requirements and
              deadlines with qualified advisers and the relevant authorities.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default RegulatoryCompliance;
