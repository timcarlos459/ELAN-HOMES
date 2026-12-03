import { useEffect, useMemo, useState } from "react";
import "./CuratorApplications.css";

const CURATORS_KEY = "elanCurators";

const readCurators = () => {
  try {
    const saved = localStorage.getItem(CURATORS_KEY);
    const records = saved ? JSON.parse(saved) : [];
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
};

const saveCurators = (records) => {
  localStorage.setItem(CURATORS_KEY, JSON.stringify(records));
  window.dispatchEvent(new Event("elanCuratorsUpdated"));
};

const getStatus = (curator) =>
  String(curator.status || "Pending").toLowerCase();

const getName = (curator) =>
  curator.curatorName ||
  curator.profile?.fullName ||
  curator.profile?.name ||
  "Name not provided";

const getEmail = (curator) =>
  curator.email || curator.profile?.email || "Email not provided";

const formatDate = (value) => {
  if (!value) return "Not recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not recorded"
    : date.toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

function CuratorApplications() {
  const [curators, setCurators] = useState(readCurators);
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [selectedCurator, setSelectedCurator] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const refresh = () => setCurators(readCurators());

    window.addEventListener("storage", refresh);
    window.addEventListener("elanCuratorsUpdated", refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("elanCuratorsUpdated", refresh);
    };
  }, []);

  const pendingApplications = curators.filter((curator) =>
    ["pending", "under review", "awaiting verification"].includes(
      getStatus(curator),
    ),
  );

  const approvedApplications = curators.filter((curator) =>
    ["approved", "active", "verified"].includes(getStatus(curator)),
  );

  const rejectedApplications = curators.filter(
    (curator) => getStatus(curator) === "rejected",
  );

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return curators.filter((curator) => {
      const status = getStatus(curator);

      const matchesFilter =
        filter === "all" ||
        (filter === "pending" &&
          ["pending", "under review", "awaiting verification"].includes(
            status,
          )) ||
        (filter === "approved" &&
          ["approved", "active", "verified"].includes(status)) ||
        (filter === "rejected" && status === "rejected");

      const matchesSearch =
        !query ||
        [getName(curator), getEmail(curator), curator.curatorId || ""].some(
          (value) => String(value).toLowerCase().includes(query),
        );

      return matchesFilter && matchesSearch;
    });
  }, [curators, filter, search]);

  const openReview = (curator) => {
    setSelectedCurator(curator);
    setReviewNote("");
    setFeedback("");
  };

  const closeReview = () => {
    setSelectedCurator(null);
    setReviewNote("");
    setFeedback("");
  };

  const handleDecision = (decision) => {
    if (!selectedCurator) return;

    const note = reviewNote.trim();

    if (!note) {
      setFeedback("Please enter a review note before submitting.");
      return;
    }

    const curatorId = selectedCurator.curatorId;

    if (!curatorId) {
      setFeedback(
        "This curator record has no Curator ID. The record cannot be updated safely.",
      );
      return;
    }

    const savedCurators = readCurators();

    const updatedCurators = savedCurators.map((curator) => {
      if (curator.curatorId !== curatorId) return curator;

      const reviewedAt = new Date().toISOString();

      return {
        ...curator,
        status: decision,
        applicationReview: {
          decision,
          note,
          reviewedAt,
          reviewedBy: "Curator Relations",
        },
        applicationReviewHistory: [
          ...(Array.isArray(curator.applicationReviewHistory)
            ? curator.applicationReviewHistory
            : []),
          {
            decision,
            note,
            reviewedAt,
            reviewedBy: "Curator Relations",
          },
        ],
      };
    });

    saveCurators(updatedCurators);
    setCurators(updatedCurators);
    closeReview();
  };

  return (
    <div className="ca-workspace">
      <div className="ca-heading">
        <div>
          <span>CURATOR RELATIONS</span>
          <h1>Curator Applications</h1>
          <p>
            Review curator registrations submitted through the existing ÉLAN
            HOMES Curator Portal.
          </p>
        </div>
      </div>

      <div className="ca-stats">
        <article>
          <span>Total Applications</span>
          <strong>{curators.length}</strong>
        </article>

        <article>
          <span>Pending Review</span>
          <strong>{pendingApplications.length}</strong>
        </article>

        <article>
          <span>Approved</span>
          <strong>{approvedApplications.length}</strong>
        </article>

        <article>
          <span>Rejected</span>
          <strong>{rejectedApplications.length}</strong>
        </article>
      </div>

      <section className="ca-panel">
        <div className="ca-panel-heading">
          <div>
            <span>APPLICATION MANAGEMENT</span>
            <h2>Registration Applications</h2>
          </div>
          <small>{filteredApplications.length} records</small>
        </div>

        <div className="ca-toolbar">
          <input
            type="search"
            placeholder="Search name, email or Curator ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search applications"
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter applications"
          >
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All Applications</option>
          </select>
        </div>

        {filteredApplications.length === 0 ? (
          <div className="ca-empty">
            <span>▣</span>
            <h3>No Applications Found</h3>
            <p>
              New curator registrations will appear here when submitted through
              the Curator Portal.
            </p>
          </div>
        ) : (
          <div className="ca-table-wrap">
            <table className="ca-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Curator ID</th>
                  <th>Registration Date</th>
                  <th>Application Status</th>
                  <th>Review</th>
                </tr>
              </thead>

              <tbody>
                {filteredApplications.map((curator, index) => (
                  <tr key={curator.curatorId || curator.id || index}>
                    <td>
                      <strong>{getName(curator)}</strong>
                      <small>{getEmail(curator)}</small>
                    </td>

                    <td>{curator.curatorId || "Not assigned"}</td>

                    <td>{formatDate(curator.registeredAt)}</td>

                    <td>
                      <span
                        className={`ca-status ca-status-${getStatus(
                          curator,
                        ).replace(/\s+/g, "-")}`}
                      >
                        {curator.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="ca-review-button"
                        onClick={() => openReview(curator)}
                      >
                        Review Application
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedCurator && (
        <div className="ca-modal-overlay">
          <section
            className="ca-review-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ca-review-title"
          >
            <div className="ca-modal-heading">
              <div>
                <span>APPLICATION REVIEW</span>
                <h2 id="ca-review-title">{getName(selectedCurator)}</h2>
              </div>

              <button
                type="button"
                onClick={closeReview}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <div className="ca-applicant-details">
              <div>
                <span>Curator ID</span>
                <strong>{selectedCurator.curatorId || "Not assigned"}</strong>
              </div>

              <div>
                <span>Email</span>
                <strong>{getEmail(selectedCurator)}</strong>
              </div>

              <div>
                <span>Registered</span>
                <strong>{formatDate(selectedCurator.registeredAt)}</strong>
              </div>

              <div>
                <span>Current Status</span>
                <strong>{selectedCurator.status || "Pending"}</strong>
              </div>
            </div>

            <label htmlFor="ca-review-note">Review Notes</label>
            <textarea
              id="ca-review-note"
              rows="4"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Record the reason for your decision..."
            />

            {feedback && <p className="ca-feedback">{feedback}</p>}

            <div className="ca-modal-actions">
              <button
                type="button"
                className="ca-reject-button"
                onClick={() => handleDecision("Rejected")}
              >
                Reject Application
              </button>

              <button
                type="button"
                className="ca-approve-button"
                onClick={() => handleDecision("Approved")}
              >
                Approve Application
              </button>
            </div>

            <p className="ca-modal-notice">
              This review updates the existing curator registry. It does not
              approve individual property or stay listings.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

export default CuratorApplications;
