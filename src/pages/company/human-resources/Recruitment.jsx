import { useMemo, useState } from "react";
import "./Recruitment.css";

const initialVacancies = [
  {
    id: "VAC-001",
    title: "Customer Service Officer",
    department: "Customer Service",
    type: "Full-time",
    location: "Kenya",
    deadline: "2027-01-15",
    status: "Open",
  },
  {
    id: "VAC-002",
    title: "Property Management Assistant",
    department: "Property & Accommodation",
    type: "Full-time",
    location: "Nairobi",
    deadline: "2027-01-20",
    status: "Open",
  },
];

const initialApplications = [
  {
    id: "APP-001",
    candidate: "Sample Candidate One",
    email: "candidate1@example.com",
    phone: "0700000001",
    vacancyId: "VAC-001",
    stage: "Received",
    appliedAt: "2026-11-20",
    notes: "",
  },
  {
    id: "APP-002",
    candidate: "Sample Candidate Two",
    email: "candidate2@example.com",
    phone: "0700000002",
    vacancyId: "VAC-002",
    stage: "Shortlisted",
    appliedAt: "2026-11-22",
    notes: "",
  },
];

const stages = [
  "Received",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected",
];

function Recruitment() {
  const [vacancies, setVacancies] = useState(() => {
    try {
      const saved = localStorage.getItem("elanHRVacancies");
      return saved ? JSON.parse(saved) : initialVacancies;
    } catch {
      return initialVacancies;
    }
  });

  const [applications, setApplications] = useState(() => {
    try {
      const saved = localStorage.getItem("elanHRApplications");
      return saved ? JSON.parse(saved) : initialApplications;
    } catch {
      return initialApplications;
    }
  });

  const [activeTab, setActiveTab] = useState("applications");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("All Stages");
  const [showVacancyForm, setShowVacancyForm] = useState(false);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);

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
    appliedAt: new Date().toISOString().slice(0, 10),
    notes: "",
  };

  const [vacancyForm, setVacancyForm] = useState(emptyVacancy);
  const [applicationForm, setApplicationForm] = useState(emptyApplication);
  const [message, setMessage] = useState("");

  const saveVacancies = (records) => {
    setVacancies(records);
    localStorage.setItem("elanHRVacancies", JSON.stringify(records));
  };

  const saveApplications = (records) => {
    setApplications(records);
    localStorage.setItem("elanHRApplications", JSON.stringify(records));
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
        .includes(search.toLowerCase());

      const matchesStage =
        stageFilter === "All Stages" || application.stage === stageFilter;

      return matchesSearch && matchesStage;
    });
  }, [applications, vacancies, search, stageFilter]);

  const handleVacancySubmit = (event) => {
    event.preventDefault();

    if (
      !vacancyForm.title.trim() ||
      !vacancyForm.department ||
      !vacancyForm.location.trim()
    ) {
      setMessage("Complete all required vacancy details.");
      return;
    }

    const vacancy = {
      ...vacancyForm,
      id: `VAC-${Date.now()}`,
    };

    saveVacancies([vacancy, ...vacancies]);
    setVacancyForm(emptyVacancy);
    setShowVacancyForm(false);
    setMessage("");
  };

  const handleApplicationSubmit = (event) => {
    event.preventDefault();

    if (
      !applicationForm.candidate.trim() ||
      !applicationForm.email.trim() ||
      !applicationForm.vacancyId
    ) {
      setMessage("Complete all required candidate details.");
      return;
    }

    const application = {
      ...applicationForm,
      id: `APP-${Date.now()}`,
    };

    saveApplications([application, ...applications]);
    setApplicationForm(emptyApplication);
    setShowApplicationForm(false);
    setMessage("");
  };

  const updateApplicationStage = (applicationId, stage) => {
    const updated = applications.map((application) =>
      application.id === applicationId
        ? {
            ...application,
            stage,
            updatedAt: new Date().toISOString(),
          }
        : application,
    );

    saveApplications(updated);

    setSelectedApplication((current) =>
      current?.id === applicationId ? { ...current, stage } : current,
    );
  };

  const getVacancyTitle = (vacancyId) =>
    vacancies.find((vacancy) => vacancy.id === vacancyId)?.title ||
    "Vacancy unavailable";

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
          className="hrr-primary-btn"
          onClick={() => {
            setMessage("");
            setShowVacancyForm(true);
          }}
        >
          + Create Vacancy
        </button>
      </div>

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
        <div className="hrr-tabs">
          <button
            className={activeTab === "applications" ? "active" : ""}
            onClick={() => setActiveTab("applications")}
          >
            Applications
          </button>

          <button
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
                className="hrr-primary-btn"
                onClick={() => {
                  setMessage("");
                  setShowApplicationForm(true);
                }}
                disabled={vacancies.length === 0}
              >
                + Add Application
              </button>
            </div>

            <div className="hrr-filters">
              <input
                type="search"
                placeholder="Search candidate, email or vacancy..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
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
                        <strong>{application.candidate}</strong>
                        <small>{application.email}</small>
                      </td>
                      <td>{application.id}</td>
                      <td>{getVacancyTitle(application.vacancyId)}</td>
                      <td>{application.appliedAt}</td>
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
                          className="hrr-view-btn"
                          onClick={() => setSelectedApplication(application)}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredApplications.length === 0 && (
                    <tr>
                      <td colSpan="6" className="hrr-empty">
                        No applications match your search.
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
                <p>Manage open, filled and closed positions.</p>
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
                        <strong>{vacancy.title}</strong>
                      </td>
                      <td>{vacancy.id}</td>
                      <td>{vacancy.department}</td>
                      <td>{vacancy.type}</td>
                      <td>{vacancy.location}</td>
                      <td>{vacancy.deadline || "Not set"}</td>
                      <td>
                        <span className="hrr-stage">{vacancy.status}</span>
                      </td>
                      <td>
                        <button
                          className="hrr-view-btn"
                          onClick={() => {
                            const nextStatus =
                              vacancy.status === "Open" ? "Closed" : "Open";

                            saveVacancies(
                              vacancies.map((item) =>
                                item.id === vacancy.id
                                  ? { ...item, status: nextStatus }
                                  : item,
                              ),
                            );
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
                        No vacancies have been created.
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
        <div className="hrr-overlay">
          <form className="hrr-modal" onSubmit={handleVacancySubmit}>
            <div className="hrr-modal-heading">
              <h3>Create Job Vacancy</h3>
              <button
                type="button"
                className="hrr-close-btn"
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
                  {[
                    "Property & Accommodation",
                    "Curator Relations",
                    "Finance & Accounts",
                    "Customers & Reservations",
                    "Customer Service",
                    "Marketing",
                    "Technology & IT",
                    "Human Resources",
                    "Legal & Compliance",
                  ].map((department) => (
                    <option key={department}>{department}</option>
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
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Contract</option>
                  <option>Internship</option>
                  <option>Temporary</option>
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

            {message && <p className="hrr-message">{message}</p>}

            <div className="hrr-modal-actions">
              <button
                type="button"
                className="hrr-secondary-btn"
                onClick={() => setShowVacancyForm(false)}
              >
                Cancel
              </button>
              <button className="hrr-primary-btn" type="submit">
                Save Vacancy
              </button>
            </div>
          </form>
        </div>
      )}

      {showApplicationForm && (
        <div className="hrr-overlay">
          <form className="hrr-modal" onSubmit={handleApplicationSubmit}>
            <div className="hrr-modal-heading">
              <h3>Add Candidate Application</h3>
              <button
                type="button"
                className="hrr-close-btn"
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
                    <option key={stage}>{stage}</option>
                  ))}
                </select>
              </label>
            </div>

            {message && <p className="hrr-message">{message}</p>}

            <div className="hrr-modal-actions">
              <button
                type="button"
                className="hrr-secondary-btn"
                onClick={() => setShowApplicationForm(false)}
              >
                Cancel
              </button>
              <button className="hrr-primary-btn" type="submit">
                Save Application
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedApplication && (
        <div className="hrr-overlay">
          <div className="hrr-modal">
            <div className="hrr-modal-heading">
              <h3>Candidate Review</h3>
              <button
                className="hrr-close-btn"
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
                <strong>Date Applied:</strong> {selectedApplication.appliedAt}
              </p>
            </div>

            <label className="hrr-stage-control">
              Recruitment Stage
              <select
                value={selectedApplication.stage}
                onChange={(event) =>
                  updateApplicationStage(
                    selectedApplication.id,
                    event.target.value,
                  )
                }
              >
                {stages.map((stage) => (
                  <option key={stage}>{stage}</option>
                ))}
              </select>
            </label>

            <p className="hrr-security-note">
              Candidate records should only be accessible to authorised
              recruitment staff. Interview and selection decisions should follow
              the company's approved recruitment procedures.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Recruitment;
