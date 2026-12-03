import { useEffect, useState } from "react";
import "./LegalDocuments.css";

const STORAGE_KEY = "elanLegalDocuments";

const initialDocuments = [
  {
    id: "LEG-001",
    title: "Company Incorporation Documents",
    category: "Corporate Records",
    reference: "CORP-001",
    department: "Legal & Compliance",
    confidentiality: "Highly Confidential",
    issueDate: "2026-01-15",
    reviewDate: "2027-01-15",
    status: "Active",
    notes: "Company incorporation and registration records.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "LEG-002",
    title: "Company Privacy Policy",
    category: "Privacy Documents",
    reference: "POL-PRV-001",
    department: "Technology & IT",
    confidentiality: "Internal",
    issueDate: "2026-02-01",
    reviewDate: "2027-02-01",
    status: "Under Review",
    notes: "Company privacy policy review record.",
    createdAt: new Date().toISOString(),
  },
];

const categories = [
  "Corporate Records",
  "Contracts",
  "Regulatory Documents",
  "Privacy Documents",
  "Legal Correspondence",
  "Court Documents",
  "Policies",
  "Other",
];

const departments = [
  "Legal & Compliance",
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
];

const emptyForm = {
  title: "",
  category: "Corporate Records",
  reference: "",
  department: "Legal & Compliance",
  confidentiality: "Internal",
  issueDate: "",
  reviewDate: "",
  status: "Active",
  notes: "",
};

