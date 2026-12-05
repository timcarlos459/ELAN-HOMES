import { useEffect, useMemo, useState } from "react";
import "./Invoices.css";

const initialInvoices = [
  {
    id: "INV-001",
    type: "Receivable",
    party: "Sample Property Client",
    description: "Property service fee",
    issueDate: "2026-11-20",
    dueDate: "2026-12-05",
    amount: 85000,
    paid: 0,
    status: "Unpaid",
    invoiceStatus: "Draft",
    reference: "PROP-001",
  },
  {
    id: "INV-002",
    type: "Receivable",
    party: "Sample Accommodation Client",
    description: "Short-stay service commission",
    issueDate: "2026-11-22",
    dueDate: "2026-12-02",
    amount: 12500,
    paid: 0,
    status: "Unpaid",
    invoiceStatus: "Draft",
    reference: "STAY-001",
  },
  {
    id: "BILL-001",
    type: "Payable",
    party: "Sample Internet Provider",
    description: "Monthly internet services",
    issueDate: "2026-11-25",
    dueDate: "2026-12-10",
    amount: 18000,
    paid: 0,
    status: "Unpaid",
    invoiceStatus: "Internal",
    reference: "EXP-001",
  },
];

const emptyForm = {
  type: "Receivable",
  linkedRecordId: "",
  party: "",
  description: "",
  issueDate: "",
  dueDate: "",
  amount: "",
  reference: "",
};

/* =====================================
   STORAGE HELPERS
===================================== */

const readRecords = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const getStatus = (amount, paid) => {
  if (Number(paid) >= Number(amount)) return "Paid";
  if (Number(paid) > 0) return "Partially Paid";
  return "Unpaid";
};

const getCustomerName = (record) =>
  record?.customerName ||
  record?.customer?.fullName ||
  record?.fullName ||
  record?.name ||
  "";

const getCustomerEmail = (record) =>
  record?.customerEmail || record?.customer?.email || record?.email || "";

const getCustomerPhone = (record) =>
  record?.customerPhone || record?.customer?.phone || record?.phone || "";

const getListingName = (record) =>
  record?.listingTitle ||
  record?.stayName ||
  record?.listing?.title ||
  record?.propertyName ||
  record?.listingName ||
  "ÉLAN HOMES listing";

const getListingLocation = (record) =>
  record?.listingLocation ||
  record?.location ||
  record?.listing?.location ||
  "";

const getRecordCategory = (record) =>
  record?.category || (record?.bookingDetails ? "stay" : "property");

const isViewingFeeRecord = (record) =>
  ["property_viewing", "land_viewing"].includes(record?.enquiryType);

const getLinkedCustomerRecords = () => {
  const bookings = readRecords("elanBookings");
  const enquiries = readRecords("elanEnquiries");
  const records = new Map();

  [...enquiries, ...bookings].forEach((record) => {
    if (!record?.id) return;

    const existing = records.get(record.id) || {};

    records.set(record.id, {
      ...existing,
      ...record,
    });
  });

  return [...records.values()].filter(
    (record) =>
      record.id &&
      getCustomerName(record) &&
      (record.customer || record.customerName || record.category),
  );
};

const createUniqueId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const getInvoiceStatus = (invoice) =>
  String(
    invoice?.invoiceStatus ||
      (invoice?.type === "Payable" ? "Internal" : "Draft"),
  );

const getPaymentStatus = (invoice) => String(invoice?.status || "Unpaid");

const getInvoiceBalance = (invoice) =>
  Math.max(0, Number(invoice?.amount || 0) - Number(invoice?.paid || 0));

/* =====================================
   INVOICES WORKSPACE
===================================== */

