import { useEffect, useMemo, useState } from "react";
import "./ContractsAgreements.css";

const STORAGE_KEY = "elanLegalContracts";
const UPDATE_EVENT = "elanLegalContractsUpdated";

const DEMO_CONTRACT_IDS = new Set(["CTR-001", "CTR-002"]);

const departments = [
  "Legal & Compliance",
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
];

const contractTypes = [
  "Management Agreement",
  "Service Agreement",
  "Employment Agreement",
  "Curator Agreement",
  "Property Agreement",
  "Supplier Agreement",
  "Partnership Agreement",
  "Non-Disclosure Agreement",
  "Lease Agreement",
  "Other",
];

const contractStatuses = [
  "Draft",
  "Under Review",
  "Active",
  "Suspended",
  "Terminated",
];

const signatureStatuses = [
  "Not Signed",
  "Pending Signature",
  "Partially Signed",
  "Signed",
];

const emptyForm = {
  title: "",
  reference: "",
  type: "Service Agreement",
  firstParty: "ÉLAN HOMES",
  secondParty: "",
  department: "Legal & Compliance",
  value: "",
  currency: "KES",
  startDate: "",
  endDate: "",
  renewalDate: "",
  status: "Draft",
  signatureStatus: "Not Signed",
  notes: "",
};

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `contract-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normaliseContract(contract, index) {
  return {
    ...contract,
    id: String(contract.id || `CTR-LEGACY-${index + 1}`),
    title: String(contract.title || ""),
    reference: String(contract.reference || ""),
    type: String(contract.type || "Other"),
    firstParty: String(contract.firstParty || ""),
    secondParty: String(contract.secondParty || ""),
    department: String(contract.department || "Legal & Compliance"),
    value:
      contract.value === "" || contract.value == null
        ? ""
        : Number(contract.value),
    currency: String(contract.currency || "KES"),
    startDate: String(contract.startDate || ""),
    endDate: String(contract.endDate || ""),
    renewalDate: String(contract.renewalDate || ""),
    status: contractStatuses.includes(contract.status)
      ? contract.status
      : "Draft",
    signatureStatus: signatureStatuses.includes(contract.signatureStatus)
      ? contract.signatureStatus
      : "Not Signed",
    notes: String(contract.notes || ""),
    createdAt: contract.createdAt || null,
  };
}

function readContracts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    const normalised = parsed
      .filter(
        (contract) =>
          contract && typeof contract === "object" && !Array.isArray(contract),
      )
      .map(normaliseContract);

    const records = normalised.filter(
      (contract) => !DEMO_CONTRACT_IDS.has(contract.id),
    );

    const removedDemoRecords = records.length !== normalised.length;

    if (removedDemoRecords) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      } catch {
        return { records, error: true };
      }
    }

    return { records, error: false };
  } catch {
    return { records: [], error: true };
  }
}

function getContractStatus(contract) {
  if (contract.status !== "Active" || !contract.endDate) {
    return contract.status;
  }

  if (contract.endDate < getLocalDate()) {
    return "Expired";
  }

  return "Active";
}

function formatValue(contract) {
  if (contract.value === "" || contract.value == null) {
    return "Not recorded";
  }

  const amount = Number(contract.value);

  if (!Number.isFinite(amount)) {
    return "Not recorded";
  }

  return `${contract.currency} ${amount.toLocaleString()}`;
}

function statusClass(status) {
  return String(status || "unknown")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function ContractsAgreements() {
  const [initialData] = useState(readContracts);

  const [contracts, setContracts] = useState(initialData.records);
  const [storageError, setStorageError] = useState(initialData.error);

  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedContract, setSelectedContract] = useState(null);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const refreshRecords = () => {
      const result = readContracts();

      if (result.error) {
        setStorageError(true);
        return;
      }

      setContracts(result.records);
      setStorageError(false);

      setSelectedContract((previous) => {
        if (!previous) return null;

        return result.records.find((item) => item.id === previous.id) || null;
      });
    };

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        refreshRecords();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(UPDATE_EVENT, refreshRecords);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(UPDATE_EVENT, refreshRecords);
    };
  }, []);

  useEffect(() => {
    if (!showForm && !selectedContract) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowForm(false);
        setEditingId(null);
        setSelectedContract(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, selectedContract]);

  const saveContracts = (nextRecords) => {
    if (storageError) {
      setMessage(
        "Contract storage has an error. Please resolve it before making changes.",
      );
      setMessageType("error");
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords));

      setContracts(nextRecords);

      window.dispatchEvent(new Event(UPDATE_EVENT));

      return true;
    } catch {
      setMessage(
        "The contract register could not be saved. Your existing records have been preserved.",
      );
      setMessageType("error");
      return false;
    }
  };

  const filteredContracts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return contracts.filter((contract) => {
      const searchable = [
        contract.title,
        contract.reference,
        contract.firstParty,
        contract.secondParty,
        contract.department,
      ]
        .join(" ")
        .toLowerCase();

      const status = getContractStatus(contract);

      return (
        searchable.includes(query) &&
        (statusFilter === "All" || status === statusFilter) &&
        (typeFilter === "All" || contract.type === typeFilter)
      );
    });
  }, [contracts, search, statusFilter, typeFilter]);

  const activeCount = contracts.filter(
    (item) => getContractStatus(item) === "Active",
  ).length;

  const expiredCount = contracts.filter(
    (item) => getContractStatus(item) === "Expired",
  ).length;

  const pendingSignatureCount = contracts.filter(
    (item) => item.signatureStatus === "Pending Signature",
  ).length;

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const openNewForm = () => {
    setMessage("");
    setForm({ ...emptyForm });
    setEditingId(null);
    setShowForm(true);
    setSelectedContract(null);
  };

  const openEditForm = (contract) => {
    setMessage("");

    setForm({
      ...emptyForm,
      ...contract,
      value: contract.value ?? "",
    });

    setEditingId(contract.id);
    setSelectedContract(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (saving) return;

    setMessage("");

    if (storageError) {
      setMessage("Resolve the contract storage issue before saving.");
      setMessageType("error");
      return;
    }

    const title = form.title.trim();
    const reference = form.reference.trim();
    const secondParty = form.secondParty.trim();

    if (!title || !reference || !secondParty) {
      setMessage("Complete the contract title, reference and second party.");
      setMessageType("error");
      return;
    }

    if (
      !contractTypes.includes(form.type) ||
      !departments.includes(form.department) ||
      !contractStatuses.includes(form.status) ||
      !signatureStatuses.includes(form.signatureStatus)
    ) {
      setMessage("Select valid contract details.");
      setMessageType("error");
      return;
    }

    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setMessage("The contract end date cannot be before its start date.");
      setMessageType("error");
      return;
    }

    if (form.renewalDate && form.endDate && form.renewalDate > form.endDate) {
      setMessage(
        "The renewal reminder date cannot be after the contract end date.",
      );
      setMessageType("error");
      return;
    }

    if (
      form.renewalDate &&
      form.startDate &&
      form.renewalDate < form.startDate
    ) {
      setMessage(
        "The renewal reminder date cannot be before the contract start date.",
      );
      setMessageType("error");
      return;
    }

    const value =
      form.value === "" || form.value == null ? "" : Number(form.value);

    if (value !== "" && (!Number.isFinite(value) || value < 0)) {
      setMessage("Enter a valid non-negative contract value.");
      setMessageType("error");
      return;
    }

    const duplicateReference = contracts.some(
      (contract) =>
        contract.reference.trim().toLowerCase() === reference.toLowerCase() &&
        contract.id !== editingId,
    );

    if (duplicateReference) {
      setMessage("A contract with this reference already exists.");
      setMessageType("error");
      return;
    }

    const now = new Date().toISOString();

    const updatedForm = {
      ...form,
      title,
      reference,
      secondParty,
      firstParty: form.firstParty.trim(),
      value,
      notes: form.notes.trim(),
    };

    let nextRecords;

    if (editingId) {
      nextRecords = contracts.map((contract) =>
        contract.id === editingId
          ? {
              ...contract,
              ...updatedForm,
              updatedAt: now,
            }
          : contract,
      );
    } else {
      nextRecords = [
        {
          ...updatedForm,
          id: `CTR-${createId()}`,
          createdAt: now,
        },
        ...contracts,
      ];
    }

    setSaving(true);

    const saved = saveContracts(nextRecords);

    setSaving(false);

    if (!saved) return;

    setMessage(
      editingId
        ? "Contract register entry updated successfully."
        : "Contract register entry added successfully.",
    );
    setMessageType("success");

    closeForm();
  };

  const updateContractStatus = (contract, status) => {
    if (!contractStatuses.includes(status)) return;

    const nextRecords = contracts.map((item) =>
      item.id === contract.id
        ? {
            ...item,
            status,
            updatedAt: new Date().toISOString(),
          }
        : item,
    );

    if (!saveContracts(nextRecords)) return;

    setSelectedContract(
      nextRecords.find((item) => item.id === contract.id) || null,
    );

    setMessage("Contract status updated.");
    setMessageType("success");
  };

  const deleteContract = (id) => {
    const confirmed = window.confirm(
      "Remove this contract register entry? This does not delete any original signed agreement.",
    );

    if (!confirmed) return;

    const nextRecords = contracts.filter((contract) => contract.id !== id);

    if (!saveContracts(nextRecords)) return;

    setSelectedContract(null);
    setMessage("Contract register entry removed.");
    setMessageType("success");
  };

  return (
    <div className="lca-page">
      <div className="lca-header">
        <div>
          <span className="lca-eyebrow">LEGAL & COMPLIANCE</span>
          <h1>Contracts & Agreements</h1>
          <p>
            Maintain the company's contractual records, obligations and renewal
            timelines.
          </p>
        </div>

        <button
          type="button"
          className="lca-primary-button"
          onClick={openNewForm}
          disabled={storageError}
        >
          + Add Contract
        </button>
      </div>

      {storageError && (
        <div className="lca-message error" role="alert">
          The contract register could not be read or cleaned safely. Editing has
          been disabled to protect existing records.
        </div>
      )}

      {message && (
        <div
          className={`lca-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <div className="lca-stats">
        <article>
          <span>Total Contracts</span>
          <strong>{contracts.length}</strong>
        </article>

        <article>
          <span>Active</span>
          <strong>{activeCount}</strong>
        </article>

        <article>
          <span>Pending Signature</span>
          <strong>{pendingSignatureCount}</strong>
        </article>

        <article>
          <span>Expired</span>
          <strong>{expiredCount}</strong>
        </article>
      </div>

      <section className="lca-panel">
        <div className="lca-panel-heading">
          <div>
            <h2>Contract Register</h2>
            <p>Search and review company contracts and agreements.</p>
          </div>

          <span>{filteredContracts.length} records</span>
        </div>

        <div className="lca-filters">
          <input
            type="search"
            placeholder="Search contract, reference or party..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search contracts"
          />

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label="Filter by contract type"
          >
            <option value="All">All Contract Types</option>
            {contractTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by contract status"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Under Review">Under Review</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
            <option value="Terminated">Terminated</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        <div className="lca-table-wrapper">
          <table className="lca-table">
            <thead>
              <tr>
                <th>Contract</th>
                <th>Reference</th>
                <th>Type</th>
                <th>Other Party</th>
                <th>End Date</th>
                <th>Signature</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredContracts.map((contract) => {
                const status = getContractStatus(contract);

                return (
                  <tr key={contract.id}>
                    <td>
                      <strong>{contract.title || "Untitled contract"}</strong>
                      <small>{contract.id}</small>
                    </td>

                    <td>{contract.reference || "Not recorded"}</td>
                    <td>{contract.type}</td>
                    <td>{contract.secondParty || "Not recorded"}</td>
                    <td>{contract.endDate || "Not set"}</td>

                    <td>
                      <span
                        className={`lca-status ${statusClass(
                          contract.signatureStatus,
                        )}`}
                      >
                        {contract.signatureStatus}
                      </span>
                    </td>

                    <td>
                      <span className={`lca-status ${statusClass(status)}`}>
                        {status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="lca-view-button"
                        onClick={() => setSelectedContract(contract)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredContracts.length === 0 && (
                <tr>
                  <td colSpan="8" className="lca-empty">
                    {contracts.length === 0
                      ? "No contracts have been recorded yet."
                      : "No matching contracts found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div
          className="lca-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <form
            className="lca-modal"
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lca-form-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="lca-modal-heading">
              <div>
                <span className="lca-eyebrow">CONTRACT REGISTER</span>
                <h2 id="lca-form-title">
                  {editingId ? "Edit Contract" : "Add Contract"}
                </h2>
              </div>

              <button
                type="button"
                className="lca-close"
                onClick={closeForm}
                aria-label="Close contract form"
              >
                ×
              </button>
            </div>

            <div className="lca-form-grid">
              <label>
                Contract Title *
                <input
                  value={form.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  required
                  maxLength={150}
                />
              </label>

              <label>
                Contract Reference *
                <input
                  value={form.reference}
                  onChange={(event) =>
                    updateField("reference", event.target.value)
                  }
                  required
                  maxLength={80}
                />
              </label>

              <label>
                Contract Type
                <select
                  value={form.type}
                  onChange={(event) => updateField("type", event.target.value)}
                >
                  {contractTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Responsible Department
                <select
                  value={form.department}
                  onChange={(event) =>
                    updateField("department", event.target.value)
                  }
                >
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                First Party
                <input
                  value={form.firstParty}
                  onChange={(event) =>
                    updateField("firstParty", event.target.value)
                  }
                  maxLength={150}
                />
              </label>

              <label>
                Second Party *
                <input
                  value={form.secondParty}
                  onChange={(event) =>
                    updateField("secondParty", event.target.value)
                  }
                  required
                  maxLength={150}
                />
              </label>

              <label>
                Contract Value
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.value}
                  onChange={(event) => updateField("value", event.target.value)}
                  placeholder="Leave blank if not applicable"
                />
              </label>

              <label>
                Currency
                <select
                  value={form.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value)
                  }
                >
                  <option value="KES">KES</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </label>

              <label>
                Start Date
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(event) =>
                    updateField("startDate", event.target.value)
                  }
                />
              </label>

              <label>
                End Date
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(event) =>
                    updateField("endDate", event.target.value)
                  }
                />
              </label>

              <label>
                Renewal Reminder Date
                <input
                  type="date"
                  value={form.renewalDate}
                  onChange={(event) =>
                    updateField("renewalDate", event.target.value)
                  }
                />
              </label>

              <label>
                Contract Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    updateField("status", event.target.value)
                  }
                >
                  {contractStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Signature Status
                <select
                  value={form.signatureStatus}
                  onChange={(event) =>
                    updateField("signatureStatus", event.target.value)
                  }
                >
                  {signatureStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label className="lca-full-width">
                Notes
                <textarea
                  rows="4"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  placeholder="Record important contractual obligations or notes..."
                  maxLength={3000}
                />
              </label>
            </div>

            <div className="lca-modal-actions">
              <button
                type="button"
                className="lca-secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="lca-primary-button"
                disabled={saving || storageError}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Save Contract"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedContract && (
        <div
          className="lca-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedContract(null);
            }
          }}
        >
          <div
            className="lca-modal lca-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lca-detail-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="lca-modal-heading">
              <div>
                <span className="lca-eyebrow">CONTRACT DETAILS</span>
                <h2 id="lca-detail-title">{selectedContract.title}</h2>
              </div>

              <button
                type="button"
                className="lca-close"
                onClick={() => setSelectedContract(null)}
                aria-label="Close contract details"
              >
                ×
              </button>
            </div>

            <div className="lca-detail-grid">
              <div>
                <span>Record ID</span>
                <strong>{selectedContract.id}</strong>
              </div>

              <div>
                <span>Reference</span>
                <strong>{selectedContract.reference}</strong>
              </div>

              <div>
                <span>Contract Type</span>
                <strong>{selectedContract.type}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedContract.department}</strong>
              </div>

              <div>
                <span>First Party</span>
                <strong>{selectedContract.firstParty || "Not recorded"}</strong>
              </div>

              <div>
                <span>Second Party</span>
                <strong>
                  {selectedContract.secondParty || "Not recorded"}
                </strong>
              </div>

              <div>
                <span>Contract Value</span>
                <strong>{formatValue(selectedContract)}</strong>
              </div>

              <div>
                <span>Start Date</span>
                <strong>{selectedContract.startDate || "Not set"}</strong>
              </div>

              <div>
                <span>End Date</span>
                <strong>{selectedContract.endDate || "Not set"}</strong>
              </div>

              <div>
                <span>Renewal Reminder</span>
                <strong>{selectedContract.renewalDate || "Not set"}</strong>
              </div>

              <div>
                <span>Signature Status</span>
                <strong>{selectedContract.signatureStatus}</strong>
              </div>

              <div>
                <span>Contract Status</span>
                <strong>{getContractStatus(selectedContract)}</strong>
              </div>
            </div>

            <div className="lca-detail-notes">
              <span>Notes</span>
              <p>{selectedContract.notes || "No notes recorded."}</p>
            </div>

            <div className="lca-status-actions">
              <label>
                Update Contract Status
                <select
                  value={selectedContract.status}
                  onChange={(event) =>
                    updateContractStatus(selectedContract, event.target.value)
                  }
                  disabled={storageError}
                >
                  {contractStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="lca-modal-actions">
              <button
                type="button"
                className="lca-danger-button"
                onClick={() => deleteContract(selectedContract.id)}
                disabled={storageError}
              >
                Remove Register Entry
              </button>

              <button
                type="button"
                className="lca-primary-button"
                onClick={() => openEditForm(selectedContract)}
                disabled={storageError}
              >
                Edit Contract
              </button>
            </div>

            <p className="lca-disclaimer">
              This is a frontend contract register. It does not create, sign,
              validate or legally execute agreements. Original contracts and
              approval permissions will require secure backend storage and
              authorised legal review.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ContractsAgreements;
