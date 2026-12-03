import { useEffect, useMemo, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./DepartmentCoordination.css";

const DEPARTMENT = "Legal & Compliance";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
];

const recordTypes = [
  "Legal Request",
  "Contract Review",
  "Compliance Information",
  "Policy Review",
  "Regulatory Matter",
  "Risk Information",
  "Data Protection Matter",
  "Licence or Permit",
  "Approval Request",
  "General Coordination",
];

const emptyForm = {
  title: "",
  recordType: "Legal Request",
  sharedWith: [],
  relatedReference: "",
  description: "",
  sharedDataText: "",
};

function formatDate(value) {
  if (!value) return "Not recorded";

  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getRecordDepartments(record) {
  return Array.isArray(record.sharedWith) ? record.sharedWith : [];
}

export default function DepartmentCoordination() {
  const [records, setRecords] = useState(
    () => readSharedRecords(DEPARTMENT) || [],
  );

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT) || []);
    };

    refreshRecords();

    const unsubscribe = subscribeToSharedRecords(refreshRecords);

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const incomingRecords = useMemo(
    () => records.filter((record) => record.fromDepartment !== DEPARTMENT),
    [records],
  );

  const outgoingRecords = useMemo(
    () => records.filter((record) => record.fromDepartment === DEPARTMENT),
    [records],
  );

  const filteredRecords = useMemo(() => {
    let source = records;

    if (activeTab === "incoming") source = incomingRecords;
    if (activeTab === "outgoing") source = outgoingRecords;

    return source.filter((record) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        record.reference,
        record.title,
        record.description,
        record.fromDepartment,
        record.relatedReference,
        ...(record.sharedWith || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesType =
        filterType === "All" || record.recordType === filterType;

      const matchesDepartment =
        filterDepartment === "All" ||
        record.fromDepartment === filterDepartment ||
        getRecordDepartments(record).includes(filterDepartment);

      return matchesSearch && matchesType && matchesDepartment;
    });
  }, [
    records,
    incomingRecords,
    outgoingRecords,
    activeTab,
    search,
    filterType,
    filterDepartment,
  ]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function toggleDepartment(department) {
    setForm((previous) => ({
      ...previous,
      sharedWith: previous.sharedWith.includes(department)
        ? previous.sharedWith.filter((item) => item !== department)
        : [...previous.sharedWith, department],
    }));
  }

  function openForm() {
    setForm(emptyForm);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setForm(emptyForm);
  }

  function submitRecord(event) {
    event.preventDefault();

    if (!form.title.trim() || !form.description.trim()) {
      alert("Please enter a title and description.");
      return;
    }

    if (form.sharedWith.length === 0) {
      alert("Select at least one receiving department.");
      return;
    }

    let sharedData = {};

    if (form.sharedDataText.trim()) {
      try {
        sharedData = JSON.parse(form.sharedDataText);

        if (
          sharedData === null ||
          Array.isArray(sharedData) ||
          typeof sharedData !== "object"
        ) {
          alert("Shared information must be a JSON object.");
          return;
        }
      } catch {
        alert("The shared information is not valid JSON. Please correct it.");
        return;
      }
    }

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: form.sharedWith,
        recordType: form.recordType,
        title: form.title.trim(),
        description: form.description.trim(),
        relatedReference: form.relatedReference.trim(),
        sharedData,
      });

      setRecords(readSharedRecords(DEPARTMENT) || []);
      closeForm();
      alert("Record shared successfully.");
    } catch (error) {
      alert(error.message || "Unable to share this record.");
    }
  }

  const incomingCount = incomingRecords.length;
  const outgoingCount = outgoingRecords.length;

  return (
    <div className="dc-page">
      <div className="dc-heading">
        <div>
          <span className="dc-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Department Coordination</h1>
          <p>
            Share selected legal information with authorised company departments
            and receive relevant shared records.
          </p>
        </div>

        <button className="dc-primary-btn" onClick={openForm}>
          + Share a Record
        </button>
      </div>

      <div className="dc-notice">
        <strong>Controlled information sharing</strong>
        <p>
          Only the information deliberately selected for sharing should be
          included. Sharing a record does not grant another department access to
          the full legal register, confidential case files, privileged
          communications or unrelated documents. Backend permissions and access
          controls are still required for real confidentiality.
        </p>
      </div>

      <div className="dc-stats">
        <div className="dc-stat">
          <span>Records Received</span>
          <strong>{incomingCount}</strong>
        </div>

        <div className="dc-stat">
          <span>Records Shared</span>
          <strong>{outgoingCount}</strong>
        </div>

        <div className="dc-stat">
          <span>Total Coordination Records</span>
          <strong>{records.length}</strong>
        </div>
      </div>

      <div className="dc-workflow">
        <h2>How Department Sharing Works</h2>

        <div className="dc-workflow-grid">
          <div>
            <span>01</span>
            <strong>Select Information</strong>
            <p>Choose the specific record and information to share.</p>
          </div>

          <div>
            <span>02</span>
            <strong>Select Recipient</strong>
            <p>Choose the department or departments that need it.</p>
          </div>

          <div>
            <span>03</span>
            <strong>Recipient Reviews</strong>
            <p>The receiving department sees the shared record.</p>
          </div>

          <div>
            <span>04</span>
            <strong>Coordinate</strong>
            <p>Departments use the shared information for their work.</p>
          </div>
        </div>
      </div>

      <div className="dc-toolbar">
        <div className="dc-tabs">
          <button
            className={activeTab === "all" ? "active" : ""}
            onClick={() => setActiveTab("all")}
          >
            All Records
          </button>

          <button
            className={activeTab === "incoming" ? "active" : ""}
            onClick={() => setActiveTab("incoming")}
          >
            Received ({incomingCount})
          </button>

          <button
            className={activeTab === "outgoing" ? "active" : ""}
            onClick={() => setActiveTab("outgoing")}
          >
            Shared ({outgoingCount})
          </button>
        </div>

        <div className="dc-filters">
          <input
            type="search"
            placeholder="Search shared records..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={filterType}
            onChange={(event) => setFilterType(event.target.value)}
          >
            <option value="All">All Record Types</option>
            {recordTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>

          <select
            value={filterDepartment}
            onChange={(event) => setFilterDepartment(event.target.value)}
          >
            <option value="All">All Departments</option>
            {[DEPARTMENT, ...departments].map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="dc-table-card">
        <div className="dc-table-heading">
          <div>
            <h2>Internal Shared Records</h2>
            <p>{filteredRecords.length} records found</p>
          </div>
        </div>

        <div className="dc-table-wrap">
          <table className="dc-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Record Type</th>
                <th>From Department</th>
                <th>Shared With</th>
                <th>Date Shared</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record.id}>
                  <td className="dc-reference">
                    {record.reference || record.id}
                  </td>

                  <td>
                    <strong>{record.title}</strong>
                  </td>

                  <td>{record.recordType}</td>

                  <td>{record.fromDepartment}</td>

                  <td>
                    {getRecordDepartments(record).join(", ") || "Not specified"}
                  </td>

                  <td>{formatDate(record.createdAt)}</td>

                  <td>
                    <span className="dc-status">
                      {record.status || "Shared"}
                    </span>
                  </td>

                  <td>
                    <button
                      className="dc-view-btn"
                      onClick={() => setSelectedRecord(record)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="8" className="dc-empty">
                    No shared records match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="dc-overlay">
          <div className="dc-modal">
            <div className="dc-modal-header">
              <div>
                <span className="dc-eyebrow">INTERNAL COMMUNICATION</span>
                <h2>Share a Department Record</h2>
              </div>

              <button className="dc-close" onClick={closeForm}>
                ×
              </button>
            </div>

            <form onSubmit={submitRecord}>
              <div className="dc-form-grid">
                <label className="dc-full">
                  Record Title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    placeholder="Enter a clear record title"
                    required
                  />
                </label>

                <label>
                  Record Type
                  <select
                    name="recordType"
                    value={form.recordType}
                    onChange={updateField}
                  >
                    {recordTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Related Reference
                  <input
                    name="relatedReference"
                    value={form.relatedReference}
                    onChange={updateField}
                    placeholder="Optional reference number"
                  />
                </label>

                <label className="dc-full">
                  Description of Shared Information *
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    rows="4"
                    placeholder="Explain exactly what information the receiving department needs."
                    required
                  />
                </label>

                <div className="dc-full">
                  <span className="dc-field-label">
                    Receiving Departments *
                  </span>

                  <p className="dc-help">
                    Select only departments that need this information.
                  </p>

                  <div className="dc-department-options">
                    {departments.map((department) => (
                      <label className="dc-department-option" key={department}>
                        <input
                          type="checkbox"
                          checked={form.sharedWith.includes(department)}
                          onChange={() => toggleDepartment(department)}
                        />
                        <span>{department}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <label className="dc-full">
                  Selected Information (Optional JSON)
                  <textarea
                    name="sharedDataText"
                    value={form.sharedDataText}
                    onChange={updateField}
                    rows="5"
                    placeholder={
                      'Example:\n{\n  "reference": "LEG-001",\n  "reviewRequired": true\n}'
                    }
                  />
                  <span className="dc-help">
                    Include only necessary information. Do not enter passwords,
                    personal identification numbers, sensitive personal data or
                    privileged legal communications here.
                  </span>
                </label>
              </div>

              <div className="dc-form-actions">
                <button
                  type="button"
                  className="dc-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button type="submit" className="dc-primary-btn">
                  Share Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div className="dc-overlay">
          <div className="dc-modal dc-detail-modal">
            <div className="dc-modal-header">
              <div>
                <span className="dc-eyebrow">
                  {selectedRecord.reference || selectedRecord.id}
                </span>
                <h2>{selectedRecord.title}</h2>
              </div>

              <button
                className="dc-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="dc-detail-grid">
              <div>
                <span>Record Type</span>
                <strong>{selectedRecord.recordType}</strong>
              </div>

              <div>
                <span>Sharing Department</span>
                <strong>{selectedRecord.fromDepartment}</strong>
              </div>

              <div>
                <span>Receiving Departments</span>
                <strong>
                  {getRecordDepartments(selectedRecord).join(", ") ||
                    "Not specified"}
                </strong>
              </div>

              <div>
                <span>Date Shared</span>
                <strong>{formatDate(selectedRecord.createdAt)}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedRecord.status || "Shared"}</strong>
              </div>

              <div>
                <span>Related Reference</span>
                <strong>
                  {selectedRecord.relatedReference || "Not provided"}
                </strong>
              </div>

              <div className="dc-detail-full">
                <span>Description</span>
                <p>{selectedRecord.description}</p>
              </div>

              <div className="dc-detail-full">
                <span>Selected Shared Information</span>
                <pre>
                  {JSON.stringify(selectedRecord.sharedData || {}, null, 2)}
                </pre>
              </div>
            </div>

            <div className="dc-history">
              <h3>Sharing History</h3>

              {selectedRecord.history?.length ? (
                [...selectedRecord.history].reverse().map((entry, index) => (
                  <div className="dc-history-item" key={index}>
                    <strong>{entry.action}</strong>
                    <span>
                      {entry.department || "Department"} ·{" "}
                      {formatDate(entry.date)}
                    </span>
                  </div>
                ))
              ) : (
                <p>No additional history recorded.</p>
              )}
            </div>

            <div className="dc-detail-actions">
              <button
                className="dc-primary-btn"
                onClick={() => setSelectedRecord(null)}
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
