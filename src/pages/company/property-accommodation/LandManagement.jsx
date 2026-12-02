import { useEffect, useState } from "react";
import "./LandManagement.css";

import {
  readLand,
  updateLand,
  subscribeToLandUpdates,
} from "../../../data/landStore";

const getListingId = (listing) => String(listing.id ?? listing.listingId ?? "");

const getPhotos = (listing) => {
  const photos = listing.images || listing.photos || listing.gallery || [];
  const imageList = Array.isArray(photos) ? photos : [];

  const formattedPhotos = imageList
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

  if (formattedPhotos.length === 0 && listing.image) {
    return [listing.image];
  }

  return formattedPhotos;
};

const getLocation = (listing) => {
  if (typeof listing.location === "string" && listing.location) {
    return listing.location;
  }

  if (listing.location && typeof listing.location === "object") {
    return [
      listing.location.name,
      listing.location.area,
      listing.location.county,
    ]
      .filter(Boolean)
      .join(", ");
  }

  return [listing.destination, listing.region].filter(Boolean).join(", ");
};

const getPrice = (listing) => {
  const value = listing.price ?? listing.askingPrice ?? 0;
  const parsed = Number(String(value).replace(/[^0-9.]/g, ""));

  return Number.isFinite(parsed) ? parsed : 0;
};

const formatPrice = (listing) => {
  const price = getPrice(listing);

  return price ? `KSh ${price.toLocaleString("en-KE")}` : "Price not provided";
};

const isApproved = (listing) =>
  String(listing.approvalStatus || "").toLowerCase() === "approved";

const isDemo = (listing) =>
  String(listing.status || "").toLowerCase() === "demo";

