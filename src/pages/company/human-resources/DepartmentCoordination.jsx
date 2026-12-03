import { useEffect, useMemo, useState } from "react";
import {
  createSharedRecord,
  readSharedRecords,
  subscribeToSharedRecords,
} from "../../../data/departmentSharedRecordsStore";
import "./DepartmentCoordination.css";

const DEPARTMENT = "Human Resources";

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Legal & Compliance",
];

const recordTypes = [
  "Employee Onboarding",
  "Employee Exit",
  "Training & Development",
  "Attendance & Leave",
  "Staff Welfare",
  "Recruitment Coordination",
  "Department Staffing",
  "Other",
];

const emptyForm = {
  recipient: "",
  recordType: "Employee Onboarding",
  title: "",
  relatedReference: "",
  description: "",
  sharedData: "",
};

function DepartmentCoordination() {
  const [records, setRecords] = useState([]);
  const [direction, setDirection] = useState("All");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    const refresh = () => {
      setRecords(readSharedRecords(DEPARTMENT));
    };

    refresh();

    const unsubscribe = subscribeToSharedRecords(refresh);
    return unsubscribe;
  }, []);

  const visibleRecords = useMemo(() => {
    return records.filter((record) => {
      const outgoing = record.fromDepartment === DEPARTMENT;
      const incoming = record.sharedWith?.includes(DEPARTMENT);

      const matchesDirection =
        direction === "All" ||
        (direction === "Outgoing" && outgoing) ||
        (direction === "Incoming" && incoming);

      const query = search.toLowerCase();

      const matchesSearch =
        record.title?.toLowerCase().includes(query) ||
        record.reference?.toLowerCase().includes(query) ||
        record.description?.toLowerCase().includes(query) ||
        record.relatedReference?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesDirection && matchesSearch && matchesStatus;
    });
  }, [records, direction, search, statusFilter]);

  const outgoingCount = records.filter(
    (record) => record.fromDepartment === DEPARTMENT,
  ).length;

  const incomingCount = records.filter((record) =>
    record.sharedWith?.includes(DEPARTMENT),
  ).length;

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.recipient || !form.title.trim() || !form.description.trim()) {
      alert("Please complete the recipient, title and description.");
      return;
    }

    let sharedData = {};

    if (form.sharedData.trim()) {
      try {
        sharedData = JSON.parse(form.sharedData);
      } catch {
        alert("The selected information must be valid JSON.");
        return;
      }

      if (
        !sharedData ||
        typeof sharedData !== "object" ||
        Array.isArray(sharedData)
      ) {
        alert("Selected information must be a JSON object.");
        return;
      }
    }

    try {
      createSharedRecord({
        fromDepartment: DEPARTMENT,
        sharedWith: [form.recipient],
        recordType: form.recordType,
        title: form.title.trim(),
        description: form.description.trim(),
        relatedReference: form.relatedReference.trim(),
        sharedData,
      });

      setForm(emptyForm);
      setShowForm(false);
      alert("The selected information has been shared.");
    } catch (error) {
      alert(error.message || "Unable to share this record.");
    }
  };

  const getDirection = (record) =>
    record.fromDepartment === DEPARTMENT ? "Outgoing" : "Incoming";

  return (
    <section className="hrc-coordination">
      <div className="hrc-header">
        <div>
          <span className="hrc-eyebrow">HUMAN RESOURCES</span>
          <h1>Department Coordination</h1>
          <p>
            Coordinate authorised staff-related information with other
            departments.
          </p>
        </div>

        <button className="hrc-primary-btn" onClick={() => setShowForm(true)}>
          + Share Information
        </button>
      </div>

      <div className="hrc-notice">
        <strong>Controlled information sharing</strong>
        <p>
          Only information deliberately shared with Human Resources or selected
          by HR for sharing appears here. Do not include passwords,
          identity-document images, private employee files or unnecessary
          personal information in shared records.
        </p>
        <small>
          This workspace uses the existing frontend shared-records store. Secure
          backend permissions and access auditing will be added later.
        </small>
      </div>

      <div className="hrc-stats">
        <div className="hrc-stat">
          <span>Total Shared Records</span>
          <strong>{records.length}</strong>
        </div>
        <div className="hrc-stat">
          <span>Outgoing Records</span>
          <strong>{outgoingCount}</strong>
        </div>
        <div className="hrc-stat">
          <span>Incoming Records</span>
          <strong>{incomingCount}</strong>
        </div>
        <div className="hrc-stat">
          <span>Departments Available</span>
          <strong>{departments.length}</strong>
        </div>
      </div>

      <div className="hrc-toolbar">
        <input
          type="search"
          placeholder="Search title, reference or description..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={direction}
          onChange={(event) => setDirection(event.target.value)}
        >
          <option value="All">All Records</option>
          <option value="Incoming">Incoming</option>
          <option value="Outgoing">Outgoing</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Shared">Shared</option>
          <option value="Acknowledged">Acknowledged</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <div className="hrc-table-wrap">
        <table className="hrc-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Record Title</th>
              <th>Record Type</th>
              <th>Direction</th>
              <th>Department</th>
              <th>Date Shared</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {visibleRecords.length ? (
              visibleRecords.map((record) => {
                const outgoing = record.fromDepartment === DEPARTMENT;

                return (
                  <tr key={record.id}>
                    <td>{record.reference || "—"}</td>
                    <td>
                      <strong>{record.title}</strong>
                      <small>
                        {record.relatedReference || "No related reference"}
                      </small>
                    </td>
                    <td>{record.recordType}</td>
                    <td>
                      <span
                        className={`hrc-direction ${
                          outgoing ? "hrc-outgoing" : "hrc-incoming"
                        }`}
                      >
                        {getDirection(record)}
                      </span>
                    </td>
                    <td>
                      {outgoing
                        ? record.sharedWith?.join(", ")
                        : record.fromDepartment}
                    </td>
                    <td>
                      {record.createdAt
                        ? new Date(record.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>{record.status || "Shared"}</td>
                    <td>
                      <button
                        className="hrc-view-btn"
                        onClick={() => setSelectedRecord(record)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="8" className="hrc-empty">
                  No shared records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="hrc-overlay">
          <div className="hrc-modal">
            <div className="hrc-modal-head">
              <div>
                <span className="hrc-eyebrow">INTERNAL COMMUNICATION</span>
                <h2>Share Selected Information</h2>
              </div>

              <button className="hrc-close" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="hrc-form-grid">
                <label>
                  Receiving Department *
                  <select
                    value={form.recipient}
                    onChange={(event) =>
                      setForm({ ...form, recipient: event.target.value })
                    }
                    required
                  >
                    <option value="">Select department</option>
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Record Type
                  <select
                    value={form.recordType}
                    onChange={(event) =>
                      setForm({ ...form, recordType: event.target.value })
                    }
                  >
                    {recordTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="hrc-full">
                  Record Title *
                  <input
                    value={form.title}
                    onChange={(event) =>
                      setForm({ ...form, title: event.target.value })
                    }
                    placeholder="e.g. New employee onboarding coordination"
                    required
                  />
                </label>

                <label className="hrc-full">
                  Related Reference
                  <input
                    value={form.relatedReference}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        relatedReference: event.target.value,
                      })
                    }
                    placeholder="Optional employee or internal reference"
                  />
                </label>

                <label className="hrc-full">
                  Information to Share *
                  <textarea
                    rows="4"
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                    placeholder="Describe only the information the receiving department needs."
                    required
                  />
                </label>

                <label className="hrc-full">
                  Selected Data (Optional JSON)
                  <textarea
                    rows="5"
                    value={form.sharedData}
                    onChange={(event) =>
                      setForm({ ...form, sharedData: event.target.value })
                    }
                    placeholder={
                      '{"employeeId":"ELAN-001","actionRequired":"Prepare onboarding"}'
                    }
                  />
                  <small>
                    Include only necessary fields. Do not paste confidential
                    documents or sensitive personal information.
                  </small>
                </label>
              </div>

              <div className="hrc-actions">
                <button
                  type="button"
                  className="hrc-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="hrc-primary-btn">
                  Share Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div className="hrc-overlay">
          <div className="hrc-modal hrc-detail-modal">
            <div className="hrc-modal-head">
              <div>
                <span className="hrc-eyebrow">SHARED RECORD</span>
                <h2>{selectedRecord.title}</h2>
                <small>{selectedRecord.reference}</small>
              </div>

              <button
                className="hrc-close"
                onClick={() => setSelectedRecord(null)}
              >
                ×
              </button>
            </div>

            <div className="hrc-detail-grid">
              <div>
                <span>Sending Department</span>
                <strong>{selectedRecord.fromDepartment}</strong>
              </div>
              <div>
                <span>Receiving Department(s)</span>
                <strong>{selectedRecord.sharedWith?.join(", ") || "—"}</strong>
              </div>
              <div>
                <span>Record Type</span>
                <strong>{selectedRecord.recordType}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{selectedRecord.status || "Shared"}</strong>
              </div>
              <div className="hrc-full">
                <span>Description</span>
                <p>{selectedRecord.description}</p>
              </div>
              <div>
                <span>Related Reference</span>
                <strong>{selectedRecord.relatedReference || "—"}</strong>
              </div>
              <div>
                <span>Date Shared</span>
                <strong>
                  {selectedRecord.createdAt
                    ? new Date(selectedRecord.createdAt).toLocaleString()
                    : "—"}
                </strong>
              </div>
            </div>

            {selectedRecord.sharedData &&
              Object.keys(selectedRecord.sharedData).length > 0 && (
                <div className="hrc-shared-data">
                  <h3>Selected Shared Data</h3>
                  <pre>
                    {JSON.stringify(selectedRecord.sharedData, null, 2)}
                  </pre>
                </div>
              )}

            <div className="hrc-history">
              <h3>Record History</h3>
              {selectedRecord.history?.length ? (
                selectedRecord.history.map((entry, index) => (
                  <div key={index}>
                    <strong>{entry.action}</strong>
                    <small>
                      {entry.department} ·{" "}
                      {new Date(entry.date).toLocaleString()}
                    </small>
                  </div>
                ))
              ) : (
                <p>No additional history recorded.</p>
              )}
            </div>

            <div className="hrc-actions">
              <button
                className="hrc-secondary-btn"
                onClick={() => setSelectedRecord(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default DepartmentCoordination;
