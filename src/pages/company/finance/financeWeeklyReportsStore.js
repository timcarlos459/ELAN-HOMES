const WEEKLY_REPORTS_KEY = "elanCompanyWeeklyExpenditureReports";
const WEEKLY_REPORTS_EVENT = "elanWeeklyReportsUpdated";

const notifyWeeklyReportUpdate = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(WEEKLY_REPORTS_EVENT));
  }
};

const validateWeeklyReports = (reports) => {
  if (!Array.isArray(reports)) {
    throw new Error("Weekly expenditure reports must be an array.");
  }

  const ids = new Set();

  reports.forEach((report, index) => {
    if (!report || typeof report !== "object" || Array.isArray(report)) {
      throw new Error(`Weekly report ${index + 1} is invalid.`);
    }

    if (
      report.id === undefined ||
      report.id === null ||
      String(report.id).trim() === ""
    ) {
      throw new Error(`Weekly report ${index + 1} is missing an ID.`);
    }

    const id = String(report.id);

    if (ids.has(id)) {
      throw new Error(`Duplicate weekly report ID: ${id}.`);
    }

    ids.add(id);

    if (
      report.totalAmount !== undefined &&
      report.totalAmount !== null &&
      (!Number.isFinite(Number(report.totalAmount)) ||
        Number(report.totalAmount) < 0)
    ) {
      throw new Error(`Weekly report ${id} has an invalid total amount.`);
    }

    if (
      report.status !== undefined &&
      !["Submitted", "Reviewed", "Returned for Correction"].includes(
        report.status,
      )
    ) {
      throw new Error(`Weekly report ${id} has an invalid status.`);
    }

    if (report.expenses !== undefined && !Array.isArray(report.expenses)) {
      throw new Error(`Weekly report ${id} has invalid expense records.`);
    }

    if (Array.isArray(report.expenses)) {
      report.expenses.forEach((expense, expenseIndex) => {
        if (!expense || typeof expense !== "object" || Array.isArray(expense)) {
          throw new Error(
            `Weekly report ${id} contains an invalid expense at position ${expenseIndex + 1}.`,
          );
        }

        if (
          expense.amount !== undefined &&
          expense.amount !== null &&
          (!Number.isFinite(Number(expense.amount)) ||
            Number(expense.amount) < 0)
        ) {
          throw new Error(
            `Weekly report ${id} contains an invalid expense amount.`,
          );
        }
      });
    }
  });

  return reports;
};

/**
 * Strict reader.
 * Returns an empty array when no reports exist.
 * Throws when storage or saved data is invalid.
 */
export const readWeeklyReportsStrict = () => {
  if (typeof window === "undefined") {
    return [];
  }

  const saved = localStorage.getItem(WEEKLY_REPORTS_KEY);

  if (saved === null) {
    return [];
  }

  const reports = JSON.parse(saved);

  return validateWeeklyReports(reports);
};

/**
 * Safe reader.
 */
export const readWeeklyReports = (fallback = []) => {
  try {
    return readWeeklyReportsStrict();
  } catch {
    return fallback;
  }
};

/**
 * Save validated reports.
 */
export const saveWeeklyReports = (reports) => {
  const validatedReports = validateWeeklyReports(reports);

  localStorage.setItem(WEEKLY_REPORTS_KEY, JSON.stringify(validatedReports));

  notifyWeeklyReportUpdate();
};

/**
 * Subscribe to same-tab and cross-tab updates.
 */
export const subscribeToWeeklyReportUpdates = (callback) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorageUpdate = (event) => {
    if (event.key === WEEKLY_REPORTS_KEY || event.key === null) {
      callback();
    }
  };

  window.addEventListener(WEEKLY_REPORTS_EVENT, callback);
  window.addEventListener("storage", handleStorageUpdate);

  return () => {
    window.removeEventListener(WEEKLY_REPORTS_EVENT, callback);
    window.removeEventListener("storage", handleStorageUpdate);
  };
};
