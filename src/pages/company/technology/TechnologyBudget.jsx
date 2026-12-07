import { useEffect, useMemo, useState } from "react";
import "./TechnologyBudget.css";

import {
  readDepartmentBudgets,
  saveDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";

import {
  readWeeklyReportsStrict,
  saveWeeklyReports,
  subscribeToWeeklyReportUpdates,
} from "../finance/financeWeeklyReportsStore";

const DEPARTMENT = "Technology & IT";
const BUDGET_KEY = "elanTechnologyITExpenses";

const EXPENSE_CATEGORIES = [
  "Software & Subscriptions",
  "Hardware & Equipment",
  "Website & Hosting",
  "Internet & Communication",
  "Repairs & Maintenance",
  "Cybersecurity",
  "IT Support & Services",
  "Other",
];

const OPEN_CHANGE_STATUSES = [
  "Pending Finance Review",
  "Under Director Review",
  "Awaiting CEO Approval",
  "Approved - Awaiting Finance Update",
];

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const createId = (prefix) => {
  const uniqueId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return `${prefix}-${uniqueId}`;
};

const money = (value) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const readExpenses = () => {
  try {
    const stored = localStorage.getItem(BUDGET_KEY);

    if (stored === null) {
      return { records: [], error: false };
    }

    const parsed = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return { records: [], error: true };
    }

    return {
      records: parsed.filter(
        (item) =>
          item &&
          typeof item === "object" &&
          item.department === DEPARTMENT &&
          item.id,
      ),
      error: false,
    };
  } catch {
    return { records: [], error: true };
  }
};

const saveExpenses = (records) => {
  try {
    if (!Array.isArray(records)) return false;

    localStorage.setItem(BUDGET_KEY, JSON.stringify(records));

    const saved = JSON.parse(localStorage.getItem(BUDGET_KEY) || "null");

    if (!Array.isArray(saved) || saved.length !== records.length) {
      return false;
    }

    return records.every((record) => {
      const matchingRecord = saved.find((item) => item.id === record.id);

      return (
        matchingRecord &&
        JSON.stringify(matchingRecord) === JSON.stringify(record)
      );
    });
  } catch {
    return false;
  }
};

const readBudgets = () => {
  try {
    const records = readDepartmentBudgets([]);

    return Array.isArray(records)
      ? { records, error: false }
      : { records: [], error: true };
  } catch {
    return { records: [], error: true };
  }
};

const readReports = () => {
  try {
    const records = readWeeklyReportsStrict();

    return Array.isArray(records)
      ? { records, error: false }
      : { records: [], error: true };
  } catch {
    return { records: [], error: true };
  }
};

const readChangeRequests = () => {
  try {
    const records = readBudgetChangeRequests([]);

    return Array.isArray(records)
      ? { records, error: false }
      : { records: [], error: true };
  } catch {
    return { records: [], error: true };
  }
};

const persistBudgets = (records) => {
  try {
    if (!Array.isArray(records)) return false;

    const result = saveDepartmentBudgets(records);

    if (result === false) return false;

    const saved = readBudgets();

    if (saved.error || saved.records.length !== records.length) {
      return false;
    }

    return records.every((record) => {
      const item = saved.records.find((entry) => entry.id === record.id);

      return (
        item &&
        Number(item.amount) === Number(record.amount) &&
        Number(item.spent) === Number(record.spent) &&
        item.status === record.status &&
        item.changeRequest?.id === record.changeRequest?.id
      );
    });
  } catch {
    return false;
  }
};

const persistReports = (records) => {
  try {
    if (!Array.isArray(records)) return false;

    saveWeeklyReports(records);

    const saved = readReports();

    if (saved.error || saved.records.length !== records.length) {
      return false;
    }

    return records.every((record) => {
      const item = saved.records.find((entry) => entry.id === record.id);

      return item && JSON.stringify(item) === JSON.stringify(record);
    });
  } catch {
    return false;
  }
};

const persistChangeRequests = (records) => {
  try {
    if (!Array.isArray(records)) return false;

    const result = saveBudgetChangeRequests(records);

    if (result === false) return false;

    const saved = readChangeRequests();

    if (saved.error || saved.records.length !== records.length) {
      return false;
    }

    return records.every((record) => {
      const item = saved.records.find((entry) => entry.id === record.id);

      return item && JSON.stringify(item) === JSON.stringify(record);
    });
  } catch {
    return false;
  }
};

