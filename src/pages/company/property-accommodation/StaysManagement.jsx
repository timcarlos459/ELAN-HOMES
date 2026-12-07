import { useEffect, useMemo, useState } from "react";
import "./StaysManagement.css";

import {
  readStays,
  addStay,
  updateStay,
  deleteStay,
  subscribeToStayUpdates,
} from "../../../data/staysStore";

const emptyForm = {
  name: "",
  type: "Apartment",
  location: "",
  region: "",
  destination: "",
  accommodation: "",
  price: "",
  bedrooms: "",
  bathrooms: "",
  guests: "",
  image: "",
  gallery: "",
  description: "",
  curatorAssignment: "unassigned",
  curatorName: "",
  curatorId: "",
};

const getApprovalStatus = (stay) => {
  const status = String(stay?.approvalStatus || "").toLowerCase();

  return ["draft", "pending", "approved", "rejected"].includes(status)
    ? status
    : "draft";
};

const getGallery = (stay) => {
  const images = Array.isArray(stay?.gallery)
    ? stay.gallery
        .map((image) =>
          typeof image === "string" ? image : image?.url || image?.src || "",
        )
        .filter(Boolean)
    : [];

  return [...new Set([stay?.image, ...images].filter(Boolean))];
};

const getAvailabilityStatus = (stay) => {
  if (
    stay?.availabilityStatus === "unavailable" ||
    stay?.status === "unavailable" ||
    stay?.status === "inactive"
  ) {
    return "unavailable";
  }

  return "available";
};

const readBookings = () => {
  try {
    if (typeof localStorage === "undefined") return [];

    const saved = localStorage.getItem("elanBookings");
    const records = saved ? JSON.parse(saved) : [];

    return Array.isArray(records) ? records : [];
  } catch (error) {
    console.error("Could not read stay bookings:", error);
    return [];
  }
};

/* Match bookings to the stay listing, not to the booking's own ID. */
const hasActiveBookings = (stay) => {
  const stayId = String(stay?.id ?? "");

  if (!stayId) return false;

  const activeStatuses = [
    "pending",
    "awaiting_confirmation",
    "confirmed",
    "awaiting_payment",
    "partially_paid",
    "paid",
  ];

  return readBookings().some((booking) => {
    const listingId =
      booking?.listing?.id ??
      booking?.listingId ??
      booking?.stayId ??
      booking?.propertyId;

    const matchesStay = listingId != null && String(listingId) === stayId;

    const status = String(
      booking?.bookingStatus || booking?.status || "",
    ).toLowerCase();

    return matchesStay && activeStatuses.includes(status);
  });
};

