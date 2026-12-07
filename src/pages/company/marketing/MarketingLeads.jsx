import { useEffect, useState } from "react";
import "./MarketingLeads.css";

const STORAGE_KEY = "elanMarketingLeads";
const UPDATE_EVENT = "elanMarketingLeadsUpdated";

const INTERESTS = [
  "Property Purchase",
  "Short Stay",
  "Land Enquiry",
  "General Enquiry",
  "Property Listing",
  "Other",
];

const SOURCES = [
  "Website",
  "Instagram",
  "Facebook",
  "TikTok",
  "LinkedIn",
  "Google",
  "Referral",
  "Other",
];

const STATUSES = [
  "New",
  "Contacted",
  "Qualified",
  "Converted",
  "Not Interested",
  "Closed",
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

function isLegacySample(lead) {
  return (
    (String(lead.id) === "1" && lead.name === "James Mwangi") ||
    (String(lead.id) === "2" && lead.name === "Grace Wanjiku")
  );
}

function normaliseLead(lead) {
  if (!lead || typeof lead !== "object" || lead.id == null) {
    return null;
  }

  const name = typeof lead.name === "string" ? lead.name.trim() : "";

  if (!name) return null;

  return {
    id: lead.id,
    name,
    email: typeof lead.email === "string" ? lead.email.trim() : "",
    phone: typeof lead.phone === "string" ? lead.phone.trim() : "",
    interest: INTERESTS.includes(lead.interest) ? lead.interest : "Other",
    source: SOURCES.includes(lead.source) ? lead.source : "Other",
    date:
      typeof lead.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(lead.date)
        ? lead.date
        : "",
    assignedTo:
      typeof lead.assignedTo === "string" ? lead.assignedTo.trim() : "",
    status: STATUSES.includes(lead.status) ? lead.status : "New",
    notes: typeof lead.notes === "string" ? lead.notes : "",
  };
}

function readLeadStore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
      return { leads: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { leads: [], error: true };
    }

    const leads = parsed
      .filter((lead) => !isLegacySample(lead))
      .map(normaliseLead)
      .filter(Boolean);

    return { leads, error: false };
  } catch {
    return { leads: [], error: true };
  }
}

