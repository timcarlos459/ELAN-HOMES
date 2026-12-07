import { useEffect, useMemo, useRef, useState } from "react";
import "./CuratorApplications.css";

const CURATORS_KEY = "elanCurators";

const PENDING_STATUSES = ["pending", "under review", "awaiting verification"];

const APPROVED_STATUSES = ["approved", "active", "verified"];

const readCurators = () => {
  try {
    if (typeof window === "undefined") return [];

    const saved = window.localStorage.getItem(CURATORS_KEY);
    const records = saved ? JSON.parse(saved) : [];

    return Array.isArray(records)
      ? records.filter(
          (record) =>
            record && typeof record === "object" && !Array.isArray(record),
        )
      : [];
  } catch (error) {
    console.error("Unable to read curator applications:", error);
    return [];
  }
};

const saveCurators = (records) => {
  try {
    if (typeof window === "undefined") return false;

    window.localStorage.setItem(CURATORS_KEY, JSON.stringify(records));

    window.dispatchEvent(new Event("elanCuratorsUpdated"));

    return true;
  } catch (error) {
    console.error("Unable to save curator application:", error);
    return false;
  }
};

const getProfile = (curator) =>
  curator?.profile &&
  typeof curator.profile === "object" &&
  !Array.isArray(curator.profile)
    ? curator.profile
    : {};

const getStatus = (curator) =>
  String(curator?.status || "Pending")
    .trim()
    .toLowerCase();

const isPending = (curator) => PENDING_STATUSES.includes(getStatus(curator));

const getName = (curator) => {
  const profile = getProfile(curator);

  return (
    curator?.curatorName ||
    profile.fullName ||
    profile.name ||
    "Name not provided"
  );
};

const getEmail = (curator) => {
  const profile = getProfile(curator);

  return curator?.email || profile.email || "Email not provided";
};

const getPhone = (curator) => {
  const profile = getProfile(curator);

  return (
    profile.phone || profile.phoneNumber || profile.telephone || "Not provided"
  );
};

const getRegistrationDate = (curator) =>
  curator?.registeredAt || curator?.createdAt || null;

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

const getStatusLabel = (curator) => {
  const status = getStatus(curator);

  if (APPROVED_STATUSES.includes(status)) return "Approved";

  if (status === "rejected") return "Rejected";

  if (status === "suspended" || status === "inactive") {
    return "Suspended";
  }

  return "Pending";
};

