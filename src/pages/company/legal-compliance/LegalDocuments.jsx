import { useEffect, useMemo, useState } from "react";
import "./LegalDocuments.css";

const STORAGE_KEY = "elanLegalDocuments";
const UPDATE_EVENT = "elanLegalDocumentsUpdated";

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

const confidentialityOptions = [
  "Internal",
  "Confidential",
  "Highly Confidential",
  "Restricted / Privileged",
];

const statusOptions = ["Active", "Under Review", "Pending", "Archived"];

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

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `LEG-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normaliseDocument(document) {
  if (!document || typeof document !== "object" || Array.isArray(document)) {
    return null;
  }

  const title = String(document.title || "").trim();
  const id = String(document.id || "").trim();

  if (!title || !id) return null;

  return {
    id,
    title,
    category: categories.includes(document.category)
      ? document.category
      : "Other",
    reference: String(document.reference || "").trim(),
    department: departments.includes(document.department)
      ? document.department
      : "Legal & Compliance",
    confidentiality: confidentialityOptions.includes(document.confidentiality)
      ? document.confidentiality
      : "Internal",
    issueDate: String(document.issueDate || ""),
    reviewDate: String(document.reviewDate || ""),
    status: statusOptions.includes(document.status)
      ? document.status
      : "Pending",
    notes: String(document.notes || ""),
    createdAt: document.createdAt || new Date().toISOString(),
    updatedAt: document.updatedAt || "",
  };
}

function isLegacyDemoDocument(document) {
  return (
    (document.id === "LEG-001" &&
      document.title === "Company Incorporation Documents") ||
    (document.id === "LEG-002" && document.title === "Company Privacy Policy")
  );
}

function readDocumentStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return { documents: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { documents: [], error: true };
    }

    const documents = parsed
      .map(normaliseDocument)
      .filter(Boolean)
      .filter((document) => !isLegacyDemoDocument(document));

    return { documents, error: false };
  } catch {
    return { documents: [], error: true };
  }
}

function LegalDocuments() {
  const [initialData] = useState(() => readDocumentStore());

  const [documents, setDocuments] = useState(initialData.documents);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (storageError) return;

    function handleStorageChange(event) {
      if (event.key && event.key !== STORAGE_KEY) return;

      const result = readDocumentStore();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setDocuments(result.documents);
      setStorageError(false);
    }

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(UPDATE_EVENT, handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener(UPDATE_EVENT, handleStorageChange);
    };
  }, [storageError]);

  useEffect(() => {
    if (storageError) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
      window.dispatchEvent(new Event(UPDATE_EVENT));
    } catch {
      Promise.resolve().then(() => setStorageError(true));
    }
  }, [documents, storageError]);

  useEffect(() => {
    if (!showForm && !selectedDocument) return;

    function handleEscape(event) {
      if (event.key !== "Escape") return;

      if (showForm) {
        setShowForm(false);
        setForm(emptyForm);
        setEditingId(null);
      } else {
        setSelectedDocument(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedDocument]);

  const filteredDocuments = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return documents.filter((document) => {
      const searchableFields = [
        document.title,
        document.id,
        document.reference,
        document.department,
        document.category,
      ];

      const matchesSearch = searchableFields
        .join(" ")
        .toLowerCase()
        .includes(searchText);

      const matchesCategory =
        categoryFilter === "All" || document.category === categoryFilter;

      const matchesStatus =
        statusFilter === "All" || document.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [documents, search, categoryFilter, statusFilter]);

  const activeCount = documents.filter(
    (item) => item.status === "Active",
  ).length;

  const reviewCount = documents.filter(
    (item) => item.status === "Under Review",
  ).length;

  const archivedCount = documents.filter(
    (item) => item.status === "Archived",
  ).length;

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const openNewForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setSelectedDocument(null);
    setFeedback(null);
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
    setFeedback(null);
  };

  const saveRecords = (nextDocuments, successMessage) => {
    if (storageError) {
      setFeedback({
        type: "error",
        message:
          "The document register could not be read safely. No changes have been saved.",
      });
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDocuments));

      setDocuments(nextDocuments);
      setFeedback({ type: "success", message: successMessage });

      window.dispatchEvent(new Event(UPDATE_EVENT));
      return true;
    } catch {
      setFeedback({
        type: "error",
        message:
          "Unable to save the document register. Check browser storage and try again.",
      });
      return false;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const title = form.title.trim();
    const reference = form.reference.trim();

    if (!title || !reference) {
      setFeedback({
        type: "error",
        message: "Enter both the document title and document reference.",
      });
      return;
    }

    if (form.issueDate && form.reviewDate && form.reviewDate < form.issueDate) {
      setFeedback({
        type: "error",
        message: "The review date cannot be earlier than the issue date.",
      });
      return;
    }

    if (
      !categories.includes(form.category) ||
      !departments.includes(form.department) ||
      !confidentialityOptions.includes(form.confidentiality) ||
      !statusOptions.includes(form.status)
    ) {
      setFeedback({
        type: "error",
        message: "One or more selected document details are invalid.",
      });
      return;
    }

    const duplicateReference = documents.some(
      (document) =>
        document.reference.toLowerCase() === reference.toLowerCase() &&
        document.id !== editingId,
    );

    if (duplicateReference) {
      setFeedback({
        type: "error",
        message: "A document with this reference already exists.",
      });
      return;
    }

    const now = new Date().toISOString();

    let nextDocuments;

    if (editingId) {
      const existingDocument = documents.find(
        (document) => document.id === editingId,
      );

      if (!existingDocument) {
        setFeedback({
          type: "error",
          message:
            "This document record could not be found. Refresh and try again.",
        });
        return;
      }

      nextDocuments = documents.map((document) =>
        document.id === editingId
          ? {
              ...document,
              ...form,
              title,
              reference,
              updatedAt: now,
            }
          : document,
      );
    } else {
      const newDocument = {
        ...form,
        title,
        reference,
        id: createId(),
        createdAt: now,
        updatedAt: "",
      };

      nextDocuments = [newDocument, ...documents];
    }

    const success = saveRecords(
      nextDocuments,
      editingId
        ? "Document record updated successfully."
        : "Document record added successfully.",
    );

    if (success) {
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
    }
  };

  const deleteDocument = (id) => {
    const confirmed = window.confirm(
      "Remove this document register entry? This does not delete an original file.",
    );

    if (!confirmed) return;

    const nextDocuments = documents.filter((document) => document.id !== id);

    const success = saveRecords(
      nextDocuments,
      "Document register entry removed.",
    );

    if (success) {
      setSelectedDocument(null);
    }
  };

  const statusClass = (status) =>
    String(status || "pending")
      .toLowerCase()
      .replace(/\s+/g, "-");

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

        <button
          className="ld-primary-button"
          onClick={openNewForm}
          disabled={storageError}
        >
          + Add Document
        </button>
      </div>

      {storageError && (
        <div className="ld-message error" role="alert">
          The document register could not be read or saved safely. Existing
          records have been protected from automatic replacement. Check browser
          storage before making changes.
        </div>
      )}

      {feedback && (
        <div
          className={`ld-message ${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="ld-stats">
        <article>
          <span>Total Documents</span>
          <strong>{documents.length}</strong>
        </article>
        <article>
          <span>Active</span>
          <strong>{activeCount}</strong>
        </article>
        <article>
          <span>Under Review</span>
          <strong>{reviewCount}</strong>
        </article>
        <article>
          <span>Archived</span>
          <strong>{archivedCount}</strong>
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
            aria-label="Search legal documents"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by category"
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
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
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
                  <td>{document.reference || "Not recorded"}</td>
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
                    {documents.length === 0
                      ? "No legal documents have been registered yet."
                      : "No matching documents found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div
          className="ld-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
              setForm(emptyForm);
              setEditingId(null);
            }
          }}
        >
          <form
            className="ld-modal"
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ld-form-title"
          >
            <div className="ld-modal-heading">
              <div>
                <span className="ld-eyebrow">DOCUMENT REGISTER</span>
                <h2 id="ld-form-title">
                  {editingId ? "Edit Document" : "Add Document"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setForm(emptyForm);
                  setEditingId(null);
                }}
                className="ld-close"
                aria-label="Close document form"
              >
                ×
              </button>
            </div>

            <div className="ld-form-grid">
              <label>
                Document Title *
                <input
                  value={form.title}
                  maxLength={160}
                  onChange={(event) => updateField("title", event.target.value)}
                  required
                />
              </label>

              <label>
                Document Reference *
                <input
                  value={form.reference}
                  maxLength={80}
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
                    <option key={category} value={category}>
                      {category}
                    </option>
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
                    <option key={department} value={department}>
                      {department}
                    </option>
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
                  {confidentialityOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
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
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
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
                  maxLength={2000}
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
                onClick={() => {
                  setShowForm(false);
                  setForm(emptyForm);
                  setEditingId(null);
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="ld-primary-button"
                disabled={storageError}
              >
                {editingId ? "Save Changes" : "Save Document"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedDocument && (
        <div
          className="ld-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedDocument(null);
            }
          }}
        >
          <div
            className="ld-modal ld-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ld-detail-title"
          >
            <div className="ld-modal-heading">
              <div>
                <span className="ld-eyebrow">DOCUMENT DETAILS</span>
                <h2 id="ld-detail-title">{selectedDocument.title}</h2>
              </div>
              <button
                type="button"
                className="ld-close"
                onClick={() => setSelectedDocument(null)}
                aria-label="Close document details"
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
                <strong>{selectedDocument.reference || "Not recorded"}</strong>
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
                type="button"
                className="ld-danger-button"
                onClick={() => deleteDocument(selectedDocument.id)}
                disabled={storageError}
              >
                Remove Register Entry
              </button>
              <button
                type="button"
                className="ld-primary-button"
                onClick={() => openEditForm(selectedDocument)}
                disabled={storageError}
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
