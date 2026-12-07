import { useEffect, useMemo, useState } from "react";
import "./Reconciliation.css";

const STORAGE_KEY = "elanFinanceReconciliation";
const UPDATE_EVENT = "elanFinanceReconciliationUpdated";
const INVOICES_KEY = "elanInvoices";

const emptyForm = {
  date: "",
  source: "M-Pesa",
  reference: "",
  description: "",
  relatedParty: "",
  expected: "",
  received: "",
  notes: "",
};

const getLocalDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const emptyPaymentForm = {
  invoiceId: "",
  date: getLocalDate(),
  source: "M-Pesa",
  transactionReference: "",
  amount: "",
  notes: "",
};

const VALID_STATUSES = ["Matched", "Unmatched", "Difference", "Overpaid"];

const VALID_SOURCES = ["M-Pesa", "Bank", "Cash", "Other"];

const money = (value) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const createUniqueId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const calculateStatus = (expected, received) => {
  const expectedAmount = Number(expected);
  const receivedAmount = Number(received);

  if (receivedAmount === expectedAmount) return "Matched";
  if (receivedAmount === 0) return "Unmatched";
  if (receivedAmount > expectedAmount) return "Overpaid";

  return "Difference";
};

const getInvoiceAmount = (invoice) => {
  const amount = Number(invoice?.amount || 0);

  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
};

const getInvoicePaid = (invoice) => {
  const paid =
    typeof invoice?.paid === "number"
      ? invoice.paid
      : Number(invoice?.paidAmount || 0);

  return Number.isFinite(paid) && paid >= 0 ? paid : 0;
};

const getInvoiceBalance = (invoice) =>
  Math.max(0, getInvoiceAmount(invoice) - getInvoicePaid(invoice));

const getCustomerInvoiceStatus = (invoice) => {
  const balance = getInvoiceBalance(invoice);
  const paid = getInvoicePaid(invoice);

  if (balance <= 0 && paid > 0) return "Paid";
  if (paid > 0) return "Partially Paid";

  return "Unpaid";
};

const getCustomerName = (invoice) =>
  invoice?.customerName || invoice?.party || invoice?.customer || "Customer";

const getInvoiceReference = (invoice) =>
  invoice?.invoiceReference || invoice?.invoiceId || invoice?.id || "";

const getInvoiceId = (invoice) =>
  String(invoice?.invoiceId || invoice?.id || "");

const readArrayStorage = (key) => {
  try {
    const raw = localStorage.getItem(key);

    if (raw === null) {
      return { records: [], error: "" };
    }

    const saved = JSON.parse(raw);

    if (!Array.isArray(saved)) {
      return {
        records: [],
        error: `The stored ${key} data is invalid. No changes have been made.`,
      };
    }

    return { records: saved, error: "" };
  } catch {
    return {
      records: [],
      error: `The ${key} data could not be read. Check the stored records before making changes.`,
    };
  }
};

const validateReconciliationRecords = (records) => {
  if (!Array.isArray(records)) return false;

  const ids = new Set();
  const references = new Set();

  for (const record of records) {
    if (!record || typeof record !== "object") return false;

    if (
      typeof record.id !== "string" ||
      !record.id.trim() ||
      typeof record.reference !== "string" ||
      !record.reference.trim() ||
      !VALID_SOURCES.includes(record.source) ||
      !VALID_STATUSES.includes(record.status)
    ) {
      return false;
    }

    const expected = Number(record.expected);
    const received = Number(record.received);

    if (
      !Number.isFinite(expected) ||
      !Number.isFinite(received) ||
      expected < 0 ||
      received < 0
    ) {
      return false;
    }

    const id = record.id.trim();
    const reference = record.reference.trim().toLowerCase();

    if (ids.has(id) || references.has(reference)) {
      return false;
    }

    ids.add(id);
    references.add(reference);
  }

  return true;
};

const loadReconciliationState = () => {
  const result = readArrayStorage(STORAGE_KEY);

  if (result.error) {
    return {
      records: [],
      error: result.error,
    };
  }

  if (!validateReconciliationRecords(result.records)) {
    return {
      records: [],
      error:
        "The reconciliation register contains invalid or duplicate records. Existing data has been protected from being overwritten.",
    };
  }

  return {
    records: result.records,
    error: "",
  };
};

