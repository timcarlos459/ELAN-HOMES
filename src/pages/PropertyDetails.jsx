import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  readProperties,
  subscribeToPropertyUpdates,
} from "../data/propertyStore";
import { getSavedListings, toggleSavedListing } from "../utils/savedListings";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";
import "./PropertyDetails.css";

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  /* =====================================
     SHARED PROPERTY INVENTORY
  ===================================== */

  const [properties, setProperties] = useState(() => readProperties());

  useEffect(() => {
    const refreshProperties = () => {
      setProperties(readProperties());
    };

    return subscribeToPropertyUpdates(refreshProperties);
  }, []);

  /* =====================================
     FIND PROPERTY
  ===================================== */

  const property = properties.find(
    (item) =>
      String(item.id) === String(id) &&
      String(item.status || "").toLowerCase() !== "demo" &&
      String(item.availabilityStatus || "").toLowerCase() !== "demo" &&
      !["pending", "rejected"].includes(
        String(item.approvalStatus || "").toLowerCase(),
      ),
  );

  /* =====================================
     PROPERTY STATUS
  ===================================== */

  const propertyStatus = String(
    property?.availabilityStatus || property?.status || "",
  ).toLowerCase();

  const isSold = propertyStatus === "sold" || property?.isSold === true;

  const isAvailable =
    !isSold && propertyStatus !== "unavailable" && propertyStatus !== "blocked";

  const isApproved =
    !property?.approvalStatus ||
    String(property.approvalStatus).toLowerCase() === "approved";

  const isFeatured =
    isApproved && property?.promotion?.status === "active" && isAvailable;

  /* =====================================
     PROPERTY GALLERY
  ===================================== */

  const gallery = property
    ? Array.isArray(property.gallery) && property.gallery.length > 0
      ? property.gallery
      : property.image
        ? [property.image]
        : []
    : [];

  /* =====================================
     STATES
  ===================================== */

  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [savedListings, setSavedListings] = useState(() => getSavedListings());

  const [showAccountOptions, setShowAccountOptions] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);

  /* =====================================
     SAFE GALLERY IMAGE INDEX
  ===================================== */

  const activeImageIndex = Math.min(
    selectedImage,
    Math.max(gallery.length - 1, 0),
  );

  /* =====================================
     SAVED PROPERTY
  ===================================== */

  const isSaved = savedListings.some(
    (item) => item.type === "property" && item.id === property?.id,
  );

  const handleSaveProperty = () => {
    if (!property) return;

    const updatedListings = toggleSavedListing("property", property.id);

    setSavedListings(updatedListings);
  };

  /* =====================================
     VIEWING REQUEST LINKS
  ===================================== */

  const viewingRequestPath = property
    ? `/enquiry/property/${property.id}?type=viewing`
    : "/properties";

  const signInLink = `/signin?redirect=${encodeURIComponent(
    viewingRequestPath,
  )}`;

  const registerLink = `/register?redirect=${encodeURIComponent(
    viewingRequestPath,
  )}`;

  /* =====================================
     PROPERTY VIEWING AUTHENTICATION
  ===================================== */

  const handleArrangeViewing = async () => {
    if (!property || checkingAuth) return;

    setCheckingAuth(true);

    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) throw error;

      if (session?.user) {
        navigate(viewingRequestPath);
        return;
      }

      setShowAccountOptions(true);
    } catch (error) {
      console.error("Property viewing authentication check failed:", error);

      alert(
        "We could not verify your account. Please refresh the page and try again.",
      );
    } finally {
      setCheckingAuth(false);
    }
  };

  /* =====================================
     PRICE FORMATTER
  ===================================== */

  const formatPrice = (price) => {
    const amount = Number(price);

    if (!Number.isFinite(amount) || amount <= 0) {
      return "Price on Request";
    }

    if (amount >= 1000000) {
      return `KSh ${(amount / 1000000).toLocaleString("en-KE", {
        maximumFractionDigits: 1,
      })}M`;
    }

    return `KSh ${amount.toLocaleString("en-KE")}`;
  };

  /* =====================================
     SEO
  ===================================== */

  const seoTitle = property
    ? `${property.name} ${
        isSold ? "Sold" : "for Sale"
      } in ${property.location} | ÉLAN HOMES`
    : "Property Coming Soon | ÉLAN HOMES";

  const seoDescription = property
    ? `Explore ${property.name}, a ${
        property.type?.toLowerCase() || "property"
      } in ${property.location}, Kenya. View property details and enquire with ÉLAN HOMES.`
    : "Property listings are coming soon. Explore accommodation and discover property opportunities across Kenya with ÉLAN HOMES.";

  /* =====================================
     LIGHTBOX KEYBOARD CONTROLS
  ===================================== */

  useEffect(() => {
    if (!lightboxOpen || gallery.length === 0) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setLightboxOpen(false);
      }

      if (event.key === "ArrowLeft") {
        setSelectedImage((current) =>
          current === 0 ? gallery.length - 1 : current - 1,
        );
      }

      if (event.key === "ArrowRight") {
        setSelectedImage((current) =>
          current === gallery.length - 1 ? 0 : current + 1,
        );
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxOpen, gallery.length]);

  /* =====================================
     ACCOUNT MODAL KEYBOARD CONTROL
  ===================================== */

  useEffect(() => {
    if (!showAccountOptions) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowAccountOptions(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showAccountOptions]);

  /* =====================================
     PROPERTY NOT FOUND
  ===================================== */

  if (!property) {
    return (
      <>
        <SEO title={seoTitle} description={seoDescription} />

        <main className="property-not-found">
          <span className="details-label">ÉLAN HOMES</span>

          <h1>Properties Coming Soon</h1>

          <p>
            We are preparing our property collection. Soon, you will be able to
            discover houses, apartments and villas for sale across Kenya.
          </p>

          <Link to="/properties">Explore Properties</Link>

          <Link to="/stays">Explore Stays</Link>
        </main>
      </>
    );
  }

  /* =====================================
     PROPERTY DETAILS PAGE
  ===================================== */

  return (
    <>
      <SEO title={seoTitle} description={seoDescription} />

      <main className="property-details-page">
        {/* BREADCRUMB */}

        <div className="property-breadcrumb">
          <Link to="/">Home</Link>

          <span>/</span>

          <Link to="/properties">Properties</Link>

          <span>/</span>

          <span>{property.name}</span>
        </div>

        {/* PROPERTY HERO AND GALLERY */}

        <section className="property-details-hero">
          <div className="property-details-image">
            {gallery.length > 0 ? (
              <button
                type="button"
                className="main-gallery-image"
                onClick={() => setLightboxOpen(true)}
                aria-label="Open full-screen property gallery"
              >
                <img
                  src={gallery[activeImageIndex]}
                  alt={`${property.name} - Photo ${activeImageIndex + 1}`}
                  decoding="async"
                />

                <span className="gallery-expand-label">View Gallery ↗</span>
              </button>
            ) : (
              <div className="main-gallery-image gallery-empty">
                Property image coming soon
              </div>
            )}

            <span
              className={`details-status ${
                isSold ? "sold" : isAvailable ? "available" : "unavailable"
              }`}
            >
              {isSold ? "SOLD" : isAvailable ? "FOR SALE" : "UNAVAILABLE"}
            </span>

            {isFeatured && (
              <span className="details-featured-badge">FEATURED</span>
            )}
          </div>

          {/* GALLERY THUMBNAILS */}

          {gallery.length > 1 && (
            <div className="property-gallery-thumbnails">
              {gallery.map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={`gallery-thumbnail ${
                    activeImageIndex === index ? "active" : ""
                  }`}
                  onClick={() => setSelectedImage(index)}
                  aria-label={`View property photo ${index + 1}`}
                  aria-pressed={activeImageIndex === index}
                >
                  <img
                    src={image}
                    alt={`${property.name} thumbnail ${index + 1}`}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              ))}
            </div>
          )}

          {/* PROPERTY HEADING */}

          <div className="property-details-heading">
            <div>
              <span className="details-category">{property.type}</span>

              <h1>{property.name}</h1>

              <p className="details-location">{property.location}</p>
            </div>

            <div className="details-price">
              <span>Asking Price</span>

              <strong>{formatPrice(property.price)}</strong>

              <button
                type="button"
                className={`save-listing-btn ${isSaved ? "saved" : ""}`}
                onClick={handleSaveProperty}
                aria-pressed={isSaved}
              >
                {isSaved ? "♥ Saved" : "♡ Save Property"}
              </button>
            </div>
          </div>
        </section>

        {/* PROPERTY INFORMATION */}

        <section className="property-details-content">
          <div className="property-main-information">
            {/* OVERVIEW */}

            <div className="property-overview">
              <span className="details-label">PROPERTY OVERVIEW</span>

              <h2>About This Property</h2>

              <p>
                {property.description ||
                  "Contact ÉLAN HOMES for more information about this property."}
              </p>
            </div>

            {/* SPECIFICATIONS */}

            <div className="property-specifications">
              <div className="specification-item">
                <span>Bedrooms</span>

                <strong>{property.bedrooms ?? "N/A"}</strong>
              </div>

              <div className="specification-item">
                <span>Bathrooms</span>

                <strong>{property.bathrooms ?? "N/A"}</strong>
              </div>

              <div className="specification-item">
                <span>Property Type</span>

                <strong>{property.type || "N/A"}</strong>
              </div>

              <div className="specification-item">
                <span>Location</span>

                <strong>{property.location || "N/A"}</strong>
              </div>

              {property.area && (
                <div className="specification-item">
                  <span>Area</span>

                  <strong>{property.area}</strong>
                </div>
              )}
            </div>

            {/* AMENITIES */}

            <div className="property-amenities">
              <span className="details-label">PROPERTY FEATURES</span>

              <h2>Amenities & Features</h2>

              {Array.isArray(property.amenities) &&
              property.amenities.length > 0 ? (
                <div className="amenities-grid">
                  {property.amenities.map((amenity, index) => (
                    <div className="amenity-item" key={`${amenity}-${index}`}>
                      <span>✓</span>

                      {amenity}
                    </div>
                  ))}
                </div>
              ) : (
                <p>
                  Contact ÉLAN HOMES for information about this property's
                  features and amenities.
                </p>
              )}
            </div>
          </div>

          {/* ENQUIRY PANEL */}

          <aside className="property-enquiry-panel">
            <span className="details-label">
              {isSold || !isAvailable
                ? "PROPERTY STATUS"
                : "INTERESTED IN THIS PROPERTY?"}
            </span>

            {isSold || !isAvailable ? (
              <>
                <h3>
                  {isSold
                    ? "This Property Has Been Sold"
                    : "Viewing Currently Unavailable"}
                </h3>

                <p>
                  {isSold
                    ? "This listing is no longer available for viewing. Contact ÉLAN HOMES if you would like assistance finding a similar property."
                    : "Viewing requests are currently unavailable for this property. Contact ÉLAN HOMES for assistance."}
                </p>

                <Link
                  to={`/enquiry/property/${property.id}`}
                  className="property-enquiry-btn"
                >
                  Enquire About Similar Properties
                </Link>
              </>
            ) : (
              <>
                <h3>Make This Property Yours</h3>

                <p>
                  Contact ÉLAN HOMES to enquire about this property or arrange a
                  viewing.
                </p>

                <button
                  type="button"
                  className="property-enquiry-btn"
                  onClick={handleArrangeViewing}
                  disabled={checkingAuth}
                >
                  {checkingAuth ? "CHECKING ACCOUNT..." : "Arrange a Viewing ↗"}
                </button>

                <p className="viewing-fee-notice">
                  A non-refundable viewing and connection fee applies. The fee
                  is not part of the property purchase price.
                </p>

                <Link
                  to={`/enquiry/property/${property.id}`}
                  className="property-back-btn"
                >
                  General Enquiry
                </Link>
              </>
            )}

            <Link to="/properties" className="property-back-btn">
              ← Back to Properties
            </Link>
          </aside>
        </section>

        {/* FULL-SCREEN IMAGE GALLERY */}

        {lightboxOpen && gallery.length > 0 && (
          <div
            className="property-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Property photo gallery"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close gallery"
            >
              ×
            </button>

            <button
              type="button"
              className="lightbox-arrow lightbox-previous"
              onClick={(event) => {
                event.stopPropagation();

                setSelectedImage((current) =>
                  current === 0 ? gallery.length - 1 : current - 1,
                );
              }}
              aria-label="Previous photo"
            >
              ‹
            </button>

            <div
              className="lightbox-content"
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={gallery[activeImageIndex]}
                alt={`${property.name} - Photo ${activeImageIndex + 1}`}
                decoding="async"
              />

              <p>
                {activeImageIndex + 1} / {gallery.length}
                {" — "}
                {property.name}
              </p>
            </div>

            <button
              type="button"
              className="lightbox-arrow lightbox-next"
              onClick={(event) => {
                event.stopPropagation();

                setSelectedImage((current) =>
                  current === gallery.length - 1 ? 0 : current + 1,
                );
              }}
              aria-label="Next photo"
            >
              ›
            </button>
          </div>
        )}

        {/* SIGN IN / REGISTER MODAL */}

        {showAccountOptions && (
          <div
            className="stay-account-overlay"
            role="presentation"
            onClick={() => setShowAccountOptions(false)}
          >
            <div
              className="stay-account-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="property-account-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="stay-account-close"
                onClick={() => setShowAccountOptions(false)}
                aria-label="Close account options"
              >
                ×
              </button>

              <span>ÉLAN HOMES</span>

              <h2 id="property-account-modal-title">
                Continue to Request a Viewing
              </h2>

              <p>
                Sign in to your existing account or create an ÉLAN HOMES account
                to continue with this property viewing request.
              </p>

              <Link to={signInLink} className="stay-account-signin">
                Sign In to Continue
              </Link>

              <Link to={registerLink} className="stay-account-register">
                Create Account to Continue
              </Link>

              <button
                type="button"
                className="stay-account-cancel"
                onClick={() => setShowAccountOptions(false)}
              >
                Go Back
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
