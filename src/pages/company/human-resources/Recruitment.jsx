import { useEffect, useMemo, useState } from "react";
import "./Recruitment.css";

const VACANCY_KEY = "elanHRVacancies";
const APPLICATION_KEY = "elanHRApplications";
const UPDATE_EVENT = "elanHRRecruitmentUpdated";

const DEMO_VACANCY_IDS = ["VAC-001", "VAC-002"];
const DEMO_APPLICATION_IDS = ["APP-001", "APP-002"];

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

const stages = [
  "Received",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected",
];

const employmentTypes = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
  "Temporary",
];

const emptyVacancy = {
  title: "",
  department: "",
  type: "Full-time",
  location: "",
  deadline: "",
  status: "Open",
};

const emptyApplication = {
  candidate: "",
  email: "",
  phone: "",
  vacancyId: "",
  stage: "Received",
  appliedAt: "",
  notes: "",
};

function createId(prefix) {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normaliseVacancy(vacancy, index) {
  return {
    id: String(vacancy.id || `VAC-LEGACY-${index + 1}`),
    title: String(vacancy.title || ""),
    department: String(vacancy.department || ""),
    type: employmentTypes.includes(vacancy.type) ? vacancy.type : "Full-time",
    location: String(vacancy.location || ""),
    deadline: String(vacancy.deadline || ""),
    status: vacancy.status === "Closed" ? "Closed" : "Open",
    createdAt: vacancy.createdAt || null,
  };
}

function normaliseApplication(application, index) {
  return {
    id: String(application.id || `APP-LEGACY-${index + 1}`),
    candidate: String(application.candidate || ""),
    email: String(application.email || ""),
    phone: String(application.phone || ""),
    vacancyId: String(application.vacancyId || ""),
    stage: stages.includes(application.stage) ? application.stage : "Received",
    appliedAt: String(application.appliedAt || ""),
    notes: String(application.notes || ""),
    createdAt: application.createdAt || null,
    updatedAt: application.updatedAt || null,
  };
}

// Reads records, removes only the known demo IDs and preserves genuine data.
function readRecords(key, normalise, demoIds = []) {
  try {
    const saved = localStorage.getItem(key);

    if (saved === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    const normalisedRecords = parsed
      .filter(
        (record) =>
          record && typeof record === "object" && !Array.isArray(record),
      )
      .map(normalise);

    const cleanedRecords = normalisedRecords.filter(
      (record) => !demoIds.includes(record.id),
    );

    let cleanupError = false;

    if (cleanedRecords.length !== normalisedRecords.length) {
      try {
        localStorage.setItem(key, JSON.stringify(cleanedRecords));
      } catch {
        cleanupError = true;
      }
    }

    return {
      records: cleanedRecords,
      error: cleanupError,
    };
  } catch {
    return { records: [], error: true };
  }
}

function Recruitment() {
  const [initialData] = useState(() => ({
    vacancies: readRecords(VACANCY_KEY, normaliseVacancy, DEMO_VACANCY_IDS),
    applications: readRecords(
      APPLICATION_KEY,
      normaliseApplication,
      DEMO_APPLICATION_IDS,
    ),
  }));

  const [vacancies, setVacancies] = useState(initialData.vacancies.records);

  const [applications, setApplications] = useState(
    initialData.applications.records,
  );

  const [storageError, setStorageError] = useState(
    initialData.vacancies.error || initialData.applications.error,
  );

  const [activeTab, setActiveTab] = useState("applications");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("All Stages");

  const [showVacancyForm, setShowVacancyForm] = useState(false);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);

  const [vacancyForm, setVacancyForm] = useState(emptyVacancy);

  const [applicationForm, setApplicationForm] = useState({
    ...emptyApplication,
    appliedAt: getToday(),
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Synchronise recruitment records and remove known demo IDs on refresh.
  useEffect(() => {
    const refreshRecords = () => {
      const latestVacancies = readRecords(
        VACANCY_KEY,
        normaliseVacancy,
        DEMO_VACANCY_IDS,
      );

      const latestApplications = readRecords(
        APPLICATION_KEY,
        normaliseApplication,
        DEMO_APPLICATION_IDS,
      );

      if (latestVacancies.error || latestApplications.error) {
        setStorageError(true);

        setVacancies(latestVacancies.records);
        setApplications(latestApplications.records);
        return;
      }

      setVacancies(latestVacancies.records);
      setApplications(latestApplications.records);
      setStorageError(false);
    };

    const handleStorage = (event) => {
      if (
        event.key === null ||
        event.key === VACANCY_KEY ||
        event.key === APPLICATION_KEY
      ) {
        refreshRecords();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(UPDATE_EVENT, refreshRecords);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
    };
  }, []);

  // Close open recruitment dialogs with Escape.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowVacancyForm(false);
        setShowApplicationForm(false);
        setSelectedApplication(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const saveVacancies = (records) => {
    if (storageError) {
      setMessageType("error");
      setMessage(
        "Storage needs attention before recruitment records can be changed.",
      );
      return false;
    }

    try {
      localStorage.setItem(VACANCY_KEY, JSON.stringify(records));
      setVacancies(records);
      window.dispatchEvent(new Event(UPDATE_EVENT));
      return true;
    } catch {
      setMessageType("error");
      setMessage(
        "Unable to save vacancies. Check browser storage and try again.",
      );
      return false;
    }
  };

  const saveApplications = (records) => {
    if (storageError) {
      setMessageType("error");
      setMessage(
        "Storage needs attention before recruitment records can be changed.",
      );
      return false;
    }

    try {
      localStorage.setItem(APPLICATION_KEY, JSON.stringify(records));
      setApplications(records);
      window.dispatchEvent(new Event(UPDATE_EVENT));
      return true;
    } catch {
      setMessageType("error");
      setMessage(
        "Unable to save applications. Check browser storage and try again.",
      );
      return false;
    }
  };

  const openVacancies = vacancies.filter(
    (vacancy) => vacancy.status === "Open",
  ).length;

  const shortlisted = applications.filter(
    (application) =>
      application.stage === "Shortlisted" ||
      application.stage === "Interview Scheduled",
  ).length;

  const selected = applications.filter(
    (application) => application.stage === "Selected",
  ).length;

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase();

    return applications.filter((application) => {
      const vacancy = vacancies.find(
        (item) => item.id === application.vacancyId,
      );

      const matchesSearch = [
        application.candidate,
        application.email,
        application.id,
        vacancy?.title || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);

      const matchesStage =
        stageFilter === "All Stages" || application.stage === stageFilter;

      return matchesSearch && matchesStage;
    });
  }, [applications, vacancies, search, stageFilter]);

  const getVacancyTitle = (vacancyId) =>
    vacancies.find((vacancy) => vacancy.id === vacancyId)?.title ||
    "Vacancy unavailable";

  const handleVacancySubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      setMessageType("error");
      setMessage("Resolve the storage issue before creating a vacancy.");
      return;
    }

    const title = vacancyForm.title.trim();
    const location = vacancyForm.location.trim();

    if (!title || !vacancyForm.department || !location) {
      setMessageType("error");
      setMessage("Complete all required vacancy details.");
      return;
    }

    if (!departments.includes(vacancyForm.department)) {
      setMessageType("error");
      setMessage("Select a valid company department.");
      return;
    }

    if (!employmentTypes.includes(vacancyForm.type)) {
      setMessageType("error");
      setMessage("Select a valid employment type.");
      return;
    }

    if (vacancyForm.deadline && vacancyForm.deadline < getToday()) {
      setMessageType("error");
      setMessage("The application deadline cannot be in the past.");
      return;
    }

    const vacancy = {
      ...vacancyForm,
      id: createId("VAC"),
      title,
      location,
      status: "Open",
      createdAt: new Date().toISOString(),
    };

    if (saveVacancies([vacancy, ...vacancies])) {
      setVacancyForm(emptyVacancy);
      setShowVacancyForm(false);
      setMessageType("success");
      setMessage("Vacancy created successfully.");
    }
  };

  const handleApplicationSubmit = (event) => {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      setMessageType("error");
      setMessage("Resolve the storage issue before adding applications.");
      return;
    }

    const candidate = applicationForm.candidate.trim();
    const email = applicationForm.email.trim().toLowerCase();
    const phone = applicationForm.phone.trim();
    const notes = applicationForm.notes.trim();

    if (!candidate || !email || !applicationForm.vacancyId) {
      setMessageType("error");
      setMessage("Complete all required candidate details.");
      return;
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!validEmail) {
      setMessageType("error");
      setMessage("Enter a valid candidate email address.");
      return;
    }

    if (!stages.includes(applicationForm.stage)) {
      setMessageType("error");
      setMessage("Select a valid recruitment stage.");
      return;
    }

    const vacancy = vacancies.find(
      (item) => item.id === applicationForm.vacancyId && item.status === "Open",
    );

    if (!vacancy) {
      setMessageType("error");
      setMessage("Select an available open vacancy.");
      return;
    }

    const duplicate = applications.some(
      (application) =>
        application.vacancyId === vacancy.id &&
        application.email.toLowerCase() === email,
    );

    if (duplicate) {
      setMessageType("error");
      setMessage(
        "An application from this email already exists for this vacancy.",
      );
      return;
    }

    const application = {
      ...applicationForm,
      id: createId("APP"),
      candidate,
      email,
      phone,
      notes,
      createdAt: new Date().toISOString(),
    };

    if (saveApplications([application, ...applications])) {
      setApplicationForm({
        ...emptyApplication,
        appliedAt: getToday(),
      });

      setShowApplicationForm(false);
      setMessageType("success");
      setMessage("Candidate application added successfully.");
    }
  };

  const updateApplicationStage = (applicationId, stage) => {
    if (!stages.includes(stage) || storageError) return;

    const now = new Date().toISOString();

    const updated = applications.map((application) =>
      application.id === applicationId
        ? {
            ...application,
            stage,
            updatedAt: now,
          }
        : application,
    );

    if (saveApplications(updated)) {
      setSelectedApplication((current) =>
        current?.id === applicationId
          ? { ...current, stage, updatedAt: now }
          : current,
      );

      setMessageType("success");
      setMessage("Application stage updated.");
    }
  };

  const closeAllDialogs = () => {
    setShowVacancyForm(false);
    setShowApplicationForm(false);
    setSelectedApplication(null);
  };

  return (
    <div className="hrr-workspace">
      <div className="hrr-header">
        <div>
          <p className="hrr-eyebrow">HUMAN RESOURCES</p>
          <h2>Recruitment & Applications</h2>
          <p>
            Manage company vacancies, candidate applications and recruitment
            decisions.
          </p>
        </div>

        <button
          type="button"
          className="hrr-primary-btn"
          onClick={() => {
            setMessage("");
            setVacancyForm(emptyVacancy);
            setShowVacancyForm(true);
          }}
          disabled={storageError}
        >
          + Create Vacancy
        </button>
      </div>

      {storageError && (
        <div className="hrr-message hrr-error" role="alert">
          Recruitment storage could not be read or cleaned. Existing genuine
          records have been protected from being overwritten. Resolve the
          browser storage issue before making changes.
        </div>
      )}

      {message && (
        <div
          className={`hrr-message ${
            messageType === "error" ? "hrr-error" : "hrr-success"
          }`}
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

      <div className="hrr-stats">
        <div className="hrr-stat-card">
          <span>Total Vacancies</span>
          <strong>{vacancies.length}</strong>
        </div>

        <div className="hrr-stat-card">
          <span>Open Vacancies</span>
          <strong>{openVacancies}</strong>
        </div>

        <div className="hrr-stat-card">
          <span>Applications</span>
          <strong>{applications.length}</strong>
        </div>

        <div className="hrr-stat-card">
          <span>Shortlisted / Interviews</span>
          <strong>{shortlisted}</strong>
        </div>

        <div className="hrr-stat-card">
          <span>Selected Candidates</span>
          <strong>{selected}</strong>
        </div>
      </div>

      <div className="hrr-panel">
        <div
          className="hrr-tabs"
          role="tablist"
          aria-label="Recruitment workspaces"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "applications"}
            className={activeTab === "applications" ? "active" : ""}
            onClick={() => setActiveTab("applications")}
          >
            Applications
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "vacancies"}
            className={activeTab === "vacancies" ? "active" : ""}
            onClick={() => setActiveTab("vacancies")}
          >
            Job Vacancies
          </button>
        </div>

        {activeTab === "applications" && (
          <>
            <div className="hrr-panel-heading">
              <div>
                <h3>Candidate Applications</h3>
                <p>Review candidates and manage their recruitment stages.</p>
              </div>

              <button
                type="button"
                className="hrr-primary-btn"
                onClick={() => {
                  setMessage("");
                  setApplicationForm({
                    ...emptyApplication,
                    appliedAt: getToday(),
                  });
                  setShowApplicationForm(true);
                }}
                disabled={storageError || openVacancies === 0}
              >
                + Add Application
              </button>
            </div>

            <div className="hrr-filters">
              <input
                type="search"
                aria-label="Search applications"
                placeholder="Search candidate, email or vacancy..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
                aria-label="Filter applications by stage"
                value={stageFilter}
                onChange={(event) => setStageFilter(event.target.value)}
              >
                <option>All Stages</option>
                {stages.map((stage) => (
                  <option key={stage}>{stage}</option>
                ))}
              </select>
            </div>

            <div className="hrr-table-wrap">
              <table className="hrr-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Application ID</th>
                    <th>Vacancy</th>
                    <th>Date Applied</th>
                    <th>Stage</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredApplications.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <strong>
                          {application.candidate || "Unnamed candidate"}
                        </strong>
                        <small>
                          {application.email || "No email recorded"}
                        </small>
                      </td>

                      <td>{application.id}</td>

                      <td>{getVacancyTitle(application.vacancyId)}</td>

                      <td>{application.appliedAt || "Not recorded"}</td>

                      <td>
                        <span
                          className={`hrr-stage hrr-stage-${application.stage
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {application.stage}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="hrr-view-btn"
                          onClick={() =>
                            setSelectedApplication({ ...application })
                          }
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredApplications.length === 0 && (
                    <tr>
                      <td colSpan="6" className="hrr-empty">
                        {applications.length === 0
                          ? "No candidate applications have been added yet."
                          : "No applications match your search."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === "vacancies" && (
          <>
            <div className="hrr-panel-heading">
              <div>
                <h3>Company Vacancies</h3>
                <p>Manage open and closed positions.</p>
              </div>
            </div>

            <div className="hrr-table-wrap">
              <table className="hrr-table">
                <thead>
                  <tr>
                    <th>Position</th>
                    <th>Vacancy ID</th>
                    <th>Department</th>
                    <th>Employment Type</th>
                    <th>Location</th>
                    <th>Deadline</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {vacancies.map((vacancy) => (
                    <tr key={vacancy.id}>
                      <td>
                        <strong>{vacancy.title || "Untitled vacancy"}</strong>
                      </td>

                      <td>{vacancy.id}</td>
                      <td>{vacancy.department || "Not recorded"}</td>
                      <td>{vacancy.type}</td>
                      <td>{vacancy.location || "Not recorded"}</td>
                      <td>{vacancy.deadline || "Not set"}</td>

                      <td>
                        <span className="hrr-stage">{vacancy.status}</span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="hrr-view-btn"
                          disabled={storageError}
                          onClick={() => {
                            const nextStatus =
                              vacancy.status === "Open" ? "Closed" : "Open";

                            const updated = vacancies.map((item) =>
                              item.id === vacancy.id
                                ? { ...item, status: nextStatus }
                                : item,
                            );

                            if (saveVacancies(updated)) {
                              setMessageType("success");
                              setMessage(
                                `Vacancy ${nextStatus.toLowerCase()} successfully.`,
                              );
                            }
                          }}
                        >
                          {vacancy.status === "Open" ? "Close" : "Reopen"}
                        </button>
                      </td>
                    </tr>
                  ))}

                  {vacancies.length === 0 && (
                    <tr>
                      <td colSpan="8" className="hrr-empty">
                        No vacancies have been created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {showVacancyForm && (
        <div
          className="hrr-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowVacancyForm(false);
            }
          }}
        >
          <form
            className="hrr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrr-vacancy-title"
            onSubmit={handleVacancySubmit}
          >
            <div className="hrr-modal-heading">
              <h3 id="hrr-vacancy-title">Create Job Vacancy</h3>

              <button
                type="button"
                className="hrr-close-btn"
                aria-label="Close vacancy form"
                onClick={() => setShowVacancyForm(false)}
              >
                ×
              </button>
            </div>

            <div className="hrr-form-grid">
              <label>
                Job Title *
                <input
                  value={vacancyForm.title}
                  onChange={(event) =>
                    setVacancyForm({
                      ...vacancyForm,
                      title: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Department *
                <select
                  value={vacancyForm.department}
                  onChange={(event) =>
                    setVacancyForm({
                      ...vacancyForm,
                      department: event.target.value,
                    })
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
                Employment Type
                <select
                  value={vacancyForm.type}
                  onChange={(event) =>
                    setVacancyForm({
                      ...vacancyForm,
                      type: event.target.value,
                    })
                  }
                >
                  {employmentTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Location *
                <input
                  value={vacancyForm.location}
                  onChange={(event) =>
                    setVacancyForm({
                      ...vacancyForm,
                      location: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Application Deadline
                <input
                  type="date"
                  min={getToday()}
                  value={vacancyForm.deadline}
                  onChange={(event) =>
                    setVacancyForm({
                      ...vacancyForm,
                      deadline: event.target.value,
                    })
                  }
                />
              </label>
            </div>

            <div className="hrr-modal-actions">
              <button
                type="button"
                className="hrr-secondary-btn"
                onClick={() => setShowVacancyForm(false)}
              >
                Cancel
              </button>

              <button
                className="hrr-primary-btn"
                type="submit"
                disabled={storageError}
              >
                Save Vacancy
              </button>
            </div>
          </form>
        </div>
      )}

      {showApplicationForm && (
        <div
          className="hrr-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowApplicationForm(false);
            }
          }}
        >
          <form
            className="hrr-modal"
            onSubmit={handleApplicationSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrr-application-title"
          >
            <div className="hrr-modal-heading">
              <h3 id="hrr-application-title">Add Candidate Application</h3>

              <button
                type="button"
                className="hrr-close-btn"
                aria-label="Close application form"
                onClick={() => setShowApplicationForm(false)}
              >
                ×
              </button>
            </div>

            <div className="hrr-form-grid">
              <label>
                Candidate Name *
                <input
                  value={applicationForm.candidate}
                  onChange={(event) =>
                    setApplicationForm({
                      ...applicationForm,
                      candidate: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Email Address *
                <input
                  type="email"
                  value={applicationForm.email}
                  onChange={(event) =>
                    setApplicationForm({
                      ...applicationForm,
                      email: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Phone Number
                <input
                  type="tel"
                  value={applicationForm.phone}
                  onChange={(event) =>
                    setApplicationForm({
                      ...applicationForm,
                      phone: event.target.value,
                    })
                  }
                />
              </label>

              <label>
                Vacancy *
                <select
                  value={applicationForm.vacancyId}
                  onChange={(event) =>
                    setApplicationForm({
                      ...applicationForm,
                      vacancyId: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select vacancy</option>

                  {vacancies
                    .filter((vacancy) => vacancy.status === "Open")
                    .map((vacancy) => (
                      <option key={vacancy.id} value={vacancy.id}>
                        {vacancy.title}
                      </option>
                    ))}
                </select>
              </label>

              <label>
                Date Applied
                <input
                  type="date"
                  value={applicationForm.appliedAt}
                  onChange={(event) =>
                    setApplicationForm({
                      ...applicationForm,
                      appliedAt: event.target.value,
                    })
                  }
                />
              </label>

              <label>
                Recruitment Stage
                <select
                  value={applicationForm.stage}
                  onChange={(event) =>
                    setApplicationForm({
                      ...applicationForm,
                      stage: event.target.value,
                    })
                  }
                >
                  {stages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </label>

              <label className="hrr-full-width">
                Recruitment Notes
                <textarea
                  rows="3"
                  value={applicationForm.notes}
                  onChange={(event) =>
                    setApplicationForm({
                      ...applicationForm,
                      notes: event.target.value,
                    })
                  }
                />
              </label>
            </div>

            <div className="hrr-modal-actions">
              <button
                type="button"
                className="hrr-secondary-btn"
                onClick={() => setShowApplicationForm(false)}
              >
                Cancel
              </button>

              <button
                className="hrr-primary-btn"
                type="submit"
                disabled={storageError}
              >
                Save Application
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedApplication && (
        <div
          className="hrr-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedApplication(null);
            }
          }}
        >
          <div
            className="hrr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hrr-candidate-review-title"
          >
            <div className="hrr-modal-heading">
              <h3 id="hrr-candidate-review-title">Candidate Review</h3>

              <button
                type="button"
                className="hrr-close-btn"
                aria-label="Close candidate review"
                onClick={() => setSelectedApplication(null)}
              >
                ×
              </button>
            </div>

            <div className="hrr-candidate-details">
              <p>
                <strong>Name:</strong> {selectedApplication.candidate}
              </p>

              <p>
                <strong>Application ID:</strong> {selectedApplication.id}
              </p>

              <p>
                <strong>Email:</strong> {selectedApplication.email}
              </p>

              <p>
                <strong>Phone:</strong>{" "}
                {selectedApplication.phone || "Not recorded"}
              </p>

              <p>
                <strong>Vacancy:</strong>{" "}
                {getVacancyTitle(selectedApplication.vacancyId)}
              </p>

              <p>
                <strong>Date Applied:</strong>{" "}
                {selectedApplication.appliedAt || "Not recorded"}
              </p>

              {selectedApplication.notes && (
                <p>
                  <strong>Recruitment Notes:</strong>{" "}
                  {selectedApplication.notes}
                </p>
              )}
            </div>

            <label className="hrr-stage-control">
              Recruitment Stage
              <select
                value={selectedApplication.stage}
                disabled={storageError}
                onChange={(event) =>
                  updateApplicationStage(
                    selectedApplication.id,
                    event.target.value,
                  )
                }
              >
                {stages.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </label>

            <p className="hrr-security-note">
              Candidate records should only be accessible to authorised
              recruitment staff. Interview and selection decisions should follow
              the company's approved recruitment procedures. Selecting a
              candidate does not automatically create an employee account.
            </p>

            <div className="hrr-modal-actions">
              <button
                type="button"
                className="hrr-secondary-btn"
                onClick={closeAllDialogs}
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

export default Recruitment;
