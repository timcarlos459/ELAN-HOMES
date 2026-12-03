import { useEffect, useState } from "react";
import "./PoliciesProcedures.css";

const STORAGE_KEY = "elanLegalPolicies";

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

const initialPolicies = [
  {
    id: "POL-001",
    title: "Data Protection & Privacy Policy",
    category: "Data Protection",
    department: "Legal & Compliance",
    version: "1.0",
    owner: "Legal Department",
    effectiveDate: "",
    reviewDate: "",
    status: "Under Review",
    confidentiality: "Confidential",
    description: "Guidelines for handling personal and company information.",
    notes: "Sample policy record. Confirm the actual policy before approval.",
    history: [],
  },
  {
    id: "POL-002",
    title: "Employee Code of Conduct",
    category: "Human Resources",
    department: "Human Resources",
    version: "1.0",
    owner: "Human Resources",
    effectiveDate: "",
    reviewDate: "",
    status: "Draft",
    confidentiality: "Internal",
    description: "Expected standards of professional conduct for employees.",
    notes: "Sample policy record.",
    history: [],
  },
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

function readPolicies() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialPolicies;
  } catch {
    return initialPolicies;
  }
}

function createPolicyId() {
  return `POL-${Date.now()}`;
}

function PoliciesProcedures() {
  const [policies, setPolicies] = useState(readPolicies);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(policies));
  }, [policies]);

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

  const filteredPolicies = policies.filter((policy) => {
    const searchMatch = [
      policy.title,
      policy.id,
      policy.category,
      policy.department,
      policy.owner,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const statusMatch =
      statusFilter === "All" || policy.status === statusFilter;

    const categoryMatch =
      categoryFilter === "All" || policy.category === categoryFilter;

    return searchMatch && statusMatch && categoryMatch;
  });

  const totalPolicies = policies.length;
  const activePolicies = policies.filter(
    (policy) => policy.status === "Active",
  ).length;
  const drafts = policies.filter((policy) => policy.status === "Draft").length;
  const underReview = policies.filter(
    (policy) => policy.status === "Under Review",
  ).length;

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(policy) {
    setEditingId(policy.id);
    setForm({
      ...emptyForm,
      ...policy,
    });
    setShowForm(true);
    setSelectedPolicy(null);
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

    if (!form.title.trim() || !form.owner.trim()) {
      alert("Please enter the policy title and responsible owner.");
      return;
    }

    if (
      form.effectiveDate &&
      form.reviewDate &&
      form.reviewDate < form.effectiveDate
    ) {
      alert("The review date cannot be earlier than the effective date.");
      return;
    }

    const now = new Date().toISOString();

    if (editingId) {
      setPolicies((previous) =>
        previous.map((policy) => {
          if (policy.id !== editingId) return policy;

          const changed =
            policy.version !== form.version ||
            policy.status !== form.status ||
            policy.title !== form.title;

          return {
            ...policy,
            ...form,
            history: [
              ...(policy.history || []),
              {
                action: changed
                  ? "Policy details or version updated"
                  : "Policy record updated",
                date: now,
              },
            ],
            updatedAt: now,
          };
        }),
      );
    } else {
      const newPolicy = {
        ...form,
        id: createPolicyId(),
        history: [
          {
            action: "Policy record created",
            date: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      setPolicies((previous) => [newPolicy, ...previous]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function updateStatus(policyId, newStatus) {
    const now = new Date().toISOString();

    setPolicies((previous) =>
      previous.map((policy) =>
        policy.id === policyId
          ? {
              ...policy,
              status: newStatus,
              history: [
                ...(policy.history || []),
                {
                  action: `Status changed to ${newStatus}`,
                  date: now,
                },
              ],
              updatedAt: now,
            }
          : policy,
      ),
    );

    setSelectedPolicy((previous) =>
      previous?.id === policyId ? { ...previous, status: newStatus } : previous,
    );
  }

  function deletePolicy(policyId) {
    const confirmed = window.confirm(
      "Remove this policy register entry? This action cannot be undone.",
    );

    if (!confirmed) return;

    setPolicies((previous) =>
      previous.filter((policy) => policy.id !== policyId),
    );

    setSelectedPolicy(null);
  }

  function getStatusClass(status) {
    return status.toLowerCase().replace(/\s+/g, "-");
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

        <button className="lpp-primary-btn" onClick={openCreateForm}>
          + Add Policy
        </button>
      </div>

      <div className="lpp-notice">
        Policy records should reflect documents that have actually been prepared
        and approved. Saving a record here does not constitute legal approval or
        publish a policy to employees.
      </div>

      <div className="lpp-stats">
        <div className="lpp-stat-card">
          <span>Total Policies</span>
          <strong>{totalPolicies}</strong>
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
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Under Review">Under Review</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Active">Active</option>
            <option value="Archived">Archived</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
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
                        >
                          View
                        </button>

                        <button
                          className="lpp-action-btn"
                          onClick={() => openEditForm(policy)}
                        >
                          Edit
                        </button>

                        <button
                          className="lpp-action-btn danger"
                          onClick={() => deletePolicy(policy.id)}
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
        <div className="lpp-modal-overlay">
          <div className="lpp-modal">
            <div className="lpp-modal-header">
              <h3>{editingId ? "Update Policy" : "Register New Policy"}</h3>

              <button
                className="lpp-close-btn"
                onClick={() => setShowForm(false)}
                type="button"
              >
                ×
              </button>
            </div>

            <form className="lpp-form" onSubmit={handleSubmit}>
              <div className="lpp-form-group">
                <label>Policy Title *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter policy title"
                  required
                />
              </div>

              <div className="lpp-form-group">
                <label>Policy Category</label>
                <select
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
                <label>Responsible Department</label>
                <select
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
                <label>Policy Version</label>
                <input
                  name="version"
                  value={form.version}
                  onChange={handleChange}
                  placeholder="e.g. 1.0"
                />
              </div>

              <div className="lpp-form-group">
                <label>Responsible Owner *</label>
                <input
                  name="owner"
                  value={form.owner}
                  onChange={handleChange}
                  placeholder="Name or responsible office"
                  required
                />
              </div>

              <div className="lpp-form-group">
                <label>Confidentiality</label>
                <select
                  name="confidentiality"
                  value={form.confidentiality}
                  onChange={handleChange}
                >
                  <option value="Internal">Internal</option>
                  <option value="Confidential">Confidential</option>
                  <option value="Highly Confidential">
                    Highly Confidential
                  </option>
                  <option value="Restricted">Restricted</option>
                </select>
              </div>

              <div className="lpp-form-group">
                <label>Effective Date</label>
                <input
                  type="date"
                  name="effectiveDate"
                  value={form.effectiveDate}
                  onChange={handleChange}
                />
              </div>

              <div className="lpp-form-group">
                <label>Next Review Date</label>
                <input
                  type="date"
                  name="reviewDate"
                  value={form.reviewDate}
                  onChange={handleChange}
                />
              </div>

              <div className="lpp-form-group">
                <label>Policy Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Draft">Draft</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Pending Approval">Pending Approval</option>
                  <option value="Active">Active</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              <div className="lpp-form-group full">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the purpose and scope of this policy..."
                />
              </div>

              <div className="lpp-form-group full">
                <label>Internal Notes</label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add review notes or relevant information..."
                />
              </div>

              <div className="lpp-form-actions">
                <button
                  type="button"
                  className="lpp-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="lpp-primary-btn">
                  {editingId ? "Save Changes" : "Save Policy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedPolicy && (
        <div className="lpp-modal-overlay">
          <div className="lpp-modal">
            <div className="lpp-modal-header">
              <h3>Policy Details</h3>

              <button
                className="lpp-close-btn"
                onClick={() => setSelectedPolicy(null)}
                type="button"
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

              {selectedPolicy.history?.length ? (
                selectedPolicy.history
                  .slice()
                  .reverse()
                  .map((entry, index) => (
                    <div className="lpp-history-item" key={index}>
                      <strong>{entry.action}</strong>
                      <span>{new Date(entry.date).toLocaleString()}</span>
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
              >
                <option value="Draft">Draft</option>
                <option value="Under Review">Under Review</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
              </select>

              <button
                className="lpp-primary-btn"
                onClick={() => openEditForm(selectedPolicy)}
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
