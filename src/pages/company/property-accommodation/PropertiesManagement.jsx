import { useEffect, useState } from "react";
import "./PropertiesManagement.css";

import {
  readProperties,
  addProperty,
  updateProperty,
  deleteProperty,
  subscribeToPropertyUpdates,
} from "../../../data/propertyStore";

const initialForm = {
  name: "",
  type: "Villa",
  location: "",
  region: "",
  destination: "",
  price: "",
  bedrooms: "",
  bathrooms: "",
  status: "Available",
  approvalStatus: "draft",
  description: "",
  image: "",
  gallery: "",
  curatorAssignment: "unassigned",
  curatorName: "",
  curatorId: "",
};

const approvalOptions = ["draft", "pending", "approved", "rejected"];

function getListingStatus(property) {
  if (property.availabilityStatus === "available") return "Available";
  if (property.availabilityStatus === "under-offer") return "Under Offer";

  if (property.availabilityStatus === "sold" || property.status === "Sold") {
    return "Sold";
  }

  return property.status === "For Sale"
    ? "Available"
    : property.status || "Available";
}

function getApprovalStatus(property) {
  const status = String(property.approvalStatus || "")
    .trim()
    .toLowerCase();

  return approvalOptions.includes(status) ? status : "legacy";
}

function getGallery(form) {
  const additionalImages = String(form.gallery || "")
    .split(/\n|,/)
    .map((url) => url.trim())
    .filter(Boolean);

  return [
    ...new Set(
      [String(form.image || "").trim(), ...additionalImages].filter(Boolean),
    ),
  ];
}

function formatPrice(price) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);
}

