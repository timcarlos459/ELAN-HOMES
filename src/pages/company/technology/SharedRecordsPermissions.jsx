import { useEffect, useMemo, useState } from "react";
import "./SharedRecordsPermissions.css";

const STORAGE_KEY = "elanSharedRecordsPermissions";
const UPDATE_EVENT = "elanSharedRecordsPermissionsUpdated";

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

const accessLevels = ["View Only", "View and Comment", "View and Download"];

const emptyForm = {
  recordName: "",
  category: "",
  sourceDepartment: "",
  receivingDepartment: "",
  accessLevel: "View Only",
  sharedBy: "",
  approvedBy: "",
  dateShared: "",
  expiryDate: "",
};

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function createEmptyForm() {
  return {
    ...emptyForm,
    dateShared: getLocalDate(),
  };
}

function createRecordId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `SHARE-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readShares() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    const records = parsed.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        item.id &&
        typeof item.recordName === "string" &&
        typeof item.sourceDepartment === "string" &&
        typeof item.receivingDepartment === "string",
    );

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
}

function getEffectiveStatus(item, today = getLocalDate()) {
  if (item.status === "Revoked") return "Revoked";

  if (item.expiryDate && item.expiryDate < today) {
    return "Expired";
  }

  return "Active";
}

function saveShares(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!Array.isArray(saved)) {
      return false;
    }

    window.dispatchEvent(new Event(UPDATE_EVENT));

    return true;
  } catch {
    return false;
  }
}

function SharedRecordsPermissions() {
  const [initialData] = useState(() => readShares());
  const [shares, setShares] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");

  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const refreshShares = () => {
      const result = readShares();

      setShares(result.records);
      setStorageError(result.error);
    };

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        refreshShares();
      }
    };

    window.addEventListener(UPDATE_EVENT, refreshShares);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshShares);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const recordsWithStatus = useMemo(() => {
    const today = getLocalDate();

    return shares.map((item) => ({
      ...item,
      effectiveStatus: getEffectiveStatus(item, today),
    }));
  }, [shares]);

  const activeShares = recordsWithStatus.filter(
    (item) => item.effectiveStatus === "Active",
  ).length;

  const expiredShares = recordsWithStatus.filter(
    (item) => item.effectiveStatus === "Expired",
  ).length;

  const revokedShares = recordsWithStatus.filter(
    (item) => item.effectiveStatus === "Revoked",
  ).length;

  const filteredShares = useMemo(() => {
    const query = search.trim().toLowerCase();

    return recordsWithStatus.filter((item) => {
      const matchesSearch = [
        item.recordName,
        item.category,
        item.sourceDepartment,
        item.receivingDepartment,
        item.sharedBy,
        item.approvedBy,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesStatus =
        statusFilter === "All Statuses" ||
        item.effectiveStatus === statusFilter;

      const matchesDepartment =
        departmentFilter === "All Departments" ||
        item.sourceDepartment === departmentFilter ||
        item.receivingDepartment === departmentFilter;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [recordsWithStatus, search, statusFilter, departmentFilter]);

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(createEmptyForm());
  };

  useEffect(() => {
    if (!showForm) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeForm();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  const showMessage = (message, type = "success") => {
    setFeedback(message);
    setFeedbackType(type);
  };

  const openNewForm = () => {
    setFeedback("");
    setEditingId(null);
    setForm(createEmptyForm());
    setShowForm(true);
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();

    if (submitting) return;

    const recordName = form.recordName.trim();
    const category = form.category.trim();
    const sharedBy = form.sharedBy.trim();
    const approvedBy = form.approvedBy.trim();

    if (
      !recordName ||
      !category ||
      !form.sourceDepartment ||
      !form.receivingDepartment ||
      !sharedBy ||
      !approvedBy ||
      !form.dateShared ||
      !form.expiryDate
    ) {
      showMessage("Complete all required fields before saving.", "error");
      return;
    }

    if (
      !departments.includes(form.sourceDepartment) ||
      !departments.includes(form.receivingDepartment)
    ) {
      showMessage("Select valid company departments.", "error");
      return;
    }

    if (form.sourceDepartment === form.receivingDepartment) {
      showMessage(
        "The receiving department must be different from the source department.",
        "error",
      );
      return;
    }

    if (!accessLevels.includes(form.accessLevel)) {
      showMessage("Select a valid access level.", "error");
      return;
    }

    if (form.expiryDate <= form.dateShared) {
      showMessage(
        "The expiry date must be later than the sharing date.",
        "error",
      );
      return;
    }

    if (form.dateShared > getLocalDate()) {
      showMessage("The sharing date cannot be in the future.", "error");
      return;
    }

    setSubmitting(true);

    const existingRecord =
      editingId !== null ? shares.find((item) => item.id === editingId) : null;

    if (editingId !== null && !existingRecord) {
      setSubmitting(false);
      showMessage("The selected permission could not be found.", "error");
      return;
    }

    if (editingId !== null && getEffectiveStatus(existingRecord) !== "Active") {
      setSubmitting(false);
      showMessage("Only active sharing permissions can be edited.", "error");
      return;
    }

    const updatedRecord = {
      id: editingId ?? createRecordId(),
      recordName,
      category,
      sourceDepartment: form.sourceDepartment,
      receivingDepartment: form.receivingDepartment,
      accessLevel: form.accessLevel,
      sharedBy,
      approvedBy,
      dateShared: form.dateShared,
      expiryDate: form.expiryDate,
      status: "Active",
      createdAt: existingRecord?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedShares =
      editingId !== null
        ? shares.map((item) => (item.id === editingId ? updatedRecord : item))
        : [updatedRecord, ...shares];

    const saved = saveShares(updatedShares);

    setSubmitting(false);

    if (!saved) {
      showMessage(
        "The permission could not be saved. Check browser storage and try again.",
        "error",
      );
      return;
    }

    setShares(updatedShares);
    setStorageError(false);
    closeForm();

    showMessage(
      editingId !== null
        ? "Sharing permission updated successfully."
        : "Sharing permission recorded successfully.",
    );
  };

  const handleEdit = (item) => {
    if (item.effectiveStatus !== "Active") {
      showMessage("Only active sharing permissions can be edited.", "error");
      return;
    }

    setFeedback("");
    setEditingId(item.id);

    setForm({
      recordName: item.recordName || "",
      category: item.category || "",
      sourceDepartment: item.sourceDepartment || "",
      receivingDepartment: item.receivingDepartment || "",
      accessLevel: item.accessLevel || "View Only",
      sharedBy: item.sharedBy || "",
      approvedBy: item.approvedBy || "",
      dateShared: item.dateShared || getLocalDate(),
      expiryDate: item.expiryDate || "",
    });

    setShowForm(true);
  };

  const handleRevoke = (item) => {
    if (item.effectiveStatus !== "Active") {
      showMessage("This permission is no longer active.", "error");
      return;
    }

    const confirmed = window.confirm(
      `Revoke access to "${item.recordName}" for ${item.receivingDepartment}?`,
    );

    if (!confirmed) return;

    const updatedShares = shares.map((share) =>
      share.id === item.id
        ? {
            ...share,
            status: "Revoked",
            revokedAt: new Date().toISOString(),
          }
        : share,
    );

    if (!saveShares(updatedShares)) {
      showMessage(
        "The permission could not be revoked. Please try again.",
        "error",
      );
      return;
    }

    setShares(updatedShares);
    setStorageError(false);
    showMessage("Sharing permission revoked.");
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
            Maintain a register of approved information-sharing arrangements
            between ÉLAN HOMES departments.
          </p>
        </div>

        <div className="shared-records-header-status">
          <span />
          Controlled Information Sharing
        </div>
      </div>

      {storageError && (
        <div className="shared-records-feedback error" role="alert">
          Some sharing records could not be read or saved. Check browser storage
          before continuing. Existing records have not been intentionally
          deleted.
        </div>
      )}

      {feedback && (
        <div
          className={`shared-records-feedback ${feedbackType}`}
          role={feedbackType === "error" ? "alert" : "status"}
        >
          {feedback}
        </div>
      )}

      <div className="shared-records-stats">
        <div className="shared-records-stat">
          <span>Total Sharing Records</span>
          <strong>{shares.length}</strong>
          <small>Recorded sharing permissions</small>
        </div>

        <div className="shared-records-stat">
          <span>Active Permissions</span>
          <strong>{activeShares}</strong>
          <small>Not yet expired or revoked</small>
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
              Record permission to share selected information without exposing
              an entire source department.
            </p>
          </div>

          <div className="shared-records-actions">
            <button
              type="button"
              className="shared-records-primary-button"
              onClick={showForm ? closeForm : openNewForm}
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
                <label htmlFor="share-record-name">Record Name</label>
                <input
                  id="share-record-name"
                  value={form.recordName}
                  onChange={(event) =>
                    setForm({ ...form, recordName: event.target.value })
                  }
                  placeholder="Enter record name"
                  maxLength={120}
                  required
                />
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-category">Record Category</label>
                <input
                  id="share-category"
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                  placeholder="e.g. Financial Report"
                  maxLength={80}
                  required
                />
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-source">Source Department</label>
                <select
                  id="share-source"
                  value={form.sourceDepartment}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      sourceDepartment: event.target.value,
                      receivingDepartment:
                        event.target.value === form.receivingDepartment
                          ? ""
                          : form.receivingDepartment,
                    })
                  }
                  required
                >
                  <option value="">Select source department</option>
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-receiver">Receiving Department</label>
                <select
                  id="share-receiver"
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
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                </select>
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-access-level">Access Level</label>
                <select
                  id="share-access-level"
                  value={form.accessLevel}
                  onChange={(event) =>
                    setForm({ ...form, accessLevel: event.target.value })
                  }
                >
                  {accessLevels.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-shared-by">Shared By</label>
                <input
                  id="share-shared-by"
                  value={form.sharedBy}
                  onChange={(event) =>
                    setForm({ ...form, sharedBy: event.target.value })
                  }
                  placeholder="Responsible employee"
                  maxLength={100}
                  required
                />
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-approved-by">Approved By</label>
                <input
                  id="share-approved-by"
                  value={form.approvedBy}
                  onChange={(event) =>
                    setForm({ ...form, approvedBy: event.target.value })
                  }
                  placeholder="Authorising person"
                  maxLength={100}
                  required
                />
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-date">Date Shared</label>
                <input
                  id="share-date"
                  type="date"
                  max={getLocalDate()}
                  value={form.dateShared}
                  onChange={(event) =>
                    setForm({ ...form, dateShared: event.target.value })
                  }
                  required
                />
              </div>

              <div className="shared-records-field">
                <label htmlFor="share-expiry">Access Expiry Date</label>
                <input
                  id="share-expiry"
                  type="date"
                  min={form.dateShared || getLocalDate()}
                  value={form.expiryDate}
                  onChange={(event) =>
                    setForm({ ...form, expiryDate: event.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="shared-records-form-note">
              This register documents the intended permission only. Actual
              access must be enforced by the backend.
            </div>

            <div className="shared-records-form-actions">
              <button
                type="submit"
                className="shared-records-primary-button"
                disabled={submitting}
              >
                {submitting
                  ? "Saving..."
                  : editingId !== null
                    ? "Save Changes"
                    : "Create Sharing Permission"}
              </button>

              <button
                type="button"
                className="shared-records-cancel-button"
                onClick={closeForm}
                disabled={submitting}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="shared-records-filters">
          <input
            type="search"
            aria-label="Search sharing records"
            placeholder="Search records or departments..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="All Departments">All Departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by permission status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All Statuses">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Expired">Expired</option>
            <option value="Revoked">Revoked</option>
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
                  <td>{item.expiryDate || "—"}</td>

                  <td>
                    <span
                      className={`shared-records-status ${item.effectiveStatus.toLowerCase()}`}
                    >
                      {item.effectiveStatus}
                    </span>
                  </td>

                  <td>
                    <div className="shared-records-row-actions">
                      {item.effectiveStatus === "Active" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            className="shared-records-edit-button"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRevoke(item)}
                            className="shared-records-revoke-button"
                          >
                            Revoke
                          </button>
                        </>
                      ) : (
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
                    {shares.length === 0
                      ? "No sharing permissions have been recorded yet."
                      : "No matching sharing records found."}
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
              Receiving departments should access only individual records
              explicitly authorised for sharing.
            </p>
          </article>

          <article>
            <span>02</span>
            <h3>Authorised Approval</h3>
            <p>
              Sharing should be approved by the responsible person according to
              company approval procedures.
            </p>
          </article>

          <article>
            <span>03</span>
            <h3>Time-Limited Permissions</h3>
            <p>
              Each sharing arrangement should have a defined expiry date and be
              reviewed when its purpose ends.
            </p>
          </article>

          <article>
            <span>04</span>
            <h3>Revocation and Accountability</h3>
            <p>
              Permissions can be withdrawn. The backend must record the
              authenticated person responsible and the time of the action.
            </p>
          </article>
        </div>
      </section>

      <div className="shared-records-backend-note">
        <strong>Backend implementation required:</strong> This workspace
        maintains a browser-based register of sharing permissions. It does not
        grant or enforce access to actual company records. Secure record-level
        permissions, identity verification, expiry enforcement, approval
        workflows and audit logging must be implemented in the backend.
      </div>
    </div>
  );
}

export default SharedRecordsPermissions;
