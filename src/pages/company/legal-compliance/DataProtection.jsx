import { useEffect, useMemo, useState } from "react";
import "./DataProtection.css";

const STORAGE_KEY = "elanLegalDataProtection";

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

const recordTypes = [
  "Data Processing Activity",
  "Privacy Notice",
  "Consent Record",
  "Data Subject Request",
  "Data Incident",
  "Retention Review",
  "Processor Agreement",
  "Privacy Assessment",
  "Other",
];

const dataCategories = [
  "Customer Information",
  "Curator Information",
  "Employee Information",
  "Financial Information",
  "Property Information",
  "Website & Usage Information",
  "Marketing Information",
  "Other",
];

const statuses = [
  "Draft",
  "Under Review",
  "Action Required",
  "In Progress",
  "Completed",
  "Closed",
];

const sensitivityOptions = [
  "Internal",
  "Confidential",
  "Highly Confidential",
  "Restricted",
];

const emptyForm = {
  title: "",
  recordType: "Data Processing Activity",
  department: "Legal & Compliance",
  dataCategory: "Customer Information",
  purpose: "",
  dataSubjects: "",
  dataCollected: "",
  legalBasis: "",
  retentionPeriod: "",
  responsible: "",
  sensitivity: "Confidential",
  reviewDate: "",
  status: "Draft",
  actionRequired: "",
  notes: "",
};

