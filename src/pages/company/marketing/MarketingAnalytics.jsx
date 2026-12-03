import { useState } from "react";
import "./MarketingAnalytics.css";

const initialReports = [
  {
    id: 1,
    name: "December Social Media Performance",
    period: "December 2026",
    channel: "Social Media",
    reach: 12500,
    engagement: 1840,
    leads: 28,
    conversions: 5,
    status: "Draft",
    notes: "Monthly social media performance summary.",
  },
  {
    id: 2,
    name: "Website Marketing Performance",
    period: "December 2026",
    channel: "Website",
    reach: 8500,
    engagement: 920,
    leads: 18,
    conversions: 3,
    status: "Under Review",
    notes: "Website traffic and enquiry performance.",
  },
];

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

export default function MarketingAnalytics() {
  const [reports, setReports] = useState(initialReports);
  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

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

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!formData.name.trim() || !formData.period) {
      alert("Please enter a report name and reporting period.");
      return;
    }

    const reportData = {
      ...formData,
      reach: Number(formData.reach) || 0,
      engagement: Number(formData.engagement) || 0,
      leads: Number(formData.leads) || 0,
      conversions: Number(formData.conversions) || 0,
    };

    if (editingId) {
      setReports((previous) =>
        previous.map((report) =>
          report.id === editingId ? { ...reportData, id: editingId } : report,
        ),
      );
    } else {
      setReports((previous) => [
        {
          ...reportData,
          id: crypto.randomUUID(),
        },
        ...previous,
      ]);
    }

    resetForm();
  };

  const handleEdit = (report) => {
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
    setReports((previous) =>
      previous.map((report) =>
        report.id === id ? { ...report, status } : report,
      ),
    );
  };

  const filteredReports = reports.filter((report) => {
    const matchesSearch =
      report.name.toLowerCase().includes(search.toLowerCase()) ||
      report.channel.toLowerCase().includes(search.toLowerCase()) ||
      report.period.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || report.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalReach = reports.reduce((total, report) => total + report.reach, 0);

  const totalEngagement = reports.reduce(
    (total, report) => total + report.engagement,
    0,
  );

  const totalLeads = reports.reduce((total, report) => total + report.leads, 0);

  const totalConversions = reports.reduce(
    (total, report) => total + report.conversions,
    0,
  );

  const conversionRate =
    totalLeads > 0 ? ((totalConversions / totalLeads) * 100).toFixed(1) : "0.0";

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
            setEditingId(null);
            setFormData(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "CLOSE FORM" : "+ ADD REPORT"}
        </button>
      </div>

      <div className="ma-notice">
        <strong>Marketing performance reporting</strong>
        <p>
          Record performance figures from approved marketing and analytics
          sources. These figures are manually entered demonstration data and are
          not automatically collected from website or advertising platforms.
        </p>
      </div>

      <div className="ma-stats">
        <article>
          <span>Total Reach</span>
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
          <strong>{conversionRate}%</strong>
        </article>
      </div>

      <section className="ma-performance">
        <div className="ma-section-heading">
          <span>PERFORMANCE SUMMARY</span>
          <h2>Marketing Overview</h2>
        </div>

        <div className="ma-performance-grid">
          <article>
            <span>Reach</span>
            <strong>{formatNumber(totalReach)}</strong>
            <p>Combined audience reach in recorded reports</p>
          </article>

          <article>
            <span>Engagement</span>
            <strong>{formatNumber(totalEngagement)}</strong>
            <p>Combined recorded interactions</p>
          </article>

          <article>
            <span>Generated Leads</span>
            <strong>{formatNumber(totalLeads)}</strong>
            <p>Leads attributed to marketing activity</p>
          </article>

          <article>
            <span>Conversions</span>
            <strong>{formatNumber(totalConversions)}</strong>
            <p>Recorded marketing conversions</p>
          </article>
        </div>
      </section>

      {showForm && (
        <form className="ma-form" onSubmit={handleSubmit}>
          <div className="ma-section-heading">
            <span>REPORT INFORMATION</span>
            <h2>
              {editingId ? "Edit Marketing Report" : "Create Marketing Report"}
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
                <option>Website</option>
                <option>Social Media</option>
                <option>Google Ads</option>
                <option>Email Marketing</option>
                <option>Multiple Channels</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Report Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
              >
                <option>Draft</option>
                <option>Under Review</option>
                <option>Approved</option>
                <option>Archived</option>
              </select>
            </label>

            <label>
              Audience Reach
              <input
                type="number"
                min="0"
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
                placeholder="Add findings and recommendations..."
              />
            </label>
          </div>

          <div className="ma-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button type="submit" className="ma-primary-button">
              {editingId ? "SAVE CHANGES" : "SAVE REPORT"}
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
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>Draft</option>
            <option>Under Review</option>
            <option>Approved</option>
            <option>Archived</option>
          </select>
        </div>

        <div className="ma-report-list">
          {filteredReports.length === 0 ? (
            <div className="ma-empty">
              No marketing reports match your filters.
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
                      onChange={(event) =>
                        updateStatus(report.id, event.target.value)
                      }
                    >
                      <option>Draft</option>
                      <option>Under Review</option>
                      <option>Approved</option>
                      <option>Archived</option>
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="ma-demo-note">
        Sample analytics are temporary demonstration records. Data is currently
        entered manually and remains in component state.
      </p>
    </div>
  );
}
