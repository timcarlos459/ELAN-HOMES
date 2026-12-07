import { useEffect, useMemo, useState } from "react";
import "./CuratorPerformance.css";

const CURATORS_KEY = "elanCurators";
const DATABASE_NAME = "ElanHomesCuratorDB";
const LISTINGS_STORE = "listings";
const LISTINGS_RECORD_KEY = "allListings";

const readCurators = () => {
  try {
    const saved = localStorage.getItem(CURATORS_KEY);
    const records = saved ? JSON.parse(saved) : [];

    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
};

const getCuratorName = (curator) =>
  curator.curatorName ||
  curator.profile?.fullName ||
  curator.profile?.name ||
  "Name not provided";

const getListingStatus = (listing) =>
  String(
    listing.status ||
      listing.reviewStatus ||
      listing.approvalStatus ||
      "Pending",
  )
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

const getListingCuratorId = (listing) =>
  String(listing.curatorId || listing.ownerId || "");

const isApproved = (listing) =>
  ["approved", "published", "active"].includes(getListingStatus(listing));

const isRejected = (listing) =>
  ["rejected", "declined"].includes(getListingStatus(listing));

const isPending = (listing) =>
  [
    "pending",
    "submitted",
    "under review",
    "pending review",
    "awaiting review",
    "awaiting approval",
  ].includes(getListingStatus(listing));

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

const getLatestActivity = (listings, fallback) => {
  const dates = listings
    .map(
      (listing) =>
        listing.updatedAt || listing.submittedAt || listing.createdAt,
    )
    .filter((value) => {
      if (!value) return false;

      return !Number.isNaN(new Date(value).getTime());
    })
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  return dates[0] || fallback || null;
};

const readListings = () =>
  new Promise((resolve) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      resolve([]);
      return;
    }

    let settled = false;

    const finish = (records = []) => {
      if (settled) return;
      settled = true;
      resolve(Array.isArray(records) ? records : []);
    };

    const openExistingDatabase = () => {
      const request = window.indexedDB.open(DATABASE_NAME);

      request.onerror = () => finish([]);

      request.onblocked = () => finish([]);

      request.onupgradeneeded = () => {
        const database = request.result;

        // Do not leave behind an empty database if it did not exist.
        database.close();

        const deleteRequest = window.indexedDB.deleteDatabase(DATABASE_NAME);

        deleteRequest.onsuccess = () => finish([]);
        deleteRequest.onerror = () => finish([]);
        deleteRequest.onblocked = () => finish([]);
      };

      request.onsuccess = () => {
        if (settled) {
          request.result.close();
          return;
        }

        const database = request.result;

        if (!database.objectStoreNames.contains(LISTINGS_STORE)) {
          database.close();
          finish([]);
          return;
        }

        database.onversionchange = () => {
          database.close();
        };

        try {
          const transaction = database.transaction(LISTINGS_STORE, "readonly");

          const store = transaction.objectStore(LISTINGS_STORE);
          const recordRequest = store.get(LISTINGS_RECORD_KEY);

          recordRequest.onsuccess = () => {
            const result = recordRequest.result;

            finish(Array.isArray(result?.records) ? result.records : []);
          };

          recordRequest.onerror = () => finish([]);

          transaction.onabort = () => finish([]);
          transaction.onerror = () => finish([]);

          transaction.oncomplete = () => {
            database.close();
          };
        } catch {
          database.close();
          finish([]);
        }
      };
    };

    // Check whether the database already exists before opening it.
    if (typeof window.indexedDB.databases === "function") {
      window.indexedDB
        .databases()
        .then((databases) => {
          const exists = databases.some(
            (database) => database.name === DATABASE_NAME,
          );

          if (!exists) {
            finish([]);
            return;
          }

          openExistingDatabase();
        })
        .catch(() => finish([]));

      return;
    }

    // Fallback for browsers without indexedDB.databases().
    openExistingDatabase();
  });

