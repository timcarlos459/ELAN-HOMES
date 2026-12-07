import { useEffect, useMemo, useRef, useState } from "react";
import "./CuratorVerification.css";

const CURATORS_KEY = "elanCurators";

const PENDING_STATUSES = [
  "pending verification",
  "under review",
  "requires information",
];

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
  try {
    localStorage.setItem(CURATORS_KEY, JSON.stringify(records));

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("elanCuratorsUpdated"));
    }

    return true;
  } catch {
    return false;
  }
};

const getName = (curator) =>
  curator.curatorName ||
  curator.profile?.fullName ||
  curator.profile?.name ||
  "Name not provided";

const getEmail = (curator) =>
  curator.email || curator.profile?.email || "Email not provided";

const getVerificationStatus = (curator) =>
  curator.verificationStatus || "Pending Verification";

const getRecordKey = (curator) => curator.curatorId || curator.id || null;

const normalizeStatus = (status) =>
  String(status || "")
    .trim()
    .toLowerCase();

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

function CuratorVerification() {
  const [curators, setCurators] = useState(readCurators);
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [selectedCurator, setSelectedCurator] = useState(null);
  const [verificationNote, setVerificationNote] = useState("");
  const [feedback, setFeedback] = useState("");

  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    const refresh = () => setCurators(readCurators());

    window.addEventListener("storage", refresh);
    window.addEventListener("elanCuratorsUpdated", refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("elanCuratorsUpdated", refresh);
    };
  }, []);

  useEffect(() => {
    if (!selectedCurator) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedCurator(null);
        setVerificationNote("");
        setFeedback("");
        previousFocusRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCurator]);

  const pendingCount = curators.filter((curator) =>
    PENDING_STATUSES.includes(normalizeStatus(getVerificationStatus(curator))),
  ).length;

  const verifiedCount = curators.filter(
    (curator) => normalizeStatus(getVerificationStatus(curator)) === "verified",
  ).length;

  const attentionCount = curators.filter(
    (curator) =>
      normalizeStatus(getVerificationStatus(curator)) === "unable to verify",
  ).length;

  const filteredCurators = useMemo(() => {
    const query = search.trim().toLowerCase();

    return curators.filter((curator) => {
      const status = normalizeStatus(getVerificationStatus(curator));

      const matchesFilter =
        filter === "all" ||
        (filter === "pending" && PENDING_STATUSES.includes(status)) ||
        (filter === "verified" && status === "verified") ||
        (filter === "information" && status === "requires information") ||
        (filter === "attention" && status === "unable to verify");

      const matchesSearch =
        !query ||
        [getName(curator), getEmail(curator), curator.curatorId || ""].some(
          (value) => String(value).toLowerCase().includes(query),
        );

      return matchesFilter && matchesSearch;
    });
  }, [curators, filter, search]);

  const openVerification = (curator) => {
    previousFocusRef.current = document.activeElement;
    setSelectedCurator(curator);
    setVerificationNote("");
    setFeedback("");
  };

  const closeVerification = () => {
    setSelectedCurator(null);
    setVerificationNote("");
    setFeedback("");
    previousFocusRef.current?.focus();
  };

  const updateVerification = (status) => {
    if (!selectedCurator) return;

    const note = verificationNote.trim();

    if (!note) {
      setFeedback("Please enter a verification note before saving.");
      return;
    }

    const recordKey = getRecordKey(selectedCurator);

    if (!recordKey) {
      setFeedback(
        "This curator has no unique record ID. The record cannot be updated safely.",
      );
      return;
    }

    const savedCurators = readCurators();

    const matchingRecords = savedCurators.filter(
      (curator) => String(getRecordKey(curator)) === String(recordKey),
    );

    if (matchingRecords.length !== 1) {
      setFeedback(
        matchingRecords.length === 0
          ? "This curator record could not be found. Refresh the page and try again."
          : "Multiple records share this curator ID. The update has been stopped to prevent changing the wrong record.",
      );
      return;
    }

    const reviewedAt = new Date().toISOString();

    const updatedCurators = savedCurators.map((curator) => {
      if (String(getRecordKey(curator)) !== String(recordKey)) {
        return curator;
      }

      const review = {
        status,
        note,
        reviewedAt,
        reviewedBy: "Curator Relations",
      };

      return {
        ...curator,
        verificationStatus: status,
        verificationNote: note,
        verificationReviewedAt: reviewedAt,
        verificationReviewedBy: "Curator Relations",
        verificationReviewHistory: [
          ...(Array.isArray(curator.verificationReviewHistory)
            ? curator.verificationReviewHistory
            : []),
          review,
        ],
      };
    });

    if (!saveCurators(updatedCurators)) {
      setFeedback(
        "The verification decision could not be saved. Check browser storage and try again.",
      );
      return;
    }

    setCurators(updatedCurators);
    closeVerification();
  };

  const profile = selectedCurator?.profile || {};

  return (
    <div className="cv-workspace">
      <div className="cv-heading">
        <div>
          <span>CURATOR RELATIONS</span>
          <h1>Curator Verification</h1>
          <p>
            Review curator identity and profile verification separately from
            application approval.
          </p>
        </div>
      </div>

      <div className="cv-notice">
        <strong>Verification policy</strong>
        <p>
          A curator may have an approved application while their identity
          verification is still pending. Only record a verification decision
          after the required evidence has been reviewed.
        </p>
      </div>

      <div className="cv-stats">
        <article>
          <span>Total Curators</span>
          <strong>{curators.length}</strong>
        </article>

        <article>
          <span>Pending Verification</span>
          <strong>{pendingCount}</strong>
        </article>

        <article>
          <span>Verified</span>
          <strong>{verifiedCount}</strong>
        </article>

        <article>
          <span>Requires Attention</span>
          <strong>{attentionCount}</strong>
        </article>
      </div>

      <section className="cv-panel">
        <div className="cv-panel-heading">
          <div>
            <span>IDENTITY & PROFILE REVIEW</span>
            <h2>Verification Records</h2>
          </div>
          <small>{filteredCurators.length} records</small>
        </div>

        <div className="cv-toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search curator name, email or ID..."
            aria-label="Search curators"
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter verification records"
          >
            <option value="pending">Pending Verification</option>
            <option value="verified">Verified</option>
            <option value="information">Requires Information</option>
            <option value="attention">Unable to Verify</option>
            <option value="all">All Curators</option>
          </select>
        </div>

        {filteredCurators.length === 0 ? (
          <div className="cv-empty">
            <span>✓</span>
            <h3>No Verification Records Found</h3>
            <p>
              Curators registered through the existing portal will appear here
              for verification review.
            </p>
          </div>
        ) : (
          <div className="cv-table-wrap">
            <table className="cv-table">
              <thead>
                <tr>
                  <th>Curator</th>
                  <th>Curator ID</th>
                  <th>Application Status</th>
                  <th>Verification Status</th>
                  <th>Last Reviewed</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCurators.map((curator, index) => {
                  const verificationStatus = getVerificationStatus(curator);

                  const statusClass = normalizeStatus(
                    verificationStatus,
                  ).replace(/[^a-z0-9]+/g, "-");

                  return (
                    <tr
                      key={
                        curator.curatorId || curator.id || `curator-${index}`
                      }
                    >
                      <td>
                        <strong>{getName(curator)}</strong>
                        <small>{getEmail(curator)}</small>
                      </td>

                      <td>{curator.curatorId || "Not assigned"}</td>

                      <td>{curator.status || "Pending"}</td>

                      <td>
                        <span className={`cv-status cv-status-${statusClass}`}>
                          {verificationStatus}
                        </span>
                      </td>

                      <td>{formatDate(curator.verificationReviewedAt)}</td>

                      <td>
                        <button
                          type="button"
                          className="cv-review-button"
                          onClick={(event) => {
                            openVerification(curator);
                            previousFocusRef.current = event.currentTarget;
                          }}
                        >
                          Review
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

      {selectedCurator && (
        <div
          className="cv-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeVerification();
            }
          }}
        >
          <section
            className="cv-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cv-modal-title"
            aria-describedby="cv-modal-notice"
          >
            <div className="cv-modal-heading">
              <div>
                <span>CURATOR VERIFICATION</span>
                <h2 id="cv-modal-title">{getName(selectedCurator)}</h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeVerification}
                aria-label="Close verification"
              >
                ×
              </button>
            </div>

            <div className="cv-details">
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
                <strong>
                  {profile.phone ||
                    profile.phoneNumber ||
                    profile.telephone ||
                    "Not provided"}
                </strong>
              </div>

              <div>
                <span>Application Status</span>
                <strong>{selectedCurator.status || "Pending"}</strong>
              </div>

              <div>
                <span>Current Verification</span>
                <strong>{getVerificationStatus(selectedCurator)}</strong>
              </div>

              <div>
                <span>Registered</span>
                <strong>{formatDate(selectedCurator.registeredAt)}</strong>
              </div>
            </div>

            <div className="cv-evidence-notice">
              <strong>Verification evidence</strong>
              <p>
                Review the identity documents and supporting information through
                the authorised verification process. This workspace displays
                available profile information; it does not confirm that
                documents have been supplied or authenticated.
              </p>
            </div>

            {selectedCurator.verificationNote && (
              <div className="cv-previous-note">
                <span>Previous Verification Note</span>
                <p>{selectedCurator.verificationNote}</p>
              </div>
            )}

            <label htmlFor="cv-verification-note">
              Verification Review Notes
            </label>

            <textarea
              id="cv-verification-note"
              rows="4"
              value={verificationNote}
              onChange={(event) => setVerificationNote(event.target.value)}
              placeholder="Record what was checked and the reason for your decision..."
            />

            {feedback && (
              <p className="cv-feedback" role="alert" aria-live="polite">
                {feedback}
              </p>
            )}

            <div className="cv-modal-actions">
              <button
                type="button"
                className="cv-information-button"
                onClick={() => updateVerification("Requires Information")}
              >
                Request Information
              </button>

              <button
                type="button"
                className="cv-unable-button"
                onClick={() => updateVerification("Unable to Verify")}
              >
                Unable to Verify
              </button>

              <button
                type="button"
                className="cv-verified-button"
                onClick={() => updateVerification("Verified")}
              >
                Mark Verified
              </button>
            </div>

            <p className="cv-modal-notice" id="cv-modal-notice">
              This action updates verification records only. It does not change
              application approval, account access or listing status.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

export default CuratorVerification;
