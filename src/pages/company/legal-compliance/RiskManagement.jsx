import { useEffect, useMemo, useState } from "react";
import "./RiskManagement.css";

const STORAGE_KEY = "elanLegalRisks";
const UPDATE_EVENT = "elanLegalRisksUpdated";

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

// Remove only the two exact legacy sample records.
// Genuine company records are preserved.
function isLegacySample(risk) {
  return (
    (risk.id === "RSK-001" &&
      risk.title === "Delayed renewal of required business permits") ||
    (risk.id === "RSK-002" &&
      risk.title === "Unauthorised access to confidential company information")
  );
}

function normaliseRiskRecords(value) {
  if (!Array.isArray(value)) {
    throw new Error("The risk register data is not in a valid format.");
  }

  return value
    .filter(
      (risk) =>
        risk &&
        typeof risk === "object" &&
        !Array.isArray(risk) &&
        !isLegacySample(risk),
    )
    .map((risk) => ({
      ...emptyForm,
      ...risk,
      id: String(risk.id || ""),
      history: Array.isArray(risk.history)
        ? risk.history.filter(
            (entry) =>
              entry &&
              typeof entry === "object" &&
              typeof entry.action === "string",
          )
        : [],
    }))
    .filter((risk) => risk.id);
}

function readRisks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(stored);

    return {
      records: normaliseRiskRecords(parsed),
      error: false,
    };
  } catch {
    return { records: [], error: true };
  }
}

