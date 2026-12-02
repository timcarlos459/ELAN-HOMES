import { useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import "./CuratorProfile.css";

const STORAGE_KEY = "elanCuratorApplication";
const CURATOR_REGISTRY_KEY = "elanCurators";

const categories = ["Land", "Properties", "Stays"];

const initialFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  businessName: "",
  businessType: "",
  county: "",
  town: "",
  categories: [],
  description: "",
};

const validStatuses = [
  "not_submitted",
  "draft",
  "pending",
  "under_review",
  "approved",
  "rejected",
  "suspended",
];

function normalizeCategories(savedCategories) {
  if (!Array.isArray(savedCategories)) return [];

  return savedCategories
    .map((category) => {
      const normalized = String(category).toLowerCase();

      if (normalized === "land") return "Land";
      if (normalized === "properties") return "Properties";
      if (normalized === "stays") return "Stays";

      return null;
    })
    .filter((category) => category && categories.includes(category));
}

function readRegistry() {
  try {
    const saved = localStorage.getItem(CURATOR_REGISTRY_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed)
      ? parsed.filter(
          (curator) =>
            curator !== null &&
            typeof curator === "object" &&
            !Array.isArray(curator),
        )
      : [];
  } catch {
    return [];
  }
}

function getSavedApplication() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return {
        curatorId: "",
        curatorName: "",
        profile: { ...initialFormData },
        status: "not_submitted",
      };
    }

    const parsed = JSON.parse(saved);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid curator application data");
    }

    const savedProfile =
      parsed.profile &&
      typeof parsed.profile === "object" &&
      !Array.isArray(parsed.profile)
        ? parsed.profile
        : {};

    let curatorId = parsed.curatorId || savedProfile.curatorId || "";

    const savedEmail = String(savedProfile.email || "")
      .trim()
      .toLowerCase();

    if (!curatorId && savedEmail) {
      const matchingCurator = readRegistry().find(
        (curator) =>
          String(curator.email || "")
            .trim()
            .toLowerCase() === savedEmail,
      );

      curatorId = matchingCurator?.curatorId || "";
    }

    const curatorName =
      parsed.curatorName ||
      savedProfile.curatorName ||
      `${savedProfile.firstName || ""} ${savedProfile.lastName || ""}`.trim();

    const savedStatus = String(parsed.status || "not_submitted").toLowerCase();

    const status = validStatuses.includes(savedStatus)
      ? savedStatus
      : "not_submitted";

    return {
      ...parsed,
      curatorId,
      curatorName,
      status,
      profile: {
        ...initialFormData,
        ...savedProfile,
        curatorId,
        curatorName,
        categories: normalizeCategories(savedProfile.categories),
      },
    };
  } catch {
    return {
      curatorId: "",
      curatorName: "",
      profile: { ...initialFormData },
      status: "not_submitted",
    };
  }
}

function updateCuratorRegistry(application) {
  if (!application.curatorId) return false;

  try {
    const saved = readRegistry();

    const matchingCurator = saved.some(
      (curator) => curator.curatorId === application.curatorId,
    );

    if (!matchingCurator) {
      return false;
    }

    const updatedRegistry = saved.map((curator) => {
      if (curator.curatorId !== application.curatorId) {
        return curator;
      }

      return {
        ...curator,
        curatorName: application.curatorName,
        email: application.profile.email,
        status: application.status,
        profile: application.profile,
        updatedAt: new Date().toISOString(),
      };
    });

    localStorage.setItem(CURATOR_REGISTRY_KEY, JSON.stringify(updatedRegistry));

    return true;
  } catch (error) {
    console.error("Unable to update curator registry:", error);
    return false;
  }
}

function notifyDashboard() {
  window.dispatchEvent(new Event("elanCuratorApplicationUpdated"));
  window.dispatchEvent(new Event("elanCuratorRegistryUpdated"));
}

