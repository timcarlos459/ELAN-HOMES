import { useEffect, useMemo, useState } from "react";
import "./CuratorAgreements.css";

const CURATORS_KEY = "elanCurators";
const AGREEMENTS_KEY = "elanCuratorAgreements";

const readStorage = (key, fallback = []) => {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : fallback;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const saveAgreements = (records) => {
  localStorage.setItem(AGREEMENTS_KEY, JSON.stringify(records));
  window.dispatchEvent(new Event("elanCuratorAgreementsUpdated"));
};

const getCuratorName = (curator) =>
  curator.curatorName ||
  curator.profile?.fullName ||
  curator.profile?.name ||
  "Name not provided";

const getStatusClass = (status) =>
  String(status || "Draft")
    .toLowerCase()
    .replace(/\s+/g, "-");

const formatDate = (value) => {
  if (!value) return "Not set";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? "Not set"
    : date.toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

function CuratorAgreements() {
  const [curators, setCurators] = useState(() => readStorage(CURATORS_KEY));
  const [agreements, setAgreements] = useState(() =>
    readStorage(AGREEMENTS_KEY),
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState("");

  const emptyForm = {
    curatorId: "",
    agreementType: "Curator Service Agreement",
    title: "",
    reference: "",
    startDate: "",
    endDate: "",
    renewalDate: "",
    status: "Draft",
    signedDate: "",
    signedBy: "",
    notes: "",
  };

  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    const refreshCurators = () => setCurators(readStorage(CURATORS_KEY));

    const refreshAgreements = () => setAgreements(readStorage(AGREEMENTS_KEY));

    window.addEventListener("storage", refreshCurators);
    window.addEventListener("elanCuratorsUpdated", refreshCurators);
    window.addEventListener("elanCuratorAgreementsUpdated", refreshAgreements);

    return () => {
      window.removeEventListener("storage", refreshCurators);
      window.removeEventListener("elanCuratorsUpdated", refreshCurators);
      window.removeEventListener(
        "elanCuratorAgreementsUpdated",
        refreshAgreements,
      );
    };
  }, []);

  const curatorOptions = useMemo(
    () => curators.filter((curator) => curator.curatorId),
    [curators],
  );

  const enrichedAgreements = useMemo(
    () =>
      agreements.map((agreement) => {
        const curator = curators.find(
          (item) => item.curatorId === agreement.curatorId,
        );

        return {
          ...agreement,
          curatorName: curator
            ? getCuratorName(curator)
            : agreement.curatorName || "Curator record unavailable",
        };
      }),
    [agreements, curators],
  );

  const filteredAgreements = enrichedAgreements.filter((agreement) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      [
        agreement.curatorName,
        agreement.curatorId,
        agreement.title,
        agreement.reference,
        agreement.agreementType,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
      );

    const matchesFilter =
      filter === "all" ||
      String(agreement.status || "Draft").toLowerCase() ===
        filter.toLowerCase();

    return matchesSearch && matchesFilter;
  });

  const activeCount = agreements.filter(
    (item) => item.status === "Active",
  ).length;

  const draftCount = agreements.filter(
    (item) => item.status === "Draft",
  ).length;

  const expiringCount = agreements.filter((item) => {
    if (!item.endDate || item.status !== "Active") return false;

    const daysRemaining = Math.ceil(
      (new Date(`${item.endDate}T00:00:00`).getTime() -
        new Date().setHours(0, 0, 0, 0)) /
        86400000,
    );

    return daysRemaining >= 0 && daysRemaining <= 60;
  }).length;

  const openNewForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setFeedback("");
    setShowForm(true);
  };

  const openEditForm = (agreement) => {
    setEditingId(agreement.id);
    setFormData({
      ...emptyForm,
      ...agreement,
    });
    setFeedback("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
    setFeedback("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!formData.curatorId || !formData.title.trim()) {
      setFeedback("Select a curator and enter an agreement title.");
      return;
    }

    if (
      formData.startDate &&
      formData.endDate &&
      formData.endDate < formData.startDate
    ) {
      setFeedback("The end date cannot be earlier than the start date.");
      return;
    }

    if (
      formData.renewalDate &&
      formData.endDate &&
      formData.renewalDate < formData.endDate
    ) {
      setFeedback("The renewal date cannot be earlier than the end date.");
      return;
    }

    if (
      formData.status === "Active" &&
      (!formData.signedDate || !formData.signedBy.trim())
    ) {
      setFeedback(
        "Record the signature date and authorised signatory before marking an agreement Active.",
      );
      return;
    }

    const curator = curators.find(
      (item) => item.curatorId === formData.curatorId,
    );

    const savedAgreements = readStorage(AGREEMENTS_KEY);

    const agreementData = {
      ...formData,
      title: formData.title.trim(),
      reference: formData.reference.trim(),
      signedBy: formData.signedBy.trim(),
      notes: formData.notes.trim(),
      curatorName: curator ? getCuratorName(curator) : "",
      updatedAt: new Date().toISOString(),
    };

    let updatedAgreements;

    if (editingId) {
      updatedAgreements = savedAgreements.map((agreement) =>
        agreement.id === editingId
          ? { ...agreement, ...agreementData }
          : agreement,
      );
    } else {
      updatedAgreements = [
        {
          ...agreementData,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        },
        ...savedAgreements,
      ];
    }

    saveAgreements(updatedAgreements);
    setAgreements(updatedAgreements);
    closeForm();
  };

  const updateStatus = (agreement, status) => {
    if (status === "Active" && (!agreement.signedDate || !agreement.signedBy)) {
      setFeedback(
        "Edit this agreement and record its signature date and authorised signatory first.",
      );
      return;
    }

    const savedAgreements = readStorage(AGREEMENTS_KEY);

    const updatedAgreements = savedAgreements.map((item) =>
      item.id === agreement.id
        ? {
            ...item,
            status,
            updatedAt: new Date().toISOString(),
          }
        : item,
    );

    saveAgreements(updatedAgreements);
    setAgreements(updatedAgreements);
    setFeedback("");
  };

  return (
    <div className="cag-workspace">
      <div className="cag-heading">
        <div>
          <span>CURATOR RELATIONS</span>
          <h1>Agreements & Contracts</h1>
          <p>
            Maintain curator agreements, contract records and renewal
            information.
          </p>
        </div>

        <button
          type="button"
          className="cag-primary-button"
          onClick={openNewForm}
        >
          + Add Agreement
        </button>
      </div>

      <div className="cag-notice">
        <strong>Contract record control</strong>
        <p>
          This workspace tracks contract information. Store executed documents
          in an approved secure document system when backend document storage is
          introduced.
        </p>
      </div>

      <div className="cag-stats">
        <article>
          <span>Total Agreements</span>
          <strong>{agreements.length}</strong>
        </article>

        <article>
          <span>Active Agreements</span>
          <strong>{activeCount}</strong>
        </article>

        <article>
          <span>Draft Agreements</span>
          <strong>{draftCount}</strong>
        </article>

        <article>
          <span>Ending Within 60 Days</span>
          <strong>{expiringCount}</strong>
        </article>
      </div>

      <section className="cag-panel">
        <div className="cag-panel-heading">
          <div>
            <span>AGREEMENT REGISTER</span>
            <h2>Curator Contracts</h2>
          </div>

          <small>{filteredAgreements.length} records</small>
        </div>

        <div className="cag-toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search curator, title or reference..."
            aria-label="Search agreements"
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter agreements"
          >
            <option value="all">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Pending Signature">Pending Signature</option>
            <option value="Active">Active</option>
            <option value="Expired">Expired</option>
            <option value="Terminated">Terminated</option>
          </select>
        </div>

        {feedback && <p className="cag-feedback">{feedback}</p>}

        {filteredAgreements.length === 0 ? (
          <div className="cag-empty">
            <span>▤</span>
            <h3>No Agreements Found</h3>
            <p>
              Add an agreement to begin maintaining the curator contract
              register.
            </p>
          </div>
        ) : (
          <div className="cag-table-wrap">
            <table className="cag-table">
              <thead>
                <tr>
                  <th>Agreement</th>
                  <th>Curator</th>
                  <th>Reference</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAgreements.map((agreement) => (
                  <tr key={agreement.id}>
                    <td>
                      <strong>{agreement.title}</strong>
                      <small>{agreement.agreementType}</small>
                    </td>

                    <td>
                      <strong>{agreement.curatorName}</strong>
                      <small>{agreement.curatorId}</small>
                    </td>

                    <td>{agreement.reference || "Not assigned"}</td>
                    <td>{formatDate(agreement.startDate)}</td>
                    <td>{formatDate(agreement.endDate)}</td>

                    <td>
                      <span
                        className={`cag-status cag-status-${getStatusClass(
                          agreement.status,
                        )}`}
                      >
                        {agreement.status}
                      </span>
                    </td>

                    <td>
                      <div className="cag-actions">
                        <button
                          type="button"
                          onClick={() => openEditForm(agreement)}
                        >
                          Edit
                        </button>

                        {agreement.status === "Draft" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateStatus(agreement, "Pending Signature")
                            }
                          >
                            Send for Signature
                          </button>
                        )}

                        {agreement.status === "Pending Signature" && (
                          <button
                            type="button"
                            onClick={() => openEditForm(agreement)}
                          >
                            Record Signature
                          </button>
                        )}

                        {agreement.status === "Active" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateStatus(agreement, "Terminated")
                            }
                          >
                            Terminate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && (
        <div className="cag-modal-overlay">
          <form className="cag-form-modal" onSubmit={handleSubmit}>
            <div className="cag-modal-heading">
              <div>
                <span>CURATOR RELATIONS</span>
                <h2>{editingId ? "Edit Agreement" : "Add Agreement"}</h2>
              </div>

              <button type="button" onClick={closeForm}>
                ×
              </button>
            </div>

            {curatorOptions.length === 0 ? (
              <div className="cag-empty-inline">
                No curator records with an assigned Curator ID are available.
              </div>
            ) : (
              <>
                <div className="cag-form-grid">
                  <label>
                    Curator
                    <select
                      value={formData.curatorId}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          curatorId: event.target.value,
                        }))
                      }
                      required
                    >
                      <option value="">Select curator</option>
                      {curatorOptions.map((curator) => (
                        <option
                          key={curator.curatorId}
                          value={curator.curatorId}
                        >
                          {getCuratorName(curator)} — {curator.curatorId}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Agreement Type
                    <select
                      value={formData.agreementType}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          agreementType: event.target.value,
                        }))
                      }
                    >
                      <option>Curator Service Agreement</option>
                      <option>Property Marketing Agreement</option>
                      <option>Stay Management Agreement</option>
                      <option>Non-Disclosure Agreement</option>
                      <option>Other Agreement</option>
                    </select>
                  </label>

                  <label className="cag-full-width">
                    Agreement Title
                    <input
                      value={formData.title}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          title: event.target.value,
                        }))
                      }
                      placeholder="Enter agreement title"
                      required
                    />
                  </label>

                  <label>
                    Agreement Reference
                    <input
                      value={formData.reference}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          reference: event.target.value,
                        }))
                      }
                      placeholder="Enter reference"
                    />
                  </label>

                  <label>
                    Agreement Status
                    <select
                      value={formData.status}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          status: event.target.value,
                        }))
                      }
                    >
                      <option>Draft</option>
                      <option>Pending Signature</option>
                      <option>Active</option>
                      <option>Expired</option>
                      <option>Terminated</option>
                    </select>
                  </label>

                  <label>
                    Start Date
                    <input
                      type="date"
                      value={formData.startDate}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          startDate: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    End Date
                    <input
                      type="date"
                      value={formData.endDate}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          endDate: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    Renewal Date
                    <input
                      type="date"
                      value={formData.renewalDate}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          renewalDate: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    Signature Date
                    <input
                      type="date"
                      value={formData.signedDate}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          signedDate: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <label>
                    Authorised Signatory
                    <input
                      value={formData.signedBy}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          signedBy: event.target.value,
                        }))
                      }
                      placeholder="Enter signatory name"
                    />
                  </label>

                  <label className="cag-full-width">
                    Notes
                    <textarea
                      rows="3"
                      value={formData.notes}
                      onChange={(event) =>
                        setFormData((previous) => ({
                          ...previous,
                          notes: event.target.value,
                        }))
                      }
                      placeholder="Add agreement notes..."
                    />
                  </label>
                </div>

                {feedback && <p className="cag-feedback">{feedback}</p>}

                <div className="cag-form-actions">
                  <button
                    type="button"
                    className="cag-cancel-button"
                    onClick={closeForm}
                  >
                    Cancel
                  </button>

                  <button type="submit" className="cag-save-button">
                    Save Agreement
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

export default CuratorAgreements;
