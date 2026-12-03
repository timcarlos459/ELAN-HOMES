import { useEffect, useMemo, useState } from "react";
import "./DepartmentCoordination.css";

import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";

const DEPARTMENT = "Curator Relations";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const RECORD_TYPES = [
  "Curator Information",
  "Curator Application",
  "Verification Update",
  "Agreement & Contract",
  "Curator Support",
  "Performance Update",
  "General Coordination",
];

const formatDate = (value) => {
  if (!value) return "Not recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not recorded"
    : date.toLocaleString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

function DepartmentCoordination() {
  const [records, setRecords] = useState(() => readSharedRecords(DEPARTMENT));
  const [search, setSearch] = useState("");
  const [direction, setDirection] = useState("All");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    department: "",
    recordType: "General Coordination",
    title: "",
    relatedReference: "",
    description: "",
    sharedData: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const refreshRecords = () => {
      setRecords(readSharedRecords(DEPARTMENT));
    };

    const unsubscribe = subscribeToSharedRecords(refreshRecords);

    refreshRecords();

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const incomingRecords = useMemo(
    () =>
      records.filter(
        (record) =>
          record.fromDepartment !== DEPARTMENT &&
          record.sharedWith?.includes(DEPARTMENT),
      ),
    [records],
  );

  const outgoingRecords = useMemo(
    () => records.filter((record) => record.fromDepartment === DEPARTMENT),
    [records],
  );

  const filteredRecords = useMemo(() => {
    let result = records;

    if (direction === "Incoming") {
      result = incomingRecords;
    } else if (direction === "Outgoing") {
      result = outgoingRecords;
    }

    const query = search.trim().toLowerCase();

    if (query) {
      result = result.filter((record) =>
        [
          record.reference,
          record.title,
          record.recordType,
          record.fromDepartment,
          ...(record.sharedWith || []),
          record.relatedReference,
          record.description,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query),
        ),
      );
    }

    return [...result].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime(),
    );
  }, [records, direction, search, incomingRecords, outgoingRecords]);

  const updateForm = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleShare = (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.department || !form.title.trim() || !form.description.trim()) {
      setError(
        "Select a recipient department and complete the required fields.",
      );
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        setError(
          'The additional shared information must be valid JSON, for example: {"curatorId":"CUR-001"}.',
        );
        return;
      }

      if (
        !sharedData ||
        typeof sharedData !== "object" ||
        Array.isArray(sharedData)
      ) {
        setError("Additional shared information must be a JSON object.");
        return;
      }
    }

    try {
      const createdRecord = createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: [form.department],
        recordType: form.recordType,
        title: form.title.trim(),
        description: form.description.trim(),
        relatedReference: form.relatedReference.trim(),
        sharedData,
      });

      if (!createdRecord) {
        setError("The record could not be shared. Please review the details.");
        return;
      }

      setRecords(readSharedRecords(DEPARTMENT));
      setForm({
        department: "",
        recordType: "General Coordination",
        title: "",
        relatedReference: "",
        description: "",
        sharedData: "",
      });
      setShowForm(false);
      setSuccess("The selected information has been shared successfully.");
    } catch {
      setError("Unable to share this record. Please try again.");
    }
  };

  const getDirection = (record) =>
    record.fromDepartment === DEPARTMENT ? "Outgoing" : "Incoming";

  return (
    <div className="dc-workspace">
      <div className="dc-heading">
        <div>
          <span>CURATOR RELATIONS</span>
          <h1>Department Coordination</h1>
          <p>
            Coordinate with other departments through controlled sharing of
            selected curator-related information.
          </p>
        </div>

        <button
          type="button"
          className="dc-primary-btn"
          onClick={() => {
            setShowForm((current) => !current);
            setError("");
            setSuccess("");
          }}
        >
          {showForm ? "Close Form" : "+ Share a Record"}
        </button>
      </div>

      <div className="dc-privacy-notice">
        <strong>Controlled information sharing</strong>
        <p>
          Only information deliberately shared with a department is available to
          that recipient. Private curator records, applications and internal
          notes are not automatically exposed. Check the information before
          sharing it.
        </p>
      </div>

      <div className="dc-stats">
        <article>
          <span>Total Shared Records</span>
          <strong>{records.length}</strong>
        </article>

        <article>
          <span>Received Records</span>
          <strong>{incomingRecords.length}</strong>
        </article>

        <article>
          <span>Records Shared</span>
          <strong>{outgoingRecords.length}</strong>
        </article>

        <article>
          <span>Departments Connected</span>
          <strong>
            {
              new Set(
                records
                  .flatMap((record) => [
                    record.fromDepartment,
                    ...(record.sharedWith || []),
                  ])
                  .filter((name) => name && name !== DEPARTMENT),
              ).size
            }
          </strong>
        </article>
      </div>

      {success && (
        <div className="dc-success-message" role="status">
          {success}
        </div>
      )}

      {showForm && (
        <section className="dc-panel">
          <div className="dc-panel-heading">
            <div>
              <span>NEW SHARED RECORD</span>
              <h2>Share Information with a Department</h2>
            </div>
          </div>

          <form className="dc-form" onSubmit={handleShare}>
            <label>
              Recipient Department <span>*</span>
              <select
                name="department"
                value={form.department}
                onChange={updateForm}
                required
              >
                <option value="">Select department</option>
                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Record Type
              <select
                name="recordType"
                value={form.recordType}
                onChange={updateForm}
              >
                {RECORD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="dc-full-width">
              Record Title <span>*</span>
              <input
                name="title"
                value={form.title}
                onChange={updateForm}
                placeholder="Enter a clear title for the shared information"
                required
              />
            </label>

            <label className="dc-full-width">
              Related Reference
              <input
                name="relatedReference"
                value={form.relatedReference}
                onChange={updateForm}
                placeholder="Optional curator ID, agreement reference or related record"
              />
            </label>

            <label className="dc-full-width">
              Description / Message <span>*</span>
              <textarea
                name="description"
                value={form.description}
                onChange={updateForm}
                rows="4"
                placeholder="Explain what the receiving department needs to know..."
                required
              />
            </label>

            <label className="dc-full-width">
              Additional Shared Information (Optional JSON)
              <textarea
                name="sharedData"
                value={form.sharedData}
                onChange={updateForm}
                rows="4"
                placeholder={
                  '{"curatorId":"CUR-001","actionRequired":"Review agreement"}'
                }
              />
              <small>
                Include only the specific fields the receiving department needs.
                Do not paste entire private curator profiles.
              </small>
            </label>

            {error && (
              <p className="dc-error-message" role="alert">
                {error}
              </p>
            )}

            <div className="dc-form-actions">
              <button
                type="button"
                className="dc-secondary-btn"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
              >
                Cancel
              </button>

              <button type="submit" className="dc-primary-btn">
                Share Selected Information
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="dc-panel">
        <div className="dc-panel-heading">
          <div>
            <span>SHARED RECORDS</span>
            <h2>Department Communication Register</h2>
          </div>
          <small>{filteredRecords.length} records</small>
        </div>

        <div className="dc-toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reference, department or title..."
          />

          <select
            value={direction}
            onChange={(event) => setDirection(event.target.value)}
          >
            <option value="All">All Records</option>
            <option value="Incoming">Received Records</option>
            <option value="Outgoing">Records Shared</option>
          </select>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="dc-empty">
            <span>↔</span>
            <h3>No Shared Records</h3>
            <p>
              Records deliberately shared with Curator Relations or shared by
              this department will appear here.
            </p>
          </div>
        ) : (
          <div className="dc-table-wrap">
            <table className="dc-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Title</th>
                  <th>Record Type</th>
                  <th>From</th>
                  <th>Shared With</th>
                  <th>Direction</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>{record.reference}</td>
                    <td>
                      <strong>{record.title}</strong>
                      {record.relatedReference && (
                        <small>{record.relatedReference}</small>
                      )}
                    </td>
                    <td>{record.recordType}</td>
                    <td>{record.fromDepartment}</td>
                    <td>{(record.sharedWith || []).join(", ")}</td>
                    <td>
                      <span
                        className={`dc-direction ${getDirection(record).toLowerCase()}`}
                      >
                        {getDirection(record)}
                      </span>
                    </td>
                    <td>{formatDate(record.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="dc-view-btn"
                        onClick={() => setSelectedRecord(record)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRecord && (
        <div
          className="dc-modal-backdrop"
          onClick={() => setSelectedRecord(null)}
        >
          <section
            className="dc-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dc-modal-header">
              <div>
                <span>{selectedRecord.reference}</span>
                <h2>{selectedRecord.title}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close record details"
              >
                ×
              </button>
            </div>

            <div className="dc-record-details">
              <p>
                <strong>Record Type:</strong> {selectedRecord.recordType}
              </p>
              <p>
                <strong>From Department:</strong>{" "}
                {selectedRecord.fromDepartment}
              </p>
              <p>
                <strong>Shared With:</strong>{" "}
                {(selectedRecord.sharedWith || []).join(", ")}
              </p>
              <p>
                <strong>Related Reference:</strong>{" "}
                {selectedRecord.relatedReference || "Not provided"}
              </p>
              <p>
                <strong>Status:</strong> {selectedRecord.status || "Shared"}
              </p>
              <p>
                <strong>Date Shared:</strong>{" "}
                {formatDate(selectedRecord.createdAt)}
              </p>

              <div className="dc-description">
                <strong>Description</strong>
                <p>{selectedRecord.description}</p>
              </div>

              {selectedRecord.sharedData &&
                Object.keys(selectedRecord.sharedData).length > 0 && (
                  <div className="dc-shared-data">
                    <strong>Additional Shared Information</strong>
                    <pre>
                      {JSON.stringify(selectedRecord.sharedData, null, 2)}
                    </pre>
                  </div>
                )}

              <div className="dc-history">
                <h3>Sharing History</h3>

                {(selectedRecord.history || []).length === 0 ? (
                  <p>No history recorded.</p>
                ) : (
                  selectedRecord.history.map((item, index) => (
                    <article key={index}>
                      <strong>{item.action}</strong>
                      <small>
                        {item.department} · {formatDate(item.date)}
                      </small>
                    </article>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default DepartmentCoordination;
