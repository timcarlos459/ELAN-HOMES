import { useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import "./CuratorBoosts.css";

const BOOST_PACKAGES = [
  {
    id: "starter",
    name: "Starter Boost",
    duration: "7 Days",
    price: 500,
    description: "Give your listing an extra visibility boost.",
    features: [
      "Improved listing visibility",
      "Boosted placement",
      "7-day promotion period",
    ],
  },
  {
    id: "featured",
    name: "Featured Boost",
    duration: "14 Days",
    price: 900,
    description: "Give your listing more exposure to potential clients.",
    features: [
      "Featured listing placement",
      "Improved listing visibility",
      "14-day promotion period",
    ],
    popular: true,
  },
  {
    id: "premium",
    name: "Premium Boost",
    duration: "30 Days",
    price: 1500,
    description: "Enjoy an extended promotional period for your listing.",
    features: [
      "Premium promotional placement",
      "Improved listing visibility",
      "30-day promotion period",
    ],
  },
];

const STORAGE_KEY = "elanCuratorBoostRequests";
function readBoostRequests() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function CuratorBoosts() {
  const [requests] = useState(readBoostRequests);
  const [selectedPackage, setSelectedPackage] = useState("featured");
  const [listingName, setListingName] = useState("");
  const [message, setMessage] = useState("");

  const activeBoosts = requests.filter(
    (request) => request.status === "active",
  );

  const pendingBoosts = requests.filter(
    (request) => request.status === "pending",
  );

  const expiredBoosts = requests.filter(
    (request) => request.status === "expired",
  );

  const selected = BOOST_PACKAGES.find((item) => item.id === selectedPackage);

  const handleRequest = (event) => {
    event.preventDefault();

    if (!listingName.trim()) {
      setMessage("Please enter the name of the listing you want to promote.");
      return;
    }

    const newRequest = {
      id: `BOOST-${crypto.randomUUID()}`,
      listingName: listingName.trim(),
      packageId: selected.id,
      packageName: selected.name,
      duration: selected.duration,
      price: selected.price,
      status: "pending",
      requestedAt: new Date().toISOString(),
    };

    try {
      const updatedRequests = [...readBoostRequests(), newRequest];

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRequests));

      setMessage(
        "Your boost request has been saved. Payment and activation will be available after backend integration.",
      );

      setListingName("");
    } catch {
      setMessage(
        "Unable to save your request in this browser. Please try again.",
      );
    }
  };

  return (
    <main className="curator-boosts">
      <SEO
        title="My Boosts | ÉLAN HOMES"
        description="Manage optional promotional boosts for your ÉLAN HOMES listings."
        noindex={true}
      />

      <section className="curator-boosts-header">
        <span>ÉLAN HOMES PARTNER PORTAL</span>

        <h1>My Boosts</h1>

        <p>
          Give your approved property and stay listings additional visibility
          through optional promotional packages.
        </p>

        <Link to="/curator" className="boost-back-link">
          ← Back to Dashboard
        </Link>
      </section>

      <section className="curator-boosts-content">
        <div className="boost-information">
          <div>
            <span className="boost-eyebrow">OPTIONAL PROMOTION</span>
            <h2>Make your listings stand out.</h2>
            <p>
              Standard listings remain free. Boosting is optional and is
              intended to give eligible listings additional promotional
              visibility on ÉLAN HOMES.
            </p>
          </div>

          <div className="boost-information-note">
            <strong>Important</strong>
            <p>
              Only approved and published listings will qualify for a boost.
              Payment must be verified before a promotion can be activated.
            </p>
          </div>
        </div>

        <section className="boost-overview">
          <article>
            <span>Active Boosts</span>
            <strong>{activeBoosts.length}</strong>
          </article>

          <article>
            <span>Pending Requests</span>
            <strong>{pendingBoosts.length}</strong>
          </article>

          <article>
            <span>Expired Boosts</span>
            <strong>{expiredBoosts.length}</strong>
          </article>
        </section>

        <section className="boost-packages-section">
          <div className="boost-section-heading">
            <span>OUR PACKAGES</span>
            <h2>Choose your boost package</h2>
            <p>Select a promotional period that suits your listing.</p>
          </div>

          <div className="boost-packages-grid">
            {BOOST_PACKAGES.map((item) => (
              <article
                key={item.id}
                className={`boost-package-card ${
                  item.popular ? "popular" : ""
                } ${selectedPackage === item.id ? "selected" : ""}`}
              >
                {item.popular && (
                  <span className="boost-popular-label">POPULAR CHOICE</span>
                )}

                <h3>{item.name}</h3>

                <div className="boost-price">
                  <strong>KSh {item.price.toLocaleString("en-KE")}</strong>
                </div>

                <span className="boost-duration">{item.duration}</span>

                <p>{item.description}</p>

                <ul>
                  {item.features.map((feature) => (
                    <li key={feature}>
                      <span>✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  className={
                    selectedPackage === item.id
                      ? "boost-selected-button"
                      : "boost-select-button"
                  }
                  onClick={() => setSelectedPackage(item.id)}
                >
                  {selectedPackage === item.id ? "SELECTED" : "SELECT PACKAGE"}
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="boost-request-section">
          <div className="boost-section-heading">
            <span>START A PROMOTION</span>
            <h2>Request a listing boost</h2>
            <p>
              Enter the name of your approved listing and select your preferred
              package.
            </p>
          </div>

          <form onSubmit={handleRequest} className="boost-request-form">
            <div className="boost-form-group">
              <label htmlFor="boost-listing">Listing name</label>

              <input
                id="boost-listing"
                type="text"
                value={listingName}
                onChange={(event) => setListingName(event.target.value)}
                placeholder="Enter your approved property or stay listing"
                required
              />
            </div>

            <div className="boost-selected-summary">
              <span>Selected package</span>
              <strong>{selected.name}</strong>
              <p>
                KSh {selected.price.toLocaleString("en-KE")} ·{" "}
                {selected.duration}
              </p>
            </div>

            <button type="submit" className="boost-submit-button">
              REQUEST BOOST
            </button>

            {message && (
              <p className="boost-feedback" role="status">
                {message}
              </p>
            )}
          </form>

          <p className="boost-demo-notice">
            This is a frontend demonstration. Requests are stored in this
            browser only. Listing eligibility checks, payment verification and
            boost activation will be connected to the backend later.
          </p>
        </section>

        <section className="boost-history-section">
          <div className="boost-section-heading">
            <span>PROMOTION RECORDS</span>
            <h2>Your boost activity</h2>
            <p>Review your previously saved boost requests.</p>
          </div>

          {requests.length === 0 ? (
            <div className="boost-empty-state">
              <h3>No boost activity yet</h3>
              <p>Your boost requests and promotion records will appear here.</p>
            </div>
          ) : (
            <div className="boost-history-list">
              {requests.map((request) => (
                <article className="boost-history-item" key={request.id}>
                  <div>
                    <h3>{request.listingName}</h3>
                    <p>
                      {request.packageName} · {request.duration}
                    </p>
                    <span>
                      Requested{" "}
                      {new Date(request.requestedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="boost-history-right">
                    <strong>
                      KSh {Number(request.price).toLocaleString("en-KE")}
                    </strong>

                    <span className={`boost-status ${request.status}`}>
                      {request.status.replace("_", " ")}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="boost-footer-note">
          <h2>Need help with promotions?</h2>
          <p>
            Contact the ÉLAN HOMES team for assistance with listing eligibility
            and promotional packages.
          </p>
          <Link to="/contact">CONTACT ÉLAN HOMES →</Link>
        </section>
      </section>
    </main>
  );
}

export default CuratorBoosts;
