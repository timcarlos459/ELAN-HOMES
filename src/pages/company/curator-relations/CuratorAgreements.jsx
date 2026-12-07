import { useEffect, useMemo, useRef, useState } from "react";
import "./CuratorAgreements.css";

const CURATORS_KEY = "elanCurators";
const AGREEMENTS_KEY = "elanCuratorAgreements";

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

const readStorage = (key, fallback = []) => {
  try {
    if (typeof window === "undefined") return fallback;

    const saved = window.localStorage.getItem(key);
    if (!saved) return fallback;

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const saveAgreements = (records) => {
  try {
    if (typeof window === "undefined") {
      throw new Error("Storage is unavailable.");
    }

    window.localStorage.setItem(AGREEMENTS_KEY, JSON.stringify(records));

    window.dispatchEvent(new Event("elanCuratorAgreementsUpdated"));

    return true;
  } catch {
    return false;
  }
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
  if (!value || !isValidDate(value)) return "Not set";

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

const getDaysRemaining = (dateValue) => {
  if (!isValidDate(dateValue)) return null;

  const [year, month, day] = dateValue.split("-").map(Number);
  const end = Date.UTC(year, month - 1, day);
  const today = new Date();

  const todayUTC = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  return Math.ceil((end - todayUTC) / 86400000);
};

const createRecordId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  throw new Error(
    "A secure ID generator is unavailable. Please use a supported browser.",
  );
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
  const [formData, setFormData] = useState(emptyForm);

  const closeButtonRef = useRef(null);

  useEffect(() => {
    const refreshCurators = () => {
      setCurators(readStorage(CURATORS_KEY));
    };

    const refreshAgreements = () => {
      setAgreements(readStorage(AGREEMENTS_KEY));
    };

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
    () =>
      curators.filter(
        (curator) =>
          curator.curatorId !== undefined &&
          curator.curatorId !== null &&
          String(curator.curatorId).trim() !== "",
      ),
    [curators],
  );

  const enrichedAgreements = useMemo(
    () =>
      agreements.map((agreement) => {
        const curator = curators.find(
          (item) => String(item.curatorId) === String(agreement.curatorId),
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

  const filteredAgreements = useMemo(() => {
    return enrichedAgreements.filter((agreement) => {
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
  }, [enrichedAgreements, search, filter]);

  const activeCount = agreements.filter(
    (item) => item.status === "Active",
  ).length;

  const draftCount = agreements.filter(
    (item) => item.status === "Draft",
  ).length;

  const expiringCount = agreements.filter((item) => {
    if (item.status !== "Active") return false;

    const daysRemaining = getDaysRemaining(item.endDate);

    return daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 60;
  }).length;

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
    setFeedback("");
  };

  useEffect(() => {
    if (!showForm) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeForm();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showForm]);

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
      curatorId: String(agreement.curatorId || ""),
    });

    setFeedback("");
    setShowForm(true);
  };

  const handleFieldChange = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const validateForm = () => {
    if (!formData.curatorId || !formData.title.trim()) {
      return "Select a curator and enter an agreement title.";
    }

    const curatorExists = curatorOptions.some(
      (curator) => String(curator.curatorId) === String(formData.curatorId),
    );

    if (!curatorExists) {
      return "The selected curator is no longer available. Refresh the curator record and try again.";
    }

    const dateFields = [
      ["Start date", formData.startDate],
      ["End date", formData.endDate],
      ["Renewal date", formData.renewalDate],
      ["Signature date", formData.signedDate],
    ];

    for (const [label, value] of dateFields) {
      if (value && !isValidDate(value)) {
        return `${label} is invalid. Please select a valid date.`;
      }
    }

    if (
      formData.startDate &&
      formData.endDate &&
      formData.endDate < formData.startDate
    ) {
      return "The end date cannot be earlier than the start date.";
    }

    if (
      formData.renewalDate &&
      formData.endDate &&
      formData.renewalDate < formData.endDate
    ) {
      return "The renewal date cannot be earlier than the end date.";
    }

    if (
      formData.status === "Active" &&
      (!formData.signedDate || !formData.signedBy.trim())
    ) {
      return "Record the signature date and authorised signatory before marking an agreement Active.";
    }

    if (
      formData.status === "Active" &&
      formData.startDate &&
      formData.signedDate < formData.startDate
    ) {
      return "The signature date cannot be earlier than the agreement start date.";
    }

    return "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFeedback("");

    const validationError = validateForm();

    if (validationError) {
      setFeedback(validationError);
      return;
    }

    const savedAgreements = readStorage(AGREEMENTS_KEY);

    if (
      editingId &&
      !savedAgreements.some((agreement) => agreement.id === editingId)
    ) {
      setFeedback(
        "This agreement could not be found. Refresh the register before editing.",
      );
      return;
    }

    const curator = curatorOptions.find(
      (item) => String(item.curatorId) === String(formData.curatorId),
    );

    const now = new Date().toISOString();

    const agreementData = {
      ...formData,
      title: formData.title.trim(),
      reference: formData.reference.trim(),
      signedBy: formData.signedBy.trim(),
      notes: formData.notes.trim(),
      curatorName: curator ? getCuratorName(curator) : "",
      updatedAt: now,
    };

    let updatedAgreements;

    try {
      if (editingId) {
        updatedAgreements = savedAgreements.map((agreement) =>
          agreement.id === editingId
            ? {
                ...agreement,
                ...agreementData,
                id: agreement.id,
              }
            : agreement,
        );
      } else {
        const newAgreement = {
          ...agreementData,
          id: createRecordId(),
          createdAt: now,
        };

        updatedAgreements = [newAgreement, ...savedAgreements];
      }
    } catch (error) {
      setFeedback(error.message || "Unable to prepare this agreement.");
      return;
    }

    if (!saveAgreements(updatedAgreements)) {
      setFeedback(
        "The agreement could not be saved. Check browser storage and try again.",
      );
      return;
    }

    setAgreements(updatedAgreements);
    closeForm();
  };

  const updateStatus = (agreement, status) => {
    setFeedback("");

    if (
      status === "Active" &&
      (!agreement.signedDate || !agreement.signedBy?.trim())
    ) {
      setFeedback(
        "Edit this agreement and record its signature date and authorised signatory first.",
      );
      return;
    }

    const savedAgreements = readStorage(AGREEMENTS_KEY);

    const existingAgreement = savedAgreements.find(
      (item) => item.id === agreement.id,
    );

    if (!existingAgreement) {
      setFeedback(
        "This agreement could not be found. Refresh the register and try again.",
      );
      return;
    }

    const updatedAgreements = savedAgreements.map((item) =>
      item.id === agreement.id
        ? {
            ...item,
            status,
            updatedAt: new Date().toISOString(),
          }
        : item,
    );

    if (!saveAgreements(updatedAgreements)) {
      setFeedback(
        "Unable to update the agreement. Check browser storage and try again.",
      );
      return;
    }

    setAgreements(updatedAgreements);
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

        {feedback && (
          <p className="cag-feedback" role="alert">
            {feedback}
          </p>
        )}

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
                        {agreement.status || "Draft"}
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
        <div
          className="cag-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <form
            className="cag-form-modal"
            onSubmit={handleSubmit}
            aria-labelledby="cag-form-title"
          >
            <div className="cag-modal-heading">
              <div>
                <span>CURATOR RELATIONS</span>
                <h2 id="cag-form-title">
                  {editingId ? "Edit Agreement" : "Add Agreement"}
                </h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeForm}
                aria-label="Close agreement form"
              >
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
                        handleFieldChange("curatorId", event.target.value)
                      }
                      required
                    >
                      <option value="">Select curator</option>

                      {curatorOptions.map((curator) => (
                        <option
                          key={curator.curatorId}
                          value={String(curator.curatorId)}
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
                        handleFieldChange("agreementType", event.target.value)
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
                        handleFieldChange("title", event.target.value)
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
                        handleFieldChange("reference", event.target.value)
                      }
                      placeholder="Enter reference"
                    />
                  </label>

                  <label>
                    Agreement Status
                    <select
                      value={formData.status}
                      onChange={(event) =>
                        handleFieldChange("status", event.target.value)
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
                        handleFieldChange("startDate", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    End Date
                    <input
                      type="date"
                      value={formData.endDate}
                      onChange={(event) =>
                        handleFieldChange("endDate", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Renewal Date
                    <input
                      type="date"
                      value={formData.renewalDate}
                      onChange={(event) =>
                        handleFieldChange("renewalDate", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Signature Date
                    <input
                      type="date"
                      value={formData.signedDate}
                      onChange={(event) =>
                        handleFieldChange("signedDate", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Authorised Signatory
                    <input
                      value={formData.signedBy}
                      onChange={(event) =>
                        handleFieldChange("signedBy", event.target.value)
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
                        handleFieldChange("notes", event.target.value)
                      }
                      placeholder="Add agreement notes..."
                    />
                  </label>
                </div>

                {feedback && (
                  <p className="cag-feedback" role="alert">
                    {feedback}
                  </p>
                )}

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
