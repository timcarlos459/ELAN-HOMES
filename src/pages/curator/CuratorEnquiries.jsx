import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./CuratorEnquiries.css";

const ENQUIRIES_KEY = "elanCuratorEnquiries";
const RESPONSES_KEY = "elanCuratorEnquiryResponses";

function readStorage(key) {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed)
      ? parsed.filter(
          (item) =>
            item !== null && typeof item === "object" && !Array.isArray(item),
        )
      : [];
  } catch {
    return [];
  }
}

function CuratorEnquiries() {
  const [enquiries] = useState(() => readStorage(ENQUIRIES_KEY));
  const [responses, setResponses] = useState(() => readStorage(RESPONSES_KEY));
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [responseText, setResponseText] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    document.title = "Curator Enquiries | ÉLAN HOMES";

    return () => {
      document.title = "ÉLAN HOMES";
    };
  }, []);

  const filters = ["All", "New", "In Progress", "Responded", "Closed"];

  const filteredEnquiries =
    activeFilter === "All"
      ? enquiries
      : enquiries.filter(
          (item) =>
            String(item.status || "New").toLowerCase() ===
            activeFilter.toLowerCase(),
        );

  function getResponse(enquiryId) {
    return responses.find(
      (item) => String(item.enquiryId) === String(enquiryId),
    );
  }

  function submitResponse(event) {
    event.preventDefault();

    if (!selectedEnquiry || !responseText.trim()) return;

    const enquiryId = selectedEnquiry.id;

    if (enquiryId === undefined || enquiryId === null) return;

    const newResponse = {
      id: `EER-${crypto.randomUUID()}`,
      enquiryId,
      message: responseText.trim(),
      submittedAt: new Date().toISOString(),
      status: "Submitted to ÉLAN HOMES",
    };

    const updatedResponses = [
      ...responses.filter(
        (item) => String(item.enquiryId) !== String(enquiryId),
      ),
      newResponse,
    ];

    try {
      localStorage.setItem(RESPONSES_KEY, JSON.stringify(updatedResponses));

      setResponses(updatedResponses);
      setSelectedEnquiry(null);
      setResponseText("");
      setSuccessMessage(
        "Your update has been saved in this browser's demo records.",
      );

      window.setTimeout(() => setSuccessMessage(""), 4000);
    } catch {
      setSuccessMessage(
        "Unable to save your update. Please check your browser storage.",
      );
    }
  }

  function formatDate(value) {
    if (!value) return "Date not provided";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date not provided";
    }

    return date.toLocaleDateString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <main className="curator-enquiries-page">
      <header className="curator-enquiries-header">
        <Link to="/curator" className="curator-enquiries-back">
          ← Back to Dashboard
        </Link>

        <span>ÉLAN HOMES</span>
      </header>

      <div className="curator-enquiries-container">
        <section className="curator-enquiries-hero">
          <p className="curator-enquiries-eyebrow">CURATOR WORKSPACE</p>

          <h1>Enquiries</h1>

          <p>
            Review enquiries relating to your listings and provide accurate
            information to the ÉLAN HOMES team.
          </p>
        </section>

        <div className="curator-enquiries-notice">
          <strong>Our communication policy</strong>

          <p>
            ÉLAN HOMES manages all communication with clients. Curators should
            submit property information, availability updates and other relevant
            details through this workspace. Do not contact clients privately.
          </p>
        </div>

        {successMessage && (
          <div
            className="curator-enquiries-success"
            role="status"
            aria-live="polite"
          >
            {successMessage}
          </div>
        )}

        <section className="curator-enquiries-summary">
          <div>
            <span>Total Enquiries</span>
            <strong>{enquiries.length}</strong>
          </div>

          <div>
            <span>New</span>
            <strong>
              {
                enquiries.filter(
                  (item) =>
                    String(item.status || "New").toLowerCase() === "new",
                ).length
              }
            </strong>
          </div>

          <div>
            <span>Responded</span>
            <strong>
              {
                enquiries.filter(
                  (item) =>
                    String(item.status || "").toLowerCase() === "responded",
                ).length
              }
            </strong>
          </div>
        </section>

        <section className="curator-enquiries-section">
          <div className="curator-enquiries-title">
            <div>
              <h2>Enquiry Records</h2>
              <p>Enquiries assigned to your listings.</p>
            </div>
          </div>

          <div className="curator-enquiries-filters">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                className={activeFilter === filter ? "active" : ""}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          {filteredEnquiries.length === 0 ? (
            <div className="curator-enquiries-empty">
              <div className="curator-enquiries-empty-icon">✉</div>

              <h3>No enquiries available</h3>

              <p>
                {enquiries.length === 0
                  ? "There are currently no enquiry records assigned to your account. New enquiries will appear here when they are assigned."
                  : "There are no enquiries under this status."}
              </p>
            </div>
          ) : (
            <div className="curator-enquiries-list">
              {filteredEnquiries.map((enquiry, index) => {
                const response = getResponse(enquiry.id);

                return (
                  <article
                    className="curator-enquiry-card"
                    key={enquiry.id || enquiry.reference || `enquiry-${index}`}
                  >
                    <div className="curator-enquiry-top">
                      <span className="curator-enquiry-reference">
                        {enquiry.reference || enquiry.id || "No reference"}
                      </span>

                      <span
                        className={`curator-enquiry-status ${String(
                          enquiry.status || "New",
                        )
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {enquiry.status || "New"}
                      </span>
                    </div>

                    <h3>
                      {enquiry.listingTitle ||
                        enquiry.propertyName ||
                        "Listing enquiry"}
                    </h3>

                    <p className="curator-enquiry-location">
                      {enquiry.location || "Location not provided"}
                    </p>

                    <div className="curator-enquiry-details">
                      <div>
                        <span>Enquiry Type</span>
                        <strong>
                          {enquiry.enquiryType || "General enquiry"}
                        </strong>
                      </div>

                      <div>
                        <span>Date Received</span>
                        <strong>
                          {formatDate(enquiry.createdAt || enquiry.submittedAt)}
                        </strong>
                      </div>
                    </div>

                    <p className="curator-enquiry-message">
                      {enquiry.message || "No additional details provided."}
                    </p>

                    {response && (
                      <p className="curator-enquiry-response-status">
                        <strong>Update recorded:</strong>{" "}
                        {formatDate(response.submittedAt)}
                      </p>
                    )}

                    <button
                      type="button"
                      className="curator-enquiry-action"
                      onClick={() => {
                        setSelectedEnquiry(enquiry);
                        setResponseText(response?.message || "");
                      }}
                    >
                      {response
                        ? "View / Update Information"
                        : "Provide Information"}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="curator-enquiries-footer">
          <p>
            Need assistance? Contact the ÉLAN HOMES team through your official
            support channel.
          </p>

          <Link to="/curator">Return to Dashboard</Link>

          <p className="curator-enquiries-demo">
            Demonstration workspace — records are stored locally in this browser
            and are not transmitted to ÉLAN HOMES.
          </p>
        </footer>
      </div>

      {selectedEnquiry && (
        <div
          className="curator-enquiry-modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedEnquiry(null);
            }
          }}
        >
          <section
            className="curator-enquiry-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="curator-enquiry-modal-title"
          >
            <button
              type="button"
              className="curator-enquiry-modal-close"
              onClick={() => setSelectedEnquiry(null)}
              aria-label="Close"
            >
              ×
            </button>

            <p className="curator-enquiries-eyebrow">INTERNAL ENQUIRY UPDATE</p>

            <h2 id="curator-enquiry-modal-title">
              Provide Listing Information
            </h2>

            <p>
              Submit accurate information for the ÉLAN HOMES team to review and
              use when responding to the client.
            </p>

            <form onSubmit={submitResponse}>
              <label htmlFor="curator-enquiry-response">
                Your information / update
              </label>

              <textarea
                id="curator-enquiry-response"
                value={responseText}
                onChange={(event) => setResponseText(event.target.value)}
                placeholder="Provide availability, viewing arrangements, property details or other relevant information..."
                required
                rows={6}
              />

              <button type="submit" className="curator-enquiry-submit">
                SUBMIT UPDATE TO ÉLAN HOMES
              </button>
            </form>

            <p className="curator-enquiry-modal-note">
              This demonstration saves the update locally. It does not send a
              notification or contact a client.
            </p>
          </section>
        </div>
      )}
    </main>
  );
}

export default CuratorEnquiries;
