import { useState } from "react";
import "./SharedRecordsPermissions.css";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const initialShares = [
  {
    id: 1,
    recordName: "Property Enquiry Summary",
    category: "Customer Enquiry",
    sourceDepartment: "Customer Service",
    receivingDepartment: "Property & Accommodation",
    accessLevel: "View Only",
    sharedBy: "Customer Service Head",
    approvedBy: "Department Head",
    dateShared: "2026-12-01",
    expiryDate: "2026-12-15",
    status: "Active",
  },
  {
    id: 2,
    recordName: "Monthly Marketing Report",
    category: "Department Report",
    sourceDepartment: "Marketing",
    receivingDepartment: "Finance & Accounts",
    accessLevel: "View Only",
    sharedBy: "Marketing Head",
    approvedBy: "Department Head",
    dateShared: "2026-12-01",
    expiryDate: "2026-12-10",
    status: "Active",
  },
  {
    id: 3,
    recordName: "Technology Purchase Request",
    category: "Purchase Request",
    sourceDepartment: "Technology & IT",
    receivingDepartment: "Finance & Accounts",
    accessLevel: "View and Comment",
    sharedBy: "IT Administrator",
    approvedBy: "Department Head",
    dateShared: "2026-11-20",
    expiryDate: "2026-11-30",
    status: "Expired",
  },
];

const emptyForm = {
  recordName: "",
  category: "",
  sourceDepartment: "",
  receivingDepartment: "",
  accessLevel: "View Only",
  sharedBy: "",
  approvedBy: "",
  dateShared: new Date().toISOString().slice(0, 10),
  expiryDate: "",
};

