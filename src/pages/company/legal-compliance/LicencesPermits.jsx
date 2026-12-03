import { useEffect, useState } from "react";
import "./LicencesPermits.css";

const STORAGE_KEY = "elanLegalLicencesPermits";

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

const licenceTypes = [
  "Business Licence",
  "County Permit",
  "Tourism / Accommodation",
  "Professional Licence",
  "Environmental Permit",
  "Health & Safety",
  "Data Protection Registration",
  "Other",
];

const initialRecords = [
  {
    id: "LIC-001",
    name: "Business Operating Licence",
    type: "Business Licence",
    authority: "Relevant County Government",
    reference: "SAMPLE-LIC-001",
    department: "Legal & Compliance",
    holder: "ÉLAN HOMES",
    applicationDate: "2026-11-01",
    issueDate: "",
    expiryDate: "",
    renewalDate: "",
    status: "Under Review",
    responsible: "Legal Department",
    notes: "Sample record. Confirm the applicable licensing requirements.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "LIC-002",
    name: "Data Protection Registration",
    type: "Data Protection Registration",
    authority: "Office of the Data Protection Commissioner",
    reference: "SAMPLE-DP-001",
    department: "Technology & IT",
    holder: "ÉLAN HOMES",
    applicationDate: "",
    issueDate: "",
    expiryDate: "",
    renewalDate: "",
    status: "Pending",
    responsible: "Technology & IT",
    notes:
      "Sample tracking entry. Applicability and registration requirements require assessment.",
    createdAt: new Date().toISOString(),
  },
];

const emptyForm = {
  name: "",
  type: "Business Licence",
  authority: "",
  reference: "",
  department: "Legal & Compliance",
  holder: "ÉLAN HOMES",
  applicationDate: "",
  issueDate: "",
  expiryDate: "",
  renewalDate: "",
  status: "Pending",
  responsible: "",
  notes: "",
};

