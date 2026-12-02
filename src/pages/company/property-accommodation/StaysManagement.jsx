import { useEffect, useState } from "react";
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
  description: "",
  curatorAssignment: "unassigned",
  curatorName: "",
  curatorId: "",
};

function StaysManagement() {
  const [stays, setStays] = useState(() => readStays());
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    return subscribeToStayUpdates(() => {
      setStays(readStays());
    });
  }, []);

  const activeStays = stays.filter(
    (stay) => !stay.approvalStatus || stay.approvalStatus === "approved",
  );

  const filteredStays = activeStays.filter((stay) => {
    const searchText = search.toLowerCase();

    return (
      stay.name?.toLowerCase().includes(searchText) ||
      stay.location?.toLowerCase().includes(searchText) ||
      stay.region?.toLowerCase().includes(searchText) ||
      stay.destination?.toLowerCase().includes(searchText) ||
      stay.curatorName?.toLowerCase().includes(searchText)
    );
  });

  const availableCount = activeStays.filter(
    (stay) =>
      stay.availabilityStatus === "available" ||
      stay.status === "available" ||
      stay.status === "active",
  ).length;

  const assignedCount = activeStays.filter(
    (stay) => stay.curatorAssigned && stay.curatorId,
  ).length;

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

    const isCuratorAssigned = form.curatorAssignment === "assigned";

    if (
      isCuratorAssigned &&
      (!form.curatorName.trim() || !form.curatorId.trim())
    ) {
      window.alert("Please enter both the curator's full name and curator ID.");
      return;
    }

    const stayData = {
      name: form.name.trim(),
      type: form.type,
      location: form.location.trim(),
      region: form.region.trim(),
      destination: form.destination.trim(),
      accommodation: form.accommodation.trim() || form.type,
      price: Number(form.price),
      currency: "KES",
      bedrooms: Number(form.bedrooms) || 0,
      bathrooms: Number(form.bathrooms) || 0,
      guests: form.guests ? Number(form.guests) : null,
      image: form.image.trim(),
      gallery: form.image.trim() ? [form.image.trim()] : [],
      description: form.description.trim(),
      amenities: [],
      checkIn: "14:00",
      checkOut: "10:00",
      status: "active",
      availabilityStatus: "available",
      approvalStatus: "approved",

      // CURATOR ASSIGNMENT
      curatorId: isCuratorAssigned ? form.curatorId.trim() : null,
      curatorName: isCuratorAssigned ? form.curatorName.trim() : null,
      curatorAssigned: isCuratorAssigned,
    };

    if (!stayData.name || !stayData.location || !stayData.price) {
      window.alert("Please enter the stay name, location and nightly price.");
      return;
    }

    if (editingId !== null) {
      updateStay(editingId, stayData);
    } else {
      addStay({
        id: globalThis.crypto?.randomUUID?.() || `stay-${Date.now()}`,
        ...stayData,
      });
    }

    setStays(readStays());
    resetForm();
  };

  const handleEdit = (stay) => {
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
      image: stay.image || "",
      description: stay.description || "",
      curatorAssignment:
        stay.curatorAssigned && stay.curatorId ? "assigned" : "unassigned",
      curatorName: stay.curatorName || "",
      curatorId: stay.curatorId || "",
    });

    setShowForm(true);
  };

  const handleAvailability = (stay) => {
    const currentlyAvailable =
      stay.availabilityStatus === "available" || stay.status === "active";

    updateStay(stay.id, {
      availabilityStatus: currentlyAvailable ? "unavailable" : "available",
      status: currentlyAvailable ? "unavailable" : "active",
    });

    setStays(readStays());
  };

  const handleDelete = (stay) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${stay.name}" from the stays inventory?`,
    );

    if (!confirmed) return;

    deleteStay(stay.id);
    setStays(readStays());
  };

  return (
    <div className="stays-management">
      <div className="stays-management-header">
        <div>
          <span className="stays-eyebrow">PROPERTY & ACCOMMODATION</span>
          <h1>Stays Management</h1>
          <p>
            Manage ÉLAN HOMES short-stay accommodation, including BNBs and
            serviced apartments.
          </p>
        </div>

        <button
          className="stays-primary-button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setForm(emptyForm);
              setShowForm(true);
            }
          }}
        >
          {showForm ? "Close Form" : "+ Add New Stay"}
        </button>
      </div>

      <div className="stays-stat-grid">
        <div className="stays-stat-card">
          <span>Total Approved Stays</span>
          <strong>{activeStays.length}</strong>
        </div>

        <div className="stays-stat-card">
          <span>Available Stays</span>
          <strong>{availableCount}</strong>
        </div>

        <div className="stays-stat-card">
          <span>Unavailable Stays</span>
          <strong>{activeStays.length - availableCount}</strong>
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
                placeholder="Paste the stay image URL"
              />
            </label>

            <label className="stays-full-width">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="4"
                placeholder="Describe the accommodation..."
              />
            </label>

            {/* CURATOR ASSIGNMENT */}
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
            >
              Cancel
            </button>

            <button type="submit" className="stays-primary-button">
              {editingId !== null ? "Save Changes" : "Add Stay"}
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
          />
        </div>

        {filteredStays.length === 0 ? (
          <div className="stays-empty-state">
            <h3>No stays found</h3>
            <p>Approved accommodation listings will appear here.</p>
          </div>
        ) : (
          <div className="stays-list-grid">
            {filteredStays.map((stay) => {
              const isAvailable =
                stay.availabilityStatus === "available" ||
                stay.status === "active";

              return (
                <article className="stays-list-card" key={stay.id}>
                  <div className="stays-card-image">
                    {stay.image ? (
                      <img src={stay.image} alt={stay.name} />
                    ) : (
                      <div className="stays-image-placeholder">ÉLAN HOMES</div>
                    )}

                    <span
                      className={`stays-status ${
                        isAvailable ? "is-available" : "is-unavailable"
                      }`}
                    >
                      {isAvailable ? "Available" : "Unavailable"}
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

                    <strong className="stays-card-price">
                      KSh {Number(stay.price || 0).toLocaleString("en-KE")}
                      <small> / night</small>
                    </strong>

                    <div className="stays-card-details">
                      <span>{stay.bedrooms ?? 0} Bedrooms</span>
                      <span>{stay.bathrooms ?? 0} Bathrooms</span>
                      {stay.guests && <span>{stay.guests} Guests</span>}
                    </div>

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
                      <button onClick={() => handleEdit(stay)}>Edit</button>

                      <button onClick={() => handleAvailability(stay)}>
                        {isAvailable ? "Mark Unavailable" : "Make Available"}
                      </button>

                      <button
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
        Company-created listings are added directly to the approved inventory.
        Independent curator submissions follow a separate review and approval
        process.
      </p>
    </div>
  );
}

export default StaysManagement;
