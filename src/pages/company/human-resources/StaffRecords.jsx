import { useEffect, useMemo, useState } from "react";
import "./StaffRecords.css";

const STORAGE_KEY = "elanHRStaffRecords";

const initialRecords = [
  {
    id: "STAFF-001",
    employeeName: "Sample Employee",
    employeeId: "ELAN-001",
    department: "Human Resources",
    documentType: "Employment Contract",
    documentName: "Employment Contract",
    reference: "DOC-001",
    issueDate: "2026-01-10",
    expiryDate: "",
    status: "Valid",
    confidentiality: "Confidential",
    notes: "Sample record for workspace demonstration.",
    createdAt: new Date().toISOString(),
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

const documentTypes = [
  "Employment Contract",
  "National ID Record",
  "Academic Certificate",
  "Professional Certificate",
  "CV / Resume",
  "Appointment Letter",
  "Promotion Letter",
  "Warning Letter",
  "Leave Record",
  "Performance Review",
  "Training Certificate",
  "Exit / Clearance Document",
  "Other",
];

const emptyForm = {
  employeeName: "",
  employeeId: "",
  department: "",
  documentType: "",
  documentName: "",
  reference: "",
  issueDate: "",
  expiryDate: "",
  status: "Valid",
  confidentiality: "Confidential",
  notes: "",
};

function readRecords() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialRecords;
  } catch {
    return initialRecords;
  }
}