function CuratorApplications() {
  const [curators, setCurators] = useState(readCurators);
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [selectedCurator, setSelectedCurator] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const closeButtonRef = useRef(null);

  // Keep application records synchronised with the shared registry.
  useEffect(() => {
    const refresh = () => {
      setCurators(readCurators());
    };

    window.addEventListener("storage", refresh);
    window.addEventListener("elanCuratorsUpdated", refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("elanCuratorsUpdated", refresh);
    };
  }, []);

  const closeReview = () => {
    setSelectedCurator(null);
    setReviewNote("");
    setFeedback("");
  };

  // Close the review modal with Escape.
  useEffect(() => {
    if (!selectedCurator) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeReview();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCurator]);

  const pendingApplications = curators.filter(isPending);

  const approvedApplications = curators.filter((curator) =>
    APPROVED_STATUSES.includes(getStatus(curator)),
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
        (filter === "pending" && PENDING_STATUSES.includes(status)) ||
        (filter === "approved" && APPROVED_STATUSES.includes(status)) ||
        (filter === "rejected" && status === "rejected");

      const matchesSearch =
        !query ||
        [
          getName(curator),
          getEmail(curator),
          curator.curatorId || "",
          getPhone(curator),
        ].some((value) => String(value).toLowerCase().includes(query));

      return matchesFilter && matchesSearch;
    });
  }, [curators, filter, search]);

  const openReview = (curator) => {
    setSelectedCurator(curator);
    setReviewNote("");
    setFeedback("");
  };

  const handleDecision = (decision) => {
    if (!selectedCurator) return;

    if (!isPending(selectedCurator)) {
      setFeedback(
        "This application has already been reviewed. A new decision cannot be submitted here.",
      );
      return;
    }

    const note = reviewNote.trim();

    if (!note) {
      setFeedback("Please enter a review note before submitting.");
      return;
    }

    // Use a stable record identifier. Never update records
    // by matching an undefined or missing Curator ID.
    const recordId = selectedCurator.curatorId || selectedCurator.id;

    if (!recordId) {
      setFeedback(
        "This application has no stable record ID. It cannot be updated safely.",
      );
      return;
    }

    const savedCurators = readCurators();

    const matchingRecords = savedCurators.filter(
      (curator) => (curator.curatorId || curator.id) === recordId,
    );

    if (matchingRecords.length !== 1) {
      setFeedback(
        matchingRecords.length === 0
          ? "This application could not be found in the current registry. Refresh the page and try again."
          : "Duplicate curator identifiers were found. The application cannot be updated safely.",
      );
      return;
    }

    const currentRecord = matchingRecords[0];

    if (!isPending(currentRecord)) {
      setCurators(savedCurators);
      setFeedback(
        "This application has already been reviewed elsewhere. Refresh the records before continuing.",
      );
      return;
    }

    const reviewedAt = new Date().toISOString();

    const review = {
      decision,
      note,
      reviewedAt,
      reviewedBy: "Curator Relations",
    };

    const updatedCurators = savedCurators.map((curator) => {
      if ((curator.curatorId || curator.id) !== recordId) {
        return curator;
      }

      return {
        ...curator,
        status: decision,
        applicationReview: review,
        applicationReviewHistory: [
          ...(Array.isArray(curator.applicationReviewHistory)
            ? curator.applicationReviewHistory
            : []),
          review,
        ],
      };
    });

    const saved = saveCurators(updatedCurators);

    if (!saved) {
      setFeedback(
        "The review could not be saved. Please check browser storage and try again.",
      );
      return;
    }

    setCurators(updatedCurators);
    closeReview();
  };

  const selectedReview = selectedCurator?.applicationReview;
  const selectedIsPending = selectedCurator
    ? isPending(selectedCurator)
    : false;

  return (
    <div className="ca-workspace">
      {/* PAGE HEADING */}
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

      {/* APPLICATION STATISTICS */}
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

      {/* APPLICATION REGISTER */}
      <section className="ca-panel" aria-labelledby="ca-panel-title">
        <div className="ca-panel-heading">
          <div>
            <span>APPLICATION MANAGEMENT</span>
            <h2 id="ca-panel-title">Registration Applications</h2>
          </div>

          <small aria-live="polite">
            {filteredApplications.length} records
          </small>
        </div>

        {/* SEARCH AND FILTERS */}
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

        {/* EMPTY STATE */}
        {filteredApplications.length === 0 ? (
          <div className="ca-empty" role="status">
            <span aria-hidden="true">▣</span>
            <h3>No Applications Found</h3>
            <p>
              {curators.length === 0
                ? "New curator registrations will appear here when submitted through the Curator Portal."
                : "No applications match your search or selected filter. Try changing your search criteria."}
            </p>
          </div>
        ) : (
          /* APPLICATION TABLE */
          <div className="ca-table-wrap">
            <table className="ca-table">
              <caption className="ca-visually-hidden">
                Curator registration applications and their review status
              </caption>

              <thead>
                <tr>
                  <th scope="col">Applicant</th>
                  <th scope="col">Curator ID</th>
                  <th scope="col">Registration Date</th>
                  <th scope="col">Application Status</th>
                  <th scope="col">Review</th>
                </tr>
              </thead>

              <tbody>
                {filteredApplications.map((curator, index) => {
                  const recordId =
                    curator.curatorId || curator.id || `record-${index}`;

                  const statusLabel = getStatusLabel(curator);

                  return (
                    <tr key={recordId}>
                      <td>
                        <strong>{getName(curator)}</strong>
                        <small>{getEmail(curator)}</small>
                      </td>

                      <td>{curator.curatorId || "Not assigned"}</td>

                      <td>{formatDate(getRegistrationDate(curator))}</td>

                      <td>
                        <span
                          className={`ca-status ca-status-${statusLabel.toLowerCase()}`}
                        >
                          {statusLabel}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="ca-review-button"
                          onClick={() => openReview(curator)}
                        >
                          {isPending(curator)
                            ? "Review Application"
                            : "View Review"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* APPLICATION REVIEW MODAL */}
      {selectedCurator && (
        <div
          className="ca-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeReview();
            }
          }}
        >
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
                ref={closeButtonRef}
                type="button"
                onClick={closeReview}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            {/* APPLICANT DETAILS */}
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
                <span>Phone</span>
                <strong>{getPhone(selectedCurator)}</strong>
              </div>

              <div>
                <span>Registered</span>
                <strong>
                  {formatDate(getRegistrationDate(selectedCurator))}
                </strong>
              </div>

              <div>
                <span>Current Status</span>
                <strong>{getStatusLabel(selectedCurator)}</strong>
              </div>
            </div>

            {/* REVIEW NOTES */}
            <label htmlFor="ca-review-note">
              {selectedIsPending ? "Review Notes" : "Previous Review Notes"}
            </label>

            {selectedIsPending ? (
              <textarea
                id="ca-review-note"
                rows="4"
                value={reviewNote}
                onChange={(event) => {
                  setReviewNote(event.target.value);
                  setFeedback("");
                }}
                placeholder="Record the reason for your decision..."
              />
            ) : (
              <div className="ca-previous-review">
                <p>{selectedReview?.note || "No review note was recorded."}</p>

                {selectedReview?.reviewedAt && (
                  <small>
                    Reviewed: {formatDate(selectedReview.reviewedAt)}
                  </small>
                )}
              </div>
            )}

            {feedback && (
              <p className="ca-feedback" role="alert">
                {feedback}
              </p>
            )}

            {/* DECISION ACTIONS */}
            {selectedIsPending ? (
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
            ) : (
              <p className="ca-modal-notice">
                This application has already received a decision. Application
                review cannot be changed here.
              </p>
            )}

            <p className="ca-modal-notice">
              Application approval does not replace identity verification,
              account activation or property and stay listing approval. Those
              processes remain in their respective workspaces.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

export default CuratorApplications;
