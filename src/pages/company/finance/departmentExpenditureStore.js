const EXPENDITURE_KEY = "elanCompanyDepartmentExpenditure";
const EXPENDITURE_EVENT = "elanDepartmentExpenditureUpdated";

const notifyExpenditureUpdate = () => {
  window.dispatchEvent(new Event(EXPENDITURE_EVENT));
};

export const readDepartmentExpenditure = (fallback = []) => {
  try {
    const saved = localStorage.getItem(EXPENDITURE_KEY);

    if (saved === null) {
      return fallback;
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Invalid department expenditure data.");
    }

    return parsed;
  } catch (error) {
    console.error("Unable to read department expenditure:", error);
    return fallback;
  }
};

export const saveDepartmentExpenditure = (entries) => {
  if (!Array.isArray(entries)) {
    throw new Error("Department expenditure must be an array.");
  }

  localStorage.setItem(EXPENDITURE_KEY, JSON.stringify(entries));
  notifyExpenditureUpdate();

  return entries;
};

export const subscribeToExpenditureUpdates = (callback) => {
  const handleStorage = (event) => {
    // Ignore storage changes belonging to unrelated applications.
    if (
      event.type === "storage" &&
      event.key !== EXPENDITURE_KEY &&
      event.key !== null
    ) {
      return;
    }

    callback(event);
  };

  window.addEventListener(EXPENDITURE_EVENT, handleStorage);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(EXPENDITURE_EVENT, handleStorage);
    window.removeEventListener("storage", handleStorage);
  };
};
