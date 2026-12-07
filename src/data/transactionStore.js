const STORAGE_KEY = "elanCompanyTransactions";
const UPDATE_EVENT = "elanTransactionsUpdated";

// Notify all workspaces in the current browser tab.
const notifyTransactions = () => {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new Event(UPDATE_EVENT));
};

// Validate the transaction register before saving.
const validateRecords = (records) => {
  if (!Array.isArray(records)) {
    throw new Error("Transactions must be stored as an array.");
  }

  const ids = new Set();
  const references = new Set();

  for (const record of records) {
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      throw new Error("Invalid transaction record.");
    }

    const id = String(record.id || "").trim();
    const reference = String(record.reference || "").trim();

    if (!id) {
      throw new Error("Every transaction must have an ID.");
    }

    if (!reference) {
      throw new Error("Every transaction must have a reference.");
    }

    const normalizedReference = reference.toLowerCase();

    if (ids.has(id)) {
      throw new Error("A transaction with this ID already exists.");
    }

    if (references.has(normalizedReference)) {
      throw new Error("A transaction with this reference already exists.");
    }

    ids.add(id);
    references.add(normalizedReference);

    const grossAmount = Number(record.grossAmount);
    const companyIncome = Number(record.companyIncome);
    const curatorEarnings = Number(record.curatorEarnings);

    if (
      !Number.isFinite(grossAmount) ||
      !Number.isFinite(companyIncome) ||
      !Number.isFinite(curatorEarnings) ||
      grossAmount <= 0 ||
      companyIncome < 0 ||
      curatorEarnings < 0 ||
      companyIncome + curatorEarnings > grossAmount
    ) {
      throw new Error(
        `Invalid financial amounts for transaction ${reference}.`,
      );
    }
  }

  return records;
};

// Strict reader for operations that modify financial records.
// It prevents corrupted data from being silently replaced.
const readTransactionsStrict = () => {
  if (typeof window === "undefined") {
    throw new Error("Transaction storage is unavailable.");
  }

  const saved = window.localStorage.getItem(STORAGE_KEY);

  if (saved === null) return [];

  let parsed;

  try {
    parsed = JSON.parse(saved);
  } catch {
    throw new Error(
      "The saved transaction register contains invalid data. No changes were made.",
    );
  }

  validateRecords(parsed);

  return parsed;
};

// General reader used by workspaces displaying the register.
export const readTransactions = () => {
  if (typeof window === "undefined") return [];

  try {
    return readTransactionsStrict();
  } catch (error) {
    console.error("Could not read company transactions:", error);
    return [];
  }
};

// Save the complete transaction register.
export const saveTransactions = (records) => {
  validateRecords(records);

  if (typeof window === "undefined") {
    throw new Error("Transaction storage is unavailable.");
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    notifyTransactions();

    return records;
  } catch (error) {
    console.error("Could not save company transactions:", error);
    throw error;
  }
};

// Add a new transaction.
export const addTransaction = (transaction) => {
  if (
    !transaction ||
    typeof transaction !== "object" ||
    Array.isArray(transaction)
  ) {
    throw new Error("A valid transaction record is required.");
  }

  const id = String(transaction.id || "").trim();
  const reference = String(transaction.reference || "").trim();

  if (!id || !reference) {
    throw new Error("Transaction ID and reference are required.");
  }

  const records = readTransactionsStrict();

  const duplicateId = records.some((record) => String(record.id).trim() === id);

  if (duplicateId) {
    throw new Error("This transaction ID already exists.");
  }

  const duplicateReference = records.some(
    (record) =>
      String(record.reference).trim().toLowerCase() === reference.toLowerCase(),
  );

  if (duplicateReference) {
    throw new Error("This transaction reference already exists.");
  }

  const updated = [transaction, ...records];

  saveTransactions(updated);

  return updated;
};

// Update an existing transaction without changing its identity.
export const updateTransaction = (id, changes) => {
  const transactionId = String(id || "").trim();

  if (!transactionId) {
    throw new Error("A valid transaction ID is required.");
  }

  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new Error("Valid transaction changes are required.");
  }

  if (Object.prototype.hasOwnProperty.call(changes, "id")) {
    throw new Error("A transaction ID cannot be changed.");
  }

  const records = readTransactionsStrict();

  const existingRecord = records.find(
    (record) => String(record.id) === transactionId,
  );

  if (!existingRecord) {
    throw new Error("Transaction could not be found.");
  }

  const updated = records.map((record) => {
    if (String(record.id) !== transactionId) return record;

    return {
      ...record,
      ...changes,
      id: record.id,
      updatedAt: new Date().toISOString(),
    };
  });

  saveTransactions(updated);

  return updated;
};

// Subscribe to updates from other workspaces and browser tabs.
export const subscribeToTransactionUpdates = (callback) => {
  if (typeof window === "undefined" || typeof callback !== "function") {
    return () => {};
  }

  const handleStorageChange = (event) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      callback(event);
    }
  };

  window.addEventListener(UPDATE_EVENT, callback);
  window.addEventListener("storage", handleStorageChange);

  return () => {
    window.removeEventListener(UPDATE_EVENT, callback);
    window.removeEventListener("storage", handleStorageChange);
  };
};
