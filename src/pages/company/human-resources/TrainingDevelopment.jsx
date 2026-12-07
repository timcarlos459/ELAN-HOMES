import { useEffect, useMemo, useState } from "react";
import "./TrainingDevelopment.css";

const STORAGE_KEY = "elanHRTraining";
const UPDATE_EVENT = "elanHRTrainingUpdated";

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

const categories = [
  "Professional Development",
  "Technical Skills",
  "Leadership & Management",
  "Compliance & Ethics",
  "Customer Service",
  "Health & Safety",
  "Induction",
  "Other",
];

const formats = ["In Person", "Online", "Hybrid"];
const programStatuses = ["Planned", "Ongoing", "Completed", "Cancelled"];

const participantStatuses = [
  "Registered",
  "Attended",
  "Completed",
  "Did Not Attend",
];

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

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return `TRN-${globalThis.crypto.randomUUID()}`;
  }

  return `TRN-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normaliseParticipant(person, index) {
  if (!person || typeof person !== "object" || Array.isArray(person)) {
    return null;
  }

  return {
    id: String(person.id || `PARTICIPANT-${index + 1}`),
    name: String(person.name || ""),
    employeeId: String(person.employeeId || ""),
    department: departments.includes(person.department)
      ? person.department
      : "",
    status: participantStatuses.includes(person.status)
      ? person.status
      : "Registered",
    registeredAt: person.registeredAt || null,
  };
}

function normaliseProgram(program, index) {
  const participants = Array.isArray(program.participants)
    ? program.participants.map(normaliseParticipant).filter(Boolean)
    : [];

  return {
    id: String(program.id || `TRN-LEGACY-${index + 1}`),
    reference: String(program.reference || `TRN-LEGACY-${index + 1}`),
    title: String(program.title || ""),
    category: categories.includes(program.category)
      ? program.category
      : "Other",
    provider: String(program.provider || ""),
    department:
      program.department === "All Departments" ||
      departments.includes(program.department)
        ? program.department
        : "All Departments",
    trainer: String(program.trainer || ""),
    startDate: String(program.startDate || ""),
    endDate: String(program.endDate || ""),
    format: formats.includes(program.format) ? program.format : "In Person",
    capacity:
      Number.isFinite(Number(program.capacity)) && Number(program.capacity) >= 0
        ? Math.floor(Number(program.capacity))
        : 0,
    status: programStatuses.includes(program.status)
      ? program.status
      : "Planned",
    participants,
    description: String(program.description || ""),
    createdAt: program.createdAt || null,
    updatedAt: program.updatedAt || null,
  };
}

function isOldDemoProgram(program) {
  return (
    program.reference === "TRN-001" &&
    program.title === "Professional Workplace Communication" &&
    program.description ===
      "Sample employee professional development programme."
  );
}

function readPrograms() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return { programs: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { programs: [], error: true };
    }

    return {
      programs: parsed
        .filter(
          (program) =>
            program && typeof program === "object" && !Array.isArray(program),
        )
        .map(normaliseProgram)
        .filter((program) => !isOldDemoProgram(program)),
      error: false,
    };
  } catch {
    return { programs: [], error: true };
  }
}

function TrainingDevelopment() {
  const [initialData] = useState(() => readPrograms());

  const [programs, setPrograms] = useState(initialData.programs);
  const [storageError, setStorageError] = useState(initialData.error);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Synchronise training programmes across browser tabs.
  useEffect(() => {
    const refreshPrograms = () => {
      const latest = readPrograms();

      if (latest.error) {
        setStorageError(true);
        return;
      }

      setPrograms(latest.programs);
      setStorageError(false);
    };

    const handleStorage = (event) => {
      if (event.key === null || event.key === STORAGE_KEY) {
        refreshPrograms();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(UPDATE_EVENT, refreshPrograms);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(UPDATE_EVENT, refreshPrograms);
    };
  }, []);

  // Close open dialogs with Escape.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setSelectedProgram(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const savePrograms = (nextPrograms) => {
    if (storageError) {
      setMessageType("error");
      setMessage(
        "Training storage needs attention before programmes can be changed.",
      );
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPrograms));

      setPrograms(nextPrograms);
      setStorageError(false);
      window.dispatchEvent(new Event(UPDATE_EVENT));

      return true;
    } catch {
      setMessageType("error");
      setMessage(
        "Unable to save training records. Check browser storage and try again.",
      );
      return false;
    }
  };

  const totalParticipants = programs.reduce(
    (total, program) => total + program.participants.length,
    0,
  );

  const activePrograms = programs.filter((program) =>
    ["Planned", "Ongoing"].includes(program.status),
  ).length;

  const completedPrograms = programs.filter(
    (program) => program.status === "Completed",
  ).length;

  const filteredPrograms = useMemo(() => {
    const term = search.trim().toLowerCase();

    return programs.filter((program) => {
      const matchesSearch = [
        program.title,
        program.reference,
        program.provider,
        program.trainer,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);

      const matchesStatus =
        statusFilter === "All" || program.status === statusFilter;

      const matchesDepartment =
        departmentFilter === "All" ||
        program.department === departmentFilter ||
        program.department === "All Departments";

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [programs, search, statusFilter, departmentFilter]);

  function showFeedback(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openCreateForm() {
    setMessage("");
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function closeCreateForm() {
    setShowForm(false);
    setForm({ ...emptyForm });
  }

  function openProgram(program) {
    setMessage("");

    setSelectedProgram({
      ...program,
      participants: program.participants.map((person) => ({ ...person })),
      newParticipantName: "",
      newParticipantId: "",
      newParticipantDepartment: "",
    });
  }

  function submitProgram(event) {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      showFeedback(
        "Resolve the storage issue before creating a programme.",
        "error",
      );
      return;
    }

    const title = form.title.trim();
    const provider = form.provider.trim();
    const trainer = form.trainer.trim();
    const capacity = Number(form.capacity);

    if (!title || !provider || !trainer || !form.startDate || !form.endDate) {
      showFeedback(
        "Complete all required training programme details.",
        "error",
      );
      return;
    }

    if (
      !categories.includes(form.category) ||
      !formats.includes(form.format) ||
      !programStatuses.includes(form.status)
    ) {
      showFeedback("Select valid programme options.", "error");
      return;
    }

    if (
      form.department !== "All Departments" &&
      !departments.includes(form.department)
    ) {
      showFeedback("Select a valid department.", "error");
      return;
    }

    if (form.endDate < form.startDate) {
      showFeedback(
        "The end date cannot be earlier than the start date.",
        "error",
      );
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 0) {
      showFeedback(
        "Participant capacity must be a whole number of zero or more.",
        "error",
      );
      return;
    }

    const now = new Date().toISOString();

    const newProgram = {
      ...form,
      id: createId(),
      reference: `TRN-${
        globalThis.crypto?.randomUUID
          ? globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()
          : `${Date.now().toString(36).toUpperCase()}-${Math.random()
              .toString(36)
              .slice(2, 6)
              .toUpperCase()}`
      }`,
      title,
      provider,
      trainer,
      capacity,
      participants: [],
      createdAt: now,
      updatedAt: null,
    };

    if (savePrograms([newProgram, ...programs])) {
      closeCreateForm();
      showFeedback("Training programme created successfully.");
    }
  }

  function updateSelectedProgram(field, value) {
    setSelectedProgram((previous) =>
      previous
        ? {
            ...previous,
            [field]: value,
          }
        : previous,
    );
  }

  function addParticipant(event) {
    event.preventDefault();

    if (!selectedProgram) return;

    if (storageError) {
      showFeedback(
        "Resolve the storage issue before registering participants.",
        "error",
      );
      return;
    }

    const name = String(selectedProgram.newParticipantName || "").trim();
    const employeeId = String(selectedProgram.newParticipantId || "").trim();
    const department = selectedProgram.newParticipantDepartment || "";

    if (!name || !employeeId) {
      showFeedback("Enter the participant's name and employee ID.", "error");
      return;
    }

    if (department && !departments.includes(department)) {
      showFeedback("Select a valid employee department.", "error");
      return;
    }

    const existingParticipants = Array.isArray(selectedProgram.participants)
      ? selectedProgram.participants
      : [];

    const existing = existingParticipants.some(
      (person) => person.employeeId.toLowerCase() === employeeId.toLowerCase(),
    );

    if (existing) {
      showFeedback(
        "This employee is already registered for the programme.",
        "error",
      );
      return;
    }

    if (
      selectedProgram.capacity > 0 &&
      existingParticipants.length >= selectedProgram.capacity
    ) {
      showFeedback(
        "The programme has reached its participant capacity.",
        "error",
      );
      return;
    }

    const updatedProgram = {
      ...selectedProgram,
      newParticipantName: "",
      newParticipantId: "",
      newParticipantDepartment: "",
      participants: [
        ...existingParticipants,
        {
          id: createId(),
          name,
          employeeId,
          department,
          status: "Registered",
          registeredAt: new Date().toISOString(),
        },
      ],
      updatedAt: new Date().toISOString(),
    };

    const updatedPrograms = programs.map((program) =>
      program.id === updatedProgram.id ? updatedProgram : program,
    );

    if (!updatedPrograms.some((program) => program.id === updatedProgram.id)) {
      showFeedback("This training programme could not be found.", "error");
      return;
    }

    if (savePrograms(updatedPrograms)) {
      setSelectedProgram(updatedProgram);
      showFeedback("Employee registered for training.");
    }
  }

  function updateParticipantStatus(participantId, status) {
    if (!selectedProgram) return;

    if (storageError) {
      showFeedback(
        "Resolve the storage issue before updating participants.",
        "error",
      );
      return;
    }

    if (!participantStatuses.includes(status)) {
      showFeedback("Select a valid participant status.", "error");
      return;
    }

    const updatedProgram = {
      ...selectedProgram,
      participants: selectedProgram.participants.map((person) =>
        person.id === participantId ? { ...person, status } : person,
      ),
      updatedAt: new Date().toISOString(),
    };

    const updatedPrograms = programs.map((program) =>
      program.id === updatedProgram.id ? updatedProgram : program,
    );

    if (!updatedPrograms.some((program) => program.id === updatedProgram.id)) {
      showFeedback("This training programme could not be found.", "error");
      return;
    }

    if (savePrograms(updatedPrograms)) {
      setSelectedProgram(updatedProgram);
      showFeedback("Participant training status updated.");
    }
  }

  function saveProgramChanges() {
    if (!selectedProgram) return;

    if (storageError) {
      showFeedback(
        "Resolve the storage issue before saving programme changes.",
        "error",
      );
      return;
    }

    const title = selectedProgram.title.trim();
    const provider = selectedProgram.provider.trim();
    const trainer = selectedProgram.trainer.trim();
    const capacity = Number(selectedProgram.capacity);

    if (!title || !provider || !trainer) {
      showFeedback(
        "Programme title, provider and trainer are required.",
        "error",
      );
      return;
    }

    if (
      !categories.includes(selectedProgram.category) ||
      !formats.includes(selectedProgram.format) ||
      !programStatuses.includes(selectedProgram.status)
    ) {
      showFeedback("Select valid programme options.", "error");
      return;
    }

    if (
      selectedProgram.department !== "All Departments" &&
      !departments.includes(selectedProgram.department)
    ) {
      showFeedback("Select a valid department.", "error");
      return;
    }

    if (
      !selectedProgram.startDate ||
      !selectedProgram.endDate ||
      selectedProgram.endDate < selectedProgram.startDate
    ) {
      showFeedback(
        "Enter valid training dates. The end date cannot be earlier than the start date.",
        "error",
      );
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 0) {
      showFeedback(
        "Participant capacity must be a whole number of zero or more.",
        "error",
      );
      return;
    }

    if (capacity > 0 && selectedProgram.participants.length > capacity) {
      showFeedback(
        "Capacity cannot be lower than the number of registered participants.",
        "error",
      );
      return;
    }

    const existingProgram = programs.find(
      (program) => program.id === selectedProgram.id,
    );

    if (!existingProgram) {
      showFeedback(
        "This programme could not be found. Refresh and try again.",
        "error",
      );
      return;
    }

    const updatedProgram = {
      ...existingProgram,
      ...selectedProgram,
      title,
      provider,
      trainer,
      capacity,
      participants: existingProgram.participants,
      updatedAt: new Date().toISOString(),
    };

    delete updatedProgram.newParticipantName;
    delete updatedProgram.newParticipantId;
    delete updatedProgram.newParticipantDepartment;

    const updatedPrograms = programs.map((program) =>
      program.id === updatedProgram.id ? updatedProgram : program,
    );

    if (savePrograms(updatedPrograms)) {
      setSelectedProgram({
        ...updatedProgram,
        participants: updatedProgram.participants.map((person) => ({
          ...person,
        })),
        newParticipantName: "",
        newParticipantId: "",
        newParticipantDepartment: "",
      });

      showFeedback("Training programme updated.");
    }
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
          type="button"
          className="hrt-primary"
          onClick={openCreateForm}
          disabled={storageError}
        >
          + Create Training Programme
        </button>
      </div>

      {storageError && (
        <div className="hrt-message error" role="alert">
          Training programme storage could not be read. Existing data has been
          protected from being overwritten. Resolve the browser storage issue
          before making changes.
        </div>
      )}

      {message && (
        <div
          className={`hrt-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          <span>{message}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            ×
          </button>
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
            aria-label="Search training programmes"
            placeholder="Search programme, reference or provider..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter training by department"
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="All">All departments</option>
            <option value="All Departments">Company-wide</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter training by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            {programStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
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
              {filteredPrograms.length > 0 ? (
                filteredPrograms.map((program) => (
                  <tr key={program.id}>
                    <td>
                      <strong>{program.title || "Untitled programme"}</strong>
                      <small>{program.reference}</small>
                    </td>

                    <td>{program.department}</td>

                    <td>
                      <strong>{program.provider || "Not recorded"}</strong>
                      <small>{program.trainer || "No trainer recorded"}</small>
                    </td>

                    <td>
                      {program.startDate || "Not set"}
                      <small>to {program.endDate || "Not set"}</small>
                    </td>

                    <td>
                      {program.participants.length}
                      {program.capacity > 0 ? ` / ${program.capacity}` : ""}
                    </td>

                    <td>
                      <span
                        className={`hrt-status ${program.status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {program.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="hrt-view"
                        onClick={() => openProgram(program)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="hrt-empty">
                    {programs.length === 0
                      ? "No training programmes have been created yet."
                      : "No training programmes match your filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="hrt-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeCreateForm();
            }
          }}
        >
          <div
            className="hrt-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrt-create-title"
          >
            <div className="hrt-modal-heading">
              <div>
                <span className="hrt-eyebrow">NEW PROGRAMME</span>
                <h3 id="hrt-create-title">Create Training Programme</h3>
              </div>

              <button
                type="button"
                className="hrt-close"
                aria-label="Close programme form"
                onClick={closeCreateForm}
              >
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
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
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
                    <option value="All Departments">All Departments</option>
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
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
                    min={form.startDate || undefined}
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
                    {formats.map((format) => (
                      <option key={format} value={format}>
                        {format}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Participant Capacity
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.capacity}
                    onChange={(event) =>
                      updateForm("capacity", event.target.value)
                    }
                  />
                  <small>Use 0 for unlimited capacity.</small>
                </label>

                <label>
                  Programme Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateForm("status", event.target.value)
                    }
                  >
                    {programStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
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
                  onClick={closeCreateForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hrt-primary"
                  disabled={storageError}
                >
                  Save Programme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedProgram && (
        <div
          className="hrt-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProgram(null);
            }
          }}
        >
          <div
            className="hrt-modal hrt-manage-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrt-manage-title"
          >
            <div className="hrt-modal-heading">
              <div>
                <span className="hrt-eyebrow">PROGRAMME MANAGEMENT</span>
                <h3 id="hrt-manage-title">{selectedProgram.title}</h3>
                <p>{selectedProgram.reference}</p>
              </div>

              <button
                type="button"
                className="hrt-close"
                aria-label="Close programme management"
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
                Training Category
                <select
                  value={selectedProgram.category}
                  onChange={(event) =>
                    updateSelectedProgram("category", event.target.value)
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
                  <option value="All Departments">All Departments</option>
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Training Format
                <select
                  value={selectedProgram.format}
                  onChange={(event) =>
                    updateSelectedProgram("format", event.target.value)
                  }
                >
                  {formats.map((format) => (
                    <option key={format} value={format}>
                      {format}
                    </option>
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
                  min={selectedProgram.startDate || undefined}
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
                  {programStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Participant Capacity
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={selectedProgram.capacity}
                  onChange={(event) =>
                    updateSelectedProgram("capacity", event.target.value)
                  }
                />
                <small>Use 0 for unlimited capacity.</small>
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
                      : " · Unlimited capacity"}
                  </p>
                </div>
              </div>

              <form className="hrt-participant-form" onSubmit={addParticipant}>
                <input
                  aria-label="Employee name"
                  placeholder="Employee name"
                  value={selectedProgram.newParticipantName || ""}
                  onChange={(event) =>
                    updateSelectedProgram(
                      "newParticipantName",
                      event.target.value,
                    )
                  }
                  required
                />

                <input
                  aria-label="Employee ID"
                  placeholder="Employee ID"
                  value={selectedProgram.newParticipantId || ""}
                  onChange={(event) =>
                    updateSelectedProgram(
                      "newParticipantId",
                      event.target.value,
                    )
                  }
                  required
                />

                <select
                  aria-label="Participant department"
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
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="hrt-primary"
                  disabled={storageError}
                >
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
                        aria-label={`Training status for ${person.name}`}
                        value={person.status}
                        onChange={(event) =>
                          updateParticipantStatus(person.id, event.target.value)
                        }
                        disabled={storageError}
                      >
                        {participantStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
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
                type="button"
                className="hrt-secondary"
                onClick={() => setSelectedProgram(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="hrt-primary"
                onClick={saveProgramChanges}
                disabled={storageError}
              >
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
