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
  price: "",
  bedrooms: "",
  bathrooms: "",
  status: "Available",
  description: "",
  image: "",
  curatorAssignment: "unassigned",
  curatorName: "",
  curatorId: "",
};

function getListingStatus(property) {
  if (property.availabilityStatus === "available") return "Available";
  if (property.availabilityStatus === "under-offer") return "Under Offer";
  if (property.availabilityStatus === "sold") return "Sold";

  return property.status === "For Sale"
    ? "Available"
    : property.status || "Available";
}

function PropertiesManagement() {
  const [properties, setProperties] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    const loadProperties = () => {
      const records = readProperties();

      setProperties(
        records.filter(
          (property) =>
            !property.approvalStatus || property.approvalStatus === "approved",
        ),
      );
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

  const handleSubmit = (event) => {
    event.preventDefault();

    const isCuratorAssigned = form.curatorAssignment === "assigned";

    if (
      isCuratorAssigned &&
      (!form.curatorName.trim() || !form.curatorId.trim())
    ) {
      window.alert("Please enter both the curator's full name and curator ID.");
      return;
    }

    const price = Number(form.price);

    if (!form.name.trim() || !form.location.trim() || price <= 0) {
      window.alert(
        "Please enter the property name, location and a valid asking price.",
      );
      return;
    }

    const propertyData = {
      name: form.name.trim(),
      type: form.type,
      location: form.location.trim(),
      price,
      bedrooms: Number(form.bedrooms) || 0,
      bathrooms: Number(form.bathrooms) || 0,
      status: form.status === "Available" ? "For Sale" : form.status,
      availabilityStatus: form.status.toLowerCase().replaceAll(" ", "-"),
      description: form.description.trim(),
      image: form.image.trim(),

      approvalStatus: "approved",

      // CURATOR ASSIGNMENT
      curatorId: isCuratorAssigned ? form.curatorId.trim() : null,
      curatorName: isCuratorAssigned ? form.curatorName.trim() : null,
      curatorAssigned: isCuratorAssigned,
    };

    if (editingId !== null) {
      updateProperty(editingId, propertyData);
    } else {
      addProperty({
        ...propertyData,
        id: globalThis.crypto?.randomUUID?.() || `property-${Date.now()}`,
        amenities: [],
      });
    }

    setProperties(
      readProperties().filter(
        (property) =>
          !property.approvalStatus || property.approvalStatus === "approved",
      ),
    );

    resetForm();
  };

  const handleEdit = (property) => {
    const status = getListingStatus(property);

    setEditingId(property.id);

    setForm({
      name: property.name || "",
      type: property.type || "Villa",
      location: property.location || "",
      price: property.price ?? "",
      bedrooms: property.bedrooms ?? "",
      bathrooms: property.bathrooms ?? "",
      status,
      description: property.description || "",
      image: property.image || "",
      curatorAssignment:
        property.curatorAssigned && property.curatorId
          ? "assigned"
          : "unassigned",
      curatorName: property.curatorName || "",
      curatorId: property.curatorId || "",
    });

    setShowForm(true);
  };

  const updateStatus = (id, status) => {
    updateProperty(id, {
      status: status === "Available" ? "For Sale" : status,
      availabilityStatus: status.toLowerCase().replaceAll(" ", "-"),
    });
  };

  const handleDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this property?",
    );

    if (!confirmed) return;

    deleteProperty(id);
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES",
      maximumFractionDigits: 0,
    }).format(Number(price) || 0);

  const availableCount = properties.filter(
    (property) => getListingStatus(property) === "Available",
  ).length;

  const underOfferCount = properties.filter(
    (property) => getListingStatus(property) === "Under Offer",
  ).length;

  const soldCount = properties.filter(
    (property) => getListingStatus(property) === "Sold",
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
          <p>Manage the company's approved residential property listings.</p>
        </div>

        <button
          className="pm-primary-button"
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setForm(initialForm);
              setShowForm(true);
            }
          }}
        >
          {showForm ? "Close Form" : "+ Add Property"}
        </button>
      </div>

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
          <span>Curator Assigned</span>
          <strong>{assignedCount}</strong>
        </div>
      </div>

      {showForm && (
        <form className="pm-form" onSubmit={handleSubmit}>
          <h3>{editingId !== null ? "Edit Property" : "Add New Property"}</h3>

          <div className="pm-form-grid">
            <label>
              Property Name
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
              Location
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Karen, Nairobi"
                required
              />
            </label>

            <label>
              Asking Price (KSh)
              <input
                name="price"
                type="number"
                min="1"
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
                value={form.bedrooms}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Bathrooms
              <input
                name="bathrooms"
                type="number"
                min="0"
                value={form.bathrooms}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Listing Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option>Available</option>
                <option>Under Offer</option>
                <option>Sold</option>
              </select>
            </label>

            <label>
              Image URL
              <input
                name="image"
                value={form.image}
                onChange={handleChange}
                placeholder="Paste property image URL"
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
            <p>Record the independent curator responsible for this property.</p>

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
        <h3>Property Listings</h3>
        <span>{properties.length} records</span>
      </div>

      {properties.length === 0 ? (
        <div className="pm-empty-state">
          <h3>No Property Listings Yet</h3>
          <p>
            Approved property records will appear here when they are added to
            the shared inventory.
          </p>

          <button
            className="pm-secondary-button"
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(initialForm);
              setShowForm(true);
            }}
          >
            Add First Property
          </button>
        </div>
      ) : (
        <div className="pm-property-grid">
          {properties.map((property) => {
            const status = getListingStatus(property);

            return (
              <article className="pm-property-card" key={property.id}>
                {property.image ? (
                  <img src={property.image} alt={property.name} />
                ) : (
                  <div className="pm-image-placeholder">Property Image</div>
                )}

                <div className="pm-property-content">
                  <div className="pm-property-title-row">
                    <h3>{property.name}</h3>

                    <span
                      className={`pm-status ${status
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="pm-location">{property.location}</p>

                  <strong className="pm-price">
                    {formatPrice(property.price)}
                  </strong>

                  <div className="pm-property-details">
                    <span>{property.type}</span>
                    <span>{property.bedrooms} Bedrooms</span>
                    <span>{property.bathrooms} Bathrooms</span>
                  </div>

                  <p className="pm-description">{property.description}</p>

                  <div className="pm-curator-details">
                    <strong>Curator</strong>

                    {property.curatorAssigned && property.curatorId ? (
                      <>
                        <span>{property.curatorName}</span>
                        <small>ID: {property.curatorId}</small>
                      </>
                    ) : (
                      <span>Unassigned</span>
                    )}
                  </div>

                  <label className="pm-status-control">
                    Update Status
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