function Invoices() {
  const [invoices, setInvoices] = useState(() => {
    try {
      const saved = localStorage.getItem("elanFinanceInvoices");

      if (!saved) return initialInvoices;

      const parsed = JSON.parse(saved);

      return Array.isArray(parsed) ? parsed : initialInvoices;
    } catch {
      return initialInvoices;
    }
  });

  const [customerRecords, setCustomerRecords] = useState(
    getLinkedCustomerRecords,
  );

  const [activeType, setActiveType] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  /* =====================================
     CUSTOMER RECORD REFRESH
  ===================================== */

  useEffect(() => {
    const refreshCustomerRecords = () => {
      setCustomerRecords(getLinkedCustomerRecords());
    };

    window.addEventListener("elanEnquiriesUpdated", refreshCustomerRecords);
    window.addEventListener("elanBookingsUpdated", refreshCustomerRecords);
    window.addEventListener("storage", refreshCustomerRecords);

    return () => {
      window.removeEventListener(
        "elanEnquiriesUpdated",
        refreshCustomerRecords,
      );

      window.removeEventListener("elanBookingsUpdated", refreshCustomerRecords);

      window.removeEventListener("storage", refreshCustomerRecords);
    };
  }, []);

  /* =====================================
     SAVE FINANCE INVOICES
  ===================================== */

  const persistInvoices = (updated) => {
    localStorage.setItem("elanFinanceInvoices", JSON.stringify(updated));

    setInvoices(updated);
  };

  /* =====================================
     FINANCIAL SUMMARIES
  ===================================== */

  const receivables = invoices.filter(
    (invoice) => invoice.type === "Receivable",
  );

  const payables = invoices.filter((invoice) => invoice.type === "Payable");

  const totalReceivables = receivables.reduce(
    (sum, invoice) => sum + Number(invoice.amount || 0),
    0,
  );

  const collected = receivables.reduce(
    (sum, invoice) => sum + Number(invoice.paid || 0),
    0,
  );

  const outstandingReceivables = receivables.reduce(
    (sum, invoice) => sum + getInvoiceBalance(invoice),
    0,
  );

  const totalPayables = payables.reduce(
    (sum, invoice) => sum + Number(invoice.amount || 0),
    0,
  );

  const outstandingPayables = payables.reduce(
    (sum, invoice) => sum + getInvoiceBalance(invoice),
    0,
  );

  /* =====================================
     FILTER INVOICE REGISTER
  ===================================== */

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchesType = activeType === "All" || invoice.type === activeType;

      const workflowStatus = getInvoiceStatus(invoice);
      const paymentStatus = getPaymentStatus(invoice);

      const matchesStatus =
        statusFilter === "All" ||
        paymentStatus === statusFilter ||
        workflowStatus === statusFilter;

      const term = search.toLowerCase();

      const matchesSearch = [
        invoice.id,
        invoice.party,
        invoice.description,
        invoice.reference,
      ]
        .map((value) => String(value || ""))
        .join(" ")
        .toLowerCase()
        .includes(term);

      return matchesType && matchesStatus && matchesSearch;
    });
  }, [invoices, activeType, statusFilter, search]);

  const selectedCustomerRecord = customerRecords.find(
    (record) => record.id === form.linkedRecordId,
  );

  /* =====================================
     FORM HANDLING
  ===================================== */

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === "type") {
      setForm({
        ...emptyForm,
        type: value,
      });

      return;
    }

    if (name === "linkedRecordId") {
      const selected = customerRecords.find((record) => record.id === value);

      setForm((previous) => ({
        ...previous,
        linkedRecordId: value,
        party: selected ? getCustomerName(selected) : "",
        reference:
          selected?.bookingReference ||
          selected?.enquiryReference ||
          selected?.id ||
          "",
      }));

      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  /* =====================================
     CREATE INVOICE OR SUPPLIER BILL
  ===================================== */

  const handleCreateInvoice = (event) => {
    event.preventDefault();
    setMessage("");

    const amount = Number(form.amount);

    if (!form.party.trim() || !form.description.trim()) {
      setMessage("Please complete all required fields.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("Enter a valid invoice amount.");
      return;
    }

    if (!form.issueDate || !form.dueDate) {
      setMessage("Please select both invoice dates.");
      return;
    }

    if (form.dueDate < form.issueDate) {
      setMessage("The due date cannot be earlier than the issue date.");
      return;
    }

    let linkedRecord = null;

    if (form.type === "Receivable") {
      linkedRecord = customerRecords.find(
        (record) => record.id === form.linkedRecordId,
      );

      if (!linkedRecord) {
        setMessage(
          "Select an existing customer enquiry or stay booking before creating a customer invoice.",
        );
        return;
      }

      if (!getCustomerEmail(linkedRecord)) {
        setMessage(
          "This customer record has no email address. Update the customer record before creating an invoice.",
        );
        return;
      }
    }

    const uniqueId = createUniqueId();

    const invoiceId =
      form.type === "Receivable"
        ? `ELAN-INV-${uniqueId.toUpperCase()}`
        : `BILL-${uniqueId.toUpperCase()}`;

    const newInvoice = {
      id: invoiceId,
      invoiceId,
      type: form.type,
      party: form.party.trim(),
      description: form.description.trim(),
      issueDate: form.issueDate,
      dueDate: form.dueDate,
      amount,
      paid: 0,
      status: "Unpaid",
      invoiceStatus: form.type === "Receivable" ? "Draft" : "Internal",
      reference: form.reference.trim(),
      linkedRecordId: linkedRecord?.id || null,
      linkedRecordCategory: linkedRecord
        ? getRecordCategory(linkedRecord)
        : null,
      linkedRecordType: linkedRecord?.enquiryType || null,
      bookingId:
        linkedRecord && getRecordCategory(linkedRecord) === "stay"
          ? linkedRecord.id
          : null,
      enquiryId: linkedRecord?.id || null,
      createdAt: new Date().toISOString(),
    };

    try {
      persistInvoices([newInvoice, ...invoices]);

      setForm(emptyForm);
      setShowForm(false);

      setMessage(
        form.type === "Receivable"
          ? "Customer invoice draft created. Issue it when it is ready to be sent to the customer."
          : "Supplier bill saved in the internal Finance register.",
      );
    } catch {
      setMessage(
        "The record could not be saved. Please check browser storage and try again.",
      );
    }
  };

  /* =====================================
     ISSUE CUSTOMER INVOICE
  ===================================== */

  const handleIssueInvoice = (invoice) => {
    if (invoice.type !== "Receivable") return;

    if (getInvoiceStatus(invoice) === "Issued") {
      setMessage("This customer invoice has already been issued.");
      return;
    }

    const linkedRecord = customerRecords.find(
      (record) => record.id === invoice.linkedRecordId,
    );

    if (!linkedRecord) {
      setMessage(
        "The linked customer record could not be found. The invoice has not been issued.",
      );
      return;
    }

    const customerEmail = getCustomerEmail(linkedRecord);

    if (!customerEmail) {
      setMessage(
        "The customer email is missing. The invoice has not been issued.",
      );
      return;
    }

    const category = getRecordCategory(linkedRecord);
    const viewingFee = isViewingFeeRecord(linkedRecord);
    const listingTitle = getListingName(linkedRecord);
    const listingLocation = getListingLocation(linkedRecord);

    const customerInvoice = {
      id: invoice.id,
      invoiceId: invoice.id,
      invoiceReference: invoice.id,

      invoiceStatus: "issued",
      paymentStatus: "unpaid",
      verified: false,
      paid: false,

      amount: Number(invoice.amount),
      currency: "KES",

      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      description: invoice.description,

      customerName: getCustomerName(linkedRecord),
      customerEmail,
      customerPhone: getCustomerPhone(linkedRecord),

      listingTitle,
      listingName: listingTitle,
      listingLocation,
      location: listingLocation,

      bookingReference:
        linkedRecord.bookingReference || linkedRecord.enquiryReference || "",

      bookingId: category === "stay" ? linkedRecord.id : null,
      enquiryId: linkedRecord.id,
      linkedRecordId: linkedRecord.id,

      invoicePurpose: viewingFee
        ? linkedRecord.enquiryType
        : category === "stay"
          ? "stay_booking"
          : "customer_invoice",

      viewingFeeReference: viewingFee
        ? linkedRecord.viewingFeeReference || ""
        : "",

      reference: invoice.reference,

      createdAt: new Date().toISOString(),
      issuedAt: new Date().toISOString(),
    };

    try {
      /* CUSTOMER-FACING INVOICE */

      const existingCustomerInvoices = readRecords("elanInvoices");

      const updatedCustomerInvoices = [
        customerInvoice,
        ...existingCustomerInvoices.filter(
          (item) =>
            item.id !== customerInvoice.id &&
            item.invoiceId !== customerInvoice.invoiceId &&
            item.enquiryId !== customerInvoice.enquiryId,
        ),
      ];

      localStorage.setItem(
        "elanInvoices",
        JSON.stringify(updatedCustomerInvoices),
      );

      /* UPDATE LINKED ENQUIRY AND BOOKING */

      const updateLinkedRecords = (key) => {
        const records = readRecords(key);

        const updatedRecords = records.map((record) => {
          if (record.id !== linkedRecord.id) return record;

          const recordIsViewingFee = isViewingFeeRecord(record);

          return {
            ...record,
            invoiceId: customerInvoice.invoiceId,
            invoiceReference: customerInvoice.invoiceReference,
            invoiceStatus: "issued",
            invoiceAmount: customerInvoice.amount,

            ...(recordIsViewingFee && {
              viewingStatus: "awaiting_payment",
              feeAmount: customerInvoice.amount,
              feeCurrency: "KES",
              paymentStatus: "unpaid",
              paid: false,
            }),
          };
        });

        localStorage.setItem(key, JSON.stringify(updatedRecords));
      };

      updateLinkedRecords("elanEnquiries");
      updateLinkedRecords("elanBookings");

      /* UPDATE FINANCE REGISTER */

      const updatedFinanceInvoices = invoices.map((item) =>
        item.id === invoice.id
          ? {
              ...item,
              invoiceStatus: "Issued",
              issuedAt: customerInvoice.issuedAt,
              paid: 0,
              status: "Unpaid",
            }
          : item,
      );

      persistInvoices(updatedFinanceInvoices);

      /* NOTIFY CONNECTED WORKSPACES */

      window.dispatchEvent(new Event("elanInvoicesUpdated"));
      window.dispatchEvent(new Event("elanEnquiriesUpdated"));
      window.dispatchEvent(new Event("elanBookingsUpdated"));

      setCustomerRecords(getLinkedCustomerRecords());

      setMessage(
        `Invoice ${customerInvoice.invoiceReference} issued and added to the customer's invoice records. Payment is still unverified.`,
      );
    } catch {
      setMessage(
        "The invoice could not be fully issued because the browser could not save the records. Please review the invoice register before trying again.",
      );
    }
  };

  /* =====================================
     RECORD SUPPLIER PAYMENT
  ===================================== */

  const handleRecordPayment = (invoice) => {
    if (invoice.type !== "Payable") {
      setMessage(
        "Customer payments must be confirmed through a verified payment provider. Manual entry cannot mark a customer invoice as paid.",
      );
      return;
    }

    const remaining = getInvoiceBalance(invoice);

    if (remaining <= 0) return;

    const entered = window.prompt(
      `Enter supplier payment recorded (KES). Outstanding balance: ${formatMoney(remaining)}`,
      String(remaining),
    );

    if (entered === null) return;

    const payment = Number(entered);

    if (!Number.isFinite(payment) || payment <= 0 || payment > remaining) {
      window.alert(
        "Enter a valid payment not exceeding the outstanding balance.",
      );
      return;
    }

    const updated = invoices.map((item) => {
      if (item.id !== invoice.id) return item;

      const newPaid = Number(item.paid || 0) + payment;

      return {
        ...item,
        paid: newPaid,
        status: getStatus(item.amount, newPaid),
      };
    });

    try {
      persistInvoices(updated);
      setMessage("Supplier payment recorded in the Finance register.");
    } catch {
      setMessage("The supplier payment could not be saved.");
    }
  };

  /* =====================================
     REMOVE DRAFT OR INTERNAL RECORD
  ===================================== */

  const handleDelete = (invoice) => {
    if (
      invoice.type === "Receivable" &&
      getInvoiceStatus(invoice) === "Issued"
    ) {
      setMessage(
        "An issued customer invoice cannot be removed from this register. Any correction or cancellation must be handled through an authorised process.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Remove ${invoice.id} from this Finance register?`,
    );

    if (!confirmed) return;

    try {
      persistInvoices(invoices.filter((item) => item.id !== invoice.id));

      setMessage("Record removed from the Finance register.");
    } catch {
      setMessage("The record could not be removed.");
    }
  };

  /* =====================================
     WORKSPACE DISPLAY
  ===================================== */

  return (
    <div className="finance-invoices">
      <div className="invoices-header">
        <div>
          <span className="finance-eyebrow">FINANCE & ACCOUNTS</span>

          <h2>Invoices & Bills</h2>

          <p>Manage customer invoices and supplier bills for ÉLAN HOMES.</p>
        </div>

        <button
          type="button"
          className="invoice-primary-btn"
          onClick={() => {
            setShowForm(!showForm);
            setMessage("");
          }}
        >
          {showForm ? "Close Form" : "+ Create Invoice"}
        </button>
      </div>

      {message && (
        <div className="invoice-message" role="status">
          {message}
        </div>
      )}

      {/* FINANCIAL SUMMARY */}

      <div className="invoice-summary-grid">
        <div className="invoice-summary-card">
          <span>Total Receivables</span>
          <h3>{formatMoney(totalReceivables)}</h3>
          <small>Customer invoice records</small>
        </div>

        <div className="invoice-summary-card">
          <span>Payments Collected</span>
          <h3>{formatMoney(collected)}</h3>
          <small>Amounts recorded in the Finance register</small>
        </div>

        <div className="invoice-summary-card">
          <span>Outstanding Receivables</span>
          <h3>{formatMoney(outstandingReceivables)}</h3>
          <small>Outstanding Finance balances</small>
        </div>

        <div className="invoice-summary-card">
          <span>Outstanding Payables</span>
          <h3>{formatMoney(outstandingPayables)}</h3>
          <small>Unpaid supplier bills</small>
        </div>
      </div>

      <div className="invoice-overview-strip">
        <div>
          <span>Total Payables</span>
          <strong>{formatMoney(totalPayables)}</strong>
        </div>

        <div>
          <span>Receivable Records</span>
          <strong>{receivables.length}</strong>
        </div>

        <div>
          <span>Payable Records</span>
          <strong>{payables.length}</strong>
        </div>
      </div>

      {/* CREATE FORM */}

      {showForm && (
        <form className="invoice-form" onSubmit={handleCreateInvoice}>
          <div className="invoice-form-heading">
            <div>
              <span className="finance-eyebrow">NEW RECORD</span>
              <h3>Create Invoice or Bill</h3>
            </div>
          </div>

          <div className="invoice-form-grid">
            <label>
              Record Type *
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                required
              >
                <option value="Receivable">
                  Receivable — Customer Invoice
                </option>

                <option value="Payable">Payable — Supplier Bill</option>
              </select>
            </label>

            {form.type === "Receivable" && (
              <label>
                Link Customer Enquiry / Stay Booking *
                <select
                  name="linkedRecordId"
                  value={form.linkedRecordId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a customer record</option>

                  {customerRecords.map((record) => (
                    <option key={record.id} value={record.id}>
                      {getCustomerName(record)} — {getListingName(record)}
                      {getListingLocation(record)
                        ? ` (${getListingLocation(record)})`
                        : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label>
              Client / Supplier Name *
              <input
                name="party"
                value={form.party}
                onChange={handleChange}
                placeholder="Enter name"
                required
                readOnly={form.type === "Receivable"}
              />
            </label>

            <label>
              Description *
              <input
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="e.g. Property service fee"
                required
              />
            </label>

            <label>
              Related Reference
              <input
                name="reference"
                value={form.reference}
                onChange={handleChange}
                placeholder="Property, stay or expense reference"
              />
            </label>

            <label>
              Issue Date *
              <input
                type="date"
                name="issueDate"
                value={form.issueDate}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Due Date *
              <input
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
                min={form.issueDate || undefined}
                required
              />
            </label>

            <label>
              Invoice Amount (KES) *
              <input
                type="number"
                name="amount"
                value={form.amount}
                onChange={handleChange}
                min="1"
                step="0.01"
                placeholder="0.00"
                required
              />
            </label>
          </div>

          {form.type === "Receivable" && selectedCustomerRecord && (
            <p className="invoice-note">
              Customer: {getCustomerName(selectedCustomerRecord)}. Email:{" "}
              {getCustomerEmail(selectedCustomerRecord)}. The invoice will
              remain a draft until Finance issues it.
              {isViewingFeeRecord(selectedCustomerRecord) &&
                " This is a property or land viewing-fee request."}
            </p>
          )}

          {form.type === "Receivable" && customerRecords.length === 0 && (
            <p className="invoice-note">
              No customer enquiries or stay bookings are currently available to
              link. A customer record must exist before creating a customer
              invoice.
            </p>
          )}

          <div className="invoice-form-actions">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm);
              }}
            >
              Cancel
            </button>

            <button type="submit" className="invoice-primary-btn">
              {form.type === "Receivable"
                ? "Save Invoice Draft"
                : "Save Supplier Bill"}
            </button>
          </div>
        </form>
      )}

      {/* INVOICE REGISTER */}

      <div className="invoice-register">
        <div className="invoice-register-heading">
          <div>
            <span className="finance-eyebrow">RECORD MANAGEMENT</span>
            <h3>Invoice Register</h3>
          </div>

          <span className="invoice-record-count">
            {filteredInvoices.length} records
          </span>
        </div>

        <div className="invoice-filters">
          <input
            type="search"
            placeholder="Search invoice, party or reference..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={activeType}
            onChange={(event) => setActiveType(event.target.value)}
          >
            <option value="All">All Records</option>
            <option value="Receivable">Receivables</option>
            <option value="Payable">Payables</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Issued">Issued</option>
            <option value="Internal">Internal</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Paid">Paid</option>
          </select>
        </div>

        <div className="invoice-table-wrapper">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>Invoice / Bill</th>
                <th>Party</th>
                <th>Type</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredInvoices.map((invoice) => {
                const balance = getInvoiceBalance(invoice);
                const paymentStatus = getPaymentStatus(invoice);
                const workflowStatus = getInvoiceStatus(invoice);

                const statusClass = paymentStatus
                  .toLowerCase()
                  .replaceAll(" ", "-");

                return (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.id || "No reference"}</strong>
                      <small>{invoice.description || "No description"}</small>
                    </td>

                    <td>{invoice.party || "Not available"}</td>

                    <td>
                      <span
                        className={`invoice-type ${String(
                          invoice.type || "",
                        ).toLowerCase()}`}
                      >
                        {invoice.type || "Other"}
                      </span>
                    </td>

                    <td>{invoice.issueDate || "—"}</td>
                    <td>{invoice.dueDate || "—"}</td>

                    <td>{formatMoney(invoice.amount)}</td>
                    <td>{formatMoney(invoice.paid)}</td>

                    <td className="invoice-balance">{formatMoney(balance)}</td>

                    <td>
                      <span className={`invoice-status ${statusClass}`}>
                        {paymentStatus}
                      </span>

                      <small>{workflowStatus}</small>
                    </td>

                    <td>
                      <div className="invoice-row-actions">
                        {invoice.type === "Receivable" &&
                          workflowStatus !== "Issued" && (
                            <button
                              type="button"
                              onClick={() => handleIssueInvoice(invoice)}
                              disabled={!invoice.linkedRecordId}
                            >
                              Issue Invoice
                            </button>
                          )}

                        {invoice.type === "Payable" && balance > 0 && (
                          <button
                            type="button"
                            onClick={() => handleRecordPayment(invoice)}
                          >
                            Record Payment
                          </button>
                        )}

                        {!(
                          invoice.type === "Receivable" &&
                          workflowStatus === "Issued"
                        ) && (
                          <button
                            type="button"
                            className="invoice-delete-btn"
                            onClick={() => handleDelete(invoice)}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan="10" className="invoice-empty">
                    No matching invoice records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="invoice-note">
          Customer invoices are published to customer records only after Finance
          issues them. Viewing-fee invoices update the linked viewing request to
          awaiting payment. Supplier bills remain internal. Manual supplier
          payment entries do not verify customer payments. Payment-provider
          verification, official tax documents, permissions and secure record
          storage require backend integration.
        </p>
      </div>
    </div>
  );
}

export default Invoices;