function CuratorPerformance() {
  const [curators, setCurators] = useState(readCurators);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCuratorId, setSelectedCuratorId] = useState("all");

  useEffect(() => {
    let mounted = true;

    const refreshCurators = () => {
      if (mounted) {
        setCurators(readCurators());
      }
    };

    const refreshListings = async () => {
      const records = await readListings();

      if (mounted) {
        setListings(records);
        setLoading(false);
      }
    };

    window.addEventListener("storage", refreshCurators);
    window.addEventListener("elanCuratorsUpdated", refreshCurators);
    window.addEventListener("elanCuratorListingsUpdated", refreshListings);

    refreshListings();

    return () => {
      mounted = false;

      window.removeEventListener("storage", refreshCurators);
      window.removeEventListener("elanCuratorsUpdated", refreshCurators);
      window.removeEventListener("elanCuratorListingsUpdated", refreshListings);
    };
  }, []);

  const curatorMetrics = useMemo(() => {
    return curators.map((curator) => {
      const curatorId = String(curator.curatorId || "");

      const curatorListings = listings.filter(
        (listing) =>
          getListingCuratorId(listing) === curatorId && curatorId !== "",
      );

      const approved = curatorListings.filter(isApproved).length;
      const rejected = curatorListings.filter(isRejected).length;
      const pending = curatorListings.filter(isPending).length;

      const decisions = approved + rejected;

      const approvalRate =
        decisions > 0 ? Math.round((approved / decisions) * 100) : null;

      return {
        ...curator,
        name: getCuratorName(curator),
        totalListings: curatorListings.length,
        approved,
        rejected,
        pending,
        approvalRate,
        lastActivity: getLatestActivity(curatorListings, curator.registeredAt),
      };
    });
  }, [curators, listings]);

  const filteredMetrics = useMemo(() => {
    const query = search.trim().toLowerCase();

    return curatorMetrics.filter((curator) => {
      const matchesSearch =
        !query ||
        [curator.name, curator.email, curator.curatorId].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query),
        );

      const matchesCurator =
        selectedCuratorId === "all" ||
        String(curator.curatorId || "") === selectedCuratorId;

      return matchesSearch && matchesCurator;
    });
  }, [curatorMetrics, search, selectedCuratorId]);

  const totals = useMemo(() => {
    const approved = listings.filter(isApproved).length;
    const rejected = listings.filter(isRejected).length;
    const pending = listings.filter(isPending).length;

    return {
      curators: curators.length,
      listings: listings.length,
      approved,
      rejected,
      pending,
      unclassified: Math.max(
        listings.length - approved - rejected - pending,
        0,
      ),
    };
  }, [curators, listings]);

  return (
    <div className="cp-workspace">
      <div className="cp-heading">
        <div>
          <span>CURATOR RELATIONS</span>
          <h1>Performance & Activity</h1>
          <p>
            Monitor curator participation, listing submissions and review
            outcomes.
          </p>
        </div>
      </div>

      <div className="cp-notice">
        <strong>Performance information</strong>
        <p>
          These indicators are based on available curator registry and listing
          submission records. Approval rates are calculated from decided
          listings only. They do not measure revenue, customer satisfaction or
          completed transactions.
        </p>
      </div>

      <div className="cp-stats">
        <article>
          <span>Registered Curators</span>
          <strong>{totals.curators}</strong>
        </article>

        <article>
          <span>Total Submissions</span>
          <strong>{totals.listings}</strong>
        </article>

        <article>
          <span>Approved Listings</span>
          <strong>{totals.approved}</strong>
        </article>

        <article>
          <span>Pending Listings</span>
          <strong>{totals.pending}</strong>
        </article>
      </div>

      <section className="cp-panel">
        <div className="cp-panel-heading">
          <div>
            <span>CURATOR ACTIVITY</span>
            <h2>Performance Register</h2>
          </div>

          <small>{filteredMetrics.length} curators</small>
        </div>

        <div className="cp-toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search curator name, email or ID..."
            aria-label="Search curators"
          />

          <select
            value={selectedCuratorId}
            onChange={(event) => setSelectedCuratorId(event.target.value)}
            aria-label="Filter by curator"
          >
            <option value="all">All Curators</option>

            {curators
              .filter(
                (curator) =>
                  curator.curatorId !== undefined &&
                  curator.curatorId !== null &&
                  String(curator.curatorId).trim() !== "",
              )
              .map((curator) => (
                <option
                  key={curator.curatorId}
                  value={String(curator.curatorId)}
                >
                  {getCuratorName(curator)}
                </option>
              ))}
          </select>
        </div>

        {loading ? (
          <div className="cp-empty">
            <p>Loading curator activity...</p>
          </div>
        ) : filteredMetrics.length === 0 ? (
          <div className="cp-empty">
            <span>▥</span>
            <h3>No Curator Activity Found</h3>
            <p>
              Registered curators and their listing submissions will appear here
              when records are available.
            </p>
          </div>
        ) : (
          <div className="cp-table-wrap">
            <table className="cp-table">
              <thead>
                <tr>
                  <th>Curator</th>
                  <th>Total Listings</th>
                  <th>Approved</th>
                  <th>Pending</th>
                  <th>Rejected</th>
                  <th>Approval Rate</th>
                  <th>Last Activity</th>
                </tr>
              </thead>

              <tbody>
                {filteredMetrics.map((curator, index) => (
                  <tr key={curator.curatorId || curator.id || index}>
                    <td>
                      <strong>{curator.name}</strong>
                      <small>{curator.curatorId || "No Curator ID"}</small>
                    </td>

                    <td>{curator.totalListings}</td>
                    <td>{curator.approved}</td>
                    <td>{curator.pending}</td>
                    <td>{curator.rejected}</td>

                    <td>
                      <div className="cp-rate">
                        <div>
                          <span
                            style={{
                              width: `${curator.approvalRate ?? 0}%`,
                            }}
                          />
                        </div>

                        <small>
                          {curator.approvalRate === null
                            ? "N/A"
                            : `${curator.approvalRate}%`}
                        </small>
                      </div>
                    </td>

                    <td>{formatDate(curator.lastActivity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="cp-panel">
        <div className="cp-panel-heading">
          <div>
            <span>ACTIVITY SUMMARY</span>
            <h2>Listing Review Outcomes</h2>
          </div>
        </div>

        <div className="cp-outcome-grid">
          <article>
            <span>Approved</span>
            <strong>{totals.approved}</strong>
          </article>

          <article>
            <span>Rejected</span>
            <strong>{totals.rejected}</strong>
          </article>

          <article>
            <span>Pending Review</span>
            <strong>{totals.pending}</strong>
          </article>

          <article>
            <span>Other / Unclassified</span>
            <strong>{totals.unclassified}</strong>
          </article>
        </div>
      </section>
    </div>
  );
}

export default CuratorPerformance;
