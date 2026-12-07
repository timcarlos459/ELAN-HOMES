import { useEffect, useMemo, useState } from "react";
import "./PoliciesProcedures.css";

const STORAGE_KEY = "elanLegalPolicies";
const EVENT_NAME = "elanLegalPoliciesUpdated";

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

const categories = [
  "General Operations",
  "Data Protection",
  "Human Resources",
  "Finance",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Property Management",
  "Health & Safety",
  "Other",
];

const statuses = [
  "Draft",
  "Under Review",
  "Pending Approval",
  "Active",
  "Archived",
];

const confidentialityLevels = [
  "Internal",
  "Confidential",
  "Highly Confidential",
  "Restricted",
];

const emptyForm = {
  title: "",
  category: "General Operations",
  department: "Legal & Compliance",
  version: "1.0",
  owner: "",
  effectiveDate: "",
  reviewDate: "",
  status: "Draft",
  confidentiality: "Internal",
  description: "",
  notes: "",
};

const legacySamples = [
  { id: "POL-001", title: "Data Protection & Privacy Policy" },
  { id: "POL-002", title: "Employee Code of Conduct" },
];

const createId = () =>
  `POL-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`}`;

function normalisePolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return null;
  }

  const id = String(policy.id || "").trim();
  const title = String(policy.title || "").trim();

  if (!id || !title) return null;

  return {
    ...policy,
    id,
    title,
    category: categories.includes(policy.category) ? policy.category : "Other",
    department: departments.includes(policy.department)
      ? policy.department
      : "Legal & Compliance",
    version: String(policy.version || "1.0"),
    owner: String(policy.owner || ""),
    effectiveDate: String(policy.effectiveDate || ""),
    reviewDate: String(policy.reviewDate || ""),
    status: statuses.includes(policy.status) ? policy.status : "Draft",
    confidentiality: confidentialityLevels.includes(policy.confidentiality)
      ? policy.confidentiality
      : "Internal",
    description: String(policy.description || ""),
    notes: String(policy.notes || ""),
    history: Array.isArray(policy.history)
      ? policy.history.filter((entry) => entry && typeof entry === "object")
      : [],
  };
}

function readPolicyStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return { policies: [], error: false };

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { policies: [], error: true };
    }

    const policies = parsed
      .map(normalisePolicy)
      .filter(Boolean)
      .filter(
        (policy) =>
          !legacySamples.some(
            (sample) =>
              policy.id === sample.id && policy.title === sample.title,
          ),
      );

    return { policies, error: false };
  } catch {
    return { policies: [], error: true };
  }
}

function writePolicyStore(policies) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(policies));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!Array.isArray(saved)) return false;

    const savedIds = new Set(saved.map((policy) => policy.id));

    return policies.every((policy) => savedIds.has(policy.id));
  } catch {
    return false;
  }
}

function getStatusClass(status) {
  return String(status || "Draft")
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function formatHistoryDate(value) {
  if (!value) return "Date not recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date not recorded"
    : date.toLocaleString();
}

function PoliciesProcedures() {
  const [initialStore] = useState(readPolicyStore);
  const [policies, setPolicies] = useState(initialStore.policies);
  const [storageError, setStorageError] = useState(initialStore.error);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedPolicy, setSelectedPolicy] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;

      const latest = readPolicyStore();

      setPolicies(latest.policies);
      setStorageError(latest.error);

      if (latest.error) {
        setFeedback({
          type: "error",
          text: "The policy register could not be refreshed.",
        });
        return;
      }

      setSelectedPolicy((previous) =>
        previous
          ? latest.policies.find((policy) => policy.id === previous.id) || null
          : null,
      );
    }

    function handleLocalUpdate() {
      const latest = readPolicyStore();
      setPolicies(latest.policies);
      setStorageError(latest.error);
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener(EVENT_NAME, handleLocalUpdate);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(EVENT_NAME, handleLocalUpdate);
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedPolicy) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      setSelectedPolicy(null);
    }

    document.addEventListener("keydown", handleEscape);

    return () => document.removeEventListener("keydown", handleEscape);
  }, [showForm, selectedPolicy]);

  const filteredPolicies = useMemo(() => {
    return policies.filter((policy) => {
      const searchText = [
        policy.title,
        policy.id,
        policy.category,
        policy.department,
        policy.owner,
      ]
        .join(" ")
        .toLowerCase();

      const searchMatch = searchText.includes(search.trim().toLowerCase());
      const statusMatch =
        statusFilter === "All" || policy.status === statusFilter;
      const categoryMatch =
        categoryFilter === "All" || policy.category === categoryFilter;

      return searchMatch && statusMatch && categoryMatch;
    });
  }, [policies, search, statusFilter, categoryFilter]);

  const activePolicies = policies.filter(
    (policy) => policy.status === "Active",
  ).length;

  const drafts = policies.filter((policy) => policy.status === "Draft").length;

  const underReview = policies.filter(
    (policy) => policy.status === "Under Review",
  ).length;

  function showFeedback(text, type = "error") {
    setFeedback({ text, type });
  }

  function openCreateForm() {
    if (storageError) return;

    setEditingId(null);
    setForm(emptyForm);
    setFeedback(null);
    setShowForm(true);
  }

  function openEditForm(policy) {
    if (storageError) return;

    const latest = readPolicyStore();

    if (latest.error) {
      setStorageError(true);
      showFeedback("The policy register is unavailable.");
      return;
    }

    const current = latest.policies.find((item) => item.id === policy.id);

    if (!current) {
      setPolicies(latest.policies);
      showFeedback("This policy no longer exists. Refresh and try again.");
      return;
    }

    setEditingId(current.id);
    setForm({ ...emptyForm, ...current });
    setSelectedPolicy(null);
    setFeedback(null);
    setShowForm(true);
  }

  function closeForm() {
    if (submitting) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (submitting || storageError) return;

    const title = form.title.trim();
    const owner = form.owner.trim();
    const version = form.version.trim();

    if (!title || !owner || !version) {
      showFeedback("Enter the policy title, version and responsible owner.");
      return;
    }

    if (
      !categories.includes(form.category) ||
      !departments.includes(form.department) ||
      !statuses.includes(form.status) ||
      !confidentialityLevels.includes(form.confidentiality)
    ) {
      showFeedback("One or more policy selections are invalid.");
      return;
    }

    if (
      form.effectiveDate &&
      form.reviewDate &&
      form.reviewDate < form.effectiveDate
    ) {
      showFeedback(
        "The review date cannot be earlier than the effective date.",
      );
      return;
    }

    const latest = readPolicyStore();

    if (latest.error) {
      setStorageError(true);
      showFeedback("The policy register could not be read.");
      return;
    }

    const duplicate = latest.policies.some(
      (policy) =>
        policy.id !== editingId &&
        policy.title.toLowerCase() === title.toLowerCase() &&
        policy.department === form.department,
    );

    if (duplicate) {
      showFeedback(
        "A policy with this title is already registered for this department.",
      );
      return;
    }

    const now = new Date().toISOString();

    const cleanForm = {
      ...form,
      title,
      owner,
      version,
      description: form.description.trim(),
      notes: form.notes.trim(),
    };

    let updatedPolicies;

    if (editingId) {
      const existing = latest.policies.find(
        (policy) => policy.id === editingId,
      );

      if (!existing) {
        setPolicies(latest.policies);
        showFeedback("This policy could not be found. Refresh and try again.");
        return;
      }

      const updatedPolicy = {
        ...existing,
        ...cleanForm,
        history: [
          ...existing.history,
          {
            action: "Policy record updated",
            date: now,
          },
        ],
        updatedAt: now,
      };

      updatedPolicies = latest.policies.map((policy) =>
        policy.id === editingId ? updatedPolicy : policy,
      );
    } else {
      const newPolicy = {
        ...cleanForm,
        id: createId(),
        history: [{ action: "Policy record created", date: now }],
        createdAt: now,
        updatedAt: now,
      };

      updatedPolicies = [newPolicy, ...latest.policies];
    }

    setSubmitting(true);

    const saved = writePolicyStore(updatedPolicies);

    if (!saved) {
      setStorageError(true);
      showFeedback(
        "The policy could not be saved. Browser storage may be unavailable.",
      );
      setSubmitting(false);
      return;
    }

    const verified = readPolicyStore();

    if (
      verified.error ||
      !verified.policies.some((policy) =>
        editingId
          ? policy.id === editingId
          : policy.id === updatedPolicies[0].id,
      )
    ) {
      setStorageError(true);
      showFeedback("The saved policy could not be verified.");
      setSubmitting(false);
      return;
    }

    setPolicies(verified.policies);
    setStorageError(false);
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setSubmitting(false);

    window.dispatchEvent(new Event(EVENT_NAME));

    showFeedback(
      editingId
        ? "Policy record updated successfully."
        : "Policy registered successfully.",
      "success",
    );
  }

  function updateStatus(policyId, newStatus) {
    if (storageError || !statuses.includes(newStatus)) return;

    const latest = readPolicyStore();

    if (latest.error) {
      setStorageError(true);
      showFeedback("The policy register could not be read.");
      return;
    }

    const existing = latest.policies.find((policy) => policy.id === policyId);

    if (!existing || existing.status === newStatus) return;

    const now = new Date().toISOString();

    const updatedPolicies = latest.policies.map((policy) =>
      policy.id === policyId
        ? {
            ...policy,
            status: newStatus,
            history: [
              ...policy.history,
              {
                action: `Status changed to ${newStatus}`,
                date: now,
              },
            ],
            updatedAt: now,
          }
        : policy,
    );

    if (!writePolicyStore(updatedPolicies)) {
      setStorageError(true);
      showFeedback("The status change could not be saved.");
      return;
    }

    const verified = readPolicyStore();

    if (verified.error) {
      setStorageError(true);
      showFeedback("The status update could not be verified.");
      return;
    }

    setPolicies(verified.policies);
    setSelectedPolicy(
      verified.policies.find((policy) => policy.id === policyId) || null,
    );

    window.dispatchEvent(new Event(EVENT_NAME));
    showFeedback("Policy status updated successfully.", "success");
  }

  function deletePolicy(policyId) {
    if (storageError) return;

    const latest = readPolicyStore();

    if (latest.error) {
      setStorageError(true);
      showFeedback("The policy register could not be read.");
      return;
    }

    if (!latest.policies.some((policy) => policy.id === policyId)) {
      setPolicies(latest.policies);
      setSelectedPolicy(null);
      showFeedback("This policy no longer exists.");
      return;
    }

    const confirmed = window.confirm(
      "Remove this policy register entry? This action cannot be undone.",
    );

    if (!confirmed) return;

    const updatedPolicies = latest.policies.filter(
      (policy) => policy.id !== policyId,
    );

    if (!writePolicyStore(updatedPolicies)) {
      setStorageError(true);
      showFeedback("The policy could not be removed from the register.");
      return;
    }

    const verified = readPolicyStore();

    if (
      verified.error ||
      verified.policies.some((policy) => policy.id === policyId)
    ) {
      setStorageError(true);
      showFeedback("The removal could not be verified.");
      return;
    }

    setPolicies(verified.policies);
    setSelectedPolicy(null);

    window.dispatchEvent(new Event(EVENT_NAME));
    showFeedback("Policy register entry removed.", "success");
  }

  return (
    <div className="lpp-workspace">
      <div className="lpp-header">
        <div>
          <h2>Policies & Procedures</h2>
          <p>
            Maintain company policies, operational procedures, review schedules
            and approval records.
          </p>
        </div>

        <button
          className="lpp-primary-btn"
          onClick={openCreateForm}
          disabled={storageError}
          type="button"
        >
          + Add Policy
        </button>
      </div>

      <div className="lpp-notice">
        Policy records should reflect documents that have actually been prepared
        and approved. Saving a record here does not constitute legal approval or
        publish a policy to employees.
      </div>

      {storageError && (
        <div className="lpp-feedback error" role="alert">
          Policy storage is unavailable or contains invalid data. Changes are
          disabled to protect existing records.
        </div>
      )}

      {feedback && (
        <div
          className={`lpp-feedback ${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="lpp-stats">
        <div className="lpp-stat-card">
          <span>Total Policies</span>
          <strong>{policies.length}</strong>
        </div>
        <div className="lpp-stat-card">
          <span>Active Policies</span>
          <strong>{activePolicies}</strong>
        </div>
        <div className="lpp-stat-card">
          <span>Draft Policies</span>
          <strong>{drafts}</strong>
        </div>
        <div className="lpp-stat-card">
          <span>Under Review</span>
          <strong>{underReview}</strong>
        </div>
      </div>

      <div className="lpp-panel">
        <div className="lpp-panel-heading">
          <div>
            <h3>Company Policy Register</h3>
            <p>Search and manage registered company policies.</p>
          </div>
        </div>

        <div className="lpp-toolbar">
          <div className="lpp-search">
            <input
              type="search"
              placeholder="Search policy title, reference, owner..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search policies"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by policy status"
          >
            <option value="All">All Statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by policy category"
          >
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="lpp-table-wrap">
          <table className="lpp-table">
            <thead>
              <tr>
                <th>Policy Reference</th>
                <th>Policy Title</th>
                <th>Department</th>
                <th>Version</th>
                <th>Review Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredPolicies.length === 0 ? (
                <tr>
                  <td colSpan="7" className="lpp-empty">
                    No policies found.
                  </td>
                </tr>
              ) : (
                filteredPolicies.map((policy) => (
                  <tr key={policy.id}>
                    <td>
                      <strong>{policy.id}</strong>
                    </td>
                    <td>{policy.title}</td>
                    <td>{policy.department}</td>
                    <td>{policy.version}</td>
                    <td>{policy.reviewDate || "Not set"}</td>
                    <td>
                      <span
                        className={`lpp-status ${getStatusClass(policy.status)}`}
                      >
                        {policy.status}
                      </span>
                    </td>
                    <td>
                      <div className="lpp-actions">
                        <button
                          className="lpp-action-btn"
                          onClick={() => setSelectedPolicy(policy)}
                          type="button"
                        >
                          View
                        </button>
                        <button
                          className="lpp-action-btn"
                          onClick={() => openEditForm(policy)}
                          disabled={storageError}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="lpp-action-btn danger"
                          onClick={() => deletePolicy(policy.id)}
                          disabled={storageError}
                          type="button"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="lpp-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="lpp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lpp-form-title"
          >
            <div className="lpp-modal-header">
              <h3 id="lpp-form-title">
                {editingId ? "Update Policy" : "Register New Policy"}
              </h3>
              <button
                className="lpp-close-btn"
                onClick={closeForm}
                type="button"
                disabled={submitting}
                aria-label="Close policy form"
              >
                ×
              </button>
            </div>

            <form className="lpp-form" onSubmit={handleSubmit}>
              <div className="lpp-form-group">
                <label htmlFor="lpp-title">Policy Title *</label>
                <input
                  id="lpp-title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={180}
                  required
                />
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-category">Policy Category</label>
                <select
                  id="lpp-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-department">Responsible Department</label>
                <select
                  id="lpp-department"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                >
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-version">Policy Version *</label>
                <input
                  id="lpp-version"
                  name="version"
                  value={form.version}
                  onChange={handleChange}
                  maxLength={30}
                  required
                />
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-owner">Responsible Owner *</label>
                <input
                  id="lpp-owner"
                  name="owner"
                  value={form.owner}
                  onChange={handleChange}
                  maxLength={120}
                  required
                />
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-confidentiality">Confidentiality</label>
                <select
                  id="lpp-confidentiality"
                  name="confidentiality"
                  value={form.confidentiality}
                  onChange={handleChange}
                >
                  {confidentialityLevels.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-effective-date">Effective Date</label>
                <input
                  id="lpp-effective-date"
                  type="date"
                  name="effectiveDate"
                  value={form.effectiveDate}
                  onChange={handleChange}
                />
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-review-date">Next Review Date</label>
                <input
                  id="lpp-review-date"
                  type="date"
                  name="reviewDate"
                  value={form.reviewDate}
                  min={form.effectiveDate || undefined}
                  onChange={handleChange}
                />
              </div>

              <div className="lpp-form-group">
                <label htmlFor="lpp-status">Policy Status</label>
                <select
                  id="lpp-status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lpp-form-group full">
                <label htmlFor="lpp-description">Description</label>
                <textarea
                  id="lpp-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  maxLength={3000}
                />
              </div>

              <div className="lpp-form-group full">
                <label htmlFor="lpp-notes">Internal Notes</label>
                <textarea
                  id="lpp-notes"
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  maxLength={3000}
                />
              </div>

              <div className="lpp-form-actions">
                <button
                  type="button"
                  className="lpp-secondary-btn"
                  onClick={closeForm}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="lpp-primary-btn"
                  disabled={submitting || storageError}
                >
                  {submitting
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Save Policy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedPolicy && (
        <div
          className="lpp-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedPolicy(null);
          }}
        >
          <div
            className="lpp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lpp-details-title"
          >
            <div className="lpp-modal-header">
              <h3 id="lpp-details-title">Policy Details</h3>
              <button
                className="lpp-close-btn"
                onClick={() => setSelectedPolicy(null)}
                type="button"
                aria-label="Close policy details"
              >
                ×
              </button>
            </div>

            <div className="lpp-details">
              {[
                ["Reference", selectedPolicy.id],
                ["Policy Title", selectedPolicy.title],
                ["Category", selectedPolicy.category],
                ["Department", selectedPolicy.department],
                ["Version", selectedPolicy.version],
                ["Responsible Owner", selectedPolicy.owner],
                ["Effective Date", selectedPolicy.effectiveDate || "Not set"],
                ["Review Date", selectedPolicy.reviewDate || "Not set"],
                ["Status", selectedPolicy.status],
                ["Confidentiality", selectedPolicy.confidentiality],
                ["Description", selectedPolicy.description || "Not provided"],
                ["Internal Notes", selectedPolicy.notes || "None"],
              ].map(([label, value]) => (
                <div className="lpp-detail-item" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className="lpp-history">
              <h4>Record History</h4>
              {selectedPolicy.history.length ? (
                selectedPolicy.history
                  .slice()
                  .reverse()
                  .map((entry, index) => (
                    <div
                      className="lpp-history-item"
                      key={`${entry.date || "entry"}-${index}`}
                    >
                      <strong>{entry.action || "Record updated"}</strong>
                      <span>{formatHistoryDate(entry.date)}</span>
                    </div>
                  ))
              ) : (
                <p>No history recorded.</p>
              )}
            </div>

            <div className="lpp-detail-actions">
              <label htmlFor="lpp-status-update">Update Status</label>
              <select
                id="lpp-status-update"
                value={selectedPolicy.status}
                onChange={(event) =>
                  updateStatus(selectedPolicy.id, event.target.value)
                }
                disabled={storageError}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <button
                className="lpp-primary-btn"
                onClick={() => openEditForm(selectedPolicy)}
                disabled={storageError}
                type="button"
              >
                Edit Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PoliciesProcedures;
