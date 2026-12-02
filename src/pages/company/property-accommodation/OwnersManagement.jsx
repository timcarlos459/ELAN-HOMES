import { useEffect, useMemo, useState } from "react";
import "./OwnersManagement.css";

const CURATOR_REGISTRY_KEY = "elanCurators";
const LISTINGS_DB = "ElanHomesCuratorDB";
const LISTINGS_STORE = "listings";
const LISTINGS_RECORD_KEY = "allListings";

const readCurators = () => {
  try {
    const saved = localStorage.getItem(CURATOR_REGISTRY_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const normalizeStatus = (status) => {
  const value = String(status || "not_submitted")
    .toLowerCase()
    .replaceAll(" ", "_");

  const labels = {
    not_submitted: "Not Submitted",
    draft: "Draft",
    pending: "Pending",
    under_review: "Under Review",
    approved: "Approved",
    active: "Approved",
    rejected: "Rejected",
    suspended: "Suspended",
  };

  return labels[value] || "Not Submitted";
};

const normalizeCategories = (categories) => {
  if (!Array.isArray(categories)) return [];

  return categories.map((category) => {
    const value = String(category).toLowerCase();

    if (value === "properties") return "Properties";
    if (value === "stays") return "Stays";
    if (value === "land") return "Land";

    return String(category);
  });
};

const getCuratorProfile = (curator) => {
  const profile = curator.profile || {};

  return {
    firstName: profile.firstName || "",
    lastName: profile.lastName || "",
    email: profile.email || curator.email || "",
    phone: profile.phone || curator.phone || "",
    businessName: profile.businessName || "",
    businessType: profile.businessType || "",
    county: profile.county || "",
    town: profile.town || "",
    description: profile.description || "",
    categories: normalizeCategories(profile.categories || curator.categories),
  };
};

const openListingsDatabase = () =>
  new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is not available."));
      return;
    }

    const request = window.indexedDB.open(LISTINGS_DB, 1);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);

    request.onblocked = () => {
      reject(new Error("The curator listings database is blocked."));
    };
  });

const readCuratorListings = async () => {
  const db = await openListingsDatabase();

  try {
    if (!db.objectStoreNames.contains(LISTINGS_STORE)) {
      return [];
    }

    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(LISTINGS_STORE, "readonly");
      const request = transaction
        .objectStore(LISTINGS_STORE)
        .get(LISTINGS_RECORD_KEY);

      request.onsuccess = () => {
        resolve(
          Array.isArray(request.result?.records) ? request.result.records : [],
        );
      };

      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
};

const getListingId = (listing) => String(listing.id ?? listing.listingId ?? "");

const getListingTitle = (listing) =>
  listing.title || listing.name || listing.propertyName || "Untitled listing";

const getListingCategory = (listing) => {
  const category = String(
    listing.category || listing.listingType || listing.type || "",
  ).toLowerCase();

  if (
    category.includes("stay") ||
    category.includes("bnb") ||
    category.includes("accommodation")
  ) {
    return "Short Stay";
  }

  if (category.includes("land")) return "Land";

  return "Property for Sale";
};

const getListingReviewStatus = (listing) => {
  const approval = String(
    listing.approvalStatus || listing.status || "",
  ).toLowerCase();

  if (approval.includes("approved") || approval === "active") {
    return "Approved";
  }

  if (approval.includes("rejected")) return "Rejected";

  return "Pending Review";
};

const getReviewStatusClass = (status) =>
  String(status || "pending")
    .toLowerCase()
    .replaceAll(" ", "-");

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
};

