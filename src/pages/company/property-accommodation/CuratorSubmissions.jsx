import { useEffect, useState } from "react";
import "./CuratorSubmissions.css";

import { readProperties, addProperty } from "../../../data/propertyStore";
import { readStays, addStay } from "../../../data/staysStore";
import { readLand, addLand } from "../../../data/landStore";

const DATABASE_NAME = "ElanHomesCuratorDB";
const DATABASE_VERSION = 1;
const STORE_NAME = "listings";
const RECORD_KEY = "allListings";

const CURATOR_REGISTRY_KEY = "elanCurators";

const openCuratorDatabase = () =>
  new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }

    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onsuccess = () => resolve(request.result);

    request.onerror = () =>
      reject(request.error || new Error("Could not open curator records."));

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
  });

const readCuratorSubmissions = async () => {
  const database = await openCuratorDatabase();

  try {
    return await new Promise((resolve, reject) => {
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        resolve([]);
        return;
      }

      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(RECORD_KEY);

      request.onsuccess = () => {
        const result = request.result;
        resolve(Array.isArray(result?.records) ? result.records : []);
      };

      request.onerror = () => {
        reject(request.error || new Error("Could not read submissions."));
      };
    });
  } finally {
    database.close();
  }
};

const saveCuratorSubmissions = async (submissions) => {
  const database = await openCuratorDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).put({
      key: RECORD_KEY,
      records: submissions,
    });

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Could not save the review."));
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error("The review could not be saved."));
    };
  });
};

// Record the listing decision against the curator's registry entry.
// This does not change the curator's account verification status.
const updateCuratorListingReview = (listing, decision, note) => {
  const curatorId = listing.curatorId || listing.ownerId;

  if (!curatorId) {
    return false;
  }

  try {
    const saved = localStorage.getItem(CURATOR_REGISTRY_KEY);
    const curators = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(curators)) {
      return false;
    }

    let matched = false;

    const updatedCurators = curators.map((curator) => {
      if (String(curator.curatorId) !== String(curatorId)) {
        return curator;
      }

      matched = true;

      const previousReviews = Array.isArray(curator.listingReviews)
        ? curator.listingReviews
        : [];

      const listingId = String(listing.id ?? listing.listingId ?? "");

      const reviewRecord = {
        listingId,
        listingTitle:
          listing.title ||
          listing.name ||
          listing.propertyName ||
          "Untitled listing",
        category: getCategory(listing),
        decision,
        reviewNote: note,
        reviewedBy: "Property & Accommodation Department",
        reviewedAt: new Date().toISOString(),
      };

      const existingIndex = previousReviews.findIndex(
        (review) => String(review.listingId) === listingId,
      );

      const updatedReviews = [...previousReviews];

      if (existingIndex >= 0) {
        updatedReviews[existingIndex] = reviewRecord;
      } else {
        updatedReviews.push(reviewRecord);
      }

      return {
        ...curator,
        listingReviews: updatedReviews,
        lastListingReview: reviewRecord,
        updatedAt: new Date().toISOString(),
      };
    });

    if (!matched) {
      return false;
    }

    localStorage.setItem(CURATOR_REGISTRY_KEY, JSON.stringify(updatedCurators));

    window.dispatchEvent(new Event("elanCuratorRegistryUpdated"));

    return true;
  } catch (error) {
    console.error("Unable to update curator listing review:", error);
    return false;
  }
};

const getListingId = (listing) => String(listing.id ?? listing.listingId ?? "");

const getCategory = (listing) => {
  const category = String(
    listing.category || listing.listingType || listing.type || "",
  ).toLowerCase();

  if (
    category.includes("stay") ||
    category.includes("bnb") ||
    category.includes("accommodation")
  ) {
    return "stays";
  }

  if (category.includes("land")) {
    return "land";
  }

  return "properties";
};

const getPhotos = (listing) => {
  const submittedPhotos =
    listing.photos || listing.images || listing.gallery || [];

  if (!Array.isArray(submittedPhotos)) return [];

  return submittedPhotos
    .map((photo) => {
      if (typeof photo === "string") return photo;

      return (
        photo?.url ||
        photo?.dataUrl ||
        photo?.previewUrl ||
        photo?.src ||
        photo?.image ||
        ""
      );
    })
    .filter(Boolean);
};

const getLocation = (listing) => {
  if (typeof listing.location === "string") return listing.location;

  if (listing.location && typeof listing.location === "object") {
    return [
      listing.location.name,
      listing.location.area,
      listing.location.county,
    ]
      .filter(Boolean)
      .join(", ");
  }

  return [listing.area, listing.town, listing.county, listing.region]
    .filter(Boolean)
    .join(", ");
};