function StaffRecords() {
  const [records, setRecords] = useState(readRecords);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const query = search.toLowerCase();

      const matchesSearch =
        record.employeeName?.toLowerCase().includes(query) ||
        record.employeeId?.toLowerCase().includes(query) ||
        record.documentName?.toLowerCase().includes(query) ||
        record.reference?.toLowerCase().includes(query);

      const matchesDepartment =
        departmentFilter === "All" || record.department === departmentFilter;

      const matchesType =
        typeFilter === "All" || record.documentType === typeFilter;

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesDepartment && matchesType && matchesStatus;
    });
  }, [records, search, departmentFilter, typeFilter, statusFilter]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (record) => {
    setEditingId(record.id);
    setForm({
      ...emptyForm,
      ...record,
    });
    setSelectedRecord(null);
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !form.employeeName.trim() ||
      !form.employeeId.trim() ||
      !form.department ||
      !form.documentType ||
      !form.documentName.trim()
    ) {
      alert("Please complete all required fields.");
      return;
    }

    if (form.expiryDate && form.issueDate && form.expiryDate < form.issueDate) {
      alert("Expiry date cannot be earlier than issue date.");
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
      const newRecord = {
        ...form,
        id: `STAFF-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };

      setRecords((previous) => [newRecord, ...previous]);
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const deleteRecord = (id) => {
    const confirmed = window.confirm(
      "Remove this document record from the HR register?",
    );

    if (!confirmed) return;

    setRecords((previous) => previous.filter((record) => record.id !== id));

    setSelectedRecord(null);
  };

  const totalRecords = records.length;
  const validRecords = records.filter(
    (record) => record.status === "Valid",
  ).length;
  const expiredRecords = records.filter(
    (record) => record.status === "Expired",
  ).length;
  const confidentialRecords = records.filter(
    (record) => record.confidentiality === "Confidential",
  ).length;

  return (
    <section className="hrs-records">
      <div className="hrs-header">
        <div>
          <span className="hrs-eyebrow">HUMAN RESOURCES</span>
          <h1>Staff Records & Documents</h1>
          <p>
            Maintain employee documentation and important staff records in one
            organised workspace.
          </p>
        </div>

        <button className="hrs-primary-btn" onClick={openAddForm}>
          + Add Staff Record
        </button>
      </div>

      <div className="hrs-notice">
        <strong>Confidentiality notice</strong>
        <p>
          Employee records may contain sensitive personal information. Access
          should be restricted to authorised HR personnel. This frontend
          register does not yet enforce secure document storage or backend
          permissions.
        </p>
      </div>

      <div className="hrs-stats">
        <div className="hrs-stat-card">
          <span>Total Records</span>
          <strong>{totalRecords}</strong>
        </div>

        <div className="hrs-stat-card">
          <span>Valid Records</span>
          <strong>{validRecords}</strong>
        </div>

        <div className="hrs-stat-card">
          <span>Expired Records</span>
          <strong>{expiredRecords}</strong>
        </div>

        <div className="hrs-stat-card">
          <span>Confidential</span>
          <strong>{confidentialRecords}</strong>
        </div>
      </div>

      <div className="hrs-toolbar">
        <input
          type="search"
          placeholder="Search employee, ID, document or reference..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={departmentFilter}
          onChange={(event) => setDepartmentFilter(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option value="All">All Document Types</option>
          {documentTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Valid">Valid</option>
          <option value="Expired">Expired</option>
          <option value="Pending">Pending</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      <div className="hrs-table-wrapper">
        <table className="hrs-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Document</th>
              <th>Reference</th>
              <th>Issue Date</th>
              <th>Expiry Date</th>
              <th>Status</th>
              <th>Confidentiality</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredRecords.length > 0 ? (
              filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td>
                    <strong>{record.employeeName}</strong>
                    <small>{record.employeeId}</small>
                  </td>
                  <td>{record.department}</td>
                  <td>
                    <strong>{record.documentName}</strong>
                    <small>{record.documentType}</small>
                  </td>
                  <td>{record.reference || "—"}</td>
                  <td>{record.issueDate || "—"}</td>
                  <td>{record.expiryDate || "—"}</td>
                  <td>
                    <span
                      className={`hrs-status hrs-status-${record.status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {record.status}
                    </span>
                  </td>
                  <td>{record.confidentiality}</td>
                  <td>
                    <button
                      className="hrs-view-btn"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="9" className="hrs-empty">
                  No staff records match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="hrs-modal-backdrop">
          <div className="hrs-modal">
            <div className="hrs-modal-header">
              <div>
                <span className="hrs-eyebrow">STAFF DOCUMENTATION</span>
                <h2>
                  {editingId ? "Update Staff Record" : "Add Staff Record"}
                </h2>
              </div>

              <button
                className="hrs-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="hrs-form-grid">
                <label>
                  Employee Name *
                  <input
                    name="employeeName"
                    value={form.employeeName}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Employee ID *
                  <input
                    name="employeeId"
                    value={form.employeeId}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Department *
                  <select
                    name="department"
                    value={form.department}
                    onChange={handleChange}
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
                  Document Type *
                  <select
                    name="documentType"
                    value={form.documentType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select document type</option>
                    {documentTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Document Name *
                  <input
                    name="documentName"
                    value={form.documentName}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Document Reference
                  <input
                    name="reference"
                    value={form.reference}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Issue Date
                  <input
                    type="date"
                    name="issueDate"
                    value={form.issueDate}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Expiry Date
                  <input
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Document Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Valid">Valid</option>
                    <option value="Expired">Expired</option>
                    <option value="Pending">Pending</option>
                    <option value="Archived">Archived</option>
                  </select>
                </label>

                <label>
                  Confidentiality
                  <select
                    name="confidentiality"
                    value={form.confidentiality}
                    onChange={handleChange}
                  >
                    <option value="Confidential">Confidential</option>
                    <option value="Highly Confidential">
                      Highly Confidential
                    </option>
                    <option value="Internal">Internal</option>
                  </select>
                </label>

                <label className="hrs-full-width">
                  Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="4"
                  />
                </label>
              </div>

              <div className="hrs-form-actions">
                <button
                  type="button"
                  className="hrs-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="hrs-primary-btn">
                  {editingId ? "Save Changes" : "Save Staff Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div className="hrs-modal-backdrop">
          <div className="hrs-modal">
            <div className="hrs-modal-header">
              <div>
                <span className="hrs-eyebrow">DOCUMENT DETAILS</span>
                <h2>{selectedRecord.documentName}</h2>
              </div>

              <button
                className="hrs-close-btn"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="hrs-detail-grid">
              <div>
                <span>Employee</span>
                <strong>{selectedRecord.employeeName}</strong>
              </div>
              <div>
                <span>Employee ID</span>
                <strong>{selectedRecord.employeeId}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>
              <div>
                <span>Document Type</span>
                <strong>{selectedRecord.documentType}</strong>
              </div>
              <div>
                <span>Reference</span>
                <strong>{selectedRecord.reference || "—"}</strong>
              </div>
              <div>
                <span>Issue Date</span>
                <strong>{selectedRecord.issueDate || "—"}</strong>
              </div>
              <div>
                <span>Expiry Date</span>
                <strong>{selectedRecord.expiryDate || "—"}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{selectedRecord.status}</strong>
              </div>
              <div>
                <span>Confidentiality</span>
                <strong>{selectedRecord.confidentiality}</strong>
              </div>
              <div className="hrs-detail-full">
                <span>Notes</span>
                <p>{selectedRecord.notes || "No notes added."}</p>
              </div>
            </div>

            <div className="hrs-form-actions">
              <button
                className="hrs-danger-btn"
                onClick={() => deleteRecord(selectedRecord.id)}
              >
                Remove Record
              </button>

              <button
                className="hrs-primary-btn"
                onClick={() => openEditForm(selectedRecord)}
              >
                Edit Record
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default StaffRecords;