const loadInvoiceState = () => readArrayStorage(INVOICES_KEY);

const hasDuplicateReference = (records, reference, excludedId = null) => {
  const normalized = String(reference || "")
    .trim()
    .toLowerCase();

  return records.some(
    (record) =>
      record.id !== excludedId &&
      String(record.reference || "")
        .trim()
        .toLowerCase() === normalized,
  );
};

const escapeCsvCell = (value) => {
  let text = String(value ?? "");

  // Protect spreadsheet applications from formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replaceAll('"', '""')}"`;
};

function Reconciliation() {
  /* =====================================
     GENERAL RECONCILIATION REGISTER
  ===================================== */

  const [initialState] = useState(loadReconciliationState);

  const [records, setRecords] = useState(initialState.records);
  const [storageError, setStorageError] = useState(initialState.error);

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  /* =====================================
     CUSTOMER INVOICE RECORDS
  ===================================== */

  const [initialInvoiceState] = useState(loadInvoiceState);

  const [customerInvoices, setCustomerInvoices] = useState(
    initialInvoiceState.records,
  );

  const [invoiceStorageError, setInvoiceStorageError] = useState(
    initialInvoiceState.error,
  );

  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [message, setMessage] = useState("");

  /* =====================================
     REFRESH AND STORAGE EVENTS
  ===================================== */

  const refreshRecords = () => {
    const result = loadReconciliationState();

    if (result.error) {
      setStorageError(result.error);
      return;
    }

    setRecords(result.records);
    setStorageError("");
  };

  const refreshCustomerInvoices = () => {
    const result = loadInvoiceState();

    if (result.error) {
      setInvoiceStorageError(result.error);
      return;
    }

    setCustomerInvoices(result.records);
    setInvoiceStorageError("");
  };

  useEffect(() => {
    const refreshReconciliation = () => refreshRecords();
    const refreshInvoices = () => refreshCustomerInvoices();

    window.addEventListener(UPDATE_EVENT, refreshReconciliation);
    window.addEventListener("storage", refreshReconciliation);

    window.addEventListener("elanInvoicesUpdated", refreshInvoices);
    window.addEventListener("elanEnquiriesUpdated", refreshInvoices);
    window.addEventListener("elanBookingsUpdated", refreshInvoices);
    window.addEventListener("storage", refreshInvoices);

    return () => {
      window.removeEventListener(UPDATE_EVENT, refreshReconciliation);
      window.removeEventListener("storage", refreshReconciliation);

      window.removeEventListener("elanInvoicesUpdated", refreshInvoices);
      window.removeEventListener("elanEnquiriesUpdated", refreshInvoices);
      window.removeEventListener("elanBookingsUpdated", refreshInvoices);
      window.removeEventListener("storage", refreshInvoices);
    };
  }, []);

  /* =====================================
     SAVE RECONCILIATION RECORDS
  ===================================== */

  const saveRecords = (updated) => {
    if (storageError) {
      throw new Error(
        "The existing reconciliation data must be checked before it can be changed.",
      );
    }

    if (!validateReconciliationRecords(updated)) {
      throw new Error("The updated reconciliation records are invalid.");
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    setRecords(updated);
    setStorageError("");

    window.dispatchEvent(new Event(UPDATE_EVENT));
  };

  /* =====================================
     ISSUED CUSTOMER INVOICES
  ===================================== */

  const issuedCustomerInvoices = useMemo(() => {
    return customerInvoices.filter((invoice) => {
      const isReceivable = invoice.type ? invoice.type === "Receivable" : true;

      const isIssued =
        String(invoice.invoiceStatus || "").toLowerCase() === "issued";

      return (
        isReceivable &&
        isIssued &&
        getInvoiceBalance(invoice) > 0 &&
        getInvoiceId(invoice)
      );
    });
  }, [customerInvoices]);

  const selectedInvoice = issuedCustomerInvoices.find(
    (invoice) => getInvoiceId(invoice) === paymentForm.invoiceId,
  );

  /* =====================================
     RECONCILIATION SUMMARY
  ===================================== */

  const summary = useMemo(() => {
    const matched = records.filter((record) => record.status === "Matched");

    const unmatched = records.filter((record) => record.status === "Unmatched");

    const differences = records.filter(
      (record) =>
        record.status === "Difference" || record.status === "Overpaid",
    );

    const expected = records.reduce(
      (sum, record) => sum + Number(record.expected || 0),
      0,
    );

    const received = records.reduce(
      (sum, record) => sum + Number(record.received || 0),
      0,
    );

    return {
      matched: matched.length,
      unmatched: unmatched.length,
      differences: differences.length,
      expected,
      received,
      variance: received - expected,
    };
  }, [records]);

  /* =====================================
     CUSTOMER INVOICE SUMMARY
  ===================================== */

  const paymentSummary = useMemo(() => {
    const issuedInvoices = customerInvoices.filter(
      (invoice) =>
        String(invoice.invoiceStatus || "").toLowerCase() === "issued",
    );

    const unpaid = issuedInvoices.filter(
      (invoice) =>
        getInvoicePaid(invoice) <= 0 && getInvoiceBalance(invoice) > 0,
    ).length;

    const partiallyPaid = issuedInvoices.filter(
      (invoice) =>
        getInvoicePaid(invoice) > 0 && getInvoiceBalance(invoice) > 0,
    ).length;

    const paid = issuedInvoices.filter(
      (invoice) =>
        getInvoiceBalance(invoice) <= 0 && getInvoicePaid(invoice) > 0,
    ).length;

    return { unpaid, partiallyPaid, paid };
  }, [customerInvoices]);

  /* =====================================
     FILTER RECONCILIATION RECORDS
  ===================================== */

  const filteredRecords = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return records.filter((record) => {
      const matchesSearch =
        !searchTerm ||
        [
          record.id,
          record.date,
          record.source,
          record.reference,
          record.description,
          record.relatedParty,
          record.status,
          record.notes,
          record.invoiceId,
          record.reviewStatus,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(searchTerm),
        );

      const matchesSource =
        sourceFilter === "All" || record.source === sourceFilter;

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesSource && matchesStatus;
    });
  }, [records, search, sourceFilter, statusFilter]);

  /* =====================================
     GENERAL RECONCILIATION FORM
  ===================================== */

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAddRecord = (event) => {
    event.preventDefault();
    setMessage("");

    if (storageError) {
      setMessage(
        "The existing reconciliation data must be checked before adding records.",
      );
      return;
    }

    const expected = Number(form.expected);
    const received = Number(form.received);
    const reference = form.reference.trim();

    if (!form.date || !reference || !form.description.trim()) {
      setMessage(
        "Please enter the date, transaction reference and description.",
      );
      return;
    }

    if (!VALID_SOURCES.includes(form.source)) {
      setMessage("Select a valid payment source.");
      return;
    }

    if (
      !Number.isFinite(expected) ||
      !Number.isFinite(received) ||
      expected < 0 ||
      received < 0 ||
      (expected === 0 && received === 0)
    ) {
      setMessage("Enter valid expected and received amounts.");
      return;
    }

    if (hasDuplicateReference(records, reference)) {
      setMessage(
        "This transaction reference already exists in the reconciliation register.",
      );
      return;
    }

    const newRecord = {
      id: `REC-${createUniqueId()}`,
      date: form.date,
      source: form.source,
      reference,
      description: form.description.trim(),
      relatedParty: form.relatedParty.trim(),
      expected,
      received,
      status: calculateStatus(expected, received),
      notes: form.notes.trim(),
      reviewStatus: "Not Reviewed",
      createdAt: new Date().toISOString(),
    };

    try {
      saveRecords([newRecord, ...records]);

      setForm(emptyForm);
      setShowForm(false);
      setMessage("Reconciliation record added successfully.");
    } catch {
      setMessage("The reconciliation record could not be saved.");
    }
  };

  /* =====================================
     UPDATE RECORDED AMOUNT
  ===================================== */

  const handleUpdateReceived = (record) => {
    if (storageError) {
      setMessage("Resolve the storage issue before updating records.");
      return;
    }

    const entered = window.prompt(
      `Enter the recorded amount received for ${record.reference}:`,
      String(record.received),
    );

    if (entered === null) return;

    if (!entered.trim()) {
      window.alert("Enter a valid amount.");
      return;
    }

    const received = Number(entered);

    if (!Number.isFinite(received) || received < 0) {
      window.alert("Enter a valid non-negative amount.");
      return;
    }

    const updated = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            received,
            status: calculateStatus(item.expected, received),
            reviewStatus:
              item.reviewStatus === "Manual Evidence Review Recorded"
                ? "Review Required Again"
                : item.reviewStatus,
          }
        : item,
    );

    try {
      saveRecords(updated);

      setMessage(
        "Recorded amount updated. The amount still requires supporting evidence review.",
      );
    } catch {
      setMessage("The reconciliation record could not be updated.");
    }
  };

  /* =====================================
     MANUAL EVIDENCE REVIEW
  ===================================== */

  const handleConfirmMatch = (record) => {
    if (storageError) {
      setMessage("Resolve the storage issue before reviewing records.");
      return;
    }

    if (record.status !== "Matched") {
      window.alert(
        "Only records with matching expected and recorded amounts can be reviewed.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Have you manually checked the supporting bank, M-Pesa or cash evidence for reference ${record.reference}?\n\nThis records a Finance user's manual review only. It does not independently verify the payment with a provider.`,
    );

    if (!confirmed) return;

    const updated = records.map((item) =>
      item.id === record.id
        ? {
            ...item,
            reviewStatus: "Manual Evidence Review Recorded",
            reviewRecordedAt: new Date().toISOString(),
            verified: false,
          }
        : item,
    );

    try {
      saveRecords(updated);

      setMessage(
        "Manual evidence review recorded. Independent payment-provider verification is not available in this frontend.",
      );
    } catch {
      setMessage("The review confirmation could not be saved.");
    }
  };

  /* =====================================
     CUSTOMER PAYMENT FORM
  ===================================== */

  const handlePaymentFormChange = (event) => {
    const { name, value } = event.target;

    setPaymentForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSelectInvoice = (event) => {
    const invoiceId = event.target.value;

    setPaymentForm((previous) => ({
      ...previous,
      invoiceId,
      amount: "",
      transactionReference: "",
    }));
  };

  /* =====================================
     RECORD PAYMENT FOR EVIDENCE REVIEW

     IMPORTANT:
     This does not mark an invoice as paid.
     It does not issue an official receipt.
     It records a pending payment entry only.
  ===================================== */

  const handleRecordCustomerPayment = (event) => {
    event.preventDefault();
    setMessage("");

    if (storageError || invoiceStorageError) {
      setMessage(
        "Resolve the invoice or reconciliation storage issue before recording a payment.",
      );
      return;
    }

    const invoice = issuedCustomerInvoices.find(
      (item) => getInvoiceId(item) === paymentForm.invoiceId,
    );

    if (!invoice) {
      setMessage("Select a valid issued customer invoice.");
      return;
    }

    const amount = Number(paymentForm.amount);
    const transactionReference = paymentForm.transactionReference.trim();

    if (!paymentForm.date || !transactionReference) {
      setMessage("Enter the payment date and transaction reference.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("Enter a valid payment amount.");
      return;
    }

    const balance = getInvoiceBalance(invoice);

    if (amount > balance) {
      setMessage(
        `The payment cannot exceed the outstanding balance of ${money(balance)}.`,
      );
      return;
    }

    if (!VALID_SOURCES.includes(paymentForm.source)) {
      setMessage("Select a valid payment source.");
      return;
    }

    if (hasDuplicateReference(records, transactionReference)) {
      setMessage(
        "This transaction reference already exists in the reconciliation register.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Record a payment claim of ${money(amount)} for invoice ${getInvoiceReference(invoice)}?\n\nThis will create a pending evidence-review entry only. It will NOT mark the invoice as paid or generate an official receipt.`,
    );

    if (!confirmed) return;

    try {
      // Re-read both stores before recording the pending entry.
      const currentInvoiceState = loadInvoiceState();
      const currentReconciliationState = loadReconciliationState();

      if (currentInvoiceState.error || currentReconciliationState.error) {
        setMessage(
          "The latest invoice or reconciliation records could not be read. No payment entry was saved.",
        );
        refreshCustomerInvoices();
        refreshRecords();
        return;
      }

      const currentInvoice = currentInvoiceState.records.find(
        (item) => getInvoiceId(item) === paymentForm.invoiceId,
      );

      if (!currentInvoice) {
        setMessage("The selected invoice could not be found.");
        refreshCustomerInvoices();
        return;
      }

      const currentBalance = getInvoiceBalance(currentInvoice);

      if (amount > currentBalance) {
        setMessage(
          "The invoice balance has changed. Refresh the invoice before recording this payment.",
        );
        refreshCustomerInvoices();
        return;
      }

      const currentRecords = currentReconciliationState.records;

      if (hasDuplicateReference(currentRecords, transactionReference)) {
        setMessage("This transaction reference has already been recorded.");
        refreshRecords();
        return;
      }

      const pendingRecord = {
        id: `REC-${createUniqueId()}`,
        date: paymentForm.date,
        source: paymentForm.source,
        reference: transactionReference,
        description: `Customer payment pending review — ${getInvoiceReference(currentInvoice)}`,
        relatedParty: getCustomerName(currentInvoice),

        // The claimed payment is not counted as received until reviewed.
        expected: amount,
        received: 0,
        status: "Unmatched",

        notes: paymentForm.notes.trim(),

        invoiceId: getInvoiceId(currentInvoice),
        invoiceReference: getInvoiceReference(currentInvoice),
        claimedAmount: amount,

        reviewStatus: "Pending Evidence Review",
        verified: false,
        receiptIssued: false,

        createdAt: new Date().toISOString(),
      };

      // Save only to the reconciliation register.
      // Do not modify invoices, bookings, enquiries or receipts.
      saveRecords([pendingRecord, ...currentRecords]);

      setPaymentForm({
        ...emptyPaymentForm,
        date: getLocalDate(),
      });

      setShowPaymentForm(false);

      setMessage(
        "Payment entry recorded as Pending Evidence Review. The invoice remains unchanged, and no official receipt has been issued.",
      );
    } catch {
      setMessage(
        "The pending payment entry could not be saved. Check the reconciliation register before trying again.",
      );
      refreshRecords();
      refreshCustomerInvoices();
    }
  };

  /* =====================================
     EXPORT CSV
  ===================================== */

  const handleExport = () => {
    if (storageError || filteredRecords.length === 0) {
      setMessage(
        "There are no valid reconciliation records available to export.",
      );
      return;
    }

    const headings = [
      "Record ID",
      "Date",
      "Source",
      "Reference",
      "Description",
      "Related Party",
      "Expected",
      "Received",
      "Status",
      "Review Status",
      "Invoice ID",
      "Notes",
    ];

    const rows = filteredRecords.map((record) =>
      [
        record.id,
        record.date,
        record.source,
        record.reference,
        record.description,
        record.relatedParty,
        record.expected,
        record.received,
        record.status,
        record.reviewStatus,
        record.invoiceId,
        record.notes,
      ]
        .map(escapeCsvCell)
        .join(","),
    );

    const csv = [headings.map(escapeCsvCell).join(","), ...rows].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "elan-reconciliation-register.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  /* =====================================
     WORKSPACE DISPLAY
  ===================================== */

  return (
    <div className="finance-reconciliation">
      <div className="reconciliation-header">
        <div>
          <span className="finance-eyebrow">FINANCIAL VERIFICATION</span>

          <h2>Payment Reconciliation</h2>

          <p>
            Compare recorded expected amounts with entered receipts, review
            supporting payment evidence and track customer payment entries.
          </p>
        </div>

        <button
          className="reconciliation-primary-btn"
          type="button"
          onClick={() => {
            setShowForm(!showForm);
            setMessage("");
          }}
        >
          {showForm ? "Close Form" : "+ Add Transaction"}
        </button>
      </div>

      {storageError && (
        <div className="reconciliation-message" role="alert">
          <strong>Reconciliation storage issue:</strong> {storageError}
        </div>
      )}

      {invoiceStorageError && (
        <div className="reconciliation-message" role="alert">
          <strong>Invoice storage issue:</strong> {invoiceStorageError}
        </div>
      )}

      {message && (
        <div className="reconciliation-message" role="status">
          {message}
        </div>
      )}

      {/* CUSTOMER PAYMENT REVIEW */}

      <section className="reconciliation-register">
        <div className="reconciliation-register-heading">
          <div>
            <span className="finance-eyebrow">CUSTOMER PAYMENTS</span>

            <h3>Invoice Payment Review</h3>

            <p>
              Record customer payment claims for Finance evidence review.
              Recording a claim does not mark an invoice as paid.
            </p>
          </div>

          <button
            type="button"
            className="reconciliation-primary-btn"
            onClick={() => {
              refreshCustomerInvoices();
              refreshRecords();
              setShowPaymentForm(!showPaymentForm);
              setMessage("");
            }}
            disabled={Boolean(storageError || invoiceStorageError)}
          >
            {showPaymentForm ? "Close Payment Form" : "+ Record Payment"}
          </button>
        </div>

        <div className="reconciliation-summary-grid">
          <div className="reconciliation-summary-card">
            <span>Unpaid Invoices</span>
            <h3>{paymentSummary.unpaid}</h3>
            <small>Issued invoices with an outstanding balance</small>
          </div>

          <div className="reconciliation-summary-card">
            <span>Partially Paid</span>
            <h3>{paymentSummary.partiallyPaid}</h3>
            <small>Invoices with a remaining balance</small>
          </div>

          <div className="reconciliation-summary-card">
            <span>Fully Paid</span>
            <h3>{paymentSummary.paid}</h3>
            <small>Based on the existing invoice records</small>
          </div>
        </div>

        {showPaymentForm && (
          <form
            className="reconciliation-form"
            onSubmit={handleRecordCustomerPayment}
          >
            <div className="reconciliation-form-heading">
              <div>
                <span className="finance-eyebrow">PENDING PAYMENT ENTRY</span>

                <h3>Record Customer Payment for Review</h3>
              </div>
            </div>

            <div className="reconciliation-form-grid">
              <label>
                Issued Customer Invoice *
                <select
                  name="invoiceId"
                  value={paymentForm.invoiceId}
                  onChange={handleSelectInvoice}
                  required
                >
                  <option value="">Select an issued invoice</option>

                  {issuedCustomerInvoices.map((invoice) => (
                    <option
                      key={getInvoiceId(invoice)}
                      value={getInvoiceId(invoice)}
                    >
                      {getInvoiceReference(invoice)} —{" "}
                      {getCustomerName(invoice)} — Balance:{" "}
                      {money(getInvoiceBalance(invoice))}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Payment Date *
                <input
                  type="date"
                  name="date"
                  value={paymentForm.date}
                  onChange={handlePaymentFormChange}
                  required
                />
              </label>

              <label>
                Payment Source *
                <select
                  name="source"
                  value={paymentForm.source}
                  onChange={handlePaymentFormChange}
                  required
                >
                  {VALID_SOURCES.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Transaction Reference *
                <input
                  name="transactionReference"
                  value={paymentForm.transactionReference}
                  onChange={handlePaymentFormChange}
                  placeholder="Enter actual transaction reference"
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Amount Claimed Received (KES) *
                <input
                  type="number"
                  name="amount"
                  value={paymentForm.amount}
                  onChange={handlePaymentFormChange}
                  min="0.01"
                  step="0.01"
                  max={
                    selectedInvoice
                      ? getInvoiceBalance(selectedInvoice)
                      : undefined
                  }
                  placeholder="Enter claimed payment amount"
                  required
                />
              </label>

              <label>
                Supporting Evidence / Notes
                <input
                  name="notes"
                  value={paymentForm.notes}
                  onChange={handlePaymentFormChange}
                  placeholder="Statement reference or review notes"
                  maxLength={500}
                />
              </label>
            </div>

            {selectedInvoice && (
              <div className="reconciliation-variance">
                <div>
                  <span>Selected Customer</span>
                  <strong>{getCustomerName(selectedInvoice)}</strong>
                </div>

                <div>
                  <span>Invoice Amount</span>
                  <strong>{money(getInvoiceAmount(selectedInvoice))}</strong>
                </div>

                <div>
                  <span>Already Paid</span>
                  <strong>{money(getInvoicePaid(selectedInvoice))}</strong>
                </div>

                <div>
                  <span>Outstanding Balance</span>
                  <strong>{money(getInvoiceBalance(selectedInvoice))}</strong>
                </div>
              </div>
            )}

            {issuedCustomerInvoices.length === 0 && (
              <p className="reconciliation-note">
                There are currently no issued customer invoices with outstanding
                balances. Finance must issue a customer invoice before recording
                a payment here.
              </p>
            )}

            <p className="reconciliation-note">
              This creates a pending evidence-review entry only. It does not
              update the invoice paid amount, issue a receipt or independently
              verify a bank or M-Pesa transaction.
            </p>

            <div className="reconciliation-form-actions">
              <button
                type="button"
                onClick={() => {
                  setShowPaymentForm(false);
                  setPaymentForm({
                    ...emptyPaymentForm,
                    date: getLocalDate(),
                  });
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="reconciliation-primary-btn"
                disabled={
                  issuedCustomerInvoices.length === 0 ||
                  Boolean(storageError || invoiceStorageError)
                }
              >
                Record for Evidence Review
              </button>
            </div>
          </form>
        )}

        <div className="reconciliation-table-wrapper">
          <table className="reconciliation-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Invoice Amount</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Payment Status</th>
              </tr>
            </thead>

            <tbody>
              {customerInvoices
                .filter(
                  (invoice) =>
                    String(invoice.invoiceStatus || "").toLowerCase() ===
                    "issued",
                )
                .map((invoice) => {
                  const balance = getInvoiceBalance(invoice);
                  const status = getCustomerInvoiceStatus(invoice);

                  return (
                    <tr key={getInvoiceId(invoice)}>
                      <td>
                        <strong>{getInvoiceReference(invoice)}</strong>
                      </td>

                      <td>{getCustomerName(invoice)}</td>

                      <td>{money(getInvoiceAmount(invoice))}</td>

                      <td>{money(getInvoicePaid(invoice))}</td>

                      <td>{money(balance)}</td>

                      <td>
                        <span
                          className={`reconciliation-status ${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}

              {customerInvoices.filter(
                (invoice) =>
                  String(invoice.invoiceStatus || "").toLowerCase() ===
                  "issued",
              ).length === 0 && (
                <tr>
                  <td colSpan="6" className="reconciliation-empty">
                    No issued customer invoices found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* GENERAL RECONCILIATION SUMMARY */}

      <div className="reconciliation-summary-grid">
        <div className="reconciliation-summary-card">
          <span>Expected Payments</span>
          <h3>{money(summary.expected)}</h3>
          <small>Total recorded expected amounts</small>
        </div>

        <div className="reconciliation-summary-card">
          <span>Recorded Receipts</span>
          <h3>{money(summary.received)}</h3>
          <small>Amounts entered as received</small>
        </div>

        <div className="reconciliation-summary-card">
          <span>Matched Records</span>
          <h3>{summary.matched}</h3>
          <small>Expected and entered amounts match</small>
        </div>

        <div className="reconciliation-summary-card">
          <span>Unmatched Records</span>
          <h3>{summary.unmatched + summary.differences}</h3>
          <small>Require further investigation</small>
        </div>
      </div>

      <div className="reconciliation-variance">
        <div>
          <span>Overall Recorded Variance</span>
          <strong>{money(summary.variance)}</strong>
        </div>

        <p>
          Positive amounts indicate recorded receipts above expected amounts.
          Negative amounts indicate a shortfall. Pending customer payment
          entries are not counted as received.
        </p>
      </div>

      {/* ADD GENERAL RECONCILIATION RECORD */}

      {showForm && (
        <form className="reconciliation-form" onSubmit={handleAddRecord}>
          <div className="reconciliation-form-heading">
            <div>
              <span className="finance-eyebrow">NEW RECORD</span>

              <h3>Add Transaction for Reconciliation</h3>
            </div>
          </div>

          <div className="reconciliation-form-grid">
            <label>
              Transaction Date *
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Payment Source *
              <select name="source" value={form.source} onChange={handleChange}>
                {VALID_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Transaction Reference *
              <input
                name="reference"
                value={form.reference}
                onChange={handleChange}
                placeholder="Enter bank or M-Pesa reference"
                maxLength={100}
                required
              />
            </label>

            <label>
              Description *
              <input
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="e.g. Property service fee"
                maxLength={200}
                required
              />
            </label>

            <label>
              Related Client / Supplier
              <input
                name="relatedParty"
                value={form.relatedParty}
                onChange={handleChange}
                placeholder="Enter party name"
                maxLength={150}
              />
            </label>

            <label>
              Expected Amount (KES) *
              <input
                type="number"
                name="expected"
                value={form.expected}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />
            </label>

            <label>
              Actual Amount Received (KES) *
              <input
                type="number"
                name="received"
                value={form.received}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
              />
            </label>

            <label>
              Notes
              <input
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Supporting document or explanation"
                maxLength={500}
              />
            </label>
          </div>

          <div className="reconciliation-form-actions">
            <button type="button" onClick={() => setShowForm(false)}>
              Cancel
            </button>

            <button
              type="submit"
              className="reconciliation-primary-btn"
              disabled={Boolean(storageError)}
            >
              Save Record
            </button>
          </div>
        </form>
      )}

      {/* RECONCILIATION REGISTER */}

      <div className="reconciliation-register">
        <div className="reconciliation-register-heading">
          <div>
            <span className="finance-eyebrow">TRANSACTION REGISTER</span>

            <h3>Reconciliation Records</h3>
          </div>

          <button
            type="button"
            className="reconciliation-export-btn"
            onClick={handleExport}
            disabled={Boolean(storageError) || filteredRecords.length === 0}
          >
            Export CSV
          </button>
        </div>

        <div className="reconciliation-filters">
          <input
            type="search"
            placeholder="Search reference, party or description..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value)}
          >
            <option value="All">All Sources</option>
            {VALID_SOURCES.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            {VALID_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="reconciliation-table-wrapper">
          <table className="reconciliation-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Date</th>
                <th>Source</th>
                <th>Description</th>
                <th>Expected</th>
                <th>Received</th>
                <th>Variance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.map((record) => {
                const variance =
                  Number(record.received) - Number(record.expected);

                return (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.reference}</strong>
                      <small>{record.id}</small>
                    </td>

                    <td>{record.date}</td>

                    <td>{record.source}</td>

                    <td>
                      <strong>{record.description}</strong>
                      <small>{record.relatedParty}</small>

                      {record.invoiceReference && (
                        <small>Invoice: {record.invoiceReference}</small>
                      )}

                      {record.reviewStatus && (
                        <small>Review: {record.reviewStatus}</small>
                      )}
                    </td>

                    <td>{money(record.expected)}</td>

                    <td>{money(record.received)}</td>

                    <td
                      className={
                        variance === 0
                          ? "reconciliation-zero"
                          : variance > 0
                            ? "reconciliation-positive"
                            : "reconciliation-negative"
                      }
                    >
                      {money(variance)}
                    </td>

                    <td>
                      <span
                        className={`reconciliation-status ${record.status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {record.status}
                      </span>
                    </td>

                    <td>
                      <div className="reconciliation-actions">
                        <button
                          type="button"
                          onClick={() => handleUpdateReceived(record)}
                          disabled={Boolean(storageError)}
                        >
                          Update
                        </button>

                        <button
                          type="button"
                          onClick={() => handleConfirmMatch(record)}
                          disabled={
                            record.status !== "Matched" || Boolean(storageError)
                          }
                        >
                          Review
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan="9" className="reconciliation-empty">
                    {records.length === 0
                      ? "No reconciliation records have been added yet."
                      : "No matching reconciliation records found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="reconciliation-note">
          This is a frontend record-keeping workspace. A matched amount means
          the entered figures agree; it does not prove that funds reached the
          company account. Manual evidence review is recorded separately.
          Pending customer payment entries do not update invoice balances or
          generate official receipts. Independent M-Pesa and bank verification,
          secure evidence storage, multi-user access controls and
          transaction-safe financial updates require backend integration.
        </p>
      </div>
    </div>
  );
}

export default Reconciliation;