function LegalDocuments() {
  const [documents, setDocuments] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialDocuments;
    } catch {
      return initialDocuments;
    }
  });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
  }, [documents]);

  const filteredDocuments = documents.filter((document) => {
    const searchText = [
      document.title,
      document.id,
      document.reference,
      document.department,
    ]
      .join(" ")
      .toLowerCase();

    return (
      searchText.includes(search.toLowerCase()) &&
      (categoryFilter === "All" || document.category === categoryFilter) &&
      (statusFilter === "All" || document.status === statusFilter)
    );
  });

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const openNewForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  const openEditForm = (document) => {
    setForm({
      title: document.title || "",
      category: document.category || "Corporate Records",
      reference: document.reference || "",
      department: document.department || "Legal & Compliance",
      confidentiality: document.confidentiality || "Internal",
      issueDate: document.issueDate || "",
      reviewDate: document.reviewDate || "",
      status: document.status || "Active",
      notes: document.notes || "",
    });
    setEditingId(document.id);
    setSelectedDocument(null);
    setShowForm(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.reference.trim()) {
      alert("Please enter the document title and reference.");
      return;
    }

    if (form.issueDate && form.reviewDate && form.reviewDate < form.issueDate) {
      alert("The review date cannot be earlier than the issue date.");
      return;
    }

    if (editingId) {
      setDocuments((previous) =>
        previous.map((document) =>
          document.id === editingId
            ? {
                ...document,
                ...form,
                updatedAt: new Date().toISOString(),
              }
            : document,
        ),
      );
    } else {
      const newDocument = {
        ...form,
        id: `LEG-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };

      setDocuments((previous) => [newDocument, ...previous]);
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const deleteDocument = (id) => {
    if (
      !window.confirm(
        "Remove this document register entry? This does not delete an original file.",
      )
    ) {
      return;
    }

    setDocuments((previous) =>
      previous.filter((document) => document.id !== id),
    );
    setSelectedDocument(null);
  };

  const statusClass = (status) => status.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="ld-page">
      <div className="ld-header">
        <div>
          <span className="ld-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Legal Documents & Records</h1>
          <p>
            Maintain and track the company's legal documents and official
            records.
          </p>
        </div>

        <button className="ld-primary-button" onClick={openNewForm}>
          + Add Document
        </button>
      </div>

      <div className="ld-stats">
        <article>
          <span>Total Documents</span>
          <strong>{documents.length}</strong>
        </article>
        <article>
          <span>Active</span>
          <strong>
            {documents.filter((item) => item.status === "Active").length}
          </strong>
        </article>
        <article>
          <span>Under Review</span>
          <strong>
            {documents.filter((item) => item.status === "Under Review").length}
          </strong>
        </article>
        <article>
          <span>Archived</span>
          <strong>
            {documents.filter((item) => item.status === "Archived").length}
          </strong>
        </article>
      </div>

      <section className="ld-panel">
        <div className="ld-panel-heading">
          <div>
            <h2>Document Register</h2>
            <p>Search and manage registered legal documents.</p>
          </div>
          <span>{filteredDocuments.length} records</span>
        </div>

        <div className="ld-filters">
          <input
            type="search"
            placeholder="Search title, reference or department..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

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

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option>Active</option>
            <option>Under Review</option>
            <option>Pending</option>
            <option>Archived</option>
          </select>
        </div>

        <div className="ld-table-wrapper">
          <table className="ld-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Reference</th>
                <th>Category</th>
                <th>Confidentiality</th>
                <th>Review Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredDocuments.map((document) => (
                <tr key={document.id}>
                  <td>
                    <strong>{document.title}</strong>
                    <small>{document.id}</small>
                  </td>
                  <td>{document.reference}</td>
                  <td>{document.category}</td>
                  <td>{document.confidentiality}</td>
                  <td>{document.reviewDate || "Not set"}</td>
                  <td>
                    <span
                      className={`ld-status ${statusClass(document.status)}`}
                    >
                      {document.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="ld-view-button"
                      onClick={() => setSelectedDocument(document)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredDocuments.length === 0 && (
                <tr>
                  <td colSpan="7" className="ld-empty">
                    No matching documents found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="ld-modal-backdrop">
          <form className="ld-modal" onSubmit={handleSubmit}>
            <div className="ld-modal-heading">
              <div>
                <span className="ld-eyebrow">DOCUMENT REGISTER</span>
                <h2>{editingId ? "Edit Document" : "Add Document"}</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="ld-close"
              >
                ×
              </button>
            </div>

            <div className="ld-form-grid">
              <label>
                Document Title *
                <input
                  value={form.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  required
                />
              </label>

              <label>
                Document Reference *
                <input
                  value={form.reference}
                  onChange={(event) =>
                    updateField("reference", event.target.value)
                  }
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label>
                Responsible Department
                <select
                  value={form.department}
                  onChange={(event) =>
                    updateField("department", event.target.value)
                  }
                >
                  {departments.map((department) => (
                    <option key={department}>{department}</option>
                  ))}
                </select>
              </label>

              <label>
                Confidentiality
                <select
                  value={form.confidentiality}
                  onChange={(event) =>
                    updateField("confidentiality", event.target.value)
                  }
                >
                  <option>Internal</option>
                  <option>Confidential</option>
                  <option>Highly Confidential</option>
                  <option>Restricted / Privileged</option>
                </select>
              </label>

              <label>
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    updateField("status", event.target.value)
                  }
                >
                  <option>Active</option>
                  <option>Under Review</option>
                  <option>Pending</option>
                  <option>Archived</option>
                </select>
              </label>

              <label>
                Issue Date
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={(event) =>
                    updateField("issueDate", event.target.value)
                  }
                />
              </label>

              <label>
                Next Review Date
                <input
                  type="date"
                  value={form.reviewDate}
                  onChange={(event) =>
                    updateField("reviewDate", event.target.value)
                  }
                />
              </label>

              <label className="ld-full-width">
                Notes
                <textarea
                  rows="4"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  placeholder="Enter document details or review notes..."
                />
              </label>
            </div>

            <div className="ld-modal-actions">
              <button
                type="button"
                className="ld-secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="ld-primary-button">
                {editingId ? "Save Changes" : "Save Document"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedDocument && (
        <div className="ld-modal-backdrop">
          <div className="ld-modal ld-detail-modal">
            <div className="ld-modal-heading">
              <div>
                <span className="ld-eyebrow">DOCUMENT DETAILS</span>
                <h2>{selectedDocument.title}</h2>
              </div>
              <button
                className="ld-close"
                onClick={() => setSelectedDocument(null)}
              >
                ×
              </button>
            </div>

            <div className="ld-detail-grid">
              <div>
                <span>Record ID</span>
                <strong>{selectedDocument.id}</strong>
              </div>
              <div>
                <span>Reference</span>
                <strong>{selectedDocument.reference}</strong>
              </div>
              <div>
                <span>Category</span>
                <strong>{selectedDocument.category}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedDocument.department}</strong>
              </div>
              <div>
                <span>Confidentiality</span>
                <strong>{selectedDocument.confidentiality}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{selectedDocument.status}</strong>
              </div>
              <div>
                <span>Issue Date</span>
                <strong>{selectedDocument.issueDate || "Not recorded"}</strong>
              </div>
              <div>
                <span>Review Date</span>
                <strong>{selectedDocument.reviewDate || "Not set"}</strong>
              </div>
            </div>

            <div className="ld-detail-notes">
              <span>Notes</span>
              <p>{selectedDocument.notes || "No notes recorded."}</p>
            </div>

            <div className="ld-modal-actions">
              <button
                className="ld-danger-button"
                onClick={() => deleteDocument(selectedDocument.id)}
              >
                Remove Register Entry
              </button>
              <button
                className="ld-primary-button"
                onClick={() => openEditForm(selectedDocument)}
              >
                Edit Document
              </button>
            </div>

            <p className="ld-disclaimer">
              This workspace stores document register information only. It does
              not upload, store or securely manage original legal files. Access
              restrictions must be enforced by the future backend.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default LegalDocuments;