function StaysManagement() {
  const [stays, setStays] = useState(() => readStays());
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return subscribeToStayUpdates(() => {
      setStays(readStays());
    });
  }, []);

  const approvedStays = useMemo(
    () => stays.filter((stay) => getApprovalStatus(stay) === "approved"),
    [stays],
  );

  const pendingCount = stays.filter(
    (stay) => getApprovalStatus(stay) === "pending",
  ).length;

  const draftCount = stays.filter(
    (stay) => getApprovalStatus(stay) === "draft",
  ).length;

  const availableCount = approvedStays.filter(
    (stay) => getAvailabilityStatus(stay) === "available",
  ).length;

  const assignedCount = stays.filter(
    (stay) => stay.curatorAssigned && stay.curatorId,
  ).length;

  const filteredStays = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return stays.filter((stay) => {
      const matchesSearch =
        !searchText ||
        [
          stay.name,
          stay.location,
          stay.region,
          stay.destination,
          stay.curatorName,
          stay.curatorId,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(searchText);

      const matchesApproval =
        approvalFilter === "all" || getApprovalStatus(stay) === approvalFilter;

      return matchesSearch && matchesApproval;
    });
  }, [stays, search, approvalFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (saving) return;

    const isCuratorAssigned = form.curatorAssignment === "assigned";
    const price = Number(form.price);
    const bedrooms = form.bedrooms === "" ? 0 : Number(form.bedrooms);
    const bathrooms = form.bathrooms === "" ? 0 : Number(form.bathrooms);
    const guests = form.guests === "" ? null : Number(form.guests);

    if (!form.name.trim() || !form.location.trim()) {
      setFeedback("Please enter the stay name and location.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setFeedback("Enter a valid nightly price greater than zero.");
      return;
    }

    if (
      !Number.isInteger(bedrooms) ||
      bedrooms < 0 ||
      !Number.isInteger(bathrooms) ||
      bathrooms < 0
    ) {
      setFeedback(
        "Bedrooms and bathrooms must be whole, non-negative numbers.",
      );
      return;
    }

    if (guests !== null && (!Number.isInteger(guests) || guests < 1)) {
      setFeedback("Maximum guests must be a whole number greater than zero.");
      return;
    }

    if (
      isCuratorAssigned &&
      (!form.curatorName.trim() || !form.curatorId.trim())
    ) {
      setFeedback("Enter both the curator's full name and curator ID.");
      return;
    }

    const galleryImages = [
      form.image.trim(),
      ...form.gallery
        .split(/\n|,/)
        .map((image) => image.trim())
        .filter(Boolean),
    ];

    const uniqueGallery = [...new Set(galleryImages)];

    const existingStay =
      editingId !== null
        ? stays.find((stay) => String(stay.id) === String(editingId))
        : null;

    if (editingId !== null && !existingStay) {
      setFeedback("The stay you are trying to edit could not be found.");
      return;
    }

    const now = new Date().toISOString();

    const stayData = {
      name: form.name.trim(),
      type: form.type,
      location: form.location.trim(),
      region: form.region.trim(),
      destination: form.destination.trim(),
      accommodation: form.accommodation.trim() || form.type,
      price,
      currency: "KES",
      bedrooms,
      bathrooms,
      guests,
      image: uniqueGallery[0] || "",
      gallery: uniqueGallery,
      description: form.description.trim(),
      amenities: existingStay?.amenities || [],
      checkIn: existingStay?.checkIn || "14:00",
      checkOut: existingStay?.checkOut || "10:00",

      // Editing details must never change the existing review decision.
      // New company-created stays are always drafts.
      approvalStatus: existingStay ? getApprovalStatus(existingStay) : "draft",

      status: existingStay?.status || "active",
      availabilityStatus: existingStay?.availabilityStatus || "available",

      curatorId: isCuratorAssigned ? form.curatorId.trim() : null,
      curatorName: isCuratorAssigned ? form.curatorName.trim() : null,
      curatorAssigned: isCuratorAssigned,

      updatedAt: now,
    };

    setSaving(true);
    setFeedback("");

    try {
      if (editingId !== null) {
        updateStay(editingId, stayData);
        setFeedback("Stay details updated successfully.");
      } else {
        const newStay = {
          id: globalThis.crypto?.randomUUID?.() || `stay-${Date.now()}`,
          ...stayData,
          createdAt: now,
        };

        addStay(newStay);

        setFeedback(
          "Stay added as a draft. It must go through review before publication.",
        );
      }

      setStays(readStays());
      resetForm();
    } catch (error) {
      console.error("Stay save failed:", error);
      setFeedback(error.message || "Could not save the stay.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (stay) => {
    const gallery = getGallery(stay);

    setEditingId(stay.id);

    setForm({
      name: stay.name || "",
      type: stay.type || "Apartment",
      location: stay.location || "",
      region: stay.region || "",
      destination: stay.destination || "",
      accommodation: stay.accommodation || "",
      price: stay.price ?? "",
      bedrooms: stay.bedrooms ?? "",
      bathrooms: stay.bathrooms ?? "",
      guests: stay.guests ?? "",
      image: gallery[0] || "",
      gallery: gallery.slice(1).join("\n"),
      description: stay.description || "",
      curatorAssignment:
        stay.curatorAssigned && stay.curatorId ? "assigned" : "unassigned",
      curatorName: stay.curatorName || "",
      curatorId: stay.curatorId || "",
    });

    setShowForm(true);
    setFeedback("");
  };

  const handleAvailability = (stay) => {
    if (getApprovalStatus(stay) !== "approved") {
      setFeedback("Only approved stays can have their availability changed.");
      return;
    }

    const currentlyAvailable = getAvailabilityStatus(stay) === "available";

    try {
      updateStay(stay.id, {
        availabilityStatus: currentlyAvailable ? "unavailable" : "available",
        status: currentlyAvailable ? "unavailable" : "active",
        updatedAt: new Date().toISOString(),
      });

      setStays(readStays());

      setFeedback(
        currentlyAvailable
          ? "Stay marked unavailable."
          : "Stay marked available.",
      );
    } catch (error) {
      console.error("Availability update failed:", error);
      setFeedback(error.message || "Could not update availability.");
    }
  };

  const handleDelete = (stay) => {
    if (hasActiveBookings(stay)) {
      setFeedback(
        "This stay has active customer bookings. Do not remove it until those bookings have been resolved.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to remove "${stay.name}" from the stays inventory?`,
    );

    if (!confirmed) return;

    try {
      deleteStay(stay.id);
      setStays(readStays());
      setFeedback("Stay removed from the inventory.");
    } catch (error) {
      console.error("Stay deletion failed:", error);
      setFeedback(error.message || "Could not remove the stay.");
    }
  };

  return (
    <div className="stays-management">
      <div className="stays-management-header">
        <div>
          <span className="stays-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h1>Stays Management</h1>
          <p>
            Manage ÉLAN HOMES short-stay accommodation, including BNBs, holiday
            homes, villas and serviced apartments.
          </p>
        </div>

        <button
          type="button"
          className="stays-primary-button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setForm(emptyForm);
              setShowForm(true);
              setFeedback("");
            }
          }}
        >
          {showForm ? "Close Form" : "+ Add New Stay"}
        </button>
      </div>

      {feedback && (
        <div className="stays-feedback" role="status">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback("")}>
            Dismiss
          </button>
        </div>
      )}

      <div className="stays-stat-grid">
        <div className="stays-stat-card">
          <span>Total Stays</span>
          <strong>{stays.length}</strong>
        </div>

        <div className="stays-stat-card">
          <span>Approved Stays</span>
          <strong>{approvedStays.length}</strong>
        </div>

        <div className="stays-stat-card">
          <span>Pending Review</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="stays-stat-card">
          <span>Drafts</span>
          <strong>{draftCount}</strong>
        </div>

        <div className="stays-stat-card">
          <span>Available Approved Stays</span>
          <strong>{availableCount}</strong>
        </div>

        <div className="stays-stat-card">
          <span>Curator Assigned</span>
          <strong>{assignedCount}</strong>
        </div>
      </div>

      {showForm && (
        <form className="stays-form" onSubmit={handleSubmit}>
          <div className="stays-form-heading">
            <div>
              <span className="stays-eyebrow">INVENTORY DETAILS</span>
              <h2>{editingId !== null ? "Edit Stay" : "Add New Stay"}</h2>
            </div>
          </div>

          <div className="stays-form-grid">
            <label>
              Stay Name *
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Luxury Studio Stay"
                required
              />
            </label>

            <label>
              Accommodation Type *
              <select name="type" value={form.type} onChange={handleChange}>
                <option>Studio</option>
                <option>Apartment</option>
                <option>Villa</option>
                <option>Cottage</option>
                <option>Guest House</option>
              </select>
            </label>

            <label>
              Location *
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Naivasha, Kenya"
                required
              />
            </label>

            <label>
              Region
              <input
                name="region"
                value={form.region}
                onChange={handleChange}
                placeholder="e.g. Rift Valley"
              />
            </label>

            <label>
              Destination
              <input
                name="destination"
                value={form.destination}
                onChange={handleChange}
                placeholder="e.g. Naivasha"
              />
            </label>

            <label>
              Accommodation Description
              <input
                name="accommodation"
                value={form.accommodation}
                onChange={handleChange}
                placeholder="e.g. Self-catering apartment"
              />
            </label>

            <label>
              Price Per Night (KSh) *
              <input
                type="number"
                name="price"
                min="1"
                step="any"
                value={form.price}
                onChange={handleChange}
                placeholder="e.g. 5000"
                required
              />
            </label>

            <label>
              Bedrooms
              <input
                type="number"
                name="bedrooms"
                min="0"
                step="1"
                value={form.bedrooms}
                onChange={handleChange}
              />
            </label>

            <label>
              Bathrooms
              <input
                type="number"
                name="bathrooms"
                min="0"
                step="1"
                value={form.bathrooms}
                onChange={handleChange}
              />
            </label>

            <label>
              Maximum Guests
              <input
                type="number"
                name="guests"
                min="1"
                step="1"
                value={form.guests}
                onChange={handleChange}
              />
            </label>

            <label className="stays-full-width">
              Main Image URL
              <input
                name="image"
                value={form.image}
                onChange={handleChange}
                placeholder="Paste the main stay image URL"
              />
            </label>

            <label className="stays-full-width">
              Additional Gallery Image URLs
              <textarea
                name="gallery"
                value={form.gallery}
                onChange={handleChange}
                rows={4}
                placeholder="Paste additional image URLs, one per line"
              />
              <small>
                Use one image URL per line. The main image is included
                automatically.
              </small>
            </label>

            <label className="stays-full-width">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder="Describe the accommodation..."
              />
            </label>

            <div className="stays-full-width">
              <div className="stays-form-heading">
                <div>
                  <span className="stays-eyebrow">LISTING REVIEW</span>
                  <h2>Approval Status</h2>
                  <p>
                    New company-created stays always begin as drafts. Approval
                    must be handled through the listing review process.
                  </p>
                </div>
              </div>

              {editingId !== null ? (
                <label>
                  Current Approval Status
                  <select
                    value={getApprovalStatus(
                      stays.find(
                        (stay) => String(stay.id) === String(editingId),
                      ),
                    )}
                    disabled
                  >
                    <option value="draft">Draft</option>
                    <option value="pending">Pending Review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <small>
                    Editing listing details does not change its existing
                    approval status.
                  </small>
                </label>
              ) : (
                <p className="stays-management-note">
                  This stay will be saved as a Draft and cannot be published
                  until it has been reviewed and approved.
                </p>
              )}
            </div>

            <div className="stays-full-width">
              <div className="stays-form-heading">
                <div>
                  <span className="stays-eyebrow">CURATOR MANAGEMENT</span>
                  <h2>Curator Assignment</h2>
                  <p>
                    Identify the independent curator responsible for this
                    accommodation listing.
                  </p>
                </div>
              </div>

              <label>
                Assignment Status
                <select
                  name="curatorAssignment"
                  value={form.curatorAssignment}
                  onChange={handleChange}
                >
                  <option value="unassigned">No curator assigned</option>
                  <option value="assigned">Assign a curator</option>
                </select>
              </label>

              {form.curatorAssignment === "assigned" && (
                <div className="stays-form-grid">
                  <label>
                    Curator Full Name *
                    <input
                      name="curatorName"
                      value={form.curatorName}
                      onChange={handleChange}
                      placeholder="Enter the curator's full name"
                      required
                    />
                  </label>

                  <label>
                    Curator ID *
                    <input
                      name="curatorId"
                      value={form.curatorId}
                      onChange={handleChange}
                      placeholder="Enter the curator's account ID"
                      required
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="stays-form-actions">
            <button
              type="button"
              className="stays-cancel-button"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="stays-primary-button"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId !== null
                  ? "Save Changes"
                  : "Add Stay"}
            </button>
          </div>
        </form>
      )}

      <div className="stays-inventory-section">
        <div className="stays-inventory-heading">
          <div>
            <span className="stays-eyebrow">OFFICIAL INVENTORY</span>
            <h2>Accommodation Listings</h2>
          </div>

          <input
            className="stays-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search stays or locations..."
            aria-label="Search accommodation listings"
          />

          <select
            value={approvalFilter}
            onChange={(event) => setApprovalFilter(event.target.value)}
            aria-label="Filter by approval status"
          >
            <option value="all">All Approval Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {filteredStays.length === 0 ? (
          <div className="stays-empty-state">
            <h3>No stays found</h3>
            <p>
              Accommodation listings matching your search and filters will
              appear here.
            </p>
          </div>
        ) : (
          <div className="stays-list-grid">
            {filteredStays.map((stay) => {
              const isApproved = getApprovalStatus(stay) === "approved";
              const isAvailable = getAvailabilityStatus(stay) === "available";
              const gallery = getGallery(stay);

              return (
                <article className="stays-list-card" key={stay.id}>
                  <div className="stays-card-image">
                    {stay.image ? (
                      <img
                        src={stay.image}
                        alt={stay.name || "Accommodation"}
                        loading="lazy"
                      />
                    ) : (
                      <div className="stays-image-placeholder">ÉLAN HOMES</div>
                    )}

                    <span
                      className={`stays-status ${
                        isApproved && isAvailable
                          ? "is-available"
                          : "is-unavailable"
                      }`}
                    >
                      {isApproved
                        ? isAvailable
                          ? "Available"
                          : "Unavailable"
                        : "Not Published"}
                    </span>
                  </div>

                  <div className="stays-card-content">
                    <span className="stays-card-type">
                      {stay.type || "Stay"}
                    </span>

                    <h3>{stay.name}</h3>

                    <p className="stays-card-location">
                      {stay.location || "Location not specified"}
                    </p>

                    <div
                      className={`stays-approval-status approval-${getApprovalStatus(stay)}`}
                    >
                      Approval: {getApprovalStatus(stay)}
                    </div>

                    <strong className="stays-card-price">
                      KSh {Number(stay.price || 0).toLocaleString("en-KE")}
                      <small> / night</small>
                    </strong>

                    <div className="stays-card-details">
                      <span>{stay.bedrooms ?? 0} Bedrooms</span>
                      <span>{stay.bathrooms ?? 0} Bathrooms</span>
                      {stay.guests && <span>{stay.guests} Guests</span>}
                    </div>

                    <p className="stays-gallery-count">
                      {gallery.length} gallery image
                      {gallery.length === 1 ? "" : "s"}
                    </p>

                    <div className="stays-curator-details">
                      <strong>Curator</strong>

                      {stay.curatorAssigned && stay.curatorId ? (
                        <>
                          <span>{stay.curatorName}</span>
                          <small>ID: {stay.curatorId}</small>
                        </>
                      ) : (
                        <span>Unassigned</span>
                      )}
                    </div>

                    <div className="stays-card-actions">
                      <button type="button" onClick={() => handleEdit(stay)}>
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAvailability(stay)}
                        disabled={!isApproved}
                      >
                        {isAvailable ? "Mark Unavailable" : "Make Available"}
                      </button>

                      <button
                        type="button"
                        className="stays-delete-button"
                        onClick={() => handleDelete(stay)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <p className="stays-management-note">
        New company-created stays begin as drafts. Independent curator
        submissions follow their separate review and approval process. Only
        approved listings should be published on the public website.
      </p>
    </div>
  );
}

export default StaysManagement;
