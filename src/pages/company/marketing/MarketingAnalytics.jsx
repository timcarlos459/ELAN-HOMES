import { useEffect, useState } from "react";
import "./MarketingAnalytics.css";

const STORAGE_KEY = "elanMarketingAnalytics";
const UPDATE_EVENT = "elanMarketingAnalyticsUpdated";

const CHANNELS = [
  "Website",
  "Social Media",
  "Google Ads",
  "Email Marketing",
  "Multiple Channels",
  "Other",
];

const STATUSES = ["Draft", "Under Review", "Approved", "Archived"];

const emptyForm = {
  name: "",
  period: "",
  channel: "Website",
  reach: "",
  engagement: "",
  leads: "",
  conversions: "",
  status: "Draft",
  notes: "",
};

const formatNumber = (value) => Number(value || 0).toLocaleString("en-KE");

function isLegacySample(report) {
  return (
    (String(report.id) === "1" &&
      report.name === "December Social Media Performance") ||
    (String(report.id) === "2" &&
      report.name === "Website Marketing Performance")
  );
}

function normaliseReport(report) {
  if (!report || typeof report !== "object" || report.id == null) {
    return null;
  }

  const name = typeof report.name === "string" ? report.name.trim() : "";
  const period = typeof report.period === "string" ? report.period.trim() : "";

  if (!name || !period) return null;

  const metrics = ["reach", "engagement", "leads", "conversions"];
  const normalisedMetrics = {};

  for (const metric of metrics) {
    const value = Number(report[metric] ?? 0);

    if (!Number.isSafeInteger(value) || value < 0) {
      return null;
    }

    normalisedMetrics[metric] = value;
  }

  if (normalisedMetrics.conversions > normalisedMetrics.leads) {
    return null;
  }

  return {
    id: report.id,
    name,
    period,
    channel: CHANNELS.includes(report.channel) ? report.channel : "Other",
    ...normalisedMetrics,
    status: STATUSES.includes(report.status) ? report.status : "Draft",
    notes: typeof report.notes === "string" ? report.notes : "",
  };
}

function readReportStore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      return { reports: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { reports: [], error: true };
    }

    const reports = parsed
      .filter((report) => !isLegacySample(report))
      .map(normaliseReport)
      .filter(Boolean);

    return { reports, error: false };
  } catch {
    return { reports: [], error: true };
  }
}

