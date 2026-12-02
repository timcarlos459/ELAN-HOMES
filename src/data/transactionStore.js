const STORAGE_KEY = "elanCompanyTransactions";

const initialTransactions = [
  {
    id: "TRX001",
    date: "2026-11-05",
    reference: "PROP-001",
    type: "Property Sale",
    customer: "Demo Customer One",
    curator: "Demo Curator One",
    grossAmount: 45000000,
    companyIncome: 450000,
    curatorEarnings: 225000,
    status: "Completed",
    paymentStatus: "Received",
  },
  {
    id: "TRX002",
    date: "2026-11-12",
    reference: "STAY-001",
    type: "Stay Reservation",
    customer: "Demo Customer Two",
    curator: "Demo Curator Two",
    grossAmount: 54000,
    companyIncome: 10800,
    curatorEarnings: 5400,
    status: "Completed",
    paymentStatus: "Received",
  },
  {
    id: "TRX003",
    date: "2026-11-18",
    reference: "STAY-002",
    type: "Stay Reservation",
    customer: "Demo Customer Three",
    curator: "Demo Curator One",
    grossAmount: 36000,
    companyIncome: 7200,
    curatorEarnings: 3600,
    status: "Pending",
    paymentStatus: "Pending",
  },
  {
    id: "TRX004",
    date: "2026-11-22",
    reference: "PROP-002",
    type: "Property Sale",
    customer: "Demo Customer Four",
    curator: "Demo Curator Three",
    grossAmount: 28000000,
    companyIncome: 280000,
    curatorEarnings: 140000,
    status: "Pending",
    paymentStatus: "Pending",
  },
];

const notifyTransactions = () => {
  window.dispatchEvent(new Event("elanTransactionsUpdated"));
};

export const readTransactions = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [...initialTransactions];
    }

    return [...initialTransactions];
  } catch (error) {
    console.error("Could not read company transactions:", error);
    return [...initialTransactions];
  }
};

export const saveTransactions = (records) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    notifyTransactions();
  } catch (error) {
    console.error("Could not save company transactions:", error);
    throw error;
  }
};

export const addTransaction = (transaction) => {
  const records = readTransactions();

  const duplicate = records.some(
    (record) => record.reference === transaction.reference,
  );

  if (duplicate) {
    throw new Error("This transaction reference already exists.");
  }

  const updated = [transaction, ...records];
  saveTransactions(updated);

  return updated;
};

export const updateTransaction = (id, changes) => {
  const updated = readTransactions().map((record) =>
    String(record.id) === String(id)
      ? {
          ...record,
          ...changes,
          updatedAt: new Date().toISOString(),
        }
      : record,
  );

  saveTransactions(updated);
  return updated;
};

export const subscribeToTransactionUpdates = (callback) => {
  window.addEventListener("elanTransactionsUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanTransactionsUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