function PropertiesManagement() {
  const [properties, setProperties] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const loadProperties = () => {
      try {
        const records = readProperties();
        setProperties(Array.isArray(records) ? records : []);
      } catch (error) {
        console.error("Unable to load properties:", error);
        setFeedback("Property records could not be loaded. Please refresh.");
      }
    };

    loadProperties();

    return subscribeToPropertyUpdates(loadProperties);
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  const openNewPropertyForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setFeedback("");
    setShowForm(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const isEditing = editingId !== null;
    const isCuratorAssigned = form.curatorAssignment === "assigned";

    const price = Number(form.price);
    const bedrooms = Number(form.bedrooms || 0);
    const bathrooms = Number(form.bathrooms || 0);

    if (
      !form.name.trim() ||
      !form.location.trim() ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      setFeedback(
        "Enter the property name, location and a valid asking price.",
      );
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

    if (
      isCuratorAssigned &&
      (!form.curatorName.trim() || !form.curatorId.trim())
    ) {
      setFeedback("Enter both the curator's full name and curator ID.");
      return;
    }

    if (!isEditing && !globalThis.crypto?.randomUUID) {
      setFeedback(
        "A secure listing ID could not be generated. Please use a supported browser.",
      );
      return;
    }

    const gallery = getGallery(form);

    let approvalStatus = "draft";

    if (isEditing) {
      const existingProperty = properties.find(
        (property) => String(property.id) === String(editingId),
      );

      if (!existingProperty) {
        setFeedback(
          "This property could not be found. Refresh the inventory and try again.",
        );
        return;
      }

      const existingApproval = getApprovalStatus(existingProperty);

      // Editing ordinary property details must not change its review decision.
      approvalStatus =
        existingApproval === "legacy" ? "draft" : existingApproval;
    }

    const propertyData = {
      name: form.name.trim(),
      type: form.type,
      location: form.location.trim(),
      region: form.region.trim(),
      destination: form.destination.trim(),
      price,
      currency: "KES",
      bedrooms,
      bathrooms,
      status: form.status === "Available" ? "For Sale" : form.status,
      availabilityStatus: form.status.toLowerCase().replaceAll(" ", "-"),
      description: form.description.trim(),
      image: gallery[0] || "",
      gallery,
      approvalStatus,
      curatorId: isCuratorAssigned ? form.curatorId.trim() : null,
      curatorName: isCuratorAssigned ? form.curatorName.trim() : null,
      curatorAssigned: isCuratorAssigned,
    };

    try {
      if (isEditing) {
        const result = updateProperty(editingId, propertyData);

        if (result === false) {
          throw new Error("The property update was not completed.");
        }

        setFeedback("Property details updated successfully.");
      } else {
        const result = addProperty({
          ...propertyData,
          id: globalThis.crypto.randomUUID(),
          amenities: [],
        });

        if (result === false) {
          throw new Error("The property could not be added.");
        }

        setFeedback(
          "Property added as a draft. It requires approval before publication.",
        );
      }

      resetForm();
    } catch (error) {
      console.error("Could not save property:", error);
      setFeedback(error.message || "Could not save the property.");
    }
  };

  const handleEdit = (property) => {
    const status = getListingStatus(property);

    const gallery = Array.isArray(property.gallery)
      ? property.gallery.filter(
          (url) => typeof url === "string" && url && url !== property.image,
        )
      : [];

    setEditingId(property.id);

    setForm({
      name: property.name || "",
      type: property.type || "Villa",
      location: property.location || "",
      region: property.region || "",
      destination: property.destination || "",
      price: property.price ?? "",
      bedrooms: property.bedrooms ?? "",
      bathrooms: property.bathrooms ?? "",
      status,
      approvalStatus:
        getApprovalStatus(property) === "legacy"
          ? "draft"
          : getApprovalStatus(property),
      description: property.description || "",
      image: property.image || "",
      gallery: gallery.join("\n"),
      curatorAssignment:
        property.curatorAssigned && property.curatorId
          ? "assigned"
          : "unassigned",
      curatorName: property.curatorName || "",
      curatorId: property.curatorId || "",
    });

    setFeedback("");
    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    try {
      const result = updateProperty(id, {
        status: status === "Available" ? "For Sale" : status,
        availabilityStatus: status.toLowerCase().replaceAll(" ", "-"),
      });

      if (result === false) {
        throw new Error("The availability update was not completed.");
      }

      setFeedback("Property availability updated.");
    } catch (error) {
      console.error("Could not update property availability:", error);
      setFeedback(error.message || "Could not update property availability.");
    }
  };

  const updateApprovalStatus = (id, approvalStatus) => {
    if (!approvalOptions.includes(approvalStatus)) return;

    try {
      const result = updateProperty(id, { approvalStatus });

      if (result === false) {
        throw new Error("The approval update was not completed.");
      }

      setFeedback(`Property approval status changed to ${approvalStatus}.`);
    } catch (error) {
      console.error("Could not update approval status:", error);
      setFeedback(error.message || "Could not update approval status.");
    }
  };

  const handleDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this property?",
    );

    if (!confirmed) return;

    try {
      const result = deleteProperty(id);

      if (result === false) {
        throw new Error("The property could not be removed.");
      }

      setFeedback("Property removed from the shared inventory.");

      if (String(editingId) === String(id)) {
        resetForm();
      }
    } catch (error) {
      console.error("Could not remove property:", error);
      setFeedback(error.message || "Could not remove the property.");
    }
  };

  const availableCount = properties.filter(
    (property) => getListingStatus(property) === "Available",
  ).length;

  const underOfferCount = properties.filter(
    (property) => getListingStatus(property) === "Under Offer",
  ).length;

  const soldCount = properties.filter(
    (property) => getListingStatus(property) === "Sold",
  ).length;

  const pendingCount = properties.filter((property) =>
    ["draft", "pending", "legacy"].includes(getApprovalStatus(property)),
  ).length;

  const assignedCount = properties.filter(
    (property) => property.curatorAssigned && property.curatorId,
  ).length;

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <span className="pm-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h2>Properties for Sale</h2>
          <p>
            Manage company property listings, availability and publication
            approval.
          </p>
        </div>

        <button
          className="pm-primary-button"
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              openNewPropertyForm();
            }
          }}
        >
          {showForm ? "Close Form" : "+ Add Property"}
        </button>
      </div>

      {feedback && (
        <div className="pm-feedback" role="status">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback("")}>
            Dismiss
          </button>
        </div>
      )}

      <div className="pm-stat-grid">
        <div className="pm-stat-card">
          <span>Total Listings</span>
          <strong>{properties.length}</strong>
        </div>

        <div className="pm-stat-card">
          <span>Available</span>
          <strong>{availableCount}</strong>
        </div>

        <div className="pm-stat-card">
          <span>Under Offer</span>
          <strong>{underOfferCount}</strong>
        </div>

        <div className="pm-stat-card">
          <span>Sold</span>
          <strong>{soldCount}</strong>
        </div>

        <div className="pm-stat-card">
          <span>Awaiting Approval</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="pm-stat-card">
          <span>Curator Assigned</span>
          <strong>{assignedCount}</strong>
        </div>
      </div>

      {showForm && (
        <form className="pm-form" onSubmit={handleSubmit}>
          <h3>{editingId !== null ? "Edit Property" : "Add New Property"}</h3>

          <div className="pm-form-grid">
            <label>
              Property Name *
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Modern Luxury Villa"
                required
              />
            </label>

            <label>
              Property Type
              <select name="type" value={form.type} onChange={handleChange}>
                <option>Villa</option>
                <option>House</option>
                <option>Apartment</option>
                <option>Townhouse</option>
                <option>Penthouse</option>
              </select>
            </label>

            <label>
              Location *
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Karen, Nairobi"
                required
              />
            </label>

            <label>
              Region
              <input
                name="region"
                value={form.region}
                onChange={handleChange}
                placeholder="e.g. Nairobi"
              />
            </label>

            <label>
              Destination
              <input
                name="destination"
                value={form.destination}
                onChange={handleChange}
                placeholder="e.g. Karen"
              />
            </label>

            <label>
              Asking Price (KSh) *
              <input
                name="price"
                type="number"
                min="1"
                step="any"
                value={form.price}
                onChange={handleChange}
                placeholder="45000000"
                required
              />
            </label>

            <label>
              Bedrooms
              <input
                name="bedrooms"
                type="number"
                min="0"
                step="1"
                value={form.bedrooms}
                onChange={handleChange}
              />
            </label>

            <label>
              Bathrooms
              <input
                name="bathrooms"
                type="number"
                min="0"
                step="1"
                value={form.bathrooms}
                onChange={handleChange}
              />
            </label>

            <label>
              Availability
              <select name="status" value={form.status} onChange={handleChange}>
                <option>Available</option>
                <option>Under Offer</option>
                <option>Sold</option>
              </select>
            </label>

            <label>
              Publication Approval
              <select
                name="approvalStatus"
                value={form.approvalStatus}
                disabled
                aria-describedby="pm-approval-help"
              >
                <option value="draft">Draft</option>
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
              <small id="pm-approval-help">
                New listings start as drafts. Approval is handled through the
                listing review process. Existing approval status is preserved
                when editing.
              </small>
            </label>

            <label className="pm-description-field">
              Main Image URL
              <input
                name="image"
                value={form.image}
                onChange={handleChange}
                placeholder="Paste the main property image URL"
              />
            </label>

            <label className="pm-description-field">
              Additional Gallery Image URLs
              <textarea
                name="gallery"
                value={form.gallery}
                onChange={handleChange}
                rows="4"
                placeholder="Paste additional image URLs, one per line"
              />
            </label>
          </div>

          <label className="pm-description-field">
            Property Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows="4"
              placeholder="Describe the property..."
              required
            />
          </label>

          <div className="pm-curator-section">
            <span className="pm-eyebrow">CURATOR MANAGEMENT</span>
            <h3>Curator Assignment</h3>
            <p>
              Record the independent curator responsible for this property.
              Curator identity and approval will require verification.
            </p>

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
              <div className="pm-form-grid pm-curator-fields">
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

          <div className="pm-form-actions">
            <button
              className="pm-secondary-button"
              type="button"
              onClick={resetForm}
            >
              Cancel
            </button>

            <button className="pm-primary-button" type="submit">
              {editingId !== null ? "Save Changes" : "Save Property"}
            </button>
          </div>
        </form>
      )}

      <div className="pm-listing-heading">
        <h3>Property Inventory</h3>
        <span>{properties.length} records</span>
      </div>

      {properties.length === 0 ? (
        <div className="pm-empty-state">
          <h3>No Property Listings Yet</h3>
          <p>
            Property records will appear here when they are added to the shared
            inventory.
          </p>

          <button
            className="pm-secondary-button"
            type="button"
            onClick={openNewPropertyForm}
          >
            Add First Property
          </button>
        </div>
      ) : (
        <div className="pm-property-grid">
          {properties.map((property) => {
            const status = getListingStatus(property);
            const approvalStatus = getApprovalStatus(property);

            return (
              <article className="pm-property-card" key={property.id}>
                {property.image ? (
                  <img src={property.image} alt={property.name || "Property"} />
                ) : (
                  <div className="pm-image-placeholder">Property Image</div>
                )}

                <div className="pm-property-content">
                  <div className="pm-property-title-row">
                    <h3>{property.name || "Untitled Property"}</h3>

                    <span
                      className={`pm-status ${status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {status}
                    </span>
                  </div>

                  <span className={`pm-status pm-approval-${approvalStatus}`}>
                    {approvalStatus === "legacy"
                      ? "Legacy Record"
                      : `Approval: ${approvalStatus}`}
                  </span>

                  <p className="pm-location">
                    {property.location || "Location not specified"}
                  </p>

                  <p className="pm-location">
                    {[property.destination, property.region]
                      .filter(Boolean)
                      .join(" · ") || "Region not specified"}
                  </p>

                  <strong className="pm-price">
                    {formatPrice(property.price)}
                  </strong>

                  <div className="pm-property-details">
                    <span>{property.type || "Property"}</span>
                    <span>{property.bedrooms ?? 0} Bedrooms</span>
                    <span>{property.bathrooms ?? 0} Bathrooms</span>
                  </div>

                  <p className="pm-description">
                    {property.description || "No description provided."}
                  </p>

                  {Array.isArray(property.gallery) &&
                    property.gallery.length > 1 && (
                      <p className="pm-location">
                        {property.gallery.length} gallery images
                      </p>
                    )}

                  <div className="pm-curator-details">
                    <strong>Curator</strong>

                    {property.curatorAssigned && property.curatorId ? (
                      <>
                        <span>
                          {property.curatorName || "Name not provided"}
                        </span>
                        <small>ID: {property.curatorId}</small>
                      </>
                    ) : (
                      <span>Unassigned</span>
                    )}
                  </div>

                  <label className="pm-status-control">
                    Update Availability
                    <select
                      value={status}
                      onChange={(event) =>
                        updateStatus(property.id, event.target.value)
                      }
                    >
                      <option>Available</option>
                      <option>Under Offer</option>
                      <option>Sold</option>
                    </select>
                  </label>

                  <label className="pm-status-control">
                    Publication Approval
                    <select
                      value={
                        approvalStatus === "legacy" ? "draft" : approvalStatus
                      }
                      onChange={(event) =>
                        updateApprovalStatus(property.id, event.target.value)
                      }
                    >
                      <option value="draft">Draft</option>
                      <option value="pending">Pending Review</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </label>

                  <div className="pm-card-actions">
                    <button
                      className="pm-secondary-button"
                      type="button"
                      onClick={() => handleEdit(property)}
                    >
                      Edit
                    </button>

                    <button
                      className="pm-delete-button"
                      type="button"
                      onClick={() => handleDelete(property.id)}
                    >
                      Remove Listing
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PropertiesManagement;
