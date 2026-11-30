const EXPENDITURE_KEY = "elanCompanyDepartmentExpenditure";

const notifyExpenditureUpdate = () => {
  window.dispatchEvent(new Event("elanDepartmentExpenditureUpdated"));
};

export const readDepartmentExpenditure = (fallback = []) => {
  try {
    const saved = localStorage.getItem(EXPENDITURE_KEY);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

export const saveDepartmentExpenditure = (entries) => {
  localStorage.setItem(EXPENDITURE_KEY, JSON.stringify(entries));
  notifyExpenditureUpdate();
};

export const subscribeToExpenditureUpdates = (callback) => {
  window.addEventListener("elanDepartmentExpenditureUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanDepartmentExpenditureUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
