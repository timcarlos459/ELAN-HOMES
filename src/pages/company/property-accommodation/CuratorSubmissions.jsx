import { useEffect, useMemo, useState } from "react";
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

      transaction.onerror = () => {
        reject(transaction.error || new Error("Could not read submissions."));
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

const getListingId = (listing) =>
  String(listing?.id ?? listing?.listingId ?? "").trim();

const getCategory = (listing) => {
  const explicitCategory = String(
    listing?.category || listing?.listingType || "",
  ).toLowerCase();

  if (
    explicitCategory.includes("stay") ||
    explicitCategory.includes("bnb") ||
    explicitCategory.includes("accommodation") ||
    explicitCategory.includes("short")
  ) {
    return "stays";
  }

  if (explicitCategory.includes("land")) {
    return "land";
  }

  if (
    explicitCategory.includes("property") ||
    explicitCategory.includes("sale") ||
    explicitCategory.includes("real estate")
  ) {
    return "properties";
  }

  const type = String(listing?.type || "").toLowerCase();

  if (
    type.includes("stay") ||
    type.includes("bnb") ||
    type.includes("accommodation") ||
    type.includes("short stay")
  ) {
    return "stays";
  }

  if (type.includes("land")) {
    return "land";
  }

  // Recognise common accommodation records when the explicit category
  // field was not included in the curator submission.
  if (
    listing?.nightlyRate !== undefined ||
    listing?.maxGuests !== undefined ||
    listing?.checkIn !== undefined ||
    listing?.checkOut !== undefined
  ) {
    return "stays";
  }

  return "properties";
};

const getReviewStatus = (listing) => {
  const approval = String(listing?.approvalStatus || "").toLowerCase();
  const status = String(listing?.status || "").toLowerCase();

  if (approval === "approved" || status === "active") {
    return "approved";
  }

  if (
    approval === "rejected" ||
    status === "rejected" ||
    status === "declined"
  ) {
    return "rejected";
  }

  if (
    approval === "pending" ||
    status === "pending" ||
    status === "pending verification" ||
    status === "submitted"
  ) {
    return "pending";
  }

  return "draft";
};

const getPhotos = (listing) => {
  const submittedPhotos =
    listing?.photos || listing?.images || listing?.gallery || [];

  if (!Array.isArray(submittedPhotos)) return [];

  return [
    ...new Set(
      submittedPhotos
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
        .filter(Boolean),
    ),
  ];
};

const getLocation = (listing) => {
  if (typeof listing?.location === "string") {
    return listing.location.trim();
  }

  if (listing?.location && typeof listing.location === "object") {
    return [
      listing.location.name,
      listing.location.area,
      listing.location.county,
    ]
      .filter(Boolean)
      .join(", ");
  }

  return [listing?.area, listing?.town, listing?.county, listing?.region]
    .filter(Boolean)
    .join(", ");
};

const getPrice = (listing) => {
  const value =
    listing?.price ?? listing?.askingPrice ?? listing?.nightlyRate ?? 0;

  const parsed = Number(String(value).replace(/[^0-9.]/g, ""));

  return Number.isFinite(parsed) ? parsed : 0;
};

const getTitle = (listing) =>
  listing?.title ||
  listing?.name ||
  listing?.propertyName ||
  "Untitled submission";

const getCuratorId = (listing) =>
  listing?.curatorId || listing?.ownerId || null;

const getCuratorName = (listing) =>
  listing?.curatorName || listing?.ownerName || null;

const formatPrice = (listing) => {
  const price = getPrice(listing);

  if (!price) return "Price not provided";

  const suffix = getCategory(listing) === "stays" ? " / night" : "";

  return `KSh ${price.toLocaleString("en-KE")}${suffix}`;
};

const getLandUse = (listing) => {
  const value =
    listing?.landUse ||
    listing?.landType ||
    listing?.plotType ||
    listing?.propertyType ||
    "";

  if (value) return value;

  const submittedType = String(listing?.type || "").toLowerCase();

  if (submittedType && submittedType !== "land") {
    return listing.type;
  }

  return "Residential";
};

const getLandSize = (listing) =>
  listing?.landSize ||
  listing?.plotSize ||
  listing?.size ||
  listing?.area ||
  "";

const validateSubmission = (listing) => {
  if (!getListingId(listing)) {
    return "This submission has no listing ID.";
  }

  if (!getTitle(listing) || getTitle(listing) === "Untitled submission") {
    return "The listing needs a title before it can be approved.";
  }

  if (!getLocation(listing)) {
    return "The listing needs a location before it can be approved.";
  }

  if (getPrice(listing) <= 0) {
    return "The listing must have a valid price greater than zero.";
  }

  if (!getCuratorId(listing)) {
    return "The curator ID is missing. Confirm the submitting curator before approving.";
  }

  return "";
};

// Records the listing decision against the curator's registry entry.
// It does not change the curator's account verification status.
const updateCuratorListingReview = (listing, decision, note) => {
  const curatorId = getCuratorId(listing);

  if (!curatorId) return false;

  try {
    const saved = localStorage.getItem(CURATOR_REGISTRY_KEY);
    const curators = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(curators)) return false;

    let matched = false;

    const listingId = getListingId(listing);

    const reviewRecord = {
      listingId,
      listingTitle: getTitle(listing),
      category: getCategory(listing),
      decision,
      reviewNote: note,
      reviewedBy: "Property & Accommodation Department",
      reviewedAt: new Date().toISOString(),
    };

    const updatedCurators = curators.map((curator) => {
      if (String(curator.curatorId) !== String(curatorId)) {
        return curator;
      }

      matched = true;

      const previousReviews = Array.isArray(curator.listingReviews)
        ? curator.listingReviews
        : [];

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

    if (!matched) return false;

    localStorage.setItem(CURATOR_REGISTRY_KEY, JSON.stringify(updatedCurators));

    window.dispatchEvent(new Event("elanCuratorRegistryUpdated"));

    return true;
  } catch (error) {
    console.error("Unable to update curator listing review:", error);
    return false;
  }
};

const ensureNotAlreadyPublished = (records, id, category) => {
  const existing = records.find((record) => String(record.id) === String(id));

  if (!existing) return false;

  if (String(existing.approvalStatus || "").toLowerCase() !== "approved") {
    throw new Error(
      `A ${category} record with this ID already exists but is not approved. Resolve the existing inventory record before approving this submission.`,
    );
  }

  return true;
};

const publishProperty = (listing, id, title, location, price, photos) => {
  const alreadyPublished = ensureNotAlreadyPublished(
    readProperties(),
    id,
    "property",
  );

  if (alreadyPublished) return "already";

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
    curatorId: getCuratorId(listing),
    curatorName: getCuratorName(listing),
    curatorAssigned: true,
    image: photos[0] || "",
    gallery: photos,
    status: "For Sale",
    availabilityStatus: "available",
    approvalStatus: "approved",
    previewListing: false,
    description: listing.description || "",
    amenities: Array.isArray(listing.amenities) ? listing.amenities : [],
  });

  return "added";
};

