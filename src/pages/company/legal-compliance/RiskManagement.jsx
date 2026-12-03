import { useEffect, useMemo, useState } from "react";
import "./RiskManagement.css";

const STORAGE_KEY = "elanLegalRisks";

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
  "Financial",
  "Operational",
  "Legal",
  "Regulatory",
  "Data Protection",
  "Cybersecurity",
  "Reputational",
  "Health & Safety",
  "Contractual",
  "Strategic",
  "Other",
];

const likelihoodOptions = [
  "Rare",
  "Unlikely",
  "Possible",
  "Likely",
  "Almost Certain",
];
const impactOptions = ["Insignificant", "Minor", "Moderate", "Major", "Severe"];

const statusOptions = [
  "Identified",
  "Under Assessment",
  "Mitigation in Progress",
  "Monitoring",
  "Escalated",
  "Closed",
];

const emptyForm = {
  title: "",
  category: "Operational",
  department: "Legal & Compliance",
  description: "",
  likelihood: "Possible",
  impact: "Moderate",
  mitigation: "",
  owner: "",
  reviewDate: "",
  status: "Identified",
  residualLikelihood: "Possible",
  residualImpact: "Moderate",
  notes: "",
};

const sampleRisks = [
  {
    id: "RSK-001",
    ...emptyForm,
    title: "Delayed renewal of required business permits",
    category: "Regulatory",
    department: "Legal & Compliance",
    description:
      "Risk of business disruption or penalties if applicable operating permits are not renewed on time.",
    likelihood: "Possible",
    impact: "Major",
    mitigation:
      "Maintain a central renewal calendar, assign responsible officers and review expiry dates regularly.",
    owner: "Legal & Compliance Officer",
    reviewDate: "",
    status: "Under Assessment",
    residualLikelihood: "Unlikely",
    residualImpact: "Major",
    notes:
      "Sample record. Confirm the permits and obligations that apply to the business.",
    history: [
      {
        action: "Risk record created",
        date: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "RSK-002",
    ...emptyForm,
    title: "Unauthorised access to confidential company information",
    category: "Data Protection",
    department: "Technology & IT",
    description:
      "Sensitive employee, customer or business information could be accessed by individuals without appropriate authorisation.",
    likelihood: "Possible",
    impact: "Severe",
    mitigation:
      "Apply role-based access, individual accounts, access reviews, security monitoring and appropriate incident response procedures.",
    owner: "Technology & IT",
    reviewDate: "",
    status: "Mitigation in Progress",
    residualLikelihood: "Unlikely",
    residualImpact: "Major",
    notes:
      "Sample record. Review controls and applicable data protection obligations.",
    history: [
      {
        action: "Risk record created",
        date: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function readRisks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleRisks));
      return sampleRisks;
    }

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function calculateRisk(likelihood, impact) {
  const likelihoodScore = likelihoodOptions.indexOf(likelihood) + 1;
  const impactScore = impactOptions.indexOf(impact) + 1;

  return likelihoodScore * impactScore;
}

function riskLevel(score) {
  if (score >= 20) return "Critical";
  if (score >= 12) return "High";
  if (score >= 6) return "Medium";
  return "Low";
}

function formatDate(date) {
  if (!date) return "Not set";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function createRiskId(risks) {
  const highest = risks.reduce((max, risk) => {
    const number = Number(risk.id?.replace("RSK-", "")) || 0;
    return Math.max(max, number);
  }, 0);

  return `RSK-${String(highest + 1).padStart(3, "0")}`;
}

export default function RiskManagement() {
  const [risks, setRisks] = useState(readRisks);
  const [search, setSearch] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterLevel, setFilterLevel] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selectedRisk, setSelectedRisk] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(risks));
  }, [risks]);

  const getInherentScore = (risk) =>
    calculateRisk(risk.likelihood, risk.impact);

  const getResidualScore = (risk) =>
    calculateRisk(risk.residualLikelihood, risk.residualImpact);

  const stats = useMemo(() => {
    const openRisks = risks.filter((risk) => risk.status !== "Closed");

    return {
      total: risks.length,
      open: openRisks.length,
      critical: openRisks.filter(
        (risk) => riskLevel(getInherentScore(risk)) === "Critical",
      ).length,
      high: openRisks.filter(
        (risk) => riskLevel(getInherentScore(risk)) === "High",
      ).length,
      mitigation: risks.filter(
        (risk) => risk.status === "Mitigation in Progress",
      ).length,
      closed: risks.filter((risk) => risk.status === "Closed").length,
    };
  }, [risks]);

  const filteredRisks = useMemo(() => {
    return risks.filter((risk) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        risk.id,
        risk.title,
        risk.description,
        risk.owner,
        risk.department,
        risk.category,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesDepartment =
        filterDepartment === "All" || risk.department === filterDepartment;

      const matchesCategory =
        filterCategory === "All" || risk.category === filterCategory;

      const matchesStatus =
        filterStatus === "All" || risk.status === filterStatus;

      const matchesLevel =
        filterLevel === "All" ||
        riskLevel(getInherentScore(risk)) === filterLevel;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesCategory &&
        matchesStatus &&
        matchesLevel
      );
    });
  }, [
    risks,
    search,
    filterDepartment,
    filterCategory,
    filterStatus,
    filterLevel,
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

  function openEditForm(risk) {
    setEditingId(risk.id);
    setForm({
      ...emptyForm,
      ...risk,
    });
    setSelectedRisk(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function saveRisk(event) {
    event.preventDefault();

    if (!form.title.trim() || !form.description.trim()) {
      alert("Please enter the risk title and description.");
      return;
    }

    if (!form.owner.trim()) {
      alert("Please enter the responsible risk owner.");
      return;
    }

    const now = new Date().toISOString();

    if (editingId) {
      setRisks((previous) =>
        previous.map((risk) =>
          risk.id === editingId
            ? {
                ...risk,
                ...form,
                title: form.title.trim(),
                owner: form.owner.trim(),
                updatedAt: now,
                history: [
                  ...(risk.history || []),
                  {
                    action: "Risk record updated",
                    date: now,
                  },
                ],
              }
            : risk,
        ),
      );
    } else {
      const newRisk = {
        ...form,
        id: createRiskId(risks),
        title: form.title.trim(),
        owner: form.owner.trim(),
        createdAt: now,
        updatedAt: now,
        history: [
          {
            action: "Risk record created",
            date: now,
          },
        ],
      };

      setRisks((previous) => [newRisk, ...previous]);
    }

    closeForm();
  }

  function updateStatus(risk, newStatus) {
    const now = new Date().toISOString();

    setRisks((previous) =>
      previous.map((item) =>
        item.id === risk.id
          ? {
              ...item,
              status: newStatus,
              updatedAt: now,
              history: [
                ...(item.history || []),
                {
                  action: `Status changed to ${newStatus}`,
                  date: now,
                },
              ],
            }
          : item,
      ),
    );

    setSelectedRisk((previous) =>
      previous?.id === risk.id
        ? { ...previous, status: newStatus, updatedAt: now }
        : previous,
    );
  }

  function deleteRisk(risk) {
    const confirmed = window.confirm(`Remove risk ${risk.id} - ${risk.title}?`);

    if (!confirmed) return;

    setRisks((previous) => previous.filter((item) => item.id !== risk.id));

    setSelectedRisk(null);
  }

  function levelClass(level) {
    return `risk-level risk-level-${level.toLowerCase()}`;
  }

  return (
    <div className="rm-page">
      <div className="rm-heading">
        <div>
          <span className="rm-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Risk Management</h1>
          <p>
            Identify, assess, monitor and document risks affecting the company
            and its departments.
          </p>
        </div>

        <button className="rm-primary-btn" onClick={openNewForm}>
          + Register New Risk
        </button>
      </div>

      <div className="rm-notice">
        <strong>Risk register notice</strong>
        <p>
          This workspace is an internal risk-tracking register. Risk scores are
          indicative assessment tools, not guarantees of safety or legal
          compliance. Review assessments with the appropriate responsible
          officers.
        </p>
      </div>

      <div className="rm-stats">
        <div className="rm-stat-card">
          <span>Total Risks</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="rm-stat-card">
          <span>Open Risks</span>
          <strong>{stats.open}</strong>
        </div>

        <div className="rm-stat-card rm-stat-critical">
          <span>Critical Risks</span>
          <strong>{stats.critical}</strong>
        </div>

        <div className="rm-stat-card rm-stat-high">
          <span>High Risks</span>
          <strong>{stats.high}</strong>
        </div>

        <div className="rm-stat-card">
          <span>Mitigation in Progress</span>
          <strong>{stats.mitigation}</strong>
        </div>

        <div className="rm-stat-card">
          <span>Closed Risks</span>
          <strong>{stats.closed}</strong>
        </div>
      </div>

      <div className="rm-toolbar">
        <input
          type="search"
          placeholder="Search risks, references, owners..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filterDepartment}
          onChange={(event) => setFilterDepartment(event.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((department) => (
            <option key={department} value={department}>
              {department}
            </option>
          ))}
        </select>

        <select
          value={filterCategory}
          onChange={(event) => setFilterCategory(event.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          value={filterLevel}
          onChange={(event) => setFilterLevel(event.target.value)}
        >
          <option value="All">All Risk Levels</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      <div className="rm-table-card">
        <div className="rm-table-heading">
          <div>
            <h2>Company Risk Register</h2>
            <p>{filteredRisks.length} risk records found</p>
          </div>
        </div>

        <div className="rm-table-wrap">
          <table className="rm-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Risk</th>
                <th>Department</th>
                <th>Inherent Level</th>
                <th>Residual Level</th>
                <th>Owner</th>
                <th>Review Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRisks.map((risk) => {
                const inherent = riskLevel(getInherentScore(risk));
                const residual = riskLevel(getResidualScore(risk));

                return (
                  <tr key={risk.id}>
                    <td className="rm-reference">{risk.id}</td>
                    <td>
                      <strong>{risk.title}</strong>
                      <small>{risk.category}</small>
                    </td>
                    <td>{risk.department}</td>
                    <td>
                      <span className={levelClass(inherent)}>{inherent}</span>
                    </td>
                    <td>
                      <span className={levelClass(residual)}>{residual}</span>
                    </td>
                    <td>{risk.owner}</td>
                    <td>{formatDate(risk.reviewDate)}</td>
                    <td>
                      <span className="rm-status">{risk.status}</span>
                    </td>
                    <td>
                      <button
                        className="rm-view-btn"
                        onClick={() => setSelectedRisk(risk)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredRisks.length === 0 && (
                <tr>
                  <td colSpan="9" className="rm-empty">
                    No risk records match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="rm-modal-overlay">
          <div className="rm-modal rm-form-modal">
            <div className="rm-modal-header">
              <div>
                <span className="rm-eyebrow">RISK REGISTER</span>
                <h2>{editingId ? "Edit Risk" : "Register New Risk"}</h2>
              </div>

              <button className="rm-close" onClick={closeForm}>
                ×
              </button>
            </div>

            <form onSubmit={saveRisk}>
              <div className="rm-form-grid">
                <label className="rm-full">
                  Risk Title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="Enter the risk title"
                    required
                  />
                </label>

                <label>
                  Risk Category
                  <select
                    name="category"
                    value={form.category}
                    onChange={updateField}
                  >
                    {categories.map((category) => (
                      <option key={category}>{category}</option>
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

                <label className="rm-full">
                  Risk Description *
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    rows="3"
                    placeholder="Describe the risk and its possible consequences"
                    required
                  />
                </label>

                <label>
                  Likelihood
                  <select
                    name="likelihood"
                    value={form.likelihood}
                    onChange={updateField}
                  >
                    {likelihoodOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Impact
                  <select
                    name="impact"
                    value={form.impact}
                    onChange={updateField}
                  >
                    {impactOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <div className="rm-score-preview rm-full">
                  <span>Inherent Risk Assessment</span>
                  <strong>
                    {riskLevel(calculateRisk(form.likelihood, form.impact))}
                  </strong>
                  <small>
                    Score: {calculateRisk(form.likelihood, form.impact)} / 25
                  </small>
                </div>

                <label className="rm-full">
                  Mitigation / Required Action
                  <textarea
                    name="mitigation"
                    value={form.mitigation}
                    onChange={updateField}
                    rows="3"
                    placeholder="Describe the actions planned to reduce or manage this risk"
                  />
                </label>

                <label>
                  Responsible Risk Owner *
                  <input
                    name="owner"
                    value={form.owner}
                    onChange={updateField}
                    placeholder="Enter responsible officer"
                    required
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
                  Current Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={updateField}
                  >
                    {statusOptions.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <div className="rm-subheading rm-full">
                  Residual Risk Assessment
                  <small>
                    Estimate the remaining risk after mitigation measures.
                  </small>
                </div>

                <label>
                  Residual Likelihood
                  <select
                    name="residualLikelihood"
                    value={form.residualLikelihood}
                    onChange={updateField}
                  >
                    {likelihoodOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Residual Impact
                  <select
                    name="residualImpact"
                    value={form.residualImpact}
                    onChange={updateField}
                  >
                    {impactOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>

                <div className="rm-score-preview rm-full">
                  <span>Residual Risk Assessment</span>
                  <strong>
                    {riskLevel(
                      calculateRisk(
                        form.residualLikelihood,
                        form.residualImpact,
                      ),
                    )}
                  </strong>
                  <small>
                    Score:{" "}
                    {calculateRisk(
                      form.residualLikelihood,
                      form.residualImpact,
                    )}{" "}
                    / 25
                  </small>
                </div>

                <label className="rm-full">
                  Additional Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateField}
                    rows="3"
                    placeholder="Add supporting notes or review observations"
                  />
                </label>
              </div>

              <div className="rm-form-actions">
                <button
                  type="button"
                  className="rm-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button type="submit" className="rm-primary-btn">
                  {editingId ? "Save Changes" : "Register Risk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRisk && (
        <div className="rm-modal-overlay">
          <div className="rm-modal">
            <div className="rm-modal-header">
              <div>
                <span className="rm-eyebrow">{selectedRisk.id}</span>
                <h2>{selectedRisk.title}</h2>
              </div>

              <button
                className="rm-close"
                onClick={() => setSelectedRisk(null)}
              >
                ×
              </button>
            </div>

            <div className="rm-detail-grid">
              <div>
                <span>Category</span>
                <strong>{selectedRisk.category}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedRisk.department}</strong>
              </div>

              <div>
                <span>Risk Owner</span>
                <strong>{selectedRisk.owner}</strong>
              </div>

              <div>
                <span>Review Date</span>
                <strong>{formatDate(selectedRisk.reviewDate)}</strong>
              </div>

              <div>
                <span>Inherent Risk</span>
                <strong>
                  {riskLevel(getInherentScore(selectedRisk))} (
                  {getInherentScore(selectedRisk)}/25)
                </strong>
              </div>

              <div>
                <span>Residual Risk</span>
                <strong>
                  {riskLevel(getResidualScore(selectedRisk))} (
                  {getResidualScore(selectedRisk)}/25)
                </strong>
              </div>

              <div className="rm-detail-full">
                <span>Description</span>
                <p>{selectedRisk.description}</p>
              </div>

              <div className="rm-detail-full">
                <span>Mitigation / Required Action</span>
                <p>
                  {selectedRisk.mitigation || "No mitigation action recorded."}
                </p>
              </div>

              <div>
                <span>Likelihood</span>
                <strong>{selectedRisk.likelihood}</strong>
              </div>

              <div>
                <span>Impact</span>
                <strong>{selectedRisk.impact}</strong>
              </div>

              <div>
                <span>Residual Likelihood</span>
                <strong>{selectedRisk.residualLikelihood}</strong>
              </div>

              <div>
                <span>Residual Impact</span>
                <strong>{selectedRisk.residualImpact}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedRisk.status}</strong>
              </div>

              <div>
                <span>Last Updated</span>
                <strong>
                  {selectedRisk.updatedAt
                    ? new Date(selectedRisk.updatedAt).toLocaleString()
                    : "Not recorded"}
                </strong>
              </div>

              <div className="rm-detail-full">
                <span>Additional Notes</span>
                <p>{selectedRisk.notes || "No additional notes."}</p>
              </div>
            </div>

            <div className="rm-status-update">
              <label>
                Update Risk Status
                <select
                  value={selectedRisk.status}
                  onChange={(event) =>
                    updateStatus(selectedRisk, event.target.value)
                  }
                >
                  {statusOptions.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rm-history">
              <h3>Risk Activity History</h3>

              {selectedRisk.history?.length ? (
                [...selectedRisk.history].reverse().map((entry, index) => (
                  <div className="rm-history-item" key={index}>
                    <strong>{entry.action}</strong>
                    <span>{new Date(entry.date).toLocaleString()}</span>
                  </div>
                ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="rm-detail-actions">
              <button
                className="rm-danger-btn"
                onClick={() => deleteRisk(selectedRisk)}
              >
                Remove Record
              </button>

              <button
                className="rm-secondary-btn"
                onClick={() => openEditForm(selectedRisk)}
              >
                Edit Risk
              </button>

              <button
                className="rm-primary-btn"
                onClick={() => setSelectedRisk(null)}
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
