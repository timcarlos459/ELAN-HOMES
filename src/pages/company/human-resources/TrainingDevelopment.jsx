import { useEffect, useMemo, useState } from "react";
import "./TrainingDevelopment.css";

const STORAGE_KEY = "elanHRTraining";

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

const initialPrograms = [
  {
    id: 1,
    reference: "TRN-001",
    title: "Professional Workplace Communication",
    category: "Professional Development",
    provider: "Internal Training",
    department: "All Departments",
    trainer: "HR Manager",
    startDate: "2026-12-10",
    endDate: "2026-12-10",
    format: "In Person",
    capacity: 20,
    status: "Planned",
    participants: [],
    description: "Sample employee professional development programme.",
    createdAt: new Date().toISOString(),
  },
];

function readPrograms() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialPrograms;
  } catch {
    return initialPrograms;
  }
}

function TrainingDevelopment() {
  const [programs, setPrograms] = useState(readPrograms);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [message, setMessage] = useState("");

  const emptyForm = {
    title: "",
    category: "Professional Development",
    provider: "",
    department: "All Departments",
    trainer: "",
    startDate: "",
    endDate: "",
    format: "In Person",
    capacity: "20",
    description: "",
    status: "Planned",
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(programs));
  }, [programs]);

  const totalParticipants = programs.reduce(
    (total, program) => total + (program.participants || []).length,
    0,
  );

  const activePrograms = programs.filter((program) =>
    ["Planned", "Ongoing"].includes(program.status),
  ).length;

  const completedPrograms = programs.filter(
    (program) => program.status === "Completed",
  ).length;

  const filteredPrograms = useMemo(() => {
    const term = search.toLowerCase();

    return programs.filter((program) => {
      const matchesSearch =
        program.title.toLowerCase().includes(term) ||
        program.reference.toLowerCase().includes(term) ||
        program.provider.toLowerCase().includes(term) ||
        program.trainer.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || program.status === statusFilter;

      const matchesDepartment =
        departmentFilter === "All" ||
        program.department === departmentFilter ||
        program.department === "All Departments";

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [programs, search, statusFilter, departmentFilter]);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function submitProgram(event) {
    event.preventDefault();

    if (
      !form.title.trim() ||
      !form.provider.trim() ||
      !form.trainer.trim() ||
      !form.startDate ||
      !form.endDate
    ) {
      setMessage("Complete all required training programme details.");
      return;
    }

    if (form.endDate < form.startDate) {
      setMessage("The end date cannot be earlier than the start date.");
      return;
    }

    const now = new Date().toISOString();

    const newProgram = {
      ...form,
      id: Date.now(),
      reference: `TRN-${Date.now().toString().slice(-6)}`,
      capacity: Number(form.capacity) || 0,
      participants: [],
      createdAt: now,
      updatedAt: now,
    };

    setPrograms((previous) => [newProgram, ...previous]);
    setForm(emptyForm);
    setShowForm(false);
    setMessage("Training programme created successfully.");
  }

  function updateSelectedProgram(field, value) {
    setSelectedProgram((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function addParticipant(event) {
    event.preventDefault();

    if (!selectedProgram) return;

    const name = selectedProgram.newParticipantName?.trim();
    const employeeId = selectedProgram.newParticipantId?.trim();

    if (!name || !employeeId) {
      setMessage("Enter the participant's name and employee ID.");
      return;
    }

    const existing = (selectedProgram.participants || []).some(
      (person) => person.employeeId.toLowerCase() === employeeId.toLowerCase(),
    );

    if (existing) {
      setMessage("This employee is already registered for the programme.");
      return;
    }

    if (
      selectedProgram.capacity > 0 &&
      selectedProgram.participants.length >= selectedProgram.capacity
    ) {
      setMessage("The programme has reached its participant capacity.");
      return;
    }

    const updatedProgram = {
      ...selectedProgram,
      newParticipantName: "",
      newParticipantId: "",
      participants: [
        ...(selectedProgram.participants || []),
        {
          id: Date.now(),
          name,
          employeeId,
          department: selectedProgram.newParticipantDepartment || "",
          status: "Registered",
          registeredAt: new Date().toISOString(),
        },
      ],
      updatedAt: new Date().toISOString(),
    };

    setPrograms((previous) =>
      previous.map((program) =>
        program.id === updatedProgram.id ? updatedProgram : program,
      ),
    );

    setSelectedProgram(updatedProgram);
    setMessage("Employee registered for training.");
  }

  function updateParticipantStatus(participantId, status) {
    if (!selectedProgram) return;

    const updatedProgram = {
      ...selectedProgram,
      participants: selectedProgram.participants.map((person) =>
        person.id === participantId ? { ...person, status } : person,
      ),
      updatedAt: new Date().toISOString(),
    };

    setPrograms((previous) =>
      previous.map((program) =>
        program.id === updatedProgram.id ? updatedProgram : program,
      ),
    );

    setSelectedProgram(updatedProgram);
    setMessage("Participant training status updated.");
  }

  function saveProgramChanges() {
    if (!selectedProgram) return;

    if (
      !selectedProgram.title.trim() ||
      !selectedProgram.provider.trim() ||
      !selectedProgram.trainer.trim()
    ) {
      setMessage("Programme title, provider and trainer are required.");
      return;
    }

    if (
      selectedProgram.endDate &&
      selectedProgram.startDate &&
      selectedProgram.endDate < selectedProgram.startDate
    ) {
      setMessage("The end date cannot be earlier than the start date.");
      return;
    }

    const updatedProgram = {
      ...selectedProgram,
      updatedAt: new Date().toISOString(),
    };

    delete updatedProgram.newParticipantName;
    delete updatedProgram.newParticipantId;
    delete updatedProgram.newParticipantDepartment;

    setPrograms((previous) =>
      previous.map((program) =>
        program.id === updatedProgram.id ? updatedProgram : program,
      ),
    );

    setSelectedProgram(updatedProgram);
    setMessage("Training programme updated.");
  }

  return (
    <div className="hrt-training">
      <div className="hrt-header">
        <div>
          <span className="hrt-eyebrow">EMPLOYEE LEARNING & GROWTH</span>
          <h2>Training & Development</h2>
          <p>
            Plan employee training programmes, register participants and monitor
            professional development.
          </p>
        </div>

        <button
          className="hrt-primary"
          onClick={() => {
            setMessage("");
            setForm(emptyForm);
            setShowForm(true);
          }}
        >
          + Create Training Programme
        </button>
      </div>

      {message && (
        <div className="hrt-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      <div className="hrt-stats">
        <div className="hrt-stat">
          <span>Total Programmes</span>
          <strong>{programs.length}</strong>
        </div>
        <div className="hrt-stat">
          <span>Active Programmes</span>
          <strong>{activePrograms}</strong>
        </div>
        <div className="hrt-stat">
          <span>Completed Programmes</span>
          <strong>{completedPrograms}</strong>
        </div>
        <div className="hrt-stat">
          <span>Registered Participants</span>
          <strong>{totalParticipants}</strong>
        </div>
      </div>

      <div className="hrt-panel">
        <div className="hrt-panel-heading">
          <div>
            <h3>Training Programme Register</h3>
            <p>Organised employee learning and development activities.</p>
          </div>
        </div>

        <div className="hrt-filters">
          <input
            type="search"
            placeholder="Search programme, reference or provider..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="All">All departments</option>
            <option value="All Departments">Company-wide</option>
            {departments.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Planned">Planned</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="hrt-table-wrap">
          <table className="hrt-table">
            <thead>
              <tr>
                <th>Programme</th>
                <th>Department</th>
                <th>Provider / Trainer</th>
                <th>Training Dates</th>
                <th>Participants</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredPrograms.map((program) => (
                <tr key={program.id}>
                  <td>
                    <strong>{program.title}</strong>
                    <small>{program.reference}</small>
                  </td>
                  <td>{program.department}</td>
                  <td>
                    <strong>{program.provider}</strong>
                    <small>{program.trainer}</small>
                  </td>
                  <td>
                    {program.startDate || "Not set"}
                    <small>to {program.endDate || "Not set"}</small>
                  </td>
                  <td>
                    {(program.participants || []).length}
                    {program.capacity > 0 ? ` / ${program.capacity}` : ""}
                  </td>
                  <td>
                    <span
                      className={`hrt-status ${program.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {program.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="hrt-view"
                      onClick={() => {
                        setMessage("");
                        setSelectedProgram({
                          ...program,
                          participants: [...(program.participants || [])],
                          newParticipantName: "",
                          newParticipantId: "",
                          newParticipantDepartment: "",
                        });
                      }}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredPrograms.length === 0 && (
            <div className="hrt-empty">
              No training programmes match your filters.
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="hrt-overlay">
          <div className="hrt-modal">
            <div className="hrt-modal-heading">
              <div>
                <span className="hrt-eyebrow">NEW PROGRAMME</span>
                <h3>Create Training Programme</h3>
              </div>
              <button className="hrt-close" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <form onSubmit={submitProgram}>
              <div className="hrt-form-grid">
                <label className="hrt-full">
                  Programme Title *
                  <input
                    value={form.title}
                    onChange={(event) =>
                      updateForm("title", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Training Category
                  <select
                    value={form.category}
                    onChange={(event) =>
                      updateForm("category", event.target.value)
                    }
                  >
                    <option>Professional Development</option>
                    <option>Technical Skills</option>
                    <option>Leadership & Management</option>
                    <option>Compliance & Ethics</option>
                    <option>Customer Service</option>
                    <option>Health & Safety</option>
                    <option>Induction</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Department
                  <select
                    value={form.department}
                    onChange={(event) =>
                      updateForm("department", event.target.value)
                    }
                  >
                    <option>All Departments</option>
                    {departments.map((department) => (
                      <option key={department}>{department}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Training Provider *
                  <input
                    value={form.provider}
                    onChange={(event) =>
                      updateForm("provider", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Trainer / Facilitator *
                  <input
                    value={form.trainer}
                    onChange={(event) =>
                      updateForm("trainer", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Start Date *
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(event) =>
                      updateForm("startDate", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  End Date *
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(event) =>
                      updateForm("endDate", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Training Format
                  <select
                    value={form.format}
                    onChange={(event) =>
                      updateForm("format", event.target.value)
                    }
                  >
                    <option>In Person</option>
                    <option>Online</option>
                    <option>Hybrid</option>
                  </select>
                </label>

                <label>
                  Participant Capacity
                  <input
                    type="number"
                    min="0"
                    value={form.capacity}
                    onChange={(event) =>
                      updateForm("capacity", event.target.value)
                    }
                  />
                </label>

                <label>
                  Programme Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm("status", event.target.value)
                    }
                  >
                    <option>Planned</option>
                    <option>Ongoing</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </select>
                </label>

                <label className="hrt-full">
                  Programme Description
                  <textarea
                    rows="4"
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Describe the learning objectives and programme..."
                  />
                </label>
              </div>

              <div className="hrt-modal-actions">
                <button
                  type="button"
                  className="hrt-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="hrt-primary">
                  Save Programme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedProgram && (
        <div className="hrt-overlay">
          <div className="hrt-modal hrt-manage-modal">
            <div className="hrt-modal-heading">
              <div>
                <span className="hrt-eyebrow">PROGRAMME MANAGEMENT</span>
                <h3>{selectedProgram.title}</h3>
                <p>{selectedProgram.reference}</p>
              </div>
              <button
                className="hrt-close"
                onClick={() => setSelectedProgram(null)}
              >
                ×
              </button>
            </div>

            <div className="hrt-edit-grid">
              <label>
                Programme Title
                <input
                  value={selectedProgram.title}
                  onChange={(event) =>
                    updateSelectedProgram("title", event.target.value)
                  }
                />
              </label>

              <label>
                Provider
                <input
                  value={selectedProgram.provider}
                  onChange={(event) =>
                    updateSelectedProgram("provider", event.target.value)
                  }
                />
              </label>

              <label>
                Trainer
                <input
                  value={selectedProgram.trainer}
                  onChange={(event) =>
                    updateSelectedProgram("trainer", event.target.value)
                  }
                />
              </label>

              <label>
                Department
                <select
                  value={selectedProgram.department}
                  onChange={(event) =>
                    updateSelectedProgram("department", event.target.value)
                  }
                >
                  <option>All Departments</option>
                  {departments.map((department) => (
                    <option key={department}>{department}</option>
                  ))}
                </select>
              </label>

              <label>
                Start Date
                <input
                  type="date"
                  value={selectedProgram.startDate}
                  onChange={(event) =>
                    updateSelectedProgram("startDate", event.target.value)
                  }
                />
              </label>

              <label>
                End Date
                <input
                  type="date"
                  value={selectedProgram.endDate}
                  onChange={(event) =>
                    updateSelectedProgram("endDate", event.target.value)
                  }
                />
              </label>

              <label>
                Programme Status
                <select
                  value={selectedProgram.status}
                  onChange={(event) =>
                    updateSelectedProgram("status", event.target.value)
                  }
                >
                  <option>Planned</option>
                  <option>Ongoing</option>
                  <option>Completed</option>
                  <option>Cancelled</option>
                </select>
              </label>

              <label>
                Participant Capacity
                <input
                  type="number"
                  min="0"
                  value={selectedProgram.capacity}
                  onChange={(event) =>
                    updateSelectedProgram(
                      "capacity",
                      Number(event.target.value),
                    )
                  }
                />
              </label>

              <label className="hrt-full">
                Description
                <textarea
                  rows="3"
                  value={selectedProgram.description}
                  onChange={(event) =>
                    updateSelectedProgram("description", event.target.value)
                  }
                />
              </label>
            </div>

            <div className="hrt-participants">
              <div className="hrt-section-heading">
                <div>
                  <h4>Registered Participants</h4>
                  <p>
                    {selectedProgram.participants.length} registered
                    {selectedProgram.capacity > 0
                      ? ` of ${selectedProgram.capacity} places`
                      : ""}
                  </p>
                </div>
              </div>

              <form className="hrt-participant-form" onSubmit={addParticipant}>
                <input
                  placeholder="Employee name"
                  value={selectedProgram.newParticipantName || ""}
                  onChange={(event) =>
                    updateSelectedProgram(
                      "newParticipantName",
                      event.target.value,
                    )
                  }
                />

                <input
                  placeholder="Employee ID"
                  value={selectedProgram.newParticipantId || ""}
                  onChange={(event) =>
                    updateSelectedProgram(
                      "newParticipantId",
                      event.target.value,
                    )
                  }
                />

                <select
                  value={selectedProgram.newParticipantDepartment || ""}
                  onChange={(event) =>
                    updateSelectedProgram(
                      "newParticipantDepartment",
                      event.target.value,
                    )
                  }
                >
                  <option value="">Select department</option>
                  {departments.map((department) => (
                    <option key={department}>{department}</option>
                  ))}
                </select>

                <button type="submit" className="hrt-primary">
                  Add Employee
                </button>
              </form>

              {selectedProgram.participants.length > 0 ? (
                <div className="hrt-participant-list">
                  {selectedProgram.participants.map((person) => (
                    <div className="hrt-participant" key={person.id}>
                      <div>
                        <strong>{person.name}</strong>
                        <small>
                          {person.employeeId}
                          {person.department ? ` · ${person.department}` : ""}
                        </small>
                      </div>

                      <select
                        value={person.status}
                        onChange={(event) =>
                          updateParticipantStatus(person.id, event.target.value)
                        }
                      >
                        <option>Registered</option>
                        <option>Attended</option>
                        <option>Completed</option>
                        <option>Did Not Attend</option>
                      </select>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="hrt-empty">
                  No employees registered for this programme yet.
                </div>
              )}
            </div>

            <div className="hrt-modal-actions">
              <button
                className="hrt-secondary"
                onClick={() => setSelectedProgram(null)}
              >
                Close
              </button>
              <button className="hrt-primary" onClick={saveProgramChanges}>
                Save Programme Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainingDevelopment;