function OwnersManagement() {
  const [curators, setCurators] = useState(readCurators);
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedCuratorId, setSelectedCuratorId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [loadingListings, setLoadingListings] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const refreshCuratorRecords = () => {
      if (isMounted) {
        setCurators(readCurators());
      }
    };

    const refreshListingRecords = async () => {
      try {
        const records = await readCuratorListings();

        if (isMounted) {
          setListings(records);
          setFeedback("");
        }
      } catch (error) {
        console.error("Unable to read curator listings:", error);

        if (isMounted) {
          setFeedback(
            "Curator listing records could not be loaded. Please try refreshing.",
          );
        }
      } finally {
        if (isMounted) {
          setLoadingListings(false);
        }
      }
    };

    refreshCuratorRecords();
    refreshListingRecords();

    window.addEventListener("storage", refreshCuratorRecords);
    window.addEventListener(
      "elanCuratorApplicationUpdated",
      refreshCuratorRecords,
    );
    window.addEventListener(
      "elanCuratorRegistryUpdated",
      refreshCuratorRecords,
    );
    window.addEventListener(
      "elanCuratorListingsUpdated",
      refreshListingRecords,
    );

    window.addEventListener("focus", refreshListingRecords);

    return () => {
      isMounted = false;

      window.removeEventListener("storage", refreshCuratorRecords);
      window.removeEventListener(
        "elanCuratorApplicationUpdated",
        refreshCuratorRecords,
      );
      window.removeEventListener(
        "elanCuratorRegistryUpdated",
        refreshCuratorRecords,
      );
      window.removeEventListener(
        "elanCuratorListingsUpdated",
        refreshListingRecords,
      );
      window.removeEventListener("focus", refreshListingRecords);
    };
  }, []);

  const enrichedCurators = useMemo(() => {
    return curators.map((curator) => {
      const profile = getCuratorProfile(curator);
      const curatorId = String(curator.curatorId || curator.id || "");

      const curatorListings = listings.filter((listing) => {
        const listingCuratorId = String(
          listing.curatorId || listing.ownerId || "",
        );

        return listingCuratorId === curatorId;
      });

      return {
        ...curator,
        curatorId,
        profile,
        curatorName:
          curator.curatorName ||
          `${profile.firstName} ${profile.lastName}`.trim() ||
          "Unnamed Curator",
        status: normalizeStatus(curator.status),
        listings: curatorListings,
        listingReviews: Array.isArray(curator.listingReviews)
          ? curator.listingReviews
          : [],
      };
    });
  }, [curators, listings]);

  const filteredCurators = useMemo(() => {
    const query = search.trim().toLowerCase();

    return enrichedCurators.filter((curator) => {
      const matchesSearch =
        !query ||
        [
          curator.curatorName,
          curator.curatorId,
          curator.profile.email,
          curator.profile.phone,
          curator.profile.businessName,
          curator.profile.county,
          curator.profile.town,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);

      const matchesFilter = filter === "All" || curator.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [enrichedCurators, search, filter]);

  const approvedCount = enrichedCurators.filter(
    (curator) => curator.status === "Approved",
  ).length;

  const pendingCount = enrichedCurators.filter(
    (curator) =>
      curator.status === "Pending" || curator.status === "Under Review",
  ).length;

  const totalListings = enrichedCurators.reduce(
    (total, curator) => total + curator.listings.length,
    0,
  );

  return (
    <div className="owners-management">
      <div className="owners-heading">
        <div>
          <span>PROPERTY & ACCOMMODATION</span>
          <h2>Curator Management</h2>
          <p>
            View registered ÉLAN HOMES curators, their profiles, verification
            status and submitted listings.
          </p>
        </div>
      </div>

      <div className="owners-stats">
        <div>
          <span>Registered Curators</span>
          <strong>{curators.length}</strong>
        </div>

        <div>
          <span>Approved Curators</span>
          <strong>{approvedCount}</strong>
        </div>

        <div>
          <span>Pending Review</span>
          <strong>{pendingCount}</strong>
        </div>

        <div>
          <span>Submitted Listings</span>
          <strong>{totalListings}</strong>
        </div>
      </div>

      {feedback && (
        <div className="owners-feedback" role="status">
          {feedback}
          <button type="button" onClick={() => setFeedback("")}>
            Dismiss
          </button>
        </div>
      )}

      <div className="owners-toolbar">
        <input
          type="search"
          placeholder="Search by name, Curator ID, email, phone or location..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option>All</option>
          <option>Not Submitted</option>
          <option>Draft</option>
          <option>Pending</option>
          <option>Under Review</option>
          <option>Approved</option>
          <option>Rejected</option>
          <option>Suspended</option>
        </select>
      </div>

      <div className="owners-list">
        {filteredCurators.length === 0 ? (
          <div className="owners-empty">
            <h3>No registered curators found</h3>
            <p>
              Curators who register through the ÉLAN HOMES Curator Portal will
              appear here.
            </p>
          </div>
        ) : (
          filteredCurators.map((curator) => {
            const isSelected = selectedCuratorId === curator.curatorId;

            return (
              <article className="owner-card" key={curator.curatorId}>
                <div className="owner-card-main">
                  <div>
                    <span className="owner-type">
                      {curator.profile.businessType || "Curator"}
                    </span>

                    <h3>{curator.curatorName}</h3>

                    <p>
                      {curator.profile.town || "Town not provided"}
                      {curator.profile.county
                        ? `, ${curator.profile.county}`
                        : ""}
                    </p>
                  </div>

                  <span
                    className={`owner-verification owner-${curator.status
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {curator.status}
                  </span>
                </div>

                <div className="owner-contact">
                  <p>
                    <strong>Curator ID:</strong>{" "}
                    {curator.curatorId || "Not assigned"}
                  </p>

                  <p>
                    <strong>Email:</strong>{" "}
                    {curator.profile.email || "Not provided"}
                  </p>

                  <p>
                    <strong>Phone:</strong>{" "}
                    {curator.profile.phone || "Not provided"}
                  </p>

                  <p>
                    <strong>Business:</strong>{" "}
                    {curator.profile.businessName || "Not provided"}
                  </p>

                  <p>
                    <strong>Registration:</strong>{" "}
                    {formatDate(curator.registeredAt)}
                  </p>

                  <p>
                    <strong>Submitted Listings:</strong>{" "}
                    {curator.listings.length}
                  </p>
                </div>

                <div className="owner-contact">
                  <strong>Listing Categories:</strong>
                  <p>
                    {curator.profile.categories.length
                      ? curator.profile.categories.join(", ")
                      : "Not selected"}
                  </p>
                </div>

                <div className="owner-card-actions">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCuratorId(
                        isSelected ? null : curator.curatorId,
                      )
                    }
                  >
                    {isSelected ? "Hide Details" : "View Curator Details"}
                  </button>
                </div>

                {isSelected && (
                  <div className="owner-notes">
                    <h4>Curator Profile</h4>

                    <p>
                      <strong>Business type:</strong>{" "}
                      {curator.profile.businessType || "Not provided"}
                    </p>

                    <p>
                      <strong>Operating location:</strong>{" "}
                      {[curator.profile.town, curator.profile.county]
                        .filter(Boolean)
                        .join(", ") || "Not provided"}
                    </p>

                    <p>
                      <strong>Business description:</strong>{" "}
                      {curator.profile.description || "Not provided"}
                    </p>

                    <h4>Submitted Listings & Review Decisions</h4>

                    {loadingListings ? (
                      <p>Loading listing records...</p>
                    ) : curator.listings.length === 0 ? (
                      <p>No listing submissions found for this curator.</p>
                    ) : (
                      curator.listings.map((listing) => {
                        const listingId = getListingId(listing);

                        const review = curator.listingReviews.find(
                          (item) => String(item.listingId) === listingId,
                        );

                        const status = getListingReviewStatus(listing);

                        return (
                          <div
                            className="curator-listing-review"
                            key={
                              listingId ||
                              `${curator.curatorId}-${getListingTitle(listing)}`
                            }
                          >
                            <div className="curator-listing-review-header">
                              <div>
                                <strong>{getListingTitle(listing)}</strong>
                                <p>{getListingCategory(listing)}</p>
                              </div>

                              <span
                                className={`curator-review-status ${getReviewStatusClass(
                                  status,
                                )}`}
                              >
                                {status}
                              </span>
                            </div>

                            <p>
                              <strong>Listing ID:</strong>{" "}
                              {listingId || "Not available"}
                            </p>

                            <p>
                              <strong>Submitted:</strong>{" "}
                              {formatDate(listing.createdAt)}
                            </p>

                            {(listing.reviewNote ||
                              listing.reviewComment ||
                              review?.reviewNote) && (
                              <p>
                                <strong>Company review note:</strong>{" "}
                                {listing.reviewNote ||
                                  listing.reviewComment ||
                                  review.reviewNote}
                              </p>
                            )}

                            {(listing.reviewedBy || review?.reviewedBy) && (
                              <p>
                                <strong>Reviewed by:</strong>{" "}
                                {listing.reviewedBy || review.reviewedBy}
                              </p>
                            )}

                            {(listing.reviewedAt || review?.reviewedAt) && (
                              <p>
                                <strong>Reviewed on:</strong>{" "}
                                {formatDate(
                                  listing.reviewedAt || review.reviewedAt,
                                )}
                              </p>
                            )}
                          </div>
                        );
                      })
                    )}

                    <h4>Review History</h4>

                    {curator.listingReviews.length === 0 ? (
                      <p>No company listing review decisions recorded yet.</p>
                    ) : (
                      curator.listingReviews.map((review, index) => (
                        <div
                          className="curator-listing-review"
                          key={`${review.listingId || "review"}-${index}`}
                        >
                          <div className="curator-listing-review-header">
                            <strong>
                              {review.listingTitle || "Listing review"}
                            </strong>

                            <span
                              className={`curator-review-status ${getReviewStatusClass(
                                review.decision || "pending",
                              )}`}
                            >
                              {review.decision || "Pending"}
                            </span>
                          </div>

                          <p>
                            <strong>Listing ID:</strong>{" "}
                            {review.listingId || "Not available"}
                          </p>

                          <p>
                            <strong>Category:</strong>{" "}
                            {review.category || "Not provided"}
                          </p>

                          <p>
                            <strong>Review note:</strong>{" "}
                            {review.reviewNote || "No review note"}
                          </p>

                          <p>
                            <strong>Reviewed by:</strong>{" "}
                            {review.reviewedBy || "Not recorded"}
                          </p>

                          <p>
                            <strong>Reviewed on:</strong>{" "}
                            {formatDate(review.reviewedAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      <p className="curator-management-note">
        Curator accounts and profile information are managed through the Curator
        Portal. This department view does not create or delete curator accounts.
        Records currently use browser storage and will require backend
        synchronization for company-wide access.
      </p>
    </div>
  );
}

export default OwnersManagement;
