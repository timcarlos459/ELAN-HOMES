import { useEffect, useState } from "react";
import "./ContractsAgreements.css";

const STORAGE_KEY = "elanLegalContracts";

const initialContracts = [
  {
    id: "CTR-001",
    title: "Property Management Agreement",
    reference: "AGR-001",
    type: "Management Agreement",
    firstParty: "ÉLAN HOMES",
    secondParty: "Property Provider",
    department: "Property & Accommodation",
    value: "",
    currency: "KES",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    renewalDate: "2026-11-30",
    status: "Active",
    signatureStatus: "Signed",
    notes: "Sample agreement register entry.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "CTR-002",
    title: "Technology Services Agreement",
    reference: "AGR-002",
    type: "Service Agreement",
    firstParty: "ÉLAN HOMES",
    secondParty: "Technology Provider",
    department: "Technology & IT",
    value: "",
    currency: "KES",
    startDate: "2026-03-01",
    endDate: "2027-02-28",
    renewalDate: "2027-01-28",
    status: "Under Review",
    signatureStatus: "Pending Signature",
    notes: "Sample agreement register entry.",
    createdAt: new Date().toISOString(),
  },
];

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

function ContractsAgreements() {
  const [contracts, setContracts] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialContracts;
    } catch {
      return initialContracts;
    }
  });

  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedContract, setSelectedContract] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contracts));
  }, [contracts]);

  const filteredContracts = contracts.filter((contract) => {
    const searchable = [
      contract.title,
      contract.reference,
      contract.firstParty,
      contract.secondParty,
      contract.department,
    ]
      .join(" ")
      .toLowerCase();

    return (
      searchable.includes(search.toLowerCase()) &&
      (statusFilter === "All" || contract.status === statusFilter) &&
      (typeFilter === "All" || contract.type === typeFilter)
    );
  });

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const openNewForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  const openEditForm = (contract) => {
    setForm({
      ...emptyForm,
      ...contract,
      value: contract.value ?? "",
    });
    setEditingId(contract.id);
    setSelectedContract(null);
    setShowForm(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !form.title.trim() ||
      !form.reference.trim() ||
      !form.secondParty.trim()
    ) {
      alert("Complete the contract title, reference and second party.");
      return;
    }

    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      alert("The contract end date cannot be before its start date.");
      return;
    }

    if (form.renewalDate && form.endDate && form.renewalDate > form.endDate) {
      alert("The renewal reminder date cannot be after the contract end date.");
      return;
    }

    const value = form.value === "" ? "" : Number(form.value);

    if (value !== "" && (!Number.isFinite(value) || value < 0)) {
      alert("Enter a valid non-negative contract value.");
      return;
    }

    const updatedForm = { ...form, value };

    if (editingId) {
      setContracts((previous) =>
        previous.map((contract) =>
          contract.id === editingId
            ? {
                ...contract,
                ...updatedForm,
                updatedAt: new Date().toISOString(),
              }
            : contract,
        ),
      );
    } else {
      setContracts((previous) => [
        {
          ...updatedForm,
          id: `CTR-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...previous,
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const updateContractStatus = (contract, status) => {
    setContracts((previous) =>
      previous.map((item) =>
        item.id === contract.id
          ? {
              ...item,
              status,
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );

    setSelectedContract((previous) =>
      previous?.id === contract.id ? { ...previous, status } : previous,
    );
  };

  const deleteContract = (id) => {
    if (!window.confirm("Remove this contract register entry?")) return;

    setContracts((previous) =>
      previous.filter((contract) => contract.id !== id),
    );
    setSelectedContract(null);
  };

  const getStatus = (contract) => {
    if (contract.status !== "Active" || !contract.endDate) {
      return contract.status;
    }

    const today = new Date().toISOString().slice(0, 10);

    if (contract.endDate < today) return "Expired";

    return contract.status;
  };

  const formatValue = (contract) => {
    if (contract.value === "" || contract.value == null) {
      return "Not recorded";
    }

    return `${contract.currency} ${Number(contract.value).toLocaleString()}`;
  };

  const statusClass = (status) => status.toLowerCase().replace(/\s+/g, "-");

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

        <button className="lca-primary-button" onClick={openNewForm}>
          + Add Contract
        </button>
      </div>

      <div className="lca-stats">
        <article>
          <span>Total Contracts</span>
          <strong>{contracts.length}</strong>
        </article>
        <article>
          <span>Active</span>
          <strong>
            {contracts.filter((item) => getStatus(item) === "Active").length}
          </strong>
        </article>
        <article>
          <span>Pending Signature</span>
          <strong>
            {
              contracts.filter(
                (item) => item.signatureStatus === "Pending Signature",
              ).length
            }
          </strong>
        </article>
        <article>
          <span>Expired</span>
          <strong>
            {contracts.filter((item) => getStatus(item) === "Expired").length}
          </strong>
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
          />

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All Contract Types</option>
            {contractTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option>Draft</option>
            <option>Under Review</option>
            <option>Active</option>
            <option>Suspended</option>
            <option>Terminated</option>
            <option>Expired</option>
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
                const status = getStatus(contract);

                return (
                  <tr key={contract.id}>
                    <td>
                      <strong>{contract.title}</strong>
                      <small>{contract.id}</small>
                    </td>
                    <td>{contract.reference}</td>
                    <td>{contract.type}</td>
                    <td>{contract.secondParty}</td>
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
                    No matching contracts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="lca-backdrop">
          <form className="lca-modal" onSubmit={handleSubmit}>
            <div className="lca-modal-heading">
              <div>
                <span className="lca-eyebrow">CONTRACT REGISTER</span>
                <h2>{editingId ? "Edit Contract" : "Add Contract"}</h2>
              </div>
              <button
                type="button"
                className="lca-close"
                onClick={() => setShowForm(false)}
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
                />
              </label>

              <label>
                Contract Type
                <select
                  value={form.type}
                  onChange={(event) => updateField("type", event.target.value)}
                >
                  {contractTypes.map((type) => (
                    <option key={type}>{type}</option>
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
                    <option key={department}>{department}</option>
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
                  <option>KES</option>
                  <option>USD</option>
                  <option>EUR</option>
                  <option>GBP</option>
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
                  <option>Draft</option>
                  <option>Under Review</option>
                  <option>Active</option>
                  <option>Suspended</option>
                  <option>Terminated</option>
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
                  <option>Not Signed</option>
                  <option>Pending Signature</option>
                  <option>Partially Signed</option>
                  <option>Signed</option>
                </select>
              </label>

              <label className="lca-full-width">
                Notes
                <textarea
                  rows="4"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  placeholder="Record important contractual obligations or notes..."
                />
              </label>
            </div>

            <div className="lca-modal-actions">
              <button
                type="button"
                className="lca-secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="lca-primary-button">
                {editingId ? "Save Changes" : "Save Contract"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedContract && (
        <div className="lca-backdrop">
          <div className="lca-modal lca-detail-modal">
            <div className="lca-modal-heading">
              <div>
                <span className="lca-eyebrow">CONTRACT DETAILS</span>
                <h2>{selectedContract.title}</h2>
              </div>
              <button
                className="lca-close"
                onClick={() => setSelectedContract(null)}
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
                <strong>{selectedContract.firstParty}</strong>
              </div>
              <div>
                <span>Second Party</span>
                <strong>{selectedContract.secondParty}</strong>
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
                <strong>{getStatus(selectedContract)}</strong>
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
                >
                  <option>Draft</option>
                  <option>Under Review</option>
                  <option>Active</option>
                  <option>Suspended</option>
                  <option>Terminated</option>
                </select>
              </label>
            </div>

            <div className="lca-modal-actions">
              <button
                className="lca-danger-button"
                onClick={() => deleteContract(selectedContract.id)}
              >
                Remove Register Entry
              </button>
              <button
                className="lca-primary-button"
                onClick={() => openEditForm(selectedContract)}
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
