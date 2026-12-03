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
  ).toLowerCase();

const getListingCuratorId = (listing) =>
  listing.curatorId || listing.ownerId || "";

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

const readListings = () =>
  new Promise((resolve) => {
    if (!window.indexedDB) {
      resolve([]);
      return;
    }

    const request = window.indexedDB.open(DATABASE_NAME);

    request.onerror = () => resolve([]);
    request.onupgradeneeded = () => resolve([]);

    request.onsuccess = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(LISTINGS_STORE)) {
        database.close();
        resolve([]);
        return;
      }

      try {
        const transaction = database.transaction(LISTINGS_STORE, "readonly");
        const store = transaction.objectStore(LISTINGS_STORE);
        const recordRequest = store.get(LISTINGS_RECORD_KEY);

        recordRequest.onsuccess = () => {
          const result = recordRequest.result;
          const records = Array.isArray(result?.records) ? result.records : [];

          database.close();
          resolve(records);
        };

        recordRequest.onerror = () => {
          database.close();
          resolve([]);
        };
      } catch {
        database.close();
        resolve([]);
      }
    };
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
      if (mounted) setCurators(readCurators());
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
      const curatorListings = listings.filter(
        (listing) => getListingCuratorId(listing) === curator.curatorId,
      );

      const approved = curatorListings.filter((listing) =>
        ["approved", "published", "active"].includes(getListingStatus(listing)),
      ).length;

      const rejected = curatorListings.filter((listing) =>
        ["rejected", "declined"].includes(getListingStatus(listing)),
      ).length;

      const pending = curatorListings.filter((listing) =>
        ["pending", "submitted", "under review", "pending review"].includes(
          getListingStatus(listing),
        ),
      ).length;

      const decisions = approved + rejected;
      const approvalRate =
        decisions > 0 ? Math.round((approved / decisions) * 100) : 0;

      return {
        ...curator,
        name: getCuratorName(curator),
        totalListings: curatorListings.length,
        approved,
        rejected,
        pending,
        approvalRate,
        lastActivity:
          curatorListings
            .map(
              (listing) =>
                listing.updatedAt || listing.submittedAt || listing.createdAt,
            )
            .filter(Boolean)
            .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ||
          curator.registeredAt,
      };
    });
  }, [curators, listings]);

  const filteredMetrics = curatorMetrics.filter((curator) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      [curator.name, curator.email, curator.curatorId].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
      );

    const matchesCurator =
      selectedCuratorId === "all" || curator.curatorId === selectedCuratorId;

    return matchesSearch && matchesCurator;
  });

  const totals = useMemo(
    () => ({
      curators: curators.length,
      listings: listings.length,
      approved: listings.filter((listing) =>
        ["approved", "published", "active"].includes(getListingStatus(listing)),
      ).length,
      pending: listings.filter((listing) =>
        ["pending", "submitted", "under review", "pending review"].includes(
          getListingStatus(listing),
        ),
      ).length,
    }),
    [curators, listings],
  );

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
          submission records. They do not measure revenue, customer satisfaction
          or completed transactions unless those records are connected
          separately.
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
              .filter((curator) => curator.curatorId)
              .map((curator) => (
                <option key={curator.curatorId} value={curator.curatorId}>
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
                              width: `${curator.approvalRate}%`,
                            }}
                          />
                        </div>
                        <small>{curator.approvalRate}%</small>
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
            <span>Pending Review</span>
            <strong>{totals.pending}</strong>
          </article>

          <article>
            <span>Other / Unclassified</span>
            <strong>
              {Math.max(totals.listings - totals.approved - totals.pending, 0)}
            </strong>
          </article>
        </div>
      </section>
    </div>
  );
}

export default CuratorPerformance;