function saveLeadStore(leads) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    return Array.isArray(saved) && saved.length === leads.length;
  } catch {
    return false;
  }
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `lead-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getAvailableTransitions(status) {
  const transitions = {
    New: ["Contacted", "Closed"],
    Contacted: ["Qualified", "Not Interested", "Closed"],
    Qualified: ["Converted", "Not Interested", "Closed"],
    Converted: [],
    "Not Interested": ["New", "Closed"],
    Closed: ["New"],
  };

  return transitions[status] || [];
}

export default function MarketingLeads() {
  const [initialData] = useState(() => readLeadStore());
  const [leads, setLeads] = useState(initialData.leads);
  const [storageError, setStorageError] = useState(initialData.error);

  const [formData, setFormData] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    function refreshLeads() {
      const result = readLeadStore();
      setLeads(result.leads);
      setStorageError(result.error);
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY || event.key === null) {
        refreshLeads();
      }
    }

    window.addEventListener(UPDATE_EVENT, refreshLeads);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshLeads);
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

  const persistLeads = (nextLeads) => {
    if (storageError) {
      setFeedback({
        type: "error",
        message:
          "Saved data could not be read. Your changes have not been saved. Please resolve the browser storage issue first.",
      });
      return false;
    }

    const saved = saveLeadStore(nextLeads);

    if (!saved) {
      setStorageError(true);
      setFeedback({
        type: "error",
        message:
          "The lead could not be saved. Browser storage may be unavailable.",
      });
      return false;
    }

    setLeads(nextLeads);
    setStorageError(false);
    window.dispatchEvent(new Event(UPDATE_EVENT));

    return true;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleaned = {
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      assignedTo: formData.assignedTo.trim(),
      notes: formData.notes.trim(),
    };

    if (!cleaned.name) {
      setFeedback({
        type: "error",
        message: "Please enter the customer's name.",
      });
      return;
    }

    if (cleaned.name.length > 120) {
      setFeedback({
        type: "error",
        message: "The customer's name must not exceed 120 characters.",
      });
      return;
    }

    if (!cleaned.email && !cleaned.phone) {
      setFeedback({
        type: "error",
        message: "Provide an email address or phone number.",
      });
      return;
    }

    if (cleaned.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned.email)) {
      setFeedback({
        type: "error",
        message: "Enter a valid email address.",
      });
      return;
    }

    if (cleaned.email.length > 254 || cleaned.phone.length > 30) {
      setFeedback({
        type: "error",
        message: "The email or phone number is too long.",
      });
      return;
    }

    if (cleaned.assignedTo.length > 100 || cleaned.notes.length > 1500) {
      setFeedback({
        type: "error",
        message: "Please shorten the assigned employee or notes field.",
      });
      return;
    }

    if (
      !INTERESTS.includes(cleaned.interest) ||
      !SOURCES.includes(cleaned.source) ||
      !STATUSES.includes(cleaned.status)
    ) {
      setFeedback({
        type: "error",
        message: "One or more selected options are invalid.",
      });
      return;
    }

    if (cleaned.date && !/^\d{4}-\d{2}-\d{2}$/.test(cleaned.date)) {
      setFeedback({
        type: "error",
        message: "Please enter a valid date received.",
      });
      return;
    }

    let nextLeads;

    if (editingId !== null) {
      const existingLead = leads.find((lead) => lead.id === editingId);

      if (!existingLead) {
        setFeedback({
          type: "error",
          message: "This lead could not be found. Refresh and try again.",
        });
        return;
      }

      const allowedStatuses = [
        existingLead.status,
        ...getAvailableTransitions(existingLead.status),
      ];

      if (!allowedStatuses.includes(cleaned.status)) {
        setFeedback({
          type: "error",
          message: "That status change is not permitted.",
        });
        return;
      }

      nextLeads = leads.map((lead) =>
        lead.id === editingId ? { ...cleaned, id: editingId } : lead,
      );
    } else {
      if (cleaned.status !== "New") {
        setFeedback({
          type: "error",
          message: "New leads must begin with the New status.",
        });
        return;
      }

      nextLeads = [{ ...cleaned, id: createId() }, ...leads];
    }

    if (persistLeads(nextLeads)) {
      resetForm();
      setFeedback({
        type: "success",
        message:
          editingId !== null
            ? "Marketing lead updated successfully."
            : "Marketing lead saved successfully.",
      });
    }
  };

  const handleEdit = (lead) => {
    setFeedback(null);
    setEditingId(lead.id);
    setFormData({ ...lead });
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    const lead = leads.find((item) => item.id === id);

    if (!lead || !getAvailableTransitions(lead.status).includes(status)) {
      setFeedback({
        type: "error",
        message: "That lead status change is not permitted.",
      });
      return;
    }

    const nextLeads = leads.map((item) =>
      item.id === id ? { ...item, status } : item,
    );

    if (persistLeads(nextLeads)) {
      setFeedback({
        type: "success",
        message: `Lead status updated to ${status}.`,
      });
    }
  };

  const filteredLeads = leads.filter((lead) => {
    const searchValue = search.trim().toLowerCase();

    const matchesSearch = [
      lead.name,
      lead.email,
      lead.phone,
      lead.interest,
      lead.assignedTo,
    ].some((value) => value.toLowerCase().includes(searchValue));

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
          {showForm ? "CLOSE FORM" : "+ ADD LEAD"}
        </button>
      </div>

      <div className="ml-notice">
        <strong>Marketing lead management</strong>
        <p>
          This workspace tracks prospects generated through marketing
          activities. Customer enquiries, reservations and service cases remain
          managed by their respective departments. Only authorised, necessary
          information should be shared between departments.
        </p>
      </div>

      {storageError && (
        <div className="ml-feedback ml-error" role="alert">
          Browser storage could not be read or updated. Existing information has
          been protected from being overwritten.
        </div>
      )}

      {feedback && (
        <div
          className={`ml-feedback ml-${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </div>
      )}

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
            <h2>
              {editingId !== null
                ? "Edit Marketing Lead"
                : "Add Marketing Lead"}
            </h2>
          </div>

          <div className="ml-form-grid">
            <label>
              Customer Name *
              <input
                name="name"
                value={formData.name}
                onChange={updateField}
                placeholder="Enter full name"
                maxLength={120}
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
                maxLength={254}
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
                maxLength={30}
              />
            </label>

            <label>
              Customer Interest
              <select
                name="interest"
                value={formData.interest}
                onChange={updateField}
              >
                {INTERESTS.map((interest) => (
                  <option key={interest} value={interest}>
                    {interest}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Marketing Source
              <select
                name="source"
                value={formData.source}
                onChange={updateField}
              >
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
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
                maxLength={100}
              />
            </label>

            <label>
              Lead Status
              <select
                name="status"
                value={formData.status}
                onChange={updateField}
                disabled={editingId === null}
              >
                {(editingId === null
                  ? ["New"]
                  : [
                      leads.find((lead) => lead.id === editingId)?.status,
                      ...getAvailableTransitions(
                        leads.find((lead) => lead.id === editingId)?.status,
                      ),
                    ].filter(Boolean)
                ).map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="ml-full-width">
              Notes
              <textarea
                name="notes"
                value={formData.notes}
                onChange={updateField}
                rows={4}
                maxLength={1500}
                placeholder="Record relevant marketing follow-up information..."
              />
            </label>
          </div>

          <div className="ml-form-actions">
            <button type="button" onClick={resetForm}>
              CANCEL
            </button>

            <button
              type="submit"
              className="ml-primary-button"
              disabled={storageError}
            >
              {editingId !== null ? "SAVE CHANGES" : "SAVE LEAD"}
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
            aria-label="Search marketing leads"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by lead status"
          >
            <option>All</option>
            {STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value)}
            aria-label="Filter by marketing source"
          >
            <option>All</option>
            {SOURCES.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </div>

        <div className="ml-lead-list">
          {filteredLeads.length === 0 ? (
            <div className="ml-empty">
              {leads.length === 0
                ? "No marketing leads have been recorded yet."
                : "No marketing leads match your filters."}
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
                      disabled={
                        storageError ||
                        getAvailableTransitions(lead.status).length === 0
                      }
                      onChange={(event) =>
                        updateStatus(lead.id, event.target.value)
                      }
                      aria-label={`Update status for ${lead.name}`}
                    >
                      <option value={lead.status}>{lead.status}</option>
                      {getAvailableTransitions(lead.status).map((status) => (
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

      <p className="ml-demo-note">
        Lead records are currently stored in this browser for the frontend
        prototype. Secure central storage and employee access permissions will
        be handled during backend development.
      </p>
    </div>
  );
}