const sampleRecords = [
  {
    id: "DPR-001",
    ...emptyForm,
    title: "Customer Enquiry Information",
    recordType: "Data Processing Activity",
    department: "Customers & Reservations",
    dataCategory: "Customer Information",
    purpose: "Managing property enquiries and reservation requests.",
    dataSubjects: "Customers and prospective customers",
    dataCollected: "Name, contact details and enquiry information",
    legalBasis:
      "To be assessed and documented for the relevant processing activity.",
    retentionPeriod: "To be confirmed under the company's retention policy.",
    responsible: "Customers & Reservations",
    sensitivity: "Confidential",
    status: "Under Review",
    actionRequired:
      "Confirm the purpose, applicable lawful basis, retention period and access controls.",
    notes: "Sample record. Validate against actual company processes.",
    reviewDate: "",
    history: [
      {
        action: "Privacy record created",
        date: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "DPR-002",
    ...emptyForm,
    title: "Employee Records Privacy Review",
    recordType: "Privacy Assessment",
    department: "Human Resources",
    dataCategory: "Employee Information",
    purpose:
      "Reviewing how employee information is collected, used and retained.",
    dataSubjects: "Employees and job applicants",
    dataCollected: "Employment details and recruitment information",
    legalBasis: "To be assessed for each relevant processing purpose.",
    retentionPeriod: "Subject to approved staff records retention policy.",
    responsible: "Human Resources",
    sensitivity: "Highly Confidential",
    status: "Action Required",
    actionRequired:
      "Review employee record access, retention and authorised disclosures.",
    notes: "Sample record. Confirm actual HR information-handling practices.",
    reviewDate: "",
    history: [
      {
        action: "Privacy record created",
        date: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function readRecords() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleRecords));
      return sampleRecords;
    }

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function createReference(records) {
  const highest = records.reduce((max, record) => {
    const number = Number(record.id?.replace("DPR-", "")) || 0;
    return Math.max(max, number);
  }, 0);

  return `DPR-${String(highest + 1).padStart(3, "0")}`;
}

function formatDate(date) {
  if (!date) return "Not set";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function DataProtection() {
  const [records, setRecords] = useState(readRecords);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterSensitivity, setFilterSensitivity] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const stats = useMemo(
    () => ({
      total: records.length,
      processing: records.filter(
        (record) => record.recordType === "Data Processing Activity",
      ).length,
      requests: records.filter(
        (record) => record.recordType === "Data Subject Request",
      ).length,
      incidents: records.filter(
        (record) => record.recordType === "Data Incident",
      ).length,
      actionRequired: records.filter(
        (record) => record.status === "Action Required",
      ).length,
      completed: records.filter((record) =>
        ["Completed", "Closed"].includes(record.status),
      ).length,
    }),
    [records],
  );

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        record.id,
        record.title,
        record.purpose,
        record.department,
        record.responsible,
        record.dataSubjects,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      return (
        matchesSearch &&
        (filterType === "All" || record.recordType === filterType) &&
        (filterDepartment === "All" ||
          record.department === filterDepartment) &&
        (filterStatus === "All" || record.status === filterStatus) &&
        (filterSensitivity === "All" ||
          record.sensitivity === filterSensitivity)
      );
    });
  }, [
    records,
    search,
    filterType,
    filterDepartment,
    filterStatus,
    filterSensitivity,
  ]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function openEditForm(record) {
    setEditingId(record.id);
    setForm({ ...emptyForm, ...record });
    setSelectedRecord(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function saveRecord(event) {
    event.preventDefault();

    if (!form.title.trim() || !form.purpose.trim()) {
      alert("Please enter a record title and processing purpose.");
      return;
    }

    if (!form.responsible.trim()) {
      alert("Please enter the responsible officer or department.");
      return;
    }

    const now = new Date().toISOString();

    if (editingId) {
      setRecords((previous) =>
        previous.map((record) =>
          record.id === editingId
            ? {
                ...record,
                ...form,
                title: form.title.trim(),
                responsible: form.responsible.trim(),
                updatedAt: now,
                history: [
                  ...(record.history || []),
                  {
                    action: "Privacy record updated",
                    date: now,
                  },
                ],
              }
            : record,
        ),
      );
    } else {
      const newRecord = {
        ...form,
        id: createReference(records),
        title: form.title.trim(),
        responsible: form.responsible.trim(),
        createdAt: now,
        updatedAt: now,
        history: [
          {
            action: "Privacy record created",
            date: now,
          },
        ],
      };

      setRecords((previous) => [newRecord, ...previous]);
    }

    closeForm();
  }

  function updateStatus(record, status) {
    const now = new Date().toISOString();

    setRecords((previous) =>
      previous.map((item) =>
        item.id === record.id
          ? {
              ...item,
              status,
              updatedAt: now,
              history: [
                ...(item.history || []),
                {
                  action: `Status changed to ${status}`,
                  date: now,
                },
              ],
            }
          : item,
      ),
    );

    setSelectedRecord((previous) =>
      previous?.id === record.id
        ? { ...previous, status, updatedAt: now }
        : previous,
    );
  }

  function deleteRecord(record) {
    const confirmed = window.confirm(
      `Remove privacy record ${record.id} - ${record.title}?`,
    );

    if (!confirmed) return;

    setRecords((previous) => previous.filter((item) => item.id !== record.id));

    setSelectedRecord(null);
  }

  return (
    <div className="dp-page">
      <div className="dp-heading">
        <div>
          <span className="dp-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Data Protection & Privacy</h1>
          <p>
            Maintain internal records relating to personal information, privacy
            reviews, data requests and incidents.
          </p>
        </div>

        <button className="dp-primary-btn" onClick={openNewForm}>
          + Add Privacy Record
        </button>
      </div>

      <div className="dp-notice">
        <strong>Confidentiality and data protection</strong>
        <p>
          This workspace is a preliminary internal record register. It does not
          itself establish legal compliance, provide legal advice or replace
          secure document storage and incident response procedures. Access
          restrictions and secure handling must be enforced by the backend
          before live company data is entered.
        </p>
      </div>

      <div className="dp-stats">
        <div className="dp-stat-card">
          <span>Total Records</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="dp-stat-card">
          <span>Processing Activities</span>
          <strong>{stats.processing}</strong>
        </div>

        <div className="dp-stat-card">
          <span>Data Subject Requests</span>
          <strong>{stats.requests}</strong>
        </div>

        <div className="dp-stat-card">
          <span>Data Incidents</span>
          <strong>{stats.incidents}</strong>
        </div>

        <div className="dp-stat-card">
          <span>Action Required</span>
          <strong>{stats.actionRequired}</strong>
        </div>

        <div className="dp-stat-card">
          <span>Completed / Closed</span>
          <strong>{stats.completed}</strong>
        </div>
      </div>

      <div className="dp-guidance">
        <h2>Privacy Management Areas</h2>

        <div className="dp-guidance-grid">
          <div>
            <strong>Processing activities</strong>
            <p>
              Record what personal information is used, why it is used and which
              department is responsible.
            </p>
          </div>

          <div>
            <strong>Data subject requests</strong>
            <p>
              Track requests concerning personal information and their handling
              progress.
            </p>
          </div>

          <div>
            <strong>Data incidents</strong>
            <p>
              Maintain an internal incident record and document follow-up
              actions and reviews.
            </p>
          </div>

          <div>
            <strong>Retention reviews</strong>
            <p>
              Record retention periods and schedule reviews of information that
              may no longer be required.
            </p>
          </div>
        </div>
      </div>

      <div className="dp-toolbar">
        <input
          type="search"
          placeholder="Search privacy records..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filterType}
          onChange={(event) => setFilterType(event.target.value)}
        >
          <option value="All">All Record Types</option>
          {recordTypes.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>

        <select
          value={filterDepartment}
          onChange={(event) => setFilterDepartment(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department}>{department}</option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>

        <select
          value={filterSensitivity}
          onChange={(event) => setFilterSensitivity(event.target.value)}
        >
          <option value="All">All Sensitivity Levels</option>
          {sensitivityOptions.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>

      <div className="dp-table-card">
        <div className="dp-table-heading">
          <div>
            <h2>Privacy Records Register</h2>
            <p>{filteredRecords.length} records found</p>
          </div>
        </div>

        <div className="dp-table-wrap">
          <table className="dp-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Record Title</th>
                <th>Record Type</th>
                <th>Department</th>
                <th>Data Category</th>
                <th>Sensitivity</th>
                <th>Review Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td className="dp-reference">{record.id}</td>
                  <td>
                    <strong>{record.title}</strong>
                  </td>
                  <td>{record.recordType}</td>
                  <td>{record.department}</td>
                  <td>{record.dataCategory}</td>
                  <td>
                    <span className="dp-sensitivity">{record.sensitivity}</span>
                  </td>
                  <td>{formatDate(record.reviewDate)}</td>
                  <td>
                    <span className="dp-status">{record.status}</span>
                  </td>
                  <td>
                    <button
                      className="dp-view-btn"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="9" className="dp-empty">
                    No privacy records match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="dp-overlay">
          <div className="dp-modal dp-form-modal">
            <div className="dp-modal-header">
              <div>
                <span className="dp-eyebrow">PRIVACY REGISTER</span>
                <h2>
                  {editingId ? "Edit Privacy Record" : "Add Privacy Record"}
                </h2>
              </div>

              <button className="dp-close" onClick={closeForm}>
                ×
              </button>
            </div>

            <form onSubmit={saveRecord}>
              <div className="dp-form-grid">
                <label className="dp-full">
                  Record Title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="Enter record title"
                    required
                  />
                </label>

                <label>
                  Record Type
                  <select
                    name="recordType"
                    value={form.recordType}
                    onChange={updateField}
                  >
                    {recordTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Responsible Department
                  <select
                    name="department"
                    value={form.department}
                    onChange={updateField}
                  >
                    {departments.map((department) => (
                      <option key={department}>{department}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Data Category
                  <select
                    name="dataCategory"
                    value={form.dataCategory}
                    onChange={updateField}
                  >
                    {dataCategories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Sensitivity Level
                  <select
                    name="sensitivity"
                    value={form.sensitivity}
                    onChange={updateField}
                  >
                    {sensitivityOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <label className="dp-full">
                  Processing Purpose *
                  <textarea
                    name="purpose"
                    value={form.purpose}
                    onChange={updateField}
                    rows="3"
                    placeholder="Explain why the information is collected or used"
                    required
                  />
                </label>

                <label>
                  Data Subjects
                  <input
                    name="dataSubjects"
                    value={form.dataSubjects}
                    onChange={updateField}
                    placeholder="e.g. Customers, employees"
                  />
                </label>

                <label>
                  Responsible Officer / Team *
                  <input
                    name="responsible"
                    value={form.responsible}
                    onChange={updateField}
                    placeholder="Enter responsible person or team"
                    required
                  />
                </label>

                <label className="dp-full">
                  Personal Information Collected
                  <textarea
                    name="dataCollected"
                    value={form.dataCollected}
                    onChange={updateField}
                    rows="2"
                    placeholder="Describe the categories of information involved. Avoid entering actual personal data here."
                  />
                </label>

                <label className="dp-full">
                  Proposed / Assessed Legal Basis
                  <textarea
                    name="legalBasis"
                    value={form.legalBasis}
                    onChange={updateField}
                    rows="2"
                    placeholder="Record the basis being assessed. Obtain appropriate legal review."
                  />
                </label>

                <label>
                  Retention Period
                  <input
                    name="retentionPeriod"
                    value={form.retentionPeriod}
                    onChange={updateField}
                    placeholder="e.g. As defined in approved policy"
                  />
                </label>

                <label>
                  Next Review Date
                  <input
                    type="date"
                    name="reviewDate"
                    value={form.reviewDate}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Record Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={updateField}
                  >
                    {statuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <label className="dp-full">
                  Action Required
                  <textarea
                    name="actionRequired"
                    value={form.actionRequired}
                    onChange={updateField}
                    rows="3"
                    placeholder="Record outstanding privacy actions or follow-ups"
                  />
                </label>

                <label className="dp-full">
                  Internal Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateField}
                    rows="3"
                    placeholder="Add review notes. Do not enter sensitive personal information."
                  />
                </label>
              </div>

              <div className="dp-form-actions">
                <button
                  type="button"
                  className="dp-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button type="submit" className="dp-primary-btn">
                  {editingId ? "Save Changes" : "Save Privacy Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div className="dp-overlay">
          <div className="dp-modal">
            <div className="dp-modal-header">
              <div>
                <span className="dp-eyebrow">{selectedRecord.id}</span>
                <h2>{selectedRecord.title}</h2>
              </div>

              <button
                className="dp-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="dp-detail-grid">
              <div>
                <span>Record Type</span>
                <strong>{selectedRecord.recordType}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>

              <div>
                <span>Data Category</span>
                <strong>{selectedRecord.dataCategory}</strong>
              </div>

              <div>
                <span>Sensitivity</span>
                <strong>{selectedRecord.sensitivity}</strong>
              </div>

              <div>
                <span>Data Subjects</span>
                <strong>{selectedRecord.dataSubjects || "Not recorded"}</strong>
              </div>

              <div>
                <span>Responsible</span>
                <strong>{selectedRecord.responsible}</strong>
              </div>

              <div className="dp-detail-full">
                <span>Processing Purpose</span>
                <p>{selectedRecord.purpose}</p>
              </div>

              <div className="dp-detail-full">
                <span>Information Categories</span>
                <p>{selectedRecord.dataCollected || "Not recorded"}</p>
              </div>

              <div className="dp-detail-full">
                <span>Legal Basis Assessment</span>
                <p>{selectedRecord.legalBasis || "Not recorded"}</p>
              </div>

              <div>
                <span>Retention Period</span>
                <strong>
                  {selectedRecord.retentionPeriod || "Not recorded"}
                </strong>
              </div>

              <div>
                <span>Review Date</span>
                <strong>{formatDate(selectedRecord.reviewDate)}</strong>
              </div>

              <div className="dp-detail-full">
                <span>Action Required</span>
                <p>{selectedRecord.actionRequired || "No action recorded."}</p>
              </div>

              <div className="dp-detail-full">
                <span>Internal Notes</span>
                <p>{selectedRecord.notes || "No additional notes."}</p>
              </div>
            </div>

            <div className="dp-status-update">
              <label>
                Update Record Status
                <select
                  value={selectedRecord.status}
                  onChange={(event) =>
                    updateStatus(selectedRecord, event.target.value)
                  }
                >
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="dp-history">
              <h3>Activity History</h3>

              {selectedRecord.history?.length ? (
                [...selectedRecord.history].reverse().map((entry, index) => (
                  <div className="dp-history-item" key={index}>
                    <strong>{entry.action}</strong>
                    <span>{new Date(entry.date).toLocaleString()}</span>
                  </div>
                ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="dp-detail-actions">
              <button
                className="dp-danger-btn"
                onClick={() => deleteRecord(selectedRecord)}
              >
                Remove Record
              </button>

              <button
                className="dp-secondary-btn"
                onClick={() => openEditForm(selectedRecord)}
              >
                Edit Record
              </button>

              <button
                className="dp-primary-btn"
                onClick={() => setSelectedRecord(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
