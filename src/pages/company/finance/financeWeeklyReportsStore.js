const WEEKLY_REPORTS_KEY = "elanCompanyWeeklyExpenditureReports";

const notifyWeeklyReportUpdate = () => {
  window.dispatchEvent(new Event("elanWeeklyReportsUpdated"));
};

export const readWeeklyReports = (fallback = []) => {
  try {
    const saved = localStorage.getItem(WEEKLY_REPORTS_KEY);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

export const saveWeeklyReports = (reports) => {
  localStorage.setItem(WEEKLY_REPORTS_KEY, JSON.stringify(reports));
  notifyWeeklyReportUpdate();
};

export const subscribeToWeeklyReportUpdates = (callback) => {
  window.addEventListener("elanWeeklyReportsUpdated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("elanWeeklyReportsUpdated", callback);
    window.removeEventListener("storage", callback);
  };
};