const getPrice = (listing) => {
  const value =
    listing.price ?? listing.askingPrice ?? listing.nightlyRate ?? 0;

  const parsed = Number(String(value).replace(/[^0-9.]/g, ""));

  return Number.isFinite(parsed) ? parsed : 0;
};

const getPendingStatus = (listing) => {
  const approval = String(listing.approvalStatus || "").toLowerCase();
  const status = String(listing.status || "").toLowerCase();

  return (
    approval === "pending" ||
    status === "pending verification" ||
    status === "pending"
  );
};

const formatPrice = (listing) => {
  const price = getPrice(listing);

  if (!price) return "Price not provided";

  const suffix = getCategory(listing) === "stays" ? " / night" : "";

  return `KSh ${price.toLocaleString("en-KE")}${suffix}`;
};

const getLandUse = (listing) => {
  const value =
    listing.landUse ||
    listing.landType ||
    listing.plotType ||
    listing.propertyType ||
    "";

  if (value) return value;

  const submittedType = String(listing.type || "").toLowerCase();

  if (submittedType && submittedType !== "land") {
    return listing.type;
  }

  return "Residential";
};

const getLandSize = (listing) =>
  listing.landSize || listing.plotSize || listing.size || listing.area || "";

function CuratorSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeFilter, setActiveFilter] = useState("pending");
  const [reviewNotes, setReviewNotes] = useState({});
  const [processingId, setProcessingId] = useState("");
  const [message, setMessage] = useState("");

  const loadSubmissions = async () => {
    try {
      setLoadError("");
      const records = await readCuratorSubmissions();
      setSubmissions(records);
    } catch (error) {
      setLoadError(error.message || "Unable to load curator submissions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      try {
        const records = await readCuratorSubmissions();

        if (!cancelled) {
          setSubmissions(records);
          setLoadError("");
          setLoading(false);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error.message || "Unable to load curator submissions.");
          setLoading(false);
        }
      }
    };

    const handleRefresh = () => {
      refresh();
    };

    refresh();

    window.addEventListener("elanCuratorListingsUpdated", handleRefresh);
    window.addEventListener("focus", handleRefresh);

    return () => {
      cancelled = true;
      window.removeEventListener("elanCuratorListingsUpdated", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
    };
  }, []);

  const pendingSubmissions = submissions.filter(getPendingStatus);

  const reviewedSubmissions = submissions.filter(
    (listing) => !getPendingStatus(listing),
  );

  const visibleSubmissions =
    activeFilter === "pending"
      ? pendingSubmissions
      : activeFilter === "reviewed"
        ? reviewedSubmissions
        : submissions;

  const handleReview = async (listing, decision) => {
    const id = getListingId(listing);

    if (!id) {
      setMessage("This submission has no listing ID and cannot be reviewed.");
      return;
    }

    const note = (reviewNotes[id] || "").trim();

    if (decision === "rejected" && !note) {
      setMessage("Please provide a reason before rejecting this submission.");
      return;
    }

    setProcessingId(id);
    setMessage("");

    try {
      const category = getCategory(listing);
      const photos = getPhotos(listing);
      const location = getLocation(listing);
      const price = getPrice(listing);

      const title =
        listing.title ||
        listing.name ||
        listing.propertyName ||
        "Untitled submission";

      const curatorId = listing.curatorId || listing.ownerId || null;
      const curatorName = listing.curatorName || listing.ownerName || null;

      // APPROVE PROPERTY FOR SALE
      if (decision === "approved" && category === "properties") {
        const alreadyExists = readProperties().some(
          (property) => String(property.id) === id,
        );

        if (!alreadyExists) {
          addProperty({
            id,
            name: title,
            location,
            region: listing.region || "",
            destination: listing.destination || "",
            type: listing.propertyType || listing.type || "Property",
            price,
            bedrooms: Number(listing.bedrooms) || 0,
            bathrooms: Number(listing.bathrooms) || 0,
            area: listing.floorArea || listing.area || "",
            curatorId,
            curatorName,
            curatorAssigned: true,
            image: photos[0] || "",
            gallery: photos,
            status: "For Sale",
            availabilityStatus: "available",
            approvalStatus: "approved",
            previewListing: false,
            description: listing.description || "",
            amenities: Array.isArray(listing.amenities)
              ? listing.amenities
              : [],
          });
        }
      }

      // APPROVE SHORT-STAY ACCOMMODATION
      if (decision === "approved" && category === "stays") {
        const alreadyExists = readStays().some(
          (stay) => String(stay.id) === id,
        );

        if (!alreadyExists) {
          addStay({
            id,
            name: title,
            location,
            region: listing.region || "",
            destination: listing.destination || "",
            type:
              listing.accommodationType ||
              listing.stayType ||
              listing.propertyType ||
              "Apartment",
            accommodation:
              listing.accommodationType || listing.stayType || "Short Stay",
            price,
            currency: "KES",
            priceUnit: "per night",
            guests: Number(listing.maxGuests || listing.guests) || 1,
            bedrooms: Number(listing.bedrooms) || 0,
            bathrooms: Number(listing.bathrooms) || 0,
            image: photos[0] || "",
            gallery: photos,
            description: listing.description || "",
            amenities: Array.isArray(listing.amenities)
              ? listing.amenities
              : [],
            curatorId,
            curatorName,
            curatorAssigned: true,
            status: "active",
            availabilityStatus: "available",
            approvalStatus: "approved",
            previewListing: false,
          });
        }
      }

      // APPROVE LAND
      if (decision === "approved" && category === "land") {
        const alreadyExists = readLand().some((land) => String(land.id) === id);

        if (!alreadyExists) {
          addLand({
            id,
            title,
            curatorId,
            curatorName,
            curatorAssigned: true,
            region: listing.region || listing.county || "",
            destination: listing.destination || listing.area || "",
            location,
            type: getLandUse(listing),
            landUse: getLandUse(listing),
            price,
            size: getLandSize(listing),
            status: "For Sale",
            availabilityStatus: "available",
            approvalStatus: "approved",
            publicationStatus: "unpublished",
            blockedViewingDates: Array.isArray(listing.blockedViewingDates)
              ? listing.blockedViewingDates
              : [],
            titleDeed: listing.titleDeed || "Not provided",
            ownershipDocuments: listing.ownershipDocuments || "Not provided",
            accessRoad: listing.accessRoad || "Not provided",
            water: listing.water || "Not provided",
            electricity: listing.electricity || "Not provided",
            terrain: listing.terrain || "Not provided",
            image: photos[0] || listing.image || "",
            images:
              photos.length > 0 ? photos : listing.image ? [listing.image] : [],
            description: listing.description || "",
            reviewNote: note,
            approvedAt: new Date().toISOString(),
          });
        }
      }

      // SAVE THE LISTING REVIEW DECISION
      const currentRecords = await readCuratorSubmissions();

      const updatedRecords = currentRecords.map((record) =>
        getListingId(record) === id
          ? {
              ...record,
              status: decision === "approved" ? "Active" : "Rejected",
              approvalStatus: decision,
              reviewNote: note,
              reviewComment: note,
              reviewedAt: new Date().toISOString(),
              reviewedBy: "Property & Accommodation Department",
              previewListing: false,
            }
          : record,
      );

      await saveCuratorSubmissions(updatedRecords);

      // ALSO RECORD THE DECISION IN THE CURATOR REGISTRY.
      // The curator's account verification status is deliberately preserved.
      const registryUpdated = updateCuratorListingReview(
        listing,
        decision,
        note,
      );

      setSubmissions(updatedRecords);
      setReviewNotes((current) => ({ ...current, [id]: "" }));

      window.dispatchEvent(new Event("elanCuratorListingsUpdated"));

      setMessage(
        decision === "approved"
          ? category === "land"
            ? `Land submission approved and added to the central land inventory. It is not yet published on the public website.${registryUpdated ? " The curator registry was also updated." : " The curator registry entry could not be found."}`
            : `Submission approved and added to the official inventory.${registryUpdated ? " The curator registry was also updated." : " The curator registry entry could not be found."}`
          : `Submission rejected. The decision and review note have been recorded.${registryUpdated ? " The curator registry was also updated." : " The curator registry entry could not be found."}`,
      );
    } catch (error) {
      setMessage(error.message || "The review could not be completed.");
    } finally {
      setProcessingId("");
    }
  };

  return (
    <section className="pa-section curator-submissions">
      <div className="pa-section-heading">
        <div>
          <span className="pa-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h2>Curator Submissions</h2>
          <p>
            Review listings submitted by independent ÉLAN HOMES curators before
            they enter the company's official inventory.
          </p>
        </div>

        <button
          type="button"
          className="cs-refresh-button"
          onClick={loadSubmissions}
        >
          Refresh submissions
        </button>
      </div>

      <div className="cs-stat-grid">
        <article className="cs-stat-card">
          <span>Pending Review</span>
          <strong>{pendingSubmissions.length}</strong>
        </article>

        <article className="cs-stat-card">
          <span>Reviewed</span>
          <strong>{reviewedSubmissions.length}</strong>
        </article>

        <article className="cs-stat-card">
          <span>Total Submissions</span>
          <strong>{submissions.length}</strong>
        </article>
      </div>

      <div className="cs-toolbar">
        <div>
          <h3>Listing Review Queue</h3>
          <p>Review the submitted information before making a decision.</p>
        </div>

        <div className="cs-filter-buttons">
          <button
            type="button"
            className={activeFilter === "pending" ? "active" : ""}
            onClick={() => setActiveFilter("pending")}
          >
            Pending ({pendingSubmissions.length})
          </button>

          <button
            type="button"
            className={activeFilter === "reviewed" ? "active" : ""}
            onClick={() => setActiveFilter("reviewed")}
          >
            Reviewed ({reviewedSubmissions.length})
          </button>

          <button
            type="button"
            className={activeFilter === "all" ? "active" : ""}
            onClick={() => setActiveFilter("all")}
          >
            All ({submissions.length})
          </button>
        </div>
      </div>

      {message && <div className="cs-message">{message}</div>}
      {loadError && <div className="cs-error">{loadError}</div>}

      {loading ? (
        <div className="cs-empty-state">Loading curator submissions...</div>
      ) : visibleSubmissions.length === 0 ? (
        <div className="cs-empty-state">
          <h3>
            {activeFilter === "pending"
              ? "No pending submissions"
              : "No submissions to display"}
          </h3>
          <p>
            New curator submissions will appear here when they are saved in the
            shared browser database.
          </p>
        </div>
      ) : (
        <div className="cs-submission-list">
          {visibleSubmissions.map((listing) => {
            const id = getListingId(listing);
            const category = getCategory(listing);
            const photos = getPhotos(listing);
            const isPending = getPendingStatus(listing);

            const title =
              listing.title ||
              listing.name ||
              listing.propertyName ||
              "Untitled submission";

            return (
              <article className="cs-submission-card" key={id}>
                <div className="cs-card-header">
                  <div>
                    <span className="cs-category">
                      {category === "properties"
                        ? "PROPERTY FOR SALE"
                        : category === "stays"
                          ? "SHORT-STAY ACCOMMODATION"
                          : "LAND LISTING"}
                    </span>

                    <h3>{title}</h3>
                    <p>{getLocation(listing) || "Location not provided"}</p>
                  </div>

                  <span
                    className={`cs-status ${
                      isPending
                        ? "pending"
                        : String(listing.approvalStatus).toLowerCase() ===
                            "approved"
                          ? "approved"
                          : "rejected"
                    }`}
                  >
                    {isPending
                      ? "Pending Review"
                      : listing.approvalStatus === "approved"
                        ? "Approved"
                        : "Rejected"}
                  </span>
                </div>

                {photos.length > 0 && (
                  <div className="cs-photo-grid">
                    {photos.slice(0, 4).map((photo, index) => (
                      <img
                        key={`${id}-photo-${index}`}
                        src={photo}
                        alt={`${title} submission ${index + 1}`}
                      />
                    ))}
                  </div>
                )}

                <div className="cs-details-grid">
                  <div>
                    <span>Submitted Price</span>
                    <strong>{formatPrice(listing)}</strong>
                  </div>

                  <div>
                    <span>Curator</span>
                    <strong>
                      {listing.curatorName ||
                        listing.ownerName ||
                        "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <span>Listing Category</span>
                    <strong>
                      {category === "properties"
                        ? "Property"
                        : category === "stays"
                          ? "Stay"
                          : "Land"}
                    </strong>
                  </div>

                  <div>
                    <span>Submission ID</span>
                    <strong>{id || "Not available"}</strong>
                  </div>
                </div>

                {listing.description && (
                  <div className="cs-description">
                    <span>Description</span>
                    <p>{listing.description}</p>
                  </div>
                )}

                {listing.reviewNote && (
                  <div className="cs-review-note">
                    <strong>Company review note</strong>
                    <p>{listing.reviewNote}</p>

                    {listing.reviewedAt && (
                      <small>
                        Reviewed {new Date(listing.reviewedAt).toLocaleString()}
                      </small>
                    )}
                  </div>
                )}

                {isPending && (
                  <div className="cs-review-actions">
                    <label htmlFor={`review-note-${id}`}>
                      Review note
                      <textarea
                        id={`review-note-${id}`}
                        value={reviewNotes[id] || ""}
                        onChange={(event) =>
                          setReviewNotes((current) => ({
                            ...current,
                            [id]: event.target.value,
                          }))
                        }
                        placeholder="Add feedback or the reason for rejection..."
                        rows={3}
                      />
                    </label>

                    <div className="cs-action-buttons">
                      <button
                        type="button"
                        className="cs-reject-button"
                        disabled={processingId === id}
                        onClick={() => handleReview(listing, "rejected")}
                      >
                        Reject Submission
                      </button>

                      <button
                        type="button"
                        className="cs-approve-button"
                        disabled={processingId === id}
                        onClick={() => handleReview(listing, "approved")}
                      >
                        {processingId === id
                          ? "Processing..."
                          : "Approve Listing"}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="cs-demo-notice">
        <strong>Development note:</strong> This review workspace currently reads
        the curator's IndexedDB records in this browser. It does not yet
        transfer submissions between separate employee or curator accounts or
        devices. Secure shared access will be implemented during backend
        development.
      </div>
    </section>
  );
}

export default CuratorSubmissions;
