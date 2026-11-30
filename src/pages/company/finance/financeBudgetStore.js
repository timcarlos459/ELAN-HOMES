const BUDGETS_KEY = "elanCompanyDepartmentBudgets";
const REQUESTS_KEY = "elanCompanyBudgetChangeRequests";

const notifyFinanceUpdate = () => {
  window.dispatchEvent(new Event("elanFinanceDataUpdated"));
};

export const readDepartmentBudgets = (fallback = []) => {
  try {
    const saved = localStorage.getItem(BUDGETS_KEY);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

export const saveDepartmentBudgets = (budgets) => {
  localStorage.setItem(BUDGETS_KEY, JSON.stringify(budgets));
  notifyFinanceUpdate();
};

export const readBudgetChangeRequests = (fallback = []) => {
  try {
    const saved = localStorage.getItem(REQUESTS_KEY);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

export const saveBudgetChangeRequests = (requests) => {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  notifyFinanceUpdate();
};

export const subscribeToFinanceUpdates = (callback) => {
  window.addEventListener("elanFinanceDataUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanFinanceDataUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