function writeRisks(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  window.dispatchEvent(new Event(UPDATE_EVENT));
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

function getInherentScore(risk) {
  return calculateRisk(risk.likelihood, risk.impact);
}

function getResidualScore(risk) {
  return calculateRisk(risk.residualLikelihood, risk.residualImpact);
}

function formatDate(date) {
  if (!date) return "Not set";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "Invalid date";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date) {
  if (!date) return "Not recorded";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not recorded";

  return parsed.toLocaleString("en-GB");
}

function createRiskId(risks) {
  const highest = risks.reduce((max, risk) => {
    const number = Number(risk.id?.replace("RSK-", "")) || 0;
    return Math.max(max, number);
  }, 0);

  return `RSK-${String(highest + 1).padStart(3, "0")}`;
}

function createHistoryEntry(action) {
  return {
    action,
    date: new Date().toISOString(),
  };
}

export default function RiskManagement() {
  const [initialData] = useState(() => readRisks());

  const [risks, setRisks] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  const [search, setSearch] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterLevel, setFilterLevel] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selectedRisk, setSelectedRisk] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });

  function showMessage(message, type = "success") {
    setFeedback(message);
    setFeedbackType(type);
  }

  // Listen for changes made in another tab or workspace instance.
  useEffect(() => {
    function refreshRecords() {
      const result = readRisks();

      setRisks(result.records);
      setStorageError(result.error);
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY) {
        refreshRecords();
      }
    }

    window.addEventListener(UPDATE_EVENT, refreshRecords);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Close modals with Escape.
  useEffect(() => {
    if (!showForm && !selectedRisk) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      if (showForm) {
        setShowForm(false);
        setEditingId(null);
        setForm({ ...emptyForm });
      } else {
        setSelectedRisk(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedRisk]);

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

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
    setFeedback("");
  }

  function openEditForm(risk) {
    setEditingId(risk.id);
    setForm({
      ...emptyForm,
      ...risk,
    });
    setSelectedRisk(null);
    setShowForm(true);
    setFeedback("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function saveRisk(event) {
    event.preventDefault();

    if (storageError) {
      showMessage(
        "The risk register cannot be saved because its stored data could not be read.",
        "error",
      );
      return;
    }

    if (!form.title.trim() || !form.description.trim()) {
      showMessage("Enter the risk title and description.", "error");
      return;
    }

    if (!form.owner.trim()) {
      showMessage("Enter the responsible risk owner.", "error");
      return;
    }

    if (
      !categories.includes(form.category) ||
      !departments.includes(form.department) ||
      !likelihoodOptions.includes(form.likelihood) ||
      !impactOptions.includes(form.impact) ||
      !likelihoodOptions.includes(form.residualLikelihood) ||
      !impactOptions.includes(form.residualImpact) ||
      !statusOptions.includes(form.status)
    ) {
      showMessage("Check the risk assessment fields and try again.", "error");
      return;
    }

    if (
      form.reviewDate &&
      Number.isNaN(new Date(`${form.reviewDate}T00:00:00`).getTime())
    ) {
      showMessage("Enter a valid review date.", "error");
      return;
    }

    const now = new Date().toISOString();
    let updatedRisks;

    if (editingId) {
      const existingRisk = risks.find((risk) => risk.id === editingId);

      if (!existingRisk) {
        showMessage("This risk record could not be found.", "error");
        return;
      }

      updatedRisks = risks.map((risk) =>
        risk.id === editingId
          ? {
              ...risk,
              ...form,
              title: form.title.trim(),
              description: form.description.trim(),
              owner: form.owner.trim(),
              updatedAt: now,
              history: [
                ...(risk.history || []),
                createHistoryEntry("Risk record updated"),
              ],
            }
          : risk,
      );
    } else {
      const newRisk = {
        ...form,
        id: createRiskId(risks),
        title: form.title.trim(),
        description: form.description.trim(),
        owner: form.owner.trim(),
        createdAt: now,
        updatedAt: now,
        history: [createHistoryEntry("Risk record created")],
      };

      updatedRisks = [newRisk, ...risks];
    }

    try {
      writeRisks(updatedRisks);
      setRisks(updatedRisks);
      setStorageError(false);
      closeForm();

      showMessage(
        editingId
          ? "Risk record updated successfully."
          : "Risk registered successfully.",
      );
    } catch {
      showMessage(
        "Unable to save the risk record. Check browser storage and try again.",
        "error",
      );
    }
  }

  function updateStatus(risk, newStatus) {
    if (storageError) {
      showMessage("The risk register is currently unavailable.", "error");
      return;
    }

    if (!statusOptions.includes(newStatus)) return;

    const now = new Date().toISOString();
    const action = `Status changed to ${newStatus}`;

    const updatedRisks = risks.map((item) =>
      item.id === risk.id
        ? {
            ...item,
            status: newStatus,
            updatedAt: now,
            history: [...(item.history || []), createHistoryEntry(action)],
          }
        : item,
    );

    try {
      writeRisks(updatedRisks);
      setRisks(updatedRisks);

      setSelectedRisk((previous) =>
        previous?.id === risk.id
          ? {
              ...previous,
              status: newStatus,
              updatedAt: now,
              history: [
                ...(previous.history || []),
                createHistoryEntry(action),
              ],
            }
          : previous,
      );

      setStorageError(false);
      showMessage("Risk status updated successfully.");
    } catch {
      showMessage("Unable to update the risk status.", "error");
    }
  }

  function deleteRisk(risk) {
    if (storageError) {
      showMessage("The risk register is currently unavailable.", "error");
      return;
    }

    const confirmed = window.confirm(`Remove risk ${risk.id} - ${risk.title}?`);

    if (!confirmed) return;

    const updatedRisks = risks.filter((item) => item.id !== risk.id);

    try {
      writeRisks(updatedRisks);
      setRisks(updatedRisks);
      setSelectedRisk(null);
      setStorageError(false);
      showMessage("Risk record removed successfully.");
    } catch {
      showMessage("Unable to remove this risk record.", "error");
    }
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

        <button
          type="button"
          className="rm-primary-btn"
          onClick={openNewForm}
          disabled={storageError}
        >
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

      {storageError && (
        <div className="rm-feedback error" role="alert">
          The risk register could not be read from browser storage. Changes have
          been disabled to help prevent accidental data loss.
        </div>
      )}

      {feedback && (
        <div className={`rm-feedback ${feedbackType}`} role="status">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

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
          aria-label="Search risk register"
        />

        <select
          value={filterDepartment}
          onChange={(event) => setFilterDepartment(event.target.value)}
          aria-label="Filter by department"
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
          aria-label="Filter by category"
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
          aria-label="Filter by status"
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
          aria-label="Filter by risk level"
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
                    <td>{risk.owner || "Not assigned"}</td>
                    <td>{formatDate(risk.reviewDate)}</td>
                    <td>
                      <span className="rm-status">{risk.status}</span>
                    </td>
                    <td>
                      <button
                        type="button"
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
                    {risks.length === 0
                      ? "No risks have been registered yet."
                      : "No risk records match your search or filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="rm-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="rm-modal rm-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rm-form-title"
          >
            <div className="rm-modal-header">
              <div>
                <span className="rm-eyebrow">RISK REGISTER</span>
                <h2 id="rm-form-title">
                  {editingId ? "Edit Risk" : "Register New Risk"}
                </h2>
              </div>

              <button
                type="button"
                className="rm-close"
                onClick={closeForm}
                aria-label="Close risk form"
              >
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

                <button
                  type="submit"
                  className="rm-primary-btn"
                  disabled={storageError}
                >
                  {editingId ? "Save Changes" : "Register Risk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRisk && (
        <div
          className="rm-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedRisk(null);
            }
          }}
        >
          <div
            className="rm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rm-detail-title"
          >
            <div className="rm-modal-header">
              <div>
                <span className="rm-eyebrow">{selectedRisk.id}</span>
                <h2 id="rm-detail-title">{selectedRisk.title}</h2>
              </div>

              <button
                type="button"
                className="rm-close"
                onClick={() => setSelectedRisk(null)}
                aria-label="Close risk details"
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
                <strong>{selectedRisk.owner || "Not assigned"}</strong>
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
                <strong>{formatDateTime(selectedRisk.updatedAt)}</strong>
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
                  disabled={storageError}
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
                  <div
                    className="rm-history-item"
                    key={`${entry.date}-${index}`}
                  >
                    <strong>{entry.action}</strong>
                    <span>{formatDateTime(entry.date)}</span>
                  </div>
                ))
              ) : (
                <p>No activity history recorded.</p>
              )}
            </div>

            <div className="rm-detail-actions">
              <button
                type="button"
                className="rm-danger-btn"
                onClick={() => deleteRisk(selectedRisk)}
                disabled={storageError}
              >
                Remove Record
              </button>

              <button
                type="button"
                className="rm-secondary-btn"
                onClick={() => openEditForm(selectedRisk)}
                disabled={storageError}
              >
                Edit Risk
              </button>

              <button
                type="button"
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