function CuratorProfile() {
  const [application, setApplication] = useState(getSavedApplication);
  const [formData, setFormData] = useState(application.profile);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const isSubmitted = [
    "pending",
    "under_review",
    "approved",
    "rejected",
    "suspended",
  ].includes(application.status);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  }

  function handleCategoryChange(category) {
    setFormData((previous) => ({
      ...previous,
      categories: previous.categories.includes(category)
        ? previous.categories.filter((item) => item !== category)
        : [...previous.categories, category],
    }));

    setMessage("");
  }

  function validateForm() {
    if (!application.curatorId) {
      return "Your Curator ID could not be found. Please complete curator registration first.";
    }

    const requiredFields = [
      ["firstName", "First name"],
      ["lastName", "Last name"],
      ["email", "Email address"],
      ["phone", "Phone number"],
      ["businessType", "Business type"],
      ["county", "County"],
      ["town", "Town or area"],
      ["description", "Business description"],
    ];

    for (const [field, label] of requiredFields) {
      if (!String(formData[field] || "").trim()) {
        return `${label} is required.`;
      }
    }

    const email = String(formData.email).trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Please enter a valid email address.";
    }

    if (formData.categories.length === 0) {
      return "Please select at least one listing category.";
    }

    if (formData.description.trim().length < 20) {
      return "Please provide a business description of at least 20 characters.";
    }

    return "";
  }

  function createUpdatedApplication(status) {
    const curatorName =
      `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim();

    return {
      ...application,
      curatorId: application.curatorId,
      curatorName,
      profile: {
        ...formData,
        email: formData.email.trim(),
        curatorId: application.curatorId,
        curatorName,
        categories: normalizeCategories(formData.categories),
      },
      status,
      updatedAt: new Date().toISOString(),
      ...(status === "pending"
        ? { submittedAt: new Date().toISOString() }
        : {}),
    };
  }

  function saveApplication(updatedApplication, successMessage) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedApplication));

      const registryUpdated = updateCuratorRegistry(updatedApplication);

      setApplication(updatedApplication);
      setFormData(updatedApplication.profile);

      notifyDashboard();

      setMessage(
        registryUpdated
          ? successMessage
          : `${successMessage} Your local application was saved, but the curator registry could not be updated. Backend synchronization will be required.`,
      );

      setMessageType("success");
    } catch (error) {
      console.error("Unable to save curator application:", error);

      setMessage(
        "Unable to save your application. Please check your browser storage and try again.",
      );

      setMessageType("error");
    }
  }

  function saveDraft() {
    if (isSubmitted) {
      setMessage(
        "Your application has already been submitted. Contact ÉLAN HOMES if you need to update it.",
      );

      setMessageType("error");
      return;
    }

    if (!application.curatorId) {
      setMessage(
        "Your Curator ID could not be found. Please complete curator registration first.",
      );

      setMessageType("error");
      return;
    }

    const updatedApplication = createUpdatedApplication("draft");

    saveApplication(
      updatedApplication,
      "Your profile draft has been saved in this browser. Your Curator ID has been preserved. It has not been submitted to ÉLAN HOMES.",
    );
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitted) {
      setMessage(
        "An application has already been submitted. Please contact ÉLAN HOMES if you need to update it.",
      );

      setMessageType("error");
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setMessage(validationError);
      setMessageType("error");
      return;
    }

    const updatedApplication = createUpdatedApplication("pending");

    saveApplication(
      updatedApplication,
      "Your application has been submitted in this browser demonstration. Your Curator ID has been preserved and your dashboard will show the pending status. This is not yet a live submission to ÉLAN HOMES.",
    );
  }

  return (
    <main className="curator-profile-page">
      <SEO
        title="Curator Profile | ÉLAN HOMES"
        description="Complete your ÉLAN HOMES curator profile and application."
        noindex={true}
      />

      <section className="curator-profile-header">
        <span>ÉLAN HOMES PARTNER PORTAL</span>

        <h1>Curator Profile</h1>

        <p>
          Tell us about yourself and the property or accommodation services you
          provide.
        </p>

        <Link to="/curator">← Back to Dashboard</Link>
      </section>

      <section className="curator-profile-container">
        <div className="curator-profile-intro">
          <span>YOUR INFORMATION</span>

          <h2>Build your curator profile</h2>

          <p>
            Complete your information to help ÉLAN HOMES understand your
            business, operating locations and listing categories.
          </p>
        </div>

        <div className="curator-form-section">
          <h3>Your ÉLAN HOMES Curator ID</h3>

          <div className="curator-form-group">
            <label htmlFor="curatorId">Permanent Curator ID</label>

            <input
              id="curatorId"
              type="text"
              value={application.curatorId || "Not assigned"}
              readOnly
              aria-readonly="true"
            />

            <small>
              This ID is generated during registration. It cannot be changed
              from your profile.
            </small>
          </div>
        </div>

        {isSubmitted && (
          <div className="curator-profile-message success" role="status">
            Your application has already been submitted. Your current
            application status is: {application.status.replace(/_/g, " ")}.
            Contact ÉLAN HOMES if you need to update your information.
          </div>
        )}

        <form className="curator-profile-form" onSubmit={handleSubmit}>
          <fieldset disabled={isSubmitted}>
            <div className="curator-form-section">
              <h3>Personal Information</h3>

              <div className="curator-form-grid">
                <div className="curator-form-group">
                  <label htmlFor="firstName">First Name</label>

                  <input
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Enter first name"
                    required
                  />
                </div>

                <div className="curator-form-group">
                  <label htmlFor="lastName">Last Name</label>

                  <input
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Enter last name"
                    required
                  />
                </div>

                <div className="curator-form-group">
                  <label htmlFor="email">Email Address</label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter email address"
                    required
                  />
                </div>

                <div className="curator-form-group">
                  <label htmlFor="phone">Phone Number</label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+254..."
                    required
                  />
                </div>
              </div>
            </div>

            <div className="curator-form-section">
              <h3>Business Information</h3>

              <div className="curator-form-grid">
                <div className="curator-form-group">
                  <label htmlFor="businessName">Business / Agency Name</label>

                  <input
                    id="businessName"
                    name="businessName"
                    value={formData.businessName}
                    onChange={handleChange}
                    placeholder="Enter business name"
                  />
                </div>

                <div className="curator-form-group">
                  <label htmlFor="businessType">Business Type</label>

                  <select
                    id="businessType"
                    name="businessType"
                    value={formData.businessType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select business type</option>
                    <option value="individual">Independent Curator</option>
                    <option value="agency">Real Estate Agency</option>
                    <option value="property-manager">Property Manager</option>
                    <option value="accommodation-provider">
                      Accommodation Provider
                    </option>
                    <option value="land-agent">Land Agent</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="curator-form-section">
              <h3>Operating Locations</h3>

              <div className="curator-form-grid">
                <div className="curator-form-group">
                  <label htmlFor="county">County</label>

                  <input
                    id="county"
                    name="county"
                    value={formData.county}
                    onChange={handleChange}
                    placeholder="e.g. Nairobi"
                    required
                  />
                </div>

                <div className="curator-form-group">
                  <label htmlFor="town">Town / Area</label>

                  <input
                    id="town"
                    name="town"
                    value={formData.town}
                    onChange={handleChange}
                    placeholder="e.g. Karen"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="curator-form-section">
              <h3>Listing Categories</h3>

              <p className="curator-form-description">
                Select all categories you intend to manage.
              </p>

              <div className="curator-category-options">
                {categories.map((category) => (
                  <label className="curator-category-option" key={category}>
                    <input
                      type="checkbox"
                      checked={formData.categories.includes(category)}
                      onChange={() => handleCategoryChange(category)}
                    />

                    <span>{category}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="curator-form-section">
              <h3>About Your Business</h3>

              <div className="curator-form-group">
                <label htmlFor="description">Short Business Description</label>

                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Tell us about your experience, services and the areas you cover..."
                  rows="5"
                  maxLength="1000"
                  required
                />

                <small>Maximum 1,000 characters.</small>
              </div>
            </div>
          </fieldset>

          {message && (
            <div
              className={`curator-profile-message ${messageType}`}
              role="status"
              aria-live="polite"
            >
              {message}
            </div>
          )}

          <div className="curator-profile-actions">
            <Link to="/curator">Cancel</Link>

            {!isSubmitted && (
              <>
                <button
                  type="button"
                  className="curator-save-draft"
                  onClick={saveDraft}
                >
                  SAVE DRAFT
                </button>

                <button type="submit">SUBMIT APPLICATION</button>
              </>
            )}
          </div>
        </form>

        <p className="curator-profile-demo-note">
          This profile currently uses browser storage for demonstration.
          Applications are not yet transmitted to ÉLAN HOMES. Live account
          verification and application processing will be connected later.
        </p>
      </section>
    </main>
  );
}

export default CuratorProfile;
