import { useEffect, useMemo, useRef, useState } from "react";
import "./CuratorDirectory.css";

const CURATORS_KEY = "elanCurators";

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
    console.error("Unable to read curator records:", error);
    return [];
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

const getCuratorName = (curator) => {
  const profile = getProfile(curator);

  return (
    curator?.curatorName ||
    profile.fullName ||
    profile.name ||
    "Name not provided"
  );
};

const getCuratorEmail = (curator) => {
  const profile = getProfile(curator);

  return curator?.email || profile.email || "Email not provided";
};

const getCuratorPhone = (curator) => {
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

  if (Number.isNaN(date.getTime())) return "Not recorded";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const ACTIVE_STATUSES = ["active", "approved", "verified"];

const PENDING_STATUSES = ["pending", "under review", "awaiting verification"];

const SUSPENDED_STATUSES = ["suspended", "inactive", "deactivated"];

const getStatusLabel = (curator) => {
  const status = getStatus(curator);

  if (ACTIVE_STATUSES.includes(status)) return "Active";

  if (SUSPENDED_STATUSES.includes(status)) return "Suspended";

  if (status === "rejected") return "Rejected";

  return "Pending";
};

function CuratorDirectory() {
  const [curators, setCurators] = useState(readCurators);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCurator, setSelectedCurator] = useState(null);

  const closeButtonRef = useRef(null);

  // Refresh the directory when the shared curator registry changes.
  useEffect(() => {
    const refreshCurators = () => {
      setCurators(readCurators());
    };

    window.addEventListener("storage", refreshCurators);
    window.addEventListener("elanCuratorsUpdated", refreshCurators);

    return () => {
      window.removeEventListener("storage", refreshCurators);
      window.removeEventListener("elanCuratorsUpdated", refreshCurators);
    };
  }, []);

  // Support closing the profile modal with Escape.
  useEffect(() => {
    if (!selectedCurator) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedCurator(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    closeButtonRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCurator]);

  const filteredCurators = useMemo(() => {
    const query = search.trim().toLowerCase();

    return curators.filter((curator) => {
      const name = getCuratorName(curator);
      const email = getCuratorEmail(curator);
      const curatorId = curator.curatorId || curator.id || "";
      const phone = getCuratorPhone(curator);

      const matchesSearch =
        !query ||
        [name, email, curatorId, phone].some((value) =>
          String(value).toLowerCase().includes(query),
        );

      const status = getStatus(curator);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && ACTIVE_STATUSES.includes(status)) ||
        (statusFilter === "pending" && PENDING_STATUSES.includes(status)) ||
        (statusFilter === "suspended" && SUSPENDED_STATUSES.includes(status));

      return matchesSearch && matchesStatus;
    });
  }, [curators, search, statusFilter]);

  const statistics = useMemo(
    () => ({
      total: curators.length,

      active: curators.filter((curator) =>
        ACTIVE_STATUSES.includes(getStatus(curator)),
      ).length,

      pending: curators.filter((curator) =>
        PENDING_STATUSES.includes(getStatus(curator)),
      ).length,

      suspended: curators.filter((curator) =>
        SUSPENDED_STATUSES.includes(getStatus(curator)),
      ).length,
    }),
    [curators],
  );

  const closeProfile = () => {
    setSelectedCurator(null);
  };

  return (
    <div className="cd-directory">
      {/* PAGE HEADING */}
      <div className="cd-heading">
        <div>
          <span className="cd-eyebrow">CURATOR RELATIONS</span>
          <h1>Curator Directory</h1>
          <p>
            View the central registry of ÉLAN HOMES curators and their current
            account status.
          </p>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="cd-stat-grid">
        <div className="cd-stat-card">
          <span>Total Registered Curators</span>
          <strong>{statistics.total}</strong>
        </div>

        <div className="cd-stat-card">
          <span>Active Curators</span>
          <strong>{statistics.active}</strong>
        </div>

        <div className="cd-stat-card">
          <span>Pending Review</span>
          <strong>{statistics.pending}</strong>
        </div>

        <div className="cd-stat-card">
          <span>Suspended Accounts</span>
          <strong>{statistics.suspended}</strong>
        </div>
      </div>

      {/* DIRECTORY */}
      <section
        className="cd-directory-panel"
        aria-labelledby="cd-directory-title"
      >
        <div className="cd-panel-heading">
          <div>
            <span>CURATOR RECORDS</span>
            <h2 id="cd-directory-title">Registered Curators</h2>
          </div>

          <span className="cd-record-count" aria-live="polite">
            {filteredCurators.length} records
          </span>
        </div>

        {/* SEARCH AND FILTERS */}
        <div className="cd-filters">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, phone or Curator ID..."
            aria-label="Search curators"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter curator status"
          >
            <option value="all">All Curators</option>
            <option value="active">Active</option>
            <option value="pending">Pending Review</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {/* EMPTY STATE */}
        {filteredCurators.length === 0 ? (
          <div className="cd-empty-state" role="status">
            <span aria-hidden="true">♙</span>

            <h3>No Curator Records Found</h3>

            <p>
              {curators.length === 0
                ? "Registered curator accounts will appear here when applications are approved and added to the central curator registry."
                : "No records match your current search or status filter. Try changing your search criteria."}
            </p>
          </div>
        ) : (
          /* CURATOR TABLE */
          <div className="cd-table-wrapper">
            <table className="cd-table">
              <caption className="cd-visually-hidden">
                Registered ÉLAN HOMES curators and their account details
              </caption>

              <thead>
                <tr>
                  <th scope="col">Curator</th>
                  <th scope="col">Curator ID</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Registration Date</th>
                  <th scope="col">Account Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCurators.map((curator, index) => {
                  const curatorId =
                    curator.curatorId || curator.id || `record-${index}`;

                  const statusLabel = getStatusLabel(curator);

                  return (
                    <tr key={curatorId}>
                      <td>
                        <strong>{getCuratorName(curator)}</strong>
                      </td>

                      <td>{curator.curatorId || "Not assigned"}</td>

                      <td>
                        <span>{getCuratorEmail(curator)}</span>
                        <small>{getCuratorPhone(curator)}</small>
                      </td>

                      <td>{formatDate(getRegistrationDate(curator))}</td>

                      <td>
                        <span
                          className={`cd-status cd-status-${statusLabel.toLowerCase()}`}
                        >
                          {statusLabel}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="cd-view-button"
                          onClick={() => setSelectedCurator(curator)}
                          aria-label={`View profile of ${getCuratorName(curator)}`}
                        >
                          View Profile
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

      {/* CURATOR PROFILE MODAL */}
      {selectedCurator && (
        <div
          className="cd-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeProfile();
            }
          }}
        >
          <section
            className="cd-profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cd-profile-title"
            aria-describedby="cd-profile-description"
          >
            <div className="cd-modal-heading">
              <div>
                <span>CURATOR PROFILE</span>

                <h2 id="cd-profile-title">{getCuratorName(selectedCurator)}</h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeProfile}
                aria-label="Close curator profile"
              >
                ×
              </button>
            </div>

            <div className="cd-profile-details">
              <div>
                <span>Curator ID</span>
                <strong>{selectedCurator.curatorId || "Not assigned"}</strong>
              </div>

              <div>
                <span>Full Name</span>
                <strong>{getCuratorName(selectedCurator)}</strong>
              </div>

              <div>
                <span>Email Address</span>
                <strong>{getCuratorEmail(selectedCurator)}</strong>
              </div>

              <div>
                <span>Phone Number</span>
                <strong>{getCuratorPhone(selectedCurator)}</strong>
              </div>

              <div>
                <span>Registration Date</span>
                <strong>
                  {formatDate(getRegistrationDate(selectedCurator))}
                </strong>
              </div>

              <div>
                <span>Account Status</span>
                <strong>{getStatusLabel(selectedCurator)}</strong>
              </div>
            </div>

            <p className="cd-profile-notice" id="cd-profile-description">
              This profile is read from the central curator registry.
              Verification and account-status changes are handled in their
              respective workspaces.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

export default CuratorDirectory;
