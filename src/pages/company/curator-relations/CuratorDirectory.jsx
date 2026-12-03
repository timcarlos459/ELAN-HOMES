import { useEffect, useMemo, useState } from "react";
import "./CuratorDirectory.css";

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

const getStatus = (curator) =>
  String(curator.status || "Pending").toLowerCase();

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

function CuratorDirectory() {
  const [curators, setCurators] = useState(readCurators);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCurator, setSelectedCurator] = useState(null);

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

  const filteredCurators = useMemo(() => {
    const query = search.trim().toLowerCase();

    return curators.filter((curator) => {
      const profile = curator.profile || {};

      const name =
        curator.curatorName || profile.fullName || profile.name || "";

      const email = curator.email || profile.email || "";
      const curatorId = curator.curatorId || "";
      const phone = profile.phone || profile.phoneNumber || "";

      const matchesSearch =
        !query ||
        [name, email, curatorId, phone].some((value) =>
          String(value).toLowerCase().includes(query),
        );

      const status = getStatus(curator);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" &&
          ["active", "approved", "verified"].includes(status)) ||
        (statusFilter === "pending" &&
          ["pending", "under review", "awaiting verification"].includes(
            status,
          )) ||
        (statusFilter === "suspended" &&
          ["suspended", "inactive", "deactivated"].includes(status));

      return matchesSearch && matchesStatus;
    });
  }, [curators, search, statusFilter]);

  const activeCount = curators.filter((curator) =>
    ["active", "approved", "verified"].includes(getStatus(curator)),
  ).length;

  const pendingCount = curators.filter((curator) =>
    ["pending", "under review", "awaiting verification"].includes(
      getStatus(curator),
    ),
  ).length;

  const suspendedCount = curators.filter((curator) =>
    ["suspended", "inactive", "deactivated"].includes(getStatus(curator)),
  ).length;

  const getCuratorName = (curator) =>
    curator.curatorName ||
    curator.profile?.fullName ||
    curator.profile?.name ||
    "Name not provided";

  const getCuratorEmail = (curator) =>
    curator.email || curator.profile?.email || "Email not provided";

  const getCuratorPhone = (curator) =>
    curator.profile?.phone ||
    curator.profile?.phoneNumber ||
    curator.profile?.telephone ||
    "Not provided";

  const getStatusLabel = (status) => {
    const value = getStatus(status);

    if (["active", "approved", "verified"].includes(value)) {
      return "Active";
    }

    if (["suspended", "inactive", "deactivated"].includes(value)) {
      return "Suspended";
    }

    if (value === "rejected") return "Rejected";

    return "Pending";
  };

  return (
    <div className="cd-directory">
      <div className="cd-heading">
        <div>
          <span className="cd-eyebrow">CURATOR RELATIONS</span>
          <h1>Curator Directory</h1>
          <p>View and manage the central registry of ÉLAN HOMES curators.</p>
        </div>
      </div>

      <div className="cd-stat-grid">
        <div className="cd-stat-card">
          <span>Total Registered Curators</span>
          <strong>{curators.length}</strong>
        </div>

        <div className="cd-stat-card">
          <span>Active Curators</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="cd-stat-card">
          <span>Pending Review</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="cd-stat-card">
          <span>Suspended Accounts</span>
          <strong>{suspendedCount}</strong>
        </div>
      </div>

      <section className="cd-directory-panel">
        <div className="cd-panel-heading">
          <div>
            <span>CURATOR RECORDS</span>
            <h2>Registered Curators</h2>
          </div>

          <span className="cd-record-count">
            {filteredCurators.length} records
          </span>
        </div>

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

        {filteredCurators.length === 0 ? (
          <div className="cd-empty-state">
            <span>♙</span>
            <h3>No Curator Records Found</h3>
            <p>
              {curators.length === 0
                ? "Registered curator accounts will appear here when applications are submitted through the Curator Portal."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="cd-table-wrapper">
            <table className="cd-table">
              <thead>
                <tr>
                  <th>Curator</th>
                  <th>Curator ID</th>
                  <th>Contact</th>
                  <th>Registration Date</th>
                  <th>Account Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCurators.map((curator, index) => (
                  <tr key={curator.curatorId || curator.id || index}>
                    <td>
                      <strong>{getCuratorName(curator)}</strong>
                    </td>

                    <td>{curator.curatorId || "Not assigned"}</td>

                    <td>
                      <span>{getCuratorEmail(curator)}</span>
                      <small>{getCuratorPhone(curator)}</small>
                    </td>

                    <td>{formatDate(curator.registeredAt)}</td>

                    <td>
                      <span
                        className={`cd-status cd-status-${getStatusLabel(
                          curator,
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {getStatusLabel(curator)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="cd-view-button"
                        onClick={() => setSelectedCurator(curator)}
                      >
                        View Profile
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
        <div
          className="cd-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedCurator(null);
            }
          }}
        >
          <section
            className="cd-profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cd-profile-title"
          >
            <div className="cd-modal-heading">
              <div>
                <span>CURATOR PROFILE</span>
                <h2 id="cd-profile-title">{getCuratorName(selectedCurator)}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCurator(null)}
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
                <strong>{formatDate(selectedCurator.registeredAt)}</strong>
              </div>

              <div>
                <span>Account Status</span>
                <strong>{getStatusLabel(selectedCurator)}</strong>
              </div>
            </div>

            <p className="cd-profile-notice">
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