function LandManagement() {
  const [records, setRecords] = useState(() => {
    try {
      return readLand();
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [processingId, setProcessingId] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  // CURATOR ASSIGNMENT STATE
  const [editingCuratorId, setEditingCuratorId] = useState(null);
  const [curatorForm, setCuratorForm] = useState({
    curatorName: "",
    curatorId: "",
    assigned: false,
  });

  const loadLand = () => {
    try {
      setLoadError("");
      setRecords(readLand());
    } catch (error) {
      setLoadError(error.message || "Could not load land listings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeToLandUpdates(() => {
      try {
        setRecords(readLand());
        setLoadError("");
      } catch (error) {
        setLoadError(error.message || "Could not refresh land listings.");
      }
    });

    return unsubscribe;
  }, []);

  const manageableLand = records.filter(
    (listing) => isApproved(listing) || isDemo(listing),
  );

  const approvedLand = manageableLand.filter(isApproved);

  const publishedLand = manageableLand.filter(
    (listing) => listing.publicationStatus === "published",
  );

  const unpublishedLand = manageableLand.filter(
    (listing) => listing.publicationStatus !== "published",
  );

  const assignedLand = manageableLand.filter(
    (listing) => listing.curatorAssigned && listing.curatorId,
  );

  const visibleLand =
    activeFilter === "published"
      ? publishedLand
      : activeFilter === "unpublished"
        ? unpublishedLand
        : manageableLand;

  const handlePublication = (listing, action) => {
    const id = getListingId(listing);

    if (!id) {
      setMessage("This land listing has no valid ID.");
      return;
    }

    setProcessingId(id);
    setMessage("");

    try {
      const now = new Date().toISOString();

      updateLand(id, {
        publicationStatus: action === "publish" ? "published" : "unpublished",
        publishedAt: action === "publish" ? now : listing.publishedAt || null,
        publicationUpdatedAt: now,
        publicationUpdatedBy: "Property & Accommodation Department",
      });

      setMessage(
        action === "publish"
          ? "Land listing marked as published."
          : "Land listing unpublished successfully.",
      );
    } catch (error) {
      setMessage(error.message || "Could not update the land listing.");
    } finally {
      setProcessingId("");
    }
  };

  // OPEN CURATOR EDITING
  const handleEditCurator = (listing) => {
    const id = getListingId(listing);

    setEditingCuratorId(id);
    setMessage("");

    setCuratorForm({
      curatorName: listing.curatorName || "",
      curatorId: listing.curatorId || "",
      assigned: Boolean(listing.curatorAssigned && listing.curatorId),
    });
  };

  // SAVE CURATOR ASSIGNMENT
  const handleSaveCurator = (listing) => {
    const id = getListingId(listing);

    if (!id) {
      setMessage("This land listing has no valid ID.");
      return;
    }

    if (
      curatorForm.assigned &&
      (!curatorForm.curatorName.trim() || !curatorForm.curatorId.trim())
    ) {
      setMessage("Enter both the curator's full name and curator ID.");
      return;
    }

    setProcessingId(id);
    setMessage("");

    try {
      updateLand(id, {
        curatorName: curatorForm.assigned
          ? curatorForm.curatorName.trim()
          : null,

        curatorId: curatorForm.assigned ? curatorForm.curatorId.trim() : null,

        curatorAssigned: curatorForm.assigned,

        curatorUpdatedAt: new Date().toISOString(),
        curatorUpdatedBy: "Property & Accommodation Department",
      });

      setEditingCuratorId(null);
      setCuratorForm({
        curatorName: "",
        curatorId: "",
        assigned: false,
      });

      setMessage("Curator assignment updated successfully.");
    } catch (error) {
      setMessage(error.message || "Could not update curator assignment.");
    } finally {
      setProcessingId("");
    }
  };

  const handleCancelCuratorEdit = () => {
    setEditingCuratorId(null);
    setCuratorForm({
      curatorName: "",
      curatorId: "",
      assigned: false,
    });
  };

  return (
    <section className="pa-section land-management">
      <div className="pa-section-heading">
        <div>
          <span className="pa-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h2>Land Management</h2>
          <p>
            Manage land in the central company inventory, curator assignments
            and publication status.
          </p>
        </div>

        <button
          type="button"
          className="land-refresh-button"
          onClick={loadLand}
        >
          Refresh listings
        </button>
      </div>

      <div className="land-stat-grid">
        <article className="land-stat-card">
          <span>Approved Land</span>
          <strong>{approvedLand.length}</strong>
        </article>

        <article className="land-stat-card">
          <span>Published</span>
          <strong>{publishedLand.length}</strong>
        </article>

        <article className="land-stat-card">
          <span>Not Published</span>
          <strong>{unpublishedLand.length}</strong>
        </article>

        <article className="land-stat-card">
          <span>Curator Assigned</span>
          <strong>{assignedLand.length}</strong>
        </article>
      </div>

      <div className="land-toolbar">
        <div>
          <h3>Land Listings</h3>
          <p>
            Approved land listings and existing development records from the
            central land inventory.
          </p>
        </div>

        <div className="land-filter-buttons">
          <button
            type="button"
            className={activeFilter === "all" ? "active" : ""}
            onClick={() => setActiveFilter("all")}
          >
            All ({manageableLand.length})
          </button>

          <button
            type="button"
            className={activeFilter === "published" ? "active" : ""}
            onClick={() => setActiveFilter("published")}
          >
            Published ({publishedLand.length})
          </button>

          <button
            type="button"
            className={activeFilter === "unpublished" ? "active" : ""}
            onClick={() => setActiveFilter("unpublished")}
          >
            Not Published ({unpublishedLand.length})
          </button>
        </div>
      </div>

      {message && <div className="land-message">{message}</div>}
      {loadError && <div className="land-error">{loadError}</div>}

      {loading ? (
        <div className="land-empty-state">Loading land listings...</div>
      ) : visibleLand.length === 0 ? (
        <div className="land-empty-state">
          <h3>No land listings available</h3>
          <p>
            When a curator submits land and ÉLAN HOMES approves it, the listing
            will appear here for management.
          </p>
        </div>
      ) : (
        <div className="land-list">
          {visibleLand.map((listing) => {
            const id = getListingId(listing);
            const photos = getPhotos(listing);
            const isPublished = listing.publicationStatus === "published";
            const demo = isDemo(listing);
            const isEditingCurator = editingCuratorId === id;

            const title =
              listing.title ||
              listing.name ||
              listing.propertyName ||
              "Untitled land listing";

            return (
              <article className="land-card" key={id}>
                <div className="land-card-header">
                  <div>
                    <span className="land-category">LAND LISTING</span>
                    <h3>{title}</h3>
                    <p>{getLocation(listing) || "Location not provided"}</p>
                  </div>

                  <span
                    className={`land-status ${
                      isPublished ? "published" : "unpublished"
                    }`}
                  >
                    {isPublished
                      ? "Published"
                      : demo
                        ? "Demo Record"
                        : "Not Published"}
                  </span>
                </div>

                {photos.length > 0 && (
                  <div className="land-photo-grid">
                    {photos.slice(0, 4).map((photo, index) => (
                      <img
                        key={`${id}-photo-${index}`}
                        src={photo}
                        alt={`${title} photo ${index + 1}`}
                      />
                    ))}
                  </div>
                )}

                <div className="land-details-grid">
                  <div>
                    <span>Asking Price</span>
                    <strong>{formatPrice(listing)}</strong>
                  </div>

                  <div>
                    <span>Curator</span>
                    <strong>
                      {listing.curatorAssigned && listing.curatorId
                        ? listing.curatorName || "Name not provided"
                        : "Unassigned"}
                    </strong>
                  </div>

                  <div>
                    <span>Land Size</span>
                    <strong>
                      {listing.size ||
                        listing.landSize ||
                        listing.plotSize ||
                        "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <span>Listing ID</span>
                    <strong>{id}</strong>
                  </div>
                </div>

                {/* CURATOR ASSIGNMENT */}
                <div className="land-curator-section">
                  <div className="land-curator-heading">
                    <div>
                      <span>CURATOR MANAGEMENT</span>
                      <h4>Curator Assignment</h4>
                    </div>

                    {!isEditingCurator && (
                      <button
                        type="button"
                        className="land-curator-edit-button"
                        onClick={() => handleEditCurator(listing)}
                      >
                        {listing.curatorAssigned
                          ? "Edit Curator"
                          : "Assign Curator"}
                      </button>
                    )}
                  </div>

                  {isEditingCurator ? (
                    <div className="land-curator-form">
                      <label className="land-curator-checkbox">
                        <input
                          type="checkbox"
                          checked={curatorForm.assigned}
                          onChange={(event) =>
                            setCuratorForm((previous) => ({
                              ...previous,
                              assigned: event.target.checked,
                            }))
                          }
                        />
                        Assign a curator to this land listing
                      </label>

                      {curatorForm.assigned && (
                        <div className="land-curator-fields">
                          <label>
                            Curator Full Name *
                            <input
                              type="text"
                              value={curatorForm.curatorName}
                              onChange={(event) =>
                                setCuratorForm((previous) => ({
                                  ...previous,
                                  curatorName: event.target.value,
                                }))
                              }
                              placeholder="Enter curator's full name"
                            />
                          </label>

                          <label>
                            Curator ID *
                            <input
                              type="text"
                              value={curatorForm.curatorId}
                              onChange={(event) =>
                                setCuratorForm((previous) => ({
                                  ...previous,
                                  curatorId: event.target.value,
                                }))
                              }
                              placeholder="Enter curator account ID"
                            />
                          </label>
                        </div>
                      )}

                      <div className="land-curator-actions">
                        <button
                          type="button"
                          className="land-curator-cancel-button"
                          onClick={handleCancelCuratorEdit}
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          className="land-curator-save-button"
                          disabled={processingId === id}
                          onClick={() => handleSaveCurator(listing)}
                        >
                          {processingId === id
                            ? "Saving..."
                            : "Save Assignment"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="land-curator-summary">
                      {listing.curatorAssigned && listing.curatorId ? (
                        <>
                          <strong>
                            {listing.curatorName || "Name not provided"}
                          </strong>
                          <small>Curator ID: {listing.curatorId}</small>
                        </>
                      ) : (
                        <span>
                          No curator has been assigned to this listing.
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {(listing.titleDeed ||
                  listing.ownershipDocuments ||
                  listing.accessRoad ||
                  listing.water ||
                  listing.electricity) && (
                  <div className="land-description">
                    <span>Land Information</span>
                    <p>
                      Title deed: {listing.titleDeed || "Not provided"} |
                      Ownership documents:{" "}
                      {listing.ownershipDocuments || "Not provided"} | Access
                      road: {listing.accessRoad || "Not provided"} | Water:{" "}
                      {listing.water || "Not provided"} | Electricity:{" "}
                      {listing.electricity || "Not provided"}
                    </p>
                  </div>
                )}

                {listing.description && (
                  <div className="land-description">
                    <span>Description</span>
                    <p>{listing.description}</p>
                  </div>
                )}

                {listing.reviewNote && (
                  <div className="land-review-note">
                    <strong>Company review note</strong>
                    <p>{listing.reviewNote}</p>
                  </div>
                )}

                <div className="land-card-actions">
                  {isPublished ? (
                    <button
                      type="button"
                      className="land-unpublish-button"
                      disabled={processingId === id}
                      onClick={() => handlePublication(listing, "unpublish")}
                    >
                      {processingId === id
                        ? "Updating..."
                        : "Unpublish Listing"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="land-publish-button"
                      disabled={processingId === id}
                      onClick={() => handlePublication(listing, "publish")}
                    >
                      {processingId === id
                        ? "Updating..."
                        : "Mark as Published"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="land-development-note">
        <strong>Development note:</strong> This workspace reads and updates the
        central land inventory through landStore.js. Curator assignment and
        publication status are currently stored in this browser only. Curator
        IDs are manually entered and are not yet verified against the curator
        account directory. Backend verification and public website publishing
        will be connected later.
      </div>
    </section>
  );
}

export default LandManagement;