function SharedRecordsPermissions() {
  const [shares, setShares] = useState(initialShares);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");

  const [form, setForm] = useState(emptyForm);

  const activeShares = shares.filter((item) => item.status === "Active").length;

  const expiredShares = shares.filter(
    (item) => item.status === "Expired",
  ).length;

  const revokedShares = shares.filter(
    (item) => item.status === "Revoked",
  ).length;

  const filteredShares = shares.filter((item) => {
    const matchesSearch = [
      item.recordName,
      item.category,
      item.sourceDepartment,
      item.receivingDepartment,
      item.sharedBy,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All Statuses" || item.status === statusFilter;

    const matchesDepartment =
      departmentFilter === "All Departments" ||
      item.sourceDepartment === departmentFilter ||
      item.receivingDepartment === departmentFilter;

    return matchesSearch && matchesStatus && matchesDepartment;
  });

  const closeForm = () => {
    setForm({
      ...emptyForm,
      dateShared: new Date().toISOString().slice(0, 10),
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();

    if (
      !form.recordName.trim() ||
      !form.category.trim() ||
      !form.sourceDepartment ||
      !form.receivingDepartment ||
      !form.sharedBy.trim() ||
      !form.approvedBy.trim() ||
      !form.dateShared ||
      !form.expiryDate
    ) {
      alert("Please complete all required fields.");
      return;
    }

    if (form.sourceDepartment === form.receivingDepartment) {
      alert("Choose a different receiving department.");
      return;
    }

    if (form.expiryDate <= form.dateShared) {
      alert("The expiry date must be after the sharing date.");
      return;
    }

    const shareRecord = {
      ...form,
      recordName: form.recordName.trim(),
      category: form.category.trim(),
      sharedBy: form.sharedBy.trim(),
      approvedBy: form.approvedBy.trim(),
      status: "Active",
    };

    if (editingId !== null) {
      setShares((previous) =>
        previous.map((item) =>
          item.id === editingId ? { ...item, ...shareRecord } : item,
        ),
      );
      alert("Demo sharing record updated.");
    } else {
      setShares((previous) => [
        {
          id: Date.now(),
          ...shareRecord,
        },
        ...previous,
      ]);
      alert("Demo record-sharing permission created.");
    }

    closeForm();
  };

  const handleEdit = (item) => {
    if (item.status !== "Active") {
      alert("Only active sharing permissions can be edited.");
      return;
    }

    setForm({
      recordName: item.recordName,
      category: item.category,
      sourceDepartment: item.sourceDepartment,
      receivingDepartment: item.receivingDepartment,
      accessLevel: item.accessLevel,
      sharedBy: item.sharedBy,
      approvedBy: item.approvedBy,
      dateShared: item.dateShared,
      expiryDate: item.expiryDate,
    });

    setEditingId(item.id);
    setShowForm(true);
  };

  const handleRevoke = (id) => {
    const confirmed = window.confirm(
      "Revoke this department's access to the selected record?",
    );

    if (!confirmed) return;

    setShares((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, status: "Revoked" } : item,
      ),
    );
  };

  const handleReset = () => {
    const confirmed = window.confirm(
      "Restore the original demonstration sharing records?",
    );

    if (!confirmed) return;

    setShares(initialShares);
    setSearch("");
    setStatusFilter("All Statuses");
    setDepartmentFilter("All Departments");
    closeForm();
  };

  return (
    <div className="shared-records-page">
      <div className="shared-records-header">
        <div>
          <span className="shared-records-eyebrow">
            TECHNOLOGY & IT / ACCESS CONTROL
          </span>
          <h1>Shared Records Permissions</h1>
          <p>
            Control how selected departmental records are shared across ÉLAN
            HOMES.
          </p>
        </div>

        <div className="shared-records-header-status">
          <span />
          Controlled Information Sharing
        </div>
      </div>

      <div className="shared-records-stats">
        <div className="shared-records-stat">
          <span>Total Sharing Records</span>
          <strong>{shares.length}</strong>
          <small>Recorded sharing permissions</small>
        </div>

        <div className="shared-records-stat">
          <span>Active Permissions</span>
          <strong>{activeShares}</strong>
          <small>Currently active demo permissions</small>
        </div>

        <div className="shared-records-stat">
          <span>Expired Permissions</span>
          <strong>{expiredShares}</strong>
          <small>Past their expiry date</small>
        </div>

        <div className="shared-records-stat">
          <span>Revoked Permissions</span>
          <strong>{revokedShares}</strong>
          <small>Manually withdrawn permissions</small>
        </div>
      </div>

      <section className="shared-records-card">
        <div className="shared-records-section-heading">
          <div>
            <span>INFORMATION SHARING</span>
            <h2>Department Record Sharing</h2>
            <p>
              Authorise access to specific records without exposing the entire
              source department.
            </p>
          </div>

          <div className="shared-records-actions">
            <button
              className="shared-records-reset-button"
              onClick={handleReset}
            >
              Reset Demo
            </button>

            <button
              className="shared-records-primary-button"
              onClick={() => {
                if (showForm) {
                  closeForm();
                } else {
                  setForm({
                    ...emptyForm,
                    dateShared: new Date().toISOString().slice(0, 10),
                  });
                  setEditingId(null);
                  setShowForm(true);
                }
              }}
            >
              {showForm ? "Close Form" : "+ Share a Record"}
            </button>
          </div>
        </div>

        {showForm && (
          <form className="shared-records-form" onSubmit={handleFormSubmit}>
            <div className="shared-records-form-heading">
              <div>
                <span>SHARING AUTHORISATION</span>
                <h3>
                  {editingId !== null
                    ? "Edit Sharing Permission"
                    : "Create Sharing Permission"}
                </h3>
              </div>
            </div>

            <div className="shared-records-form-grid">
              <div className="shared-records-field">
                <label>Record Name</label>
                <input
                  value={form.recordName}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      recordName: event.target.value,
                    })
                  }
                  placeholder="Enter record name"
                  required
                />
              </div>

              <div className="shared-records-field">
                <label>Record Category</label>
                <input
                  value={form.category}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value,
                    })
                  }
                  placeholder="e.g. Financial Report"
                  required
                />
              </div>

              <div className="shared-records-field">
                <label>Source Department</label>
                <select
                  value={form.sourceDepartment}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      sourceDepartment: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select source department</option>
                  {departments.map((department) => (
                    <option key={department}>{department}</option>
                  ))}
                </select>
              </div>

              <div className="shared-records-field">
                <label>Receiving Department</label>
                <select
                  value={form.receivingDepartment}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      receivingDepartment: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select receiving department</option>
                  {departments
                    .filter(
                      (department) => department !== form.sourceDepartment,
                    )
                    .map((department) => (
                      <option key={department}>{department}</option>
                    ))}
                </select>
              </div>

              <div className="shared-records-field">
                <label>Access Level</label>
                <select
                  value={form.accessLevel}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      accessLevel: event.target.value,
                    })
                  }
                >
                  <option>View Only</option>
                  <option>View and Comment</option>
                  <option>View and Download</option>
                </select>
              </div>

              <div className="shared-records-field">
                <label>Shared By</label>
                <input
                  value={form.sharedBy}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      sharedBy: event.target.value,
                    })
                  }
                  placeholder="Responsible employee"
                  required
                />
              </div>

              <div className="shared-records-field">
                <label>Approved By</label>
                <input
                  value={form.approvedBy}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      approvedBy: event.target.value,
                    })
                  }
                  placeholder="Authorising person"
                  required
                />
              </div>

              <div className="shared-records-field">
                <label>Date Shared</label>
                <input
                  type="date"
                  value={form.dateShared}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      dateShared: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="shared-records-field">
                <label>Access Expiry Date</label>
                <input
                  type="date"
                  value={form.expiryDate}
                  min={form.dateShared}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      expiryDate: event.target.value,
                    })
                  }
                  required
                />
              </div>
            </div>

            <div className="shared-records-form-note">
              Only the selected record should be visible to the receiving
              department. Its other departmental records remain private.
            </div>

            <div className="shared-records-form-actions">
              <button type="submit" className="shared-records-primary-button">
                {editingId !== null
                  ? "Save Changes"
                  : "Create Sharing Permission"}
              </button>

              <button
                type="button"
                className="shared-records-cancel-button"
                onClick={closeForm}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="shared-records-filters">
          <input
            type="search"
            placeholder="Search records or departments..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option>All Departments</option>
            {departments.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All Statuses</option>
            <option>Active</option>
            <option>Expired</option>
            <option>Revoked</option>
          </select>
        </div>

        <div className="shared-records-table-wrapper">
          <table className="shared-records-table">
            <thead>
              <tr>
                <th>Shared Record</th>
                <th>Source Department</th>
                <th>Receiving Department</th>
                <th>Access Level</th>
                <th>Expiry Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredShares.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.recordName}</strong>
                    <small>{item.category}</small>
                  </td>

                  <td>{item.sourceDepartment}</td>
                  <td>{item.receivingDepartment}</td>
                  <td>{item.accessLevel}</td>
                  <td>{item.expiryDate}</td>

                  <td>
                    <span
                      className={`shared-records-status ${item.status.toLowerCase()}`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td>
                    <div className="shared-records-row-actions">
                      {item.status === "Active" && (
                        <>
                          <button
                            onClick={() => handleEdit(item)}
                            className="shared-records-edit-button"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleRevoke(item.id)}
                            className="shared-records-revoke-button"
                          >
                            Revoke
                          </button>
                        </>
                      )}

                      {item.status !== "Active" && (
                        <span className="shared-records-no-action">
                          No active access
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredShares.length === 0 && (
                <tr>
                  <td colSpan="7" className="shared-records-empty">
                    No matching sharing records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="shared-records-card">
        <div className="shared-records-section-heading">
          <div>
            <span>SHARING GOVERNANCE</span>
            <h2>Information Sharing Rules</h2>
            <p>Rules governing access to shared company records.</p>
          </div>
        </div>

        <div className="shared-records-policy-grid">
          <article>
            <span>01</span>
            <h3>Specific Record Access</h3>
            <p>
              Receiving departments can access only the individual records
              explicitly shared with them.
            </p>
          </article>

          <article>
            <span>02</span>
            <h3>Authorised Approval</h3>
            <p>
              Sharing must be authorised by the responsible person according to
              the company's approval rules.
            </p>
          </article>

          <article>
            <span>03</span>
            <h3>Time-Limited Permissions</h3>
            <p>
              Shared access must have a defined expiry date and be reviewed when
              its purpose ends.
            </p>
          </article>

          <article>
            <span>04</span>
            <h3>Revocation and Accountability</h3>
            <p>
              Access can be withdrawn, with the action and responsible person
              recorded in the audit history.
            </p>
          </article>
        </div>
      </section>

      <div className="shared-records-backend-note">
        <strong>Backend implementation required:</strong> These are
        demonstration records stored in page state. Actual record-level
        permissions, identity verification, expiry enforcement, approval
        workflows and audit logging will be implemented securely in the backend.
        This frontend does not grant real access to company records.
      </div>
    </div>
  );
}

export default SharedRecordsPermissions;