function LicencesPermits() {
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
  const [typeFilter, setTypeFilter] = useState("All");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const today = new Date().toISOString().slice(0, 10);

  const getEffectiveStatus = (record) => {
    if (
      record.expiryDate &&
      record.expiryDate < today &&
      record.status === "Active"
    ) {
      return "Expired";
    }

    return record.status;
  };

  const filteredRecords = records.filter((record) => {
    const searchable = [
      record.name,
      record.reference,
      record.authority,
      record.department,
      record.holder,
    ]
      .join(" ")
      .toLowerCase();

    return (
      searchable.includes(search.toLowerCase()) &&
      (statusFilter === "All" || getEffectiveStatus(record) === statusFilter) &&
      (typeFilter === "All" || record.type === typeFilter)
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

    if (!form.name.trim() || !form.authority.trim()) {
      alert("Enter the licence name and issuing authority.");
      return;
    }

    if (form.issueDate && form.expiryDate && form.expiryDate < form.issueDate) {
      alert("The expiry date cannot be before the issue date.");
      return;
    }

    if (
      form.applicationDate &&
      form.issueDate &&
      form.issueDate < form.applicationDate
    ) {
      alert("The issue date cannot be before the application date.");
      return;
    }

    if (
      form.renewalDate &&
      form.expiryDate &&
      form.renewalDate > form.expiryDate
    ) {
      alert("The renewal reminder date cannot be after the expiry date.");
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
          id: `LIC-${Date.now()}`,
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
    if (!window.confirm("Remove this licence or permit register entry?")) {
      return;
    }

    setRecords((previous) => previous.filter((record) => record.id !== id));
    setSelectedRecord(null);
  };

  const statusClass = (status) => status.toLowerCase().replace(/\s+/g, "-");

  const activeCount = records.filter(
    (record) => getEffectiveStatus(record) === "Active",
  ).length;

  const expiredCount = records.filter(
    (record) => getEffectiveStatus(record) === "Expired",
  ).length;

  const pendingCount = records.filter((record) =>
    ["Pending", "Under Review"].includes(getEffectiveStatus(record)),
  ).length;

  const dueSoonCount = records.filter((record) => {
    const date = record.renewalDate || record.expiryDate;

    if (!date || getEffectiveStatus(record) !== "Active") return false;

    const days = Math.ceil(
      (new Date(`${date}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000,
    );

    return days >= 0 && days <= 60;
  }).length;

  return (
    <div className="llp-page">
      <div className="llp-header">
        <div>
          <span className="llp-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Licences & Permits</h1>
          <p>
            Maintain records of company licences, permits, applications and
            renewal deadlines.
          </p>
        </div>

        <button className="llp-primary-button" onClick={openNewForm}>
          + Add Licence / Permit
        </button>
      </div>

      <div className="llp-notice">
        <strong>Licensing and renewal reminder</strong>
        <p>
          The register is for internal tracking only. Licence requirements,
          issuing authorities, fees and renewal periods depend on the actual
          business activity and applicable jurisdiction. Confirm these details
          with the relevant authority or qualified adviser.
        </p>
      </div>

      <div className="llp-stats">
        <article>
          <span>Total Records</span>
          <strong>{records.length}</strong>
        </article>
        <article>
          <span>Active</span>
          <strong>{activeCount}</strong>
        </article>
        <article>
          <span>Pending / Review</span>
          <strong>{pendingCount}</strong>
        </article>
        <article>
          <span>Renewal Due Within 60 Days</span>
          <strong>{dueSoonCount}</strong>
        </article>
      </div>

      <section className="llp-panel">
        <div className="llp-panel-heading">
          <div>
            <h2>Licence & Permit Register</h2>
            <p>Search and manage recorded licences and permits.</p>
          </div>
          <span>{filteredRecords.length} records</span>
        </div>

        <div className="llp-filters">
          <input
            type="search"
            placeholder="Search name, reference or authority..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All Types</option>
            {licenceTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option>Pending</option>
            <option>Under Review</option>
            <option>Active</option>
            <option>Expired</option>
            <option>Suspended</option>
            <option>Rejected</option>
            <option>Renewal Required</option>
          </select>
        </div>

        <div className="llp-table-wrapper">
          <table className="llp-table">
            <thead>
              <tr>
                <th>Licence / Permit</th>
                <th>Type</th>
                <th>Authority</th>
                <th>Department</th>
                <th>Expiry Date</th>
                <th>Renewal Reminder</th>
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
                      <strong>{record.name}</strong>
                      <small>{record.reference || record.id}</small>
                    </td>
                    <td>{record.type}</td>
                    <td>{record.authority}</td>
                    <td>{record.department}</td>
                    <td>{record.expiryDate || "Not recorded"}</td>
                    <td>{record.renewalDate || "Not set"}</td>
                    <td>
                      <span className={`llp-status ${statusClass(status)}`}>
                        {status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="llp-view-button"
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
                  <td colSpan="8" className="llp-empty">
                    No matching licences or permits found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {expiredCount > 0 && (
          <p className="llp-expired-notice">
            {expiredCount} active record(s) have passed their recorded expiry
            date. Review their status and renewal position.
          </p>
        )}
      </section>

      {showForm && (
        <div className="llp-backdrop">
          <form className="llp-modal" onSubmit={handleSubmit}>
            <div className="llp-modal-heading">
              <div>
                <span className="llp-eyebrow">LICENCE REGISTER</span>
                <h2>
                  {editingId ? "Edit Licence / Permit" : "Add Licence / Permit"}
                </h2>
              </div>
              <button
                type="button"
                className="llp-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <div className="llp-form-grid">
              <label>
                Licence / Permit Name *
                <input
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  required
                />
              </label>

              <label>
                Licence Type
                <select
                  value={form.type}
                  onChange={(event) => updateField("type", event.target.value)}
                >
                  {licenceTypes.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </label>

              <label>
                Issuing Authority *
                <input
                  value={form.authority}
                  onChange={(event) =>
                    updateField("authority", event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Licence / Application Reference
                <input
                  value={form.reference}
                  onChange={(event) =>
                    updateField("reference", event.target.value)
                  }
                />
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
                Licence Holder
                <input
                  value={form.holder}
                  onChange={(event) =>
                    updateField("holder", event.target.value)
                  }
                />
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
                Application Date
                <input
                  type="date"
                  value={form.applicationDate}
                  onChange={(event) =>
                    updateField("applicationDate", event.target.value)
                  }
                />
              </label>

              <label>
                Issue Date
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={(event) =>
                    updateField("issueDate", event.target.value)
                  }
                />
              </label>

              <label>
                Expiry Date
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) =>
                    updateField("expiryDate", event.target.value)
                  }
                />
              </label>

              <label>
                Renewal Reminder Date
                <input
                  type="date"
                  value={form.renewalDate}
                  onChange={(event) =>
                    updateField("renewalDate", event.target.value)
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
                  <option>Active</option>
                  <option>Suspended</option>
                  <option>Rejected</option>
                  <option>Renewal Required</option>
                </select>
              </label>

              <label className="llp-full-width">
                Notes
                <textarea
                  rows="4"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  placeholder="Record renewal requirements, correspondence or other notes..."
                />
              </label>
            </div>

            <div className="llp-modal-actions">
              <button
                type="button"
                className="llp-secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="llp-primary-button">
                {editingId ? "Save Changes" : "Save Record"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedRecord && (
        <div className="llp-backdrop">
          <div className="llp-modal llp-detail-modal">
            <div className="llp-modal-heading">
              <div>
                <span className="llp-eyebrow">LICENCE DETAILS</span>
                <h2>{selectedRecord.name}</h2>
              </div>
              <button
                className="llp-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="llp-detail-grid">
              <div>
                <span>Record ID</span>
                <strong>{selectedRecord.id}</strong>
              </div>
              <div>
                <span>Reference</span>
                <strong>{selectedRecord.reference || "Not recorded"}</strong>
              </div>
              <div>
                <span>Type</span>
                <strong>{selectedRecord.type}</strong>
              </div>
              <div>
                <span>Authority</span>
                <strong>{selectedRecord.authority}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedRecord.department}</strong>
              </div>
              <div>
                <span>Licence Holder</span>
                <strong>{selectedRecord.holder || "Not recorded"}</strong>
              </div>
              <div>
                <span>Responsible</span>
                <strong>{selectedRecord.responsible || "Not assigned"}</strong>
              </div>
              <div>
                <span>Application Date</span>
                <strong>
                  {selectedRecord.applicationDate || "Not recorded"}
                </strong>
              </div>
              <div>
                <span>Issue Date</span>
                <strong>{selectedRecord.issueDate || "Not recorded"}</strong>
              </div>
              <div>
                <span>Expiry Date</span>
                <strong>{selectedRecord.expiryDate || "Not recorded"}</strong>
              </div>
              <div>
                <span>Renewal Reminder</span>
                <strong>{selectedRecord.renewalDate || "Not set"}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{getEffectiveStatus(selectedRecord)}</strong>
              </div>
            </div>

            <div className="llp-detail-notes">
              <span>Notes</span>
              <p>{selectedRecord.notes || "No notes recorded."}</p>
            </div>

            <div className="llp-status-actions">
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
                  <option>Active</option>
                  <option>Suspended</option>
                  <option>Rejected</option>
                  <option>Renewal Required</option>
                </select>
              </label>
            </div>

            <div className="llp-modal-actions">
              <button
                className="llp-danger-button"
                onClick={() => deleteRecord(selectedRecord.id)}
              >
                Remove Entry
              </button>
              <button
                className="llp-primary-button"
                onClick={() => openEditForm(selectedRecord)}
              >
                Edit Record
              </button>
            </div>

            <p className="llp-disclaimer">
              This is an internal record-keeping workspace. It does not submit
              applications, renew licences or confirm that a licence is legally
              required or valid.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default LicencesPermits;
