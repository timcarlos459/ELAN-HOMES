import { useState } from "react";
import "./MarketingLeads.css";

const initialLeads = [
  {
    id: 1,
    name: "James Mwangi",
    email: "james@example.com",
    phone: "+254700000001",
    interest: "Property Purchase",
    source: "Instagram",
    date: "2026-12-01",
    assignedTo: "Marketing Team",
    status: "New",
    notes: "Interested in family homes around Nairobi.",
  },
  {
    id: 2,
    name: "Grace Wanjiku",
    email: "grace@example.com",
    phone: "+254700000002",
    interest: "Short Stay",
    source: "Website",
    date: "2026-12-02",
    assignedTo: "Marketing Team",
    status: "Contacted",
    notes: "Looking for a coastal holiday stay.",
  },
];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  interest: "Property Purchase",
  source: "Website",
  date: new Date().toISOString().slice(0, 10),
  assignedTo: "",
  status: "New",
  notes: "",
};

export default function MarketingLeads() {
  const [leads, setLeads] = useState(initialLeads);
  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");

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

    if (!formData.name.trim()) {
      alert("Please enter the lead's name.");
      return;
    }

    if (!formData.email.trim() && !formData.phone.trim()) {
      alert("Please provide an email address or phone number.");
      return;
    }

    if (editingId) {
      setLeads((previous) =>
        previous.map((lead) =>
          lead.id === editingId ? { ...formData, id: editingId } : lead,
        ),
      );
    } else {
      setLeads((previous) => [
        {
          ...formData,
          id: crypto.randomUUID(),
        },
        ...previous,
      ]);
    }

    resetForm();
  };

  const handleEdit = (lead) => {
    setEditingId(lead.id);
    setFormData({ ...lead });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    setLeads((previous) =>
      previous.map((lead) => (lead.id === id ? { ...lead, status } : lead)),
    );
  };

  const filteredLeads = leads.filter((lead) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      lead.name.toLowerCase().includes(searchValue) ||
      lead.email.toLowerCase().includes(searchValue) ||
      lead.phone.toLowerCase().includes(searchValue) ||
      lead.interest.toLowerCase().includes(searchValue);

    const matchesStatus =
      statusFilter === "All" || lead.status === statusFilter;

    const matchesSource =
      sourceFilter === "All" || lead.source === sourceFilter;

    return matchesSearch && matchesStatus && matchesSource;
  });

  const newCount = leads.filter((lead) => lead.status === "New").length;

  const contactedCount = leads.filter(
    (lead) => lead.status === "Contacted",
  ).length;

  const convertedCount = leads.filter(
    (lead) => lead.status === "Converted",
  ).length;

  return (
    <div className="ml-workspace">
      <div className="ml-heading">
        <div>
          <span className="ml-eyebrow">MARKETING DEPARTMENT</span>
          <h1>Leads & Marketing Enquiries</h1>
          <p>
            Organise potential customers generated through ÉLAN HOMES marketing
            activities and advertising channels.
          </p>
        </div>

        <button
          type="button"
          className="ml-primary-button"
          onClick={() => {
            setEditingId(null);
            setFormData(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "CLOSE FORM" : "+ ADD LEAD"}
        </button>
      </div>

      <div className="ml-notice">
        <strong>Marketing lead management</strong>
        <p>
          This workspace is for tracking marketing-generated prospects. Customer
          enquiries, reservations and service cases remain managed by their
          respective departments. Only authorised, necessary information should
          be shared between departments.
        </p>
      </div>

      <div className="ml-stats">
        <article>
          <span>Total Leads</span>
          <strong>{leads.length}</strong>
        </article>

        <article>
          <span>New Leads</span>
          <strong>{newCount}</strong>
        </article>

        <article>
          <span>Contacted</span>
          <strong>{contactedCount}</strong>
        </article>

        <article>
          <span>Converted</span>
          <strong>{convertedCount}</strong>
        </article>
      </div>

      {showForm && (
        <form className="ml-form" onSubmit={handleSubmit}>
          <div className="ml-section-heading">
            <span>LEAD INFORMATION</span>
            <h2>{editingId ? "Edit Marketing Lead" : "Add Marketing Lead"}</h2>
          </div>

          <div className="ml-form-grid">
            <label>
              Customer Name *
              <input
                name="name"
                value={formData.name}
                onChange={updateField}
                placeholder="Enter full name"
                required
              />
            </label>

            <label>
              Email Address
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={updateField}
                placeholder="Enter email address"
              />
            </label>

            <label>
              Phone Number
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={updateField}
                placeholder="Enter phone number"
              />
            </label>

            <label>
              Customer Interest
              <select
                name="interest"
                value={formData.interest}
                onChange={updateField}
              >
                <option>Property Purchase</option>
                <option>Short Stay</option>
                <option>Land Enquiry</option>
                <option>General Enquiry</option>
                <option>Property Listing</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Marketing Source
              <select
                name="source"
                value={formData.source}
                onChange={updateField}
              >
                <option>Website</option>
                <option>Instagram</option>
                <option>Facebook</option>
                <option>TikTok</option>
                <option>LinkedIn</option>
                <option>Google</option>
                <option>Referral</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Date Received
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={updateField}
              />
            </label>

            <label>
              Assigned To
              <input
                name="assignedTo"
                value={formData.assignedTo}
                onChange={updateField}
                placeholder="Responsible employee"
              />
            </label>

            <label>
              Lead Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
              >
                <option>New</option>
                <option>Contacted</option>
                <option>Qualified</option>
                <option>Converted</option>
                <option>Not Interested</option>
                <option>Closed</option>
              </select>
            </label>

            <label className="ml-full-width">
              Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={updateField}
                rows={4}
                placeholder="Record relevant marketing follow-up information..."
              />
            </label>
          </div>

          <div className="ml-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button type="submit" className="ml-primary-button">
              {editingId ? "SAVE CHANGES" : "SAVE LEAD"}
            </button>
          </div>
        </form>
      )}

      <section className="ml-list-section">
        <div className="ml-section-heading">
          <span>MARKETING REGISTER</span>
          <h2>Potential Customers</h2>
        </div>

        <div className="ml-filters">
          <input
            type="search"
            placeholder="Search by name, email, phone or interest..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            <option>New</option>
            <option>Contacted</option>
            <option>Qualified</option>
            <option>Converted</option>
            <option>Not Interested</option>
            <option>Closed</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value)}
          >
            <option>All</option>
            <option>Website</option>
            <option>Instagram</option>
            <option>Facebook</option>
            <option>TikTok</option>
            <option>LinkedIn</option>
            <option>Google</option>
            <option>Referral</option>
            <option>Other</option>
          </select>
        </div>

        <div className="ml-lead-list">
          {filteredLeads.length === 0 ? (
            <div className="ml-empty">
              No marketing leads match your filters.
            </div>
          ) : (
            filteredLeads.map((lead) => (
              <article className="ml-lead-card" key={lead.id}>
                <div className="ml-lead-top">
                  <div>
                    <span className="ml-lead-source">{lead.source}</span>
                    <h3>{lead.name}</h3>
                    <p>{lead.interest}</p>
                  </div>

                  <span
                    className={`ml-status ml-status-${lead.status
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {lead.status}
                  </span>
                </div>

                <div className="ml-lead-details">
                  <span>
                    Email: <strong>{lead.email || "Not provided"}</strong>
                  </span>

                  <span>
                    Phone: <strong>{lead.phone || "Not provided"}</strong>
                  </span>

                  <span>
                    Received: <strong>{lead.date || "Not recorded"}</strong>
                  </span>

                  <span>
                    Assigned to:{" "}
                    <strong>{lead.assignedTo || "Unassigned"}</strong>
                  </span>
                </div>

                {lead.notes && <p className="ml-lead-notes">{lead.notes}</p>}

                <div className="ml-lead-actions">
                  <button type="button" onClick={() => handleEdit(lead)}>
                    EDIT LEAD
                  </button>

                  <label>
                    Update Status
                    <select
                      value={lead.status}
                      onChange={(event) =>
                        updateStatus(lead.id, event.target.value)
                      }
                    >
                      <option>New</option>
                      <option>Contacted</option>
                      <option>Qualified</option>
                      <option>Converted</option>
                      <option>Not Interested</option>
                      <option>Closed</option>
                    </select>
                  </label>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="ml-demo-note">
        Sample leads are temporary demonstration records. Changes currently
        remain in component state and are not permanently saved.
      </p>
    </div>
  );
}