function saveReportStore(reports) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    return Array.isArray(saved) && saved.length === reports.length;
  } catch {
    return false;
  }
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `report-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getAvailableTransitions(status) {
  const transitions = {
    Draft: ["Under Review"],
    "Under Review": ["Draft", "Approved"],
    Approved: ["Archived"],
    Archived: [],
  };

  return transitions[status] || [];
}

export default function MarketingAnalytics() {
  const [initialData] = useState(() => readReportStore());
  const [reports, setReports] = useState(initialData.reports);
  const [storageError, setStorageError] = useState(initialData.error);

  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    function refreshReports() {
      const result = readReportStore();
      setReports(result.reports);
      setStorageError(result.error);
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        refreshReports();
      }
    }

    window.addEventListener(UPDATE_EVENT, refreshReports);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshReports);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!showForm) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setShowForm(false);
        setEditingId(null);
        setFormData(emptyForm);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const persistReports = (nextReports) => {
    if (storageError) {
      setFeedback({
        type: "error",
        message:
          "Existing report data could not be read. Changes have not been saved to protect your records.",
      });
      return false;
    }

    const saved = saveReportStore(nextReports);

    if (!saved) {
      setStorageError(true);
      setFeedback({
        type: "error",
        message:
          "The report could not be saved. Browser storage may be unavailable.",
      });
      return false;
    }

    setReports(nextReports);
    setStorageError(false);
    window.dispatchEvent(new Event(UPDATE_EVENT));

    return true;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleaned = {
      ...formData,
      name: formData.name.trim(),
      period: formData.period.trim(),
      notes: formData.notes.trim(),
    };

    if (!cleaned.name || !cleaned.period) {
      setFeedback({
        type: "error",
        message: "Enter both a report name and reporting period.",
      });
      return;
    }

    if (cleaned.name.length > 120 || cleaned.period.length > 80) {
      setFeedback({
        type: "error",
        message: "The report name or reporting period is too long.",
      });
      return;
    }

    if (cleaned.notes.length > 2000) {
      setFeedback({
        type: "error",
        message: "Report notes must not exceed 2,000 characters.",
      });
      return;
    }

    if (
      !CHANNELS.includes(cleaned.channel) ||
      !STATUSES.includes(cleaned.status)
    ) {
      setFeedback({
        type: "error",
        message: "One or more report options are invalid.",
      });
      return;
    }

    const metricNames = ["reach", "engagement", "leads", "conversions"];

    const numericMetrics = {};

    for (const metric of metricNames) {
      const value = cleaned[metric];

      if (value === "" || value === null) {
        numericMetrics[metric] = 0;
        continue;
      }

      if (!/^\d+$/.test(String(value))) {
        setFeedback({
          type: "error",
          message:
            "Performance figures must be whole numbers of zero or higher.",
        });
        return;
      }

      const parsed = Number(value);

      if (!Number.isSafeInteger(parsed)) {
        setFeedback({
          type: "error",
          message: "One of the performance figures is too large.",
        });
        return;
      }

      numericMetrics[metric] = parsed;
    }

    if (numericMetrics.conversions > numericMetrics.leads) {
      setFeedback({
        type: "error",
        message: "Conversions cannot exceed the number of generated leads.",
      });
      return;
    }

    const reportData = {
      ...cleaned,
      ...numericMetrics,
    };

    let nextReports;

    if (editingId !== null) {
      const existingReport = reports.find((report) => report.id === editingId);

      if (!existingReport) {
        setFeedback({
          type: "error",
          message: "This report could not be found. Refresh and try again.",
        });
        return;
      }

      const allowedStatuses = [
        existingReport.status,
        ...getAvailableTransitions(existingReport.status),
      ];

      if (!allowedStatuses.includes(reportData.status)) {
        setFeedback({
          type: "error",
          message: "That report status change is not permitted.",
        });
        return;
      }

      nextReports = reports.map((report) =>
        report.id === editingId ? { ...reportData, id: editingId } : report,
      );
    } else {
      if (reportData.status !== "Draft") {
        setFeedback({
          type: "error",
          message: "New reports must begin in Draft status.",
        });
        return;
      }

      nextReports = [{ ...reportData, id: createId() }, ...reports];
    }

    if (persistReports(nextReports)) {
      const wasEditing = editingId !== null;

      resetForm();

      setFeedback({
        type: "success",
        message: wasEditing
          ? "Marketing report updated successfully."
          : "Marketing report created successfully.",
      });
    }
  };

  const handleEdit = (report) => {
    setFeedback(null);
    setEditingId(report.id);

    setFormData({
      ...report,
      reach: String(report.reach),
      engagement: String(report.engagement),
      leads: String(report.leads),
      conversions: String(report.conversions),
    });

    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    const report = reports.find((item) => item.id === id);

    if (!report || !getAvailableTransitions(report.status).includes(status)) {
      setFeedback({
        type: "error",
        message: "That report status change is not permitted.",
      });
      return;
    }

    const nextReports = reports.map((item) =>
      item.id === id ? { ...item, status } : item,
    );

    if (persistReports(nextReports)) {
      setFeedback({
        type: "success",
        message: `Report status updated to ${status}.`,
      });
    }
  };

  const filteredReports = reports.filter((report) => {
    const searchValue = search.trim().toLowerCase();

    const matchesSearch = [report.name, report.channel, report.period].some(
      (value) => value.toLowerCase().includes(searchValue),
    );

    const matchesStatus =
      statusFilter === "All" || report.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Only approved and archived reports contribute to official performance totals.
  const approvedReports = reports.filter(
    (report) => report.status === "Approved" || report.status === "Archived",
  );

  const totalReach = approvedReports.reduce(
    (total, report) => total + report.reach,
    0,
  );

  const totalEngagement = approvedReports.reduce(
    (total, report) => total + report.engagement,
    0,
  );

  const totalLeads = approvedReports.reduce(
    (total, report) => total + report.leads,
    0,
  );

  const totalConversions = approvedReports.reduce(
    (total, report) => total + report.conversions,
    0,
  );

  const conversionRate =
    totalLeads > 0
      ? `${((totalConversions / totalLeads) * 100).toFixed(1)}%`
      : "—";

  const editingReport =
    editingId !== null
      ? reports.find((report) => report.id === editingId)
      : null;

  const availableFormStatuses = editingReport
    ? [editingReport.status, ...getAvailableTransitions(editingReport.status)]
    : ["Draft"];

  return (
    <div className="ma-workspace">
      <div className="ma-heading">
        <div>
          <span className="ma-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Marketing Analytics & Reports</h1>
          <p>
            Monitor marketing performance, campaign engagement, lead generation
            and customer conversion.
          </p>
        </div>

        <button
          type="button"
          className="ma-primary-button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setFormData(emptyForm);
              setFeedback(null);
              setShowForm(true);
            }
          }}
        >
          {showForm ? "CLOSE FORM" : "+ ADD REPORT"}
        </button>
      </div>

      <div className="ma-notice">
        <strong>Marketing performance reporting</strong>
        <p>
          Enter performance figures from approved marketing and analytics
          sources. Only approved and archived reports contribute to the
          performance summary. Figures are manually recorded and are not
          automatically collected from advertising or website platforms.
        </p>
      </div>

      {storageError && (
        <div className="ma-feedback ma-error" role="alert">
          Browser storage could not be read or updated. Existing report
          information has been protected from being overwritten.
        </div>
      )}

      {feedback && (
        <div
          className={`ma-feedback ma-${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </div>
      )}

      <div className="ma-stats">
        <article>
          <span>Approved Report Reach</span>
          <strong>{formatNumber(totalReach)}</strong>
        </article>

        <article>
          <span>Total Engagement</span>
          <strong>{formatNumber(totalEngagement)}</strong>
        </article>

        <article>
          <span>Marketing Leads</span>
          <strong>{formatNumber(totalLeads)}</strong>
        </article>

        <article>
          <span>Conversion Rate</span>
          <strong>{conversionRate}</strong>
        </article>
      </div>

      <section className="ma-performance">
        <div className="ma-section-heading">
          <span>PERFORMANCE SUMMARY</span>
          <h2>Approved Marketing Performance</h2>
        </div>

        <div className="ma-performance-grid">
          <article>
            <span>Reach</span>
            <strong>{formatNumber(totalReach)}</strong>
            <p>Combined reach from approved reports</p>
          </article>

          <article>
            <span>Engagement</span>
            <strong>{formatNumber(totalEngagement)}</strong>
            <p>Combined interactions from approved reports</p>
          </article>

          <article>
            <span>Generated Leads</span>
            <strong>{formatNumber(totalLeads)}</strong>
            <p>Leads attributed to approved marketing activity</p>
          </article>

          <article>
            <span>Conversions</span>
            <strong>{formatNumber(totalConversions)}</strong>
            <p>Recorded conversions from approved reports</p>
          </article>
        </div>

        {approvedReports.length === 0 && (
          <p className="ma-report-notes">
            No approved performance reports have been recorded yet. Submit
            reports for review and approval before their figures appear here.
          </p>
        )}
      </section>

      {showForm && (
        <form className="ma-form" onSubmit={handleSubmit}>
          <div className="ma-section-heading">
            <span>REPORT INFORMATION</span>
            <h2>
              {editingId !== null
                ? "Edit Marketing Report"
                : "Create Marketing Report"}
            </h2>
          </div>

          <div className="ma-form-grid">
            <label>
              Report Name *
              <input
                name="name"
                value={formData.name}
                onChange={updateField}
                placeholder="Enter report name"
                maxLength={120}
                required
              />
            </label>

            <label>
              Reporting Period *
              <input
                name="period"
                value={formData.period}
                onChange={updateField}
                placeholder="e.g. December 2026"
                maxLength={80}
                required
              />
            </label>

            <label>
              Marketing Channel
              <select
                name="channel"
                value={formData.channel}
                onChange={updateField}
              >
                {CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Report Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
                disabled={editingId === null}
              >
                {availableFormStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Audience Reach
              <input
                type="number"
                min="0"
                step="1"
                name="reach"
                value={formData.reach}
                onChange={updateField}
                placeholder="Enter reach"
              />
            </label>

            <label>
              Engagement
              <input
                type="number"
                min="0"
                step="1"
                name="engagement"
                value={formData.engagement}
                onChange={updateField}
                placeholder="Enter engagement"
              />
            </label>

            <label>
              Leads Generated
              <input
                type="number"
                min="0"
                step="1"
                name="leads"
                value={formData.leads}
                onChange={updateField}
                placeholder="Enter leads"
              />
            </label>

            <label>
              Conversions
              <input
                type="number"
                min="0"
                step="1"
                name="conversions"
                value={formData.conversions}
                onChange={updateField}
                placeholder="Enter conversions"
              />
            </label>

            <label className="ma-full-width">
              Report Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={updateField}
                rows={4}
                maxLength={2000}
                placeholder="Add findings and recommendations..."
              />
            </label>
          </div>

          <div className="ma-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button
              type="submit"
              className="ma-primary-button"
              disabled={storageError}
            >
              {editingId !== null ? "SAVE CHANGES" : "SAVE REPORT"}
            </button>
          </div>
        </form>
      )}

      <section className="ma-report-section">
        <div className="ma-section-heading">
          <span>REPORT REGISTER</span>
          <h2>Marketing Performance Reports</h2>
        </div>

        <div className="ma-filters">
          <input
            type="search"
            placeholder="Search reports..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search marketing reports"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter reports by status"
          >
            <option>All</option>
            {STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="ma-report-list">
          {filteredReports.length === 0 ? (
            <div className="ma-empty">
              {reports.length === 0
                ? "No marketing performance reports have been recorded yet."
                : "No marketing reports match your filters."}
            </div>
          ) : (
            filteredReports.map((report) => (
              <article className="ma-report-card" key={report.id}>
                <div className="ma-report-top">
                  <div>
                    <span className="ma-report-channel">{report.channel}</span>
                    <h3>{report.name}</h3>
                    <p>{report.period}</p>
                  </div>

                  <span
                    className={`ma-status ma-status-${report.status
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {report.status}
                  </span>
                </div>

                <div className="ma-report-metrics">
                  <span>
                    Reach: <strong>{formatNumber(report.reach)}</strong>
                  </span>

                  <span>
                    Engagement:{" "}
                    <strong>{formatNumber(report.engagement)}</strong>
                  </span>

                  <span>
                    Leads: <strong>{formatNumber(report.leads)}</strong>
                  </span>

                  <span>
                    Conversions:{" "}
                    <strong>{formatNumber(report.conversions)}</strong>
                  </span>
                </div>

                {report.notes && (
                  <p className="ma-report-notes">{report.notes}</p>
                )}

                <div className="ma-report-actions">
                  <button type="button" onClick={() => handleEdit(report)}>
                    EDIT REPORT
                  </button>

                  <label>
                    Update Status
                    <select
                      value={report.status}
                      disabled={
                        storageError ||
                        getAvailableTransitions(report.status).length === 0
                      }
                      onChange={(event) =>
                        updateStatus(report.id, event.target.value)
                      }
                      aria-label={`Update status for ${report.name}`}
                    >
                      <option value={report.status}>{report.status}</option>
                      {getAvailableTransitions(report.status).map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="ma-demo-note">
        Reports are currently stored in this browser for the frontend prototype.
        Secure central storage, reporting permissions and verified analytics
        integrations will be handled during backend development.
      </p>
    </div>
  );
}