const publishStay = (listing, id, title, location, price, photos) => {
  const alreadyPublished = ensureNotAlreadyPublished(readStays(), id, "stay");

  if (alreadyPublished) return "already";

  const guestsValue = listing.maxGuests ?? listing.guests;
  const guests =
    guestsValue === "" || guestsValue === undefined || guestsValue === null
      ? null
      : Number(guestsValue);

  if (guests !== null && (!Number.isInteger(guests) || guests < 1)) {
    throw new Error("Maximum guest capacity must be a valid whole number.");
  }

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
    guests,
    bedrooms: Number(listing.bedrooms) || 0,
    bathrooms: Number(listing.bathrooms) || 0,
    image: photos[0] || "",
    gallery: photos,
    description: listing.description || "",
    amenities: Array.isArray(listing.amenities) ? listing.amenities : [],
    curatorId: getCuratorId(listing),
    curatorName: getCuratorName(listing),
    curatorAssigned: true,
    status: "active",
    availabilityStatus: "available",
    approvalStatus: "approved",
    previewListing: false,
    createdAt: new Date().toISOString(),
  });

  return "added";
};

const publishLandListing = (
  listing,
  id,
  title,
  location,
  price,
  photos,
  note,
) => {
  const alreadyPublished = ensureNotAlreadyPublished(readLand(), id, "land");

  if (alreadyPublished) return "already";

  addLand({
    id,
    title,
    curatorId: getCuratorId(listing),
    curatorName: getCuratorName(listing),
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
    images: photos.length ? photos : listing.image ? [listing.image] : [],
    description: listing.description || "",
    reviewNote: note,
    approvedAt: new Date().toISOString(),
  });

  return "added";
};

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

    const handleRefresh = () => refresh();

    refresh();

    window.addEventListener("elanCuratorListingsUpdated", handleRefresh);
    window.addEventListener("focus", handleRefresh);

    return () => {
      cancelled = true;
      window.removeEventListener("elanCuratorListingsUpdated", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
    };
  }, []);

  const pendingSubmissions = useMemo(
    () =>
      submissions.filter((listing) => getReviewStatus(listing) === "pending"),
    [submissions],
  );

  const draftSubmissions = useMemo(
    () => submissions.filter((listing) => getReviewStatus(listing) === "draft"),
    [submissions],
  );

  const reviewedSubmissions = useMemo(
    () =>
      submissions.filter((listing) =>
        ["approved", "rejected"].includes(getReviewStatus(listing)),
      ),
    [submissions],
  );

  const visibleSubmissions = useMemo(() => {
    if (activeFilter === "pending") return pendingSubmissions;
    if (activeFilter === "draft") return draftSubmissions;
    if (activeFilter === "reviewed") return reviewedSubmissions;
    return submissions;
  }, [
    activeFilter,
    pendingSubmissions,
    draftSubmissions,
    reviewedSubmissions,
    submissions,
  ]);

  const handleReview = async (listing, decision) => {
    const id = getListingId(listing);

    if (!id) {
      setMessage("This submission has no listing ID and cannot be reviewed.");
      return;
    }

    if (getReviewStatus(listing) !== "pending") {
      setMessage("Only pending submissions can be reviewed here.");
      return;
    }

    if (processingId) return;

    const note = (reviewNotes[id] || "").trim();

    if (decision === "rejected" && !note) {
      setMessage("Please provide a reason before rejecting this submission.");
      return;
    }

    if (!["approved", "rejected"].includes(decision)) {
      setMessage("Invalid review decision.");
      return;
    }

    if (decision === "approved") {
      const validationMessage = validateSubmission(listing);

      if (validationMessage) {
        setMessage(validationMessage);
        return;
      }
    }

    setProcessingId(id);
    setMessage("");

    try {
      const category = getCategory(listing);
      const photos = getPhotos(listing);
      const location = getLocation(listing);
      const price = getPrice(listing);
      const title = getTitle(listing);

      let inventoryResult = "not-applicable";

      if (decision === "approved") {
        if (category === "properties") {
          inventoryResult = publishProperty(
            listing,
            id,
            title,
            location,
            price,
            photos,
          );
        } else if (category === "stays") {
          inventoryResult = publishStay(
            listing,
            id,
            title,
            location,
            price,
            photos,
          );
        } else if (category === "land") {
          inventoryResult = publishLandListing(
            listing,
            id,
            title,
            location,
            price,
            photos,
            note,
          );
        }
      }

      // Re-read the latest records before updating the submission.
      const currentRecords = await readCuratorSubmissions();

      const currentSubmission = currentRecords.find(
        (record) => getListingId(record) === id,
      );

      if (
        !currentSubmission ||
        getReviewStatus(currentSubmission) !== "pending"
      ) {
        throw new Error(
          "This submission has changed or has already been reviewed. Refresh the review queue.",
        );
      }

      const reviewedAt = new Date().toISOString();

      const updatedRecords = currentRecords.map((record) =>
        getListingId(record) === id
          ? {
              ...record,
              status: decision === "approved" ? "Active" : "Rejected",
              approvalStatus: decision,
              reviewNote: note,
              reviewComment: note,
              reviewedAt,
              reviewedBy: "Property & Accommodation Department",
              previewListing: false,
            }
          : record,
      );

      await saveCuratorSubmissions(updatedRecords);

      const registryUpdated = updateCuratorListingReview(
        listing,
        decision,
        note,
      );

      setSubmissions(updatedRecords);
      setReviewNotes((current) => ({ ...current, [id]: "" }));

      window.dispatchEvent(new Event("elanCuratorListingsUpdated"));

      if (decision === "rejected") {
        setMessage(
          `Submission rejected. The decision and review note have been recorded.${
            registryUpdated
              ? " The curator registry was also updated."
              : " The curator registry entry could not be found or updated."
          }`,
        );
      } else {
        const inventoryMessage =
          inventoryResult === "already"
            ? " The matching approved listing was already in the official inventory."
            : " The listing was added to the official inventory.";

        setMessage(
          category === "land"
            ? `Land submission approved.${inventoryMessage} It remains unpublished until the separate land publication process is completed.${
                registryUpdated
                  ? " The curator registry was also updated."
                  : " The curator registry entry could not be found or updated."
              }`
            : `Submission approved.${inventoryMessage}${
                registryUpdated
                  ? " The curator registry was also updated."
                  : " The curator registry entry could not be found or updated."
              }`,
        );
      }
    } catch (error) {
      console.error("Curator submission review failed:", error);
      setMessage(
        error.message ||
          "The review could not be completed. Refresh and check the inventory before trying again.",
      );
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
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh submissions"}
        </button>
      </div>

      <div className="cs-stat-grid">
        <article className="cs-stat-card">
          <span>Pending Review</span>
          <strong>{pendingSubmissions.length}</strong>
        </article>

        <article className="cs-stat-card">
          <span>Drafts</span>
          <strong>{draftSubmissions.length}</strong>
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
            className={activeFilter === "draft" ? "active" : ""}
            onClick={() => setActiveFilter("draft")}
          >
            Drafts ({draftSubmissions.length})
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

      {message && (
        <div className="cs-message" role="status">
          {message}
        </div>
      )}

      {loadError && (
        <div className="cs-error" role="alert">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="cs-empty-state">Loading curator submissions...</div>
      ) : visibleSubmissions.length === 0 ? (
        <div className="cs-empty-state">
          <h3>
            {activeFilter === "pending"
              ? "No pending submissions"
              : activeFilter === "draft"
                ? "No draft submissions"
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
            const reviewStatus = getReviewStatus(listing);
            const isPending = reviewStatus === "pending";
            const title = getTitle(listing);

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

                  <span className={`cs-status ${reviewStatus}`}>
                    {reviewStatus === "pending"
                      ? "Pending Review"
                      : reviewStatus === "approved"
                        ? "Approved"
                        : reviewStatus === "rejected"
                          ? "Rejected"
                          : "Draft"}
                  </span>
                </div>

                {photos.length > 0 && (
                  <div className="cs-photo-grid">
                    {photos.slice(0, 4).map((photo, index) => (
                      <img
                        key={`${id}-photo-${index}`}
                        src={photo}
                        alt={`${title} submission ${index + 1}`}
                        loading="lazy"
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
                    <strong>{getCuratorName(listing) || "Not provided"}</strong>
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
                        disabled={Boolean(processingId)}
                        onClick={() => handleReview(listing, "rejected")}
                      >
                        {processingId === id
                          ? "Processing..."
                          : "Reject Submission"}
                      </button>

                      <button
                        type="button"
                        className="cs-approve-button"
                        disabled={Boolean(processingId)}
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
        curator IndexedDB records in this browser. It does not yet transfer
        submissions between separate employee or curator accounts or devices.
        Secure shared access and atomic approval will be implemented during
        backend development.
      </div>
    </section>
  );
}

export default CuratorSubmissions;