const getWeekRange = (dateValue) => {
  if (!dateValue) return { start: "", end: "" };

  const date = new Date(`${dateValue}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return { start: "", end: "" };
  }

  const day = date.getDay();
  const difference = day === 0 ? -6 : 1 - day;

  const monday = new Date(date);
  monday.setDate(date.getDate() + difference);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const format = (item) => {
    const year = item.getFullYear();
    const month = String(item.getMonth() + 1).padStart(2, "0");
    const dayNumber = String(item.getDate()).padStart(2, "0");

    return `${year}-${month}-${dayNumber}`;
  };

  return {
    start: format(monday),
    end: format(sunday),
  };
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getPeriodTimestamp = (period) => {
  if (!period) return 0;

  const timestamp = new Date(`1 ${period}`).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
};

const getCurrentApprovedBudget = (records) => {
  return (
    [...records]
      .filter(
        (item) => item.department === DEPARTMENT && item.status === "Approved",
      )
      .sort(
        (a, b) => getPeriodTimestamp(b.period) - getPeriodTimestamp(a.period),
      )[0] || null
  );
};

const emptyExpenseForm = () => ({
  date: today(),
  purpose: "",
  category: "Software & Subscriptions",
  amount: "",
  receiptReference: "",
  receiptName: "",
});

const TechnologyBudget = () => {
  const [budgets, setBudgets] = useState(() => readBudgets().records);
  const [expenses, setExpenses] = useState(() => readExpenses().records);
  const [weeklyReports, setWeeklyReports] = useState(
    () => readReports().records,
  );

  const [activeView, setActiveView] = useState("overview");
  const [staffRole, setStaffRole] = useState("Department Head");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [storageError, setStorageError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [expenseForm, setExpenseForm] = useState(emptyExpenseForm);
  const [receiptFile, setReceiptFile] = useState(null);
  const [weekDate, setWeekDate] = useState(today());

  const [changeForm, setChangeForm] = useState({
    proposedAmount: "",
    reason: "",
  });

  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const showFeedback = (text, type = "info") => {
    setMessage(text);
    setMessageType(type);
  };

  const refreshAllRecords = () => {
    const expenseResult = readExpenses();
    const budgetResult = readBudgets();
    const reportResult = readReports();
    const requestResult = readChangeRequests();

    if (
      expenseResult.error ||
      budgetResult.error ||
      reportResult.error ||
      requestResult.error
    ) {
      setStorageError(true);
      showFeedback(
        "Some records could not be read. Review the browser storage before making financial changes.",
        "error",
      );
      return false;
    }

    setExpenses(expenseResult.records);
    setBudgets(budgetResult.records);
    setWeeklyReports(reportResult.records);
    setStorageError(false);

    showFeedback("Financial records refreshed successfully.", "success");
    return true;
  };

  const handleRefreshRecords = () => {
    if (refreshing) return;

    setRefreshing(true);

    const success = refreshAllRecords();

    setRefreshing(false);

    if (!success) {
      showFeedback(
        "Refresh was unsuccessful. Financial changes remain blocked until records can be verified.",
        "error",
      );
    }
  };

  useEffect(() => {
    const initialExpenses = readExpenses();
    const initialBudgets = readBudgets();
    const initialReports = readReports();
    const initialRequests = readChangeRequests();
    if (
      initialBudgets.error ||
      initialExpenses.error ||
      initialReports.error ||
      initialRequests.error
    ) {
      queueMicrotask(() => {
        setStorageError(true);
      });
    }

    const refreshBudgets = () => {
      const result = readBudgets();

      if (!result.error) {
        setBudgets(result.records);
      } else {
        setStorageError(true);
      }
    };

    const refreshReports = () => {
      const result = readReports();

      if (!result.error) {
        setWeeklyReports(result.records);
      } else {
        setStorageError(true);
      }
    };

    const refreshExpenses = (event) => {
      if (event?.key && event.key !== BUDGET_KEY) return;

      const result = readExpenses();

      if (!result.error) {
        setExpenses(result.records);
      } else {
        setStorageError(true);
      }
    };

    const unsubscribeFinance = subscribeToFinanceUpdates(refreshBudgets);

    const unsubscribeReports = subscribeToWeeklyReportUpdates(refreshReports);

    window.addEventListener("storage", refreshExpenses);

    return () => {
      unsubscribeFinance();
      unsubscribeReports();
      window.removeEventListener("storage", refreshExpenses);
    };
  }, []);

  const departmentBudgets = useMemo(
    () =>
      budgets
        .filter(
          (item) =>
            item.department === DEPARTMENT && item.status === "Approved",
        )
        .sort(
          (a, b) => getPeriodTimestamp(b.period) - getPeriodTimestamp(a.period),
        ),
    [budgets],
  );

  const currentBudget = departmentBudgets[0] || null;

  const totalSpent = currentBudget ? Number(currentBudget.spent) || 0 : 0;

  const allocation = currentBudget ? Number(currentBudget.amount) || 0 : 0;

  const balance = allocation - totalSpent;

  const percentage =
    allocation > 0
      ? Math.min(Math.max((totalSpent / allocation) * 100, 0), 100)
      : 0;

  const departmentExpenses = useMemo(
    () =>
      expenses
        .filter((item) => item.department === DEPARTMENT)
        .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [expenses],
  );

  const week = getWeekRange(weekDate);

  const weeklyExpenses = departmentExpenses.filter(
    (item) => item.date >= week.start && item.date <= week.end,
  );

  const weeklyTotal = weeklyExpenses.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0,
  );

  const departmentReports = useMemo(
    () =>
      weeklyReports
        .filter((item) => item.department === DEPARTMENT)
        .sort((a, b) =>
          String(b.submittedAt).localeCompare(String(a.submittedAt)),
        ),
    [weeklyReports],
  );

  const existingWeeklyReport = departmentReports.find(
    (report) => report.weekStart === week.start && report.weekEnd === week.end,
  );

  const hasOpenChangeRequest = Boolean(
    currentBudget?.changeRequest?.status &&
    OPEN_CHANGE_STATUSES.includes(currentBudget.changeRequest.status),
  );

  const updateExpenseField = (event) => {
    const { name, value } = event.target;

    setExpenseForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  const handleReceiptChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setReceiptFile(null);
      return;
    }

    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowed.includes(file.type)) {
      showFeedback("Please select a PDF, JPG, PNG or WEBP receipt.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showFeedback("Receipt must not exceed 5MB.", "error");
      event.target.value = "";
      return;
    }

    setReceiptFile(file);

    setExpenseForm((previous) => ({
      ...previous,
      receiptName: file.name,
    }));

    showFeedback("Receipt selected. The file itself is not uploaded yet.");
  };

  const resetExpenseForm = () => {
    setExpenseForm(emptyExpenseForm());
    setReceiptFile(null);
  };

  const handleAddExpense = (event) => {
    event.preventDefault();

    if (submitting) return;

    if (storageError) {
      showFeedback(
        "Refresh and verify financial records before recording expenditure.",
        "error",
      );
      return;
    }

    if (staffRole !== "Department Head") {
      showFeedback(
        "Only the Department Head can record departmental expenditure.",
        "error",
      );
      return;
    }

    const latestExpenses = readExpenses();
    const latestBudgets = readBudgets();

    if (latestExpenses.error || latestBudgets.error) {
      setStorageError(true);
      showFeedback(
        "Saved financial records could not be read. No changes were made.",
        "error",
      );
      return;
    }

    const latestBudget = getCurrentApprovedBudget(latestBudgets.records);

    if (!latestBudget) {
      setBudgets(latestBudgets.records);
      showFeedback(
        "Finance must approve a Technology & IT budget before expenditure can be recorded.",
        "error",
      );
      return;
    }

    const amount = Number(expenseForm.amount);

    if (
      !expenseForm.purpose.trim() ||
      !expenseForm.date ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) {
      showFeedback(
        "Enter a valid date, expense description and whole-number amount.",
        "error",
      );
      return;
    }

    if (expenseForm.date > today()) {
      showFeedback("The expense date cannot be in the future.", "error");
      return;
    }

    setSubmitting(true);

    const newExpense = {
      id: createId("TIT-EXP"),
      department: DEPARTMENT,
      budgetId: latestBudget.id,
      budgetPeriod: latestBudget.period || "",
      date: expenseForm.date,
      purpose: expenseForm.purpose.trim(),
      category: EXPENSE_CATEGORIES.includes(expenseForm.category)
        ? expenseForm.category
        : "Other",
      amount,
      receiptReference: expenseForm.receiptReference.trim(),
      receiptName: receiptFile?.name || expenseForm.receiptName || "",
      recordedBy: "Department Head",
      recordedAt: new Date().toISOString(),
    };

    const nextExpenses = [...latestExpenses.records, newExpense];

    const nextBudgets = latestBudgets.records.map((item) =>
      item.id === latestBudget.id
        ? {
            ...item,
            spent: (Number(item.spent) || 0) + amount,
          }
        : item,
    );

    if (!persistBudgets(nextBudgets)) {
      setSubmitting(false);
      setStorageError(true);
      showFeedback(
        "The shared Finance budget could not be updated. No expense was recorded.",
        "error",
      );
      return;
    }

    if (!saveExpenses(nextExpenses)) {
      const expenseRollbackSucceeded = saveExpenses(latestExpenses.records);

      const budgetRollbackSucceeded = persistBudgets(latestBudgets.records);

      setSubmitting(false);
      setStorageError(true);

      showFeedback(
        expenseRollbackSucceeded && budgetRollbackSucceeded
          ? "The expense could not be saved. The attempted changes were reversed."
          : "The expense could not be saved and rollback could not be confirmed. Finance must review the records.",
        "error",
      );
      return;
    }

    setExpenses(nextExpenses);
    setBudgets(nextBudgets);

    resetExpenseForm();
    setShowExpenseForm(false);
    setSubmitting(false);

    showFeedback(
      "Expenditure recorded and the shared Finance budget updated.",
      "success",
    );
  };

  const handleSubmitWeeklyReport = () => {
    if (submitting) return;

    if (storageError) {
      showFeedback(
        "Refresh and verify financial records before submitting a report.",
        "error",
      );
      return;
    }

    if (staffRole !== "Department Head") {
      showFeedback(
        "Only the Department Head can submit the weekly report.",
        "error",
      );
      return;
    }

    if (!week.start || !week.end) {
      showFeedback("Select a valid date for the reporting week.", "error");
      return;
    }

    setSubmitting(true);

    const latestReports = readReports();
    const latestExpenses = readExpenses();
    const latestBudgets = readBudgets();

    if (latestReports.error || latestExpenses.error || latestBudgets.error) {
      setStorageError(true);
      setSubmitting(false);

      showFeedback(
        "Saved financial records could not be verified. The report was not submitted.",
        "error",
      );
      return;
    }

    const latestBudget = getCurrentApprovedBudget(latestBudgets.records);

    if (!latestBudget) {
      setBudgets(latestBudgets.records);
      setSubmitting(false);

      showFeedback("No approved Technology & IT budget was found.", "error");
      return;
    }

    const duplicate = latestReports.records.some(
      (report) =>
        report.department === DEPARTMENT &&
        report.weekStart === week.start &&
        report.weekEnd === week.end,
    );

    if (duplicate) {
      setWeeklyReports(latestReports.records);
      setSubmitting(false);

      showFeedback(
        `A report for ${week.start} to ${week.end} has already been submitted.`,
        "error",
      );
      return;
    }

    const reportExpenses = latestExpenses.records.filter(
      (item) =>
        item.department === DEPARTMENT &&
        item.date >= week.start &&
        item.date <= week.end,
    );

    if (!reportExpenses.length) {
      setSubmitting(false);

      showFeedback(
        "No saved expenses were found for this reporting week. Record expenditure first.",
        "error",
      );
      return;
    }

    const reportTotal = reportExpenses.reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0,
    );

    const latestAllocation = Number(latestBudget.amount) || 0;

    const latestSpent = Number(latestBudget.spent) || 0;

    const report = {
      id: createId("TIT-WEEK"),
      department: DEPARTMENT,
      budgetId: latestBudget.id,
      budgetPeriod: latestBudget.period || "",
      status: "Submitted",
      submittedBy: "Department Head",
      weekStart: week.start,
      weekEnd: week.end,
      totalSpent: reportTotal,
      allocatedBudget: latestAllocation,
      remainingBudget: latestAllocation - latestSpent,
      submittedAt: new Date().toISOString(),
      expenses: reportExpenses.map((item) => ({
        id: item.id,
        purpose: item.purpose,
        category: item.category,
        date: item.date,
        amount: Number(item.amount),
        receiptName: item.receiptName || item.receiptReference || "",
      })),
      reviewComment: "",
      reviewedAt: "",
      reviewedBy: "",
    };

    const nextReports = [...latestReports.records, report];

    if (!persistReports(nextReports)) {
      setSubmitting(false);
      setStorageError(true);

      showFeedback(
        "The weekly report could not be saved or verified. Review the records before retrying.",
        "error",
      );
      return;
    }

    setWeeklyReports(nextReports);
    setSubmitting(false);

    showFeedback(
      "Weekly expenditure report submitted to Finance successfully.",
      "success",
    );
  };

  const handleBudgetChangeRequest = (event) => {
    event.preventDefault();

    if (submitting) return;

    if (storageError) {
      showFeedback(
        "Refresh and verify financial records before submitting an adjustment request.",
        "error",
      );
      return;
    }

    if (staffRole !== "Department Head") {
      showFeedback(
        "Only the Department Head can request a budget adjustment.",
        "error",
      );
      return;
    }

    const proposedAmount = Number(changeForm.proposedAmount);
    const reason = changeForm.reason.trim();

    if (
      !Number.isSafeInteger(proposedAmount) ||
      proposedAmount <= 0 ||
      !reason
    ) {
      showFeedback(
        "Enter a valid whole-number proposed amount and explain the reason.",
        "error",
      );
      return;
    }

    setSubmitting(true);

    const latestBudgets = readBudgets();
    const latestRequests = readChangeRequests();

    if (latestBudgets.error || latestRequests.error) {
      setStorageError(true);
      setSubmitting(false);

      showFeedback(
        "Finance records could not be read. The request was not submitted.",
        "error",
      );
      return;
    }

    const latestBudget = getCurrentApprovedBudget(latestBudgets.records);

    if (!latestBudget) {
      setBudgets(latestBudgets.records);
      setSubmitting(false);

      showFeedback(
        "There is no approved Technology & IT allocation to adjust.",
        "error",
      );
      return;
    }

    const latestAllocation = Number(latestBudget.amount) || 0;

    if (proposedAmount === latestAllocation) {
      setSubmitting(false);

      showFeedback(
        "The proposed amount is the same as the current approved allocation.",
        "error",
      );
      return;
    }

    const budgetRequestOpen =
      latestBudget.changeRequest?.status &&
      OPEN_CHANGE_STATUSES.includes(latestBudget.changeRequest.status);

    const existingRequest = latestRequests.records.some(
      (item) =>
        item.budgetId === latestBudget.id &&
        OPEN_CHANGE_STATUSES.includes(item.status),
    );

    if (budgetRequestOpen || existingRequest) {
      setBudgets(latestBudgets.records);
      setSubmitting(false);

      showFeedback(
        "An adjustment request is already awaiting a decision for this allocation.",
        "error",
      );
      return;
    }

    const requestId = createId("BCR");
    const submittedAt = new Date().toISOString();
    const difference = proposedAmount - latestAllocation;

    const request = {
      id: requestId,
      budgetId: latestBudget.id,
      department: DEPARTMENT,
      period: latestBudget.period,
      requestedBy: "Department Head",
      requestType: difference > 0 ? "Budget Increase" : "Budget Reduction",
      currentAmount: latestAllocation,
      proposedAmount,
      difference,
      reason,
      submittedAt,
      status: "Pending Finance Review",
      financeComment: "",
      directorComment: "",
      ceoComment: "",
      history: [
        {
          action: "Change request submitted",
          by: "Department Head",
          date: submittedAt,
          comment: reason,
        },
      ],
    };

    const nextRequests = [...latestRequests.records, request];

    const nextBudgets = latestBudgets.records.map((item) =>
      item.id === latestBudget.id
        ? {
            ...item,
            changeRequest: {
              id: requestId,
              proposedAmount,
              reason,
              status: "Pending Finance Review",
              requestedAt: submittedAt,
            },
          }
        : item,
    );

    if (!persistChangeRequests(nextRequests)) {
      setSubmitting(false);
      setStorageError(true);

      showFeedback(
        "The adjustment request could not be saved. No budget link was updated.",
        "error",
      );
      return;
    }

    if (!persistBudgets(nextBudgets)) {
      const rollbackSucceeded = persistChangeRequests(latestRequests.records);

      setSubmitting(false);
      setStorageError(true);

      showFeedback(
        rollbackSucceeded
          ? "The budget record could not be updated. The adjustment request was reversed."
          : "The budget record could not be updated and the request rollback could not be confirmed. Finance must review the records.",
        "error",
      );
      return;
    }

    setBudgets(nextBudgets);
    setChangeForm({
      proposedAmount: "",
      reason: "",
    });

    setSubmitting(false);

    showFeedback(
      "Budget adjustment request submitted to Finance for review.",
      "success",
    );
  };

  const openExpenseSection = () => {
    setActiveView("expenses");
    setShowExpenseForm(true);
    setMessage("");

    if (!currentBudget) {
      showFeedback(
        "Finance must approve a Technology & IT allocation before expenditure can be recorded.",
        "error",
      );
    }
  };

  const openAdjustmentSection = () => {
    setActiveView("adjustments");
    setMessage("");

    if (!currentBudget) {
      showFeedback(
        "Finance must approve a Technology & IT allocation before an adjustment can be requested.",
        "error",
      );
    }
  };

  const reportStatusLabel = existingWeeklyReport
    ? existingWeeklyReport.status
    : "Not submitted";

  if (staffRole !== "Department Head") {
    return (
      <section className="technology-budget">
        <div className="technology-budget-heading">
          <div>
            <span>TECHNOLOGY & IT</span>
            <h2>Budget & Weekly Expenditure</h2>
            <p>Departmental financial records and expenditure reporting.</p>
          </div>
        </div>

        <div className="technology-budget-access">
          <h3>Restricted Department Head Access</h3>

          <p>
            Budget allocation details, expenditure records, adjustment requests
            and weekly financial submissions are restricted to the Technology &
            IT Department Head.
          </p>

          <label>
            Demonstration role selector
            <select
              value={staffRole}
              onChange={(event) => setStaffRole(event.target.value)}
            >
              <option>Department Officer</option>
              <option>Department Assistant</option>
              <option>Department Head</option>
            </select>
          </label>

          <small>
            This is a frontend demonstration. Verified role permissions will be
            enforced by the backend.
          </small>
        </div>
      </section>
    );
  }

  return (
    <section className="technology-budget">
      <div className="technology-budget-heading">
        <div>
          <span>TECHNOLOGY & IT · FINANCIAL CONTROL</span>

          <h2>Budget & Weekly Expenditure</h2>

          <p>
            Monitor the approved departmental allocation, record expenditure and
            submit weekly reports to Finance & Accounts.
          </p>
        </div>

        <label className="technology-budget-role">
          Demonstration role
          <select
            value={staffRole}
            onChange={(event) => setStaffRole(event.target.value)}
          >
            <option>Department Head</option>
            <option>Department Officer</option>
            <option>Department Assistant</option>
          </select>
        </label>
      </div>

      {storageError && (
        <div className="technology-budget-alert" role="alert">
          <strong>Financial records need attention.</strong>

          <p>
            Some saved financial records could not be read or verified. Refresh
            the records before attempting further changes.
          </p>

          <button
            type="button"
            onClick={handleRefreshRecords}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh Records"}
          </button>
        </div>
      )}

      {message && (
        <div
          className={`technology-budget-message ${messageType}`}
          role={messageType === "error" ? "alert" : "status"}
        >
          {message}
        </div>
      )}

      <nav className="technology-budget-tabs" aria-label="Budget sections">
        {[
          ["overview", "Overview"],
          ["expenses", "Expenditure Records"],
          ["reports", "Weekly Reports"],
          ["adjustments", "Budget Adjustment"],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={activeView === value ? "active" : ""}
            aria-current={activeView === value ? "page" : undefined}
            onClick={() => {
              setActiveView(value);
              setMessage("");
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {!currentBudget && (
        <div className="technology-budget-alert">
          <strong>No approved budget allocation found.</strong>

          <p>
            Contact Finance & Accounts to confirm the Technology & IT budget.
            This workspace does not create its own allocation.
          </p>
        </div>
      )}

      {activeView === "overview" && (
        <>
          <div className="technology-budget-summary">
            <article>
              <span>Approved Allocation</span>
              <strong>{currentBudget ? money(allocation) : "—"}</strong>
              <small>{currentBudget?.period || "No approved period"}</small>
            </article>

            <article>
              <span>Total Expenditure</span>
              <strong>{currentBudget ? money(totalSpent) : "—"}</strong>
              <small>Recorded against the approved allocation</small>
            </article>

            <article>
              <span>Remaining Balance</span>
              <strong className={balance < 0 ? "negative" : ""}>
                {currentBudget ? money(balance) : "—"}
              </strong>
              <small>Allocation less recorded expenditure</small>
            </article>

            <article>
              <span>Recorded Expense Entries</span>
              <strong>{departmentExpenses.length}</strong>
              <small>Technology & IT records</small>
            </article>
          </div>

          <div className="technology-budget-panel">
            <div className="technology-budget-panel-heading">
              <div>
                <span>ALLOCATION PERFORMANCE</span>
                <h3>Budget utilisation</h3>
              </div>

              <strong>
                {currentBudget ? `${percentage.toFixed(1)}%` : "—"}
              </strong>
            </div>

            <div
              className="technology-budget-progress"
              role="progressbar"
              aria-label="Budget utilisation"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={currentBudget ? percentage : 0}
            >
              <div
                className={balance < 0 ? "over" : ""}
                style={{ width: `${percentage}%` }}
              />
            </div>

            <div className="technology-budget-progress-labels">
              <span>Spent: {currentBudget ? money(totalSpent) : "—"}</span>
              <span>Remaining: {currentBudget ? money(balance) : "—"}</span>
            </div>

            {currentBudget && balance < 0 && (
              <p className="technology-budget-warning">
                Expenditure has exceeded the approved allocation. Review
                spending and submit an adjustment request if necessary.
              </p>
            )}
          </div>

          <div className="technology-budget-quick-actions">
            <button type="button" onClick={openExpenseSection}>
              + Record Expenditure
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView("reports");
                setMessage("");
              }}
            >
              Prepare Weekly Report
            </button>

            <button type="button" onClick={openAdjustmentSection}>
              Request Budget Adjustment
            </button>
          </div>

          <div className="technology-budget-panel">
            <span>FINANCIAL RESPONSIBILITY</span>

            <h3>Department Head accountability</h3>

            <p>
              The Department Head is responsible for departmental expenditure
              records, supporting receipts, weekly financial reporting and
              explaining any missing funds or unusual expenditure. Finance
              reviews submissions, the Director provides oversight and the CEO
              retains final authority over budget adjustment decisions.
            </p>
          </div>
        </>
      )}

      {activeView === "expenses" && (
        <>
          <div className="technology-budget-section-heading">
            <div>
              <span>DEPARTMENT SPENDING</span>
              <h3>Expenditure Records</h3>

              <p>
                Record each departmental expense against the approved budget.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!currentBudget) {
                  setShowExpenseForm(false);
                  showFeedback(
                    "Finance must approve a Technology & IT budget before an expense can be recorded.",
                    "error",
                  );
                  return;
                }

                setShowExpenseForm((previous) => !previous);
                setMessage("");
              }}
              disabled={submitting}
            >
              {showExpenseForm ? "Close Form" : "+ Record Expense"}
            </button>
          </div>

          {showExpenseForm && currentBudget && (
            <form
              className="technology-budget-form"
              onSubmit={handleAddExpense}
            >
              <h3>New Expenditure Entry</h3>

              <div className="technology-budget-form-grid">
                <label>
                  Expense date
                  <input
                    type="date"
                    name="date"
                    max={today()}
                    value={expenseForm.date}
                    onChange={updateExpenseField}
                    required
                  />
                </label>

                <label>
                  Expense category
                  <select
                    name="category"
                    value={expenseForm.category}
                    onChange={updateExpenseField}
                  >
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label className="full">
                  Purpose / description
                  <input
                    type="text"
                    name="purpose"
                    maxLength={200}
                    placeholder="Describe what the company paid for"
                    value={expenseForm.purpose}
                    onChange={updateExpenseField}
                    required
                  />
                </label>

                <label>
                  Amount (KSh)
                  <input
                    type="number"
                    name="amount"
                    min="1"
                    step="1"
                    placeholder="Enter amount"
                    value={expenseForm.amount}
                    onChange={updateExpenseField}
                    required
                  />
                </label>

                <label>
                  Receipt reference
                  <input
                    type="text"
                    name="receiptReference"
                    maxLength={100}
                    placeholder="e.g. IT-REC-001"
                    value={expenseForm.receiptReference}
                    onChange={updateExpenseField}
                  />
                </label>

                <label className="full">
                  Receipt file (PDF or image, maximum 5MB)
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={handleReceiptChange}
                  />
                  <small>
                    {receiptFile
                      ? `Selected: ${receiptFile.name}`
                      : "Only the filename is recorded in this demonstration. Secure file storage will be added with the backend."}
                  </small>
                </label>
              </div>

              <div className="technology-budget-form-actions">
                <button type="submit" disabled={submitting || storageError}>
                  {submitting ? "Saving..." : "Save Expenditure"}
                </button>

                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setShowExpenseForm(false);
                    resetExpenseForm();
                    setMessage("");
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="technology-budget-table-wrap">
            <table className="technology-budget-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Purpose</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Receipt</th>
                </tr>
              </thead>

              <tbody>
                {departmentExpenses.length ? (
                  departmentExpenses.map((item) => (
                    <tr key={item.id}>
                      <td>{formatDate(item.date)}</td>
                      <td>{item.purpose}</td>
                      <td>{item.category}</td>
                      <td>{money(item.amount)}</td>
                      <td>
                        {item.receiptName ||
                          item.receiptReference ||
                          "Not supplied"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty">
                      No Technology & IT expenditure entries have been recorded
                      yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeView === "reports" && (
        <>
          <div className="technology-budget-section-heading">
            <div>
              <span>FINANCE REPORTING</span>
              <h3>Weekly Expenditure Report</h3>

              <p>
                Select a week, review its recorded expenses and submit the
                report to Finance & Accounts.
              </p>
            </div>
          </div>

          <div className="technology-budget-report-panel">
            <label>
              Select a date within the reporting week
              <input
                type="date"
                value={weekDate}
                onChange={(event) => setWeekDate(event.target.value)}
              />
            </label>

            <div className="technology-budget-week-range">
              <div>
                <small>Week begins</small>
                <strong>{formatDate(week.start)}</strong>
              </div>

              <div>
                <small>Week ends</small>
                <strong>{formatDate(week.end)}</strong>
              </div>
            </div>

            <div className="technology-budget-report-totals">
              <div>
                <span>Weekly expenditure</span>
                <strong>{money(weeklyTotal)}</strong>
              </div>

              <div>
                <span>Number of expenses</span>
                <strong>{weeklyExpenses.length}</strong>
              </div>

              <div>
                <span>Budget remaining</span>
                <strong className={balance < 0 ? "negative" : ""}>
                  {currentBudget ? money(balance) : "—"}
                </strong>
              </div>
            </div>

            <div className="technology-budget-table-wrap">
              <table className="technology-budget-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Receipt</th>
                  </tr>
                </thead>

                <tbody>
                  {weeklyExpenses.length ? (
                    weeklyExpenses.map((item) => (
                      <tr key={item.id}>
                        <td>{formatDate(item.date)}</td>
                        <td>{item.purpose}</td>
                        <td>{item.category}</td>
                        <td>{money(item.amount)}</td>
                        <td>
                          {item.receiptName ||
                            item.receiptReference ||
                            "Not supplied"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="empty">
                        No expenditure recorded for this week.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="technology-budget-submit-report">
              <div>
                <span>REPORT STATUS</span>
                <strong>{reportStatusLabel}</strong>

                {existingWeeklyReport?.reviewComment && (
                  <p>Finance comment: {existingWeeklyReport.reviewComment}</p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSubmitWeeklyReport}
                disabled={submitting || storageError}
              >
                {submitting
                  ? "Submitting..."
                  : existingWeeklyReport
                    ? "Report Already Submitted"
                    : "Submit Report to Finance"}
              </button>
            </div>
          </div>

          <div className="technology-budget-panel">
            <span>SUBMISSION HISTORY</span>
            <h3>Previous weekly reports</h3>

            {departmentReports.length ? (
              <div className="technology-budget-history">
                {departmentReports.map((report) => (
                  <div key={report.id}>
                    <div>
                      <strong>
                        {formatDate(report.weekStart)} –{" "}
                        {formatDate(report.weekEnd)}
                      </strong>

                      <small>{report.id}</small>
                    </div>

                    <strong>{money(report.totalSpent)}</strong>

                    <span className="technology-budget-report-status">
                      {report.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p>No weekly reports have been submitted yet.</p>
            )}
          </div>
        </>
      )}

      {activeView === "adjustments" && (
        <>
          <div className="technology-budget-section-heading">
            <div>
              <span>FINANCE APPROVAL WORKFLOW</span>
              <h3>Budget Adjustment Request</h3>

              <p>
                Submit a request if the current allocation needs to increase or
                decrease.
              </p>
            </div>
          </div>

          <div className="technology-budget-adjustment-panel">
            <div className="technology-budget-report-totals">
              <div>
                <span>Current approved allocation</span>
                <strong>{currentBudget ? money(allocation) : "—"}</strong>
              </div>

              <div>
                <span>Expenditure to date</span>
                <strong>{currentBudget ? money(totalSpent) : "—"}</strong>
              </div>

              <div>
                <span>Current balance</span>
                <strong className={balance < 0 ? "negative" : ""}>
                  {currentBudget ? money(balance) : "—"}
                </strong>
              </div>
            </div>

            {currentBudget && hasOpenChangeRequest ? (
              <div className="technology-budget-alert">
                <strong>Adjustment request already in progress</strong>

                <p>
                  Current request status: {currentBudget.changeRequest.status}.
                  The original approved allocation remains unchanged until
                  Finance processes an approved request.
                </p>
              </div>
            ) : currentBudget ? (
              <form
                className="technology-budget-form"
                onSubmit={handleBudgetChangeRequest}
              >
                <h3>Request a change to the approved allocation</h3>

                <label>
                  Proposed new budget (KSh)
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={changeForm.proposedAmount}
                    onChange={(event) =>
                      setChangeForm((previous) => ({
                        ...previous,
                        proposedAmount: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Reason for adjustment
                  <textarea
                    rows="4"
                    maxLength={1000}
                    value={changeForm.reason}
                    onChange={(event) =>
                      setChangeForm((previous) => ({
                        ...previous,
                        reason: event.target.value,
                      }))
                    }
                    placeholder="Explain why the department needs this budget adjustment..."
                    required
                  />
                </label>

                <button type="submit" disabled={submitting || storageError}>
                  {submitting ? "Submitting..." : "Submit Adjustment Request"}
                </button>
              </form>
            ) : (
              <p>
                An adjustment request cannot be submitted until Finance has
                created and approved a Technology & IT allocation.
              </p>
            )}

            <div className="technology-budget-approval-flow">
              <h3>Approval process</h3>

              <ol>
                <li>Department Head submits the adjustment request.</li>
                <li>Finance & Accounts reviews the request.</li>
                <li>Company Director reviews and forwards it.</li>
                <li>CEO makes the final approval decision.</li>
                <li>Finance updates the official allocation after approval.</li>
              </ol>
            </div>
          </div>
        </>
      )}

      <div className="technology-budget-demo-note">
        <strong>Demonstration mode</strong>

        <p>
          This workspace reads departmental allocations from the shared Finance
          records. Expenditure entries and weekly submissions are currently
          stored in browser storage. Receipt filenames may be recorded, but
          receipt files are not uploaded or securely stored. Verified employee
          permissions, secure document storage and reliable financial
          transaction controls will be implemented with the backend. The role
          selector is for demonstration only and does not enforce access
          permissions.
        </p>
      </div>
    </section>
  );
};

export default TechnologyBudget;
