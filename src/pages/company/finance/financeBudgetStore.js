const BUDGETS_KEY = "elanCompanyDepartmentBudgets";
const REQUESTS_KEY = "elanCompanyBudgetChangeRequests";

const UPDATE_EVENT = "elanFinanceDataUpdated";

const DEPARTMENTS = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const notifyFinanceUpdate = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  }
};

const isValidAmount = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) >= 0;

const isValidBudget = (item) =>
  item &&
  (typeof item.id === "string" || typeof item.id === "number") &&
  DEPARTMENTS.includes(item.department) &&
  typeof item.period === "string" &&
  item.period.trim().length > 0 &&
  isValidAmount(item.amount) &&
  isValidAmount(item.spent) &&
  ["Pending Approval", "Approved"].includes(item.status) &&
  (item.changeRequest === null ||
    item.changeRequest === undefined ||
    (typeof item.changeRequest === "object" &&
      typeof item.changeRequest.id === "string" &&
      typeof item.changeRequest.status === "string"));

const isValidRequest = (item) =>
  item &&
  typeof item.id === "string" &&
  typeof item.budgetId !== "undefined" &&
  DEPARTMENTS.includes(item.department) &&
  typeof item.period === "string" &&
  item.period.trim().length > 0 &&
  isValidAmount(item.currentAmount) &&
  Number.isSafeInteger(Number(item.proposedAmount)) &&
  Number(item.proposedAmount) > 0 &&
  typeof item.reason === "string" &&
  typeof item.status === "string" &&
  Array.isArray(item.history);

const readRecords = (key, fallback, validator, label) => {
  try {
    const saved = localStorage.getItem(key);

    if (saved === null) {
      return fallback;
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error(`${label} must be stored as an array.`);
    }

    if (!parsed.every(validator)) {
      throw new Error(
        `${label} contains invalid records. Existing data was not changed.`,
      );
    }

    return parsed;
  } catch (error) {
    console.error(`Finance storage error (${label}):`, error);
    throw error;
  }
};

export const readDepartmentBudgets = (fallback = []) =>
  readRecords(BUDGETS_KEY, fallback, isValidBudget, "Department budgets");

export const saveDepartmentBudgets = (budgets) => {
  if (!Array.isArray(budgets) || !budgets.every(isValidBudget)) {
    throw new Error("Cannot save invalid department budget records.");
  }

  localStorage.setItem(BUDGETS_KEY, JSON.stringify(budgets));
  notifyFinanceUpdate();
};

export const readBudgetChangeRequests = (fallback = []) =>
  readRecords(REQUESTS_KEY, fallback, isValidRequest, "Budget change requests");

export const saveBudgetChangeRequests = (requests) => {
  if (!Array.isArray(requests) || !requests.every(isValidRequest)) {
    throw new Error("Cannot save invalid budget change requests.");
  }

  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  notifyFinanceUpdate();
};

export const subscribeToFinanceUpdates = (callback) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event) => {
    if (
      event.key === BUDGETS_KEY ||
      event.key === REQUESTS_KEY ||
      event.key === null
    ) {
      callback();
    }
  };

  window.addEventListener(UPDATE_EVENT, callback);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(UPDATE_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
};
