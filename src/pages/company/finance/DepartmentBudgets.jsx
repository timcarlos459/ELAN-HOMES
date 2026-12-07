import { useEffect, useMemo, useState } from "react";
import "./DepartmentBudgets.css";

import {
  readDepartmentBudgets,
  saveDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "./financeBudgetStore";

const departments = [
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

const OPEN_REQUEST_STATUSES = [
  "Pending Finance Review",
  "Under Director Review",
  "Awaiting CEO Approval",
  "Approved - Awaiting Finance Update",
];

const isOpenChangeRequest = (status) => OPEN_REQUEST_STATUSES.includes(status);

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const createRecordId = (prefix) => {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const getDefaultPeriod = () =>
  new Intl.DateTimeFormat("en-KE", {
    month: "long",
    year: "numeric",
  }).format(new Date());

const DepartmentBudgets = () => {
  const defaultPeriod = getDefaultPeriod();

  const [initialBudgetLoad] = useState(() => {
    try {
      return {
        records: readDepartmentBudgets([]),
        error: false,
      };
    } catch (error) {
      console.error("Unable to load department budgets:", error);

      return {
        records: [],
        error: true,
      };
    }
  });

  const [budgets, setBudgets] = useState(initialBudgetLoad.records);
  const [storageError, setStorageError] = useState(initialBudgetLoad.error);

  const [selectedPeriod, setSelectedPeriod] = useState("All Periods");
  const [selectedDepartment, setSelectedDepartment] =
    useState("All Departments");

  const [showForm, setShowForm] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [formMode, setFormMode] = useState("create");

  const [formData, setFormData] = useState({
    department: "",
    period: defaultPeriod,
    amount: "",
    reason: "",
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  // Refresh records when another Finance workspace changes them.
  useEffect(() => {
    const unsubscribe = subscribeToFinanceUpdates(() => {
      try {
        const updatedBudgets = readDepartmentBudgets([]);

        setBudgets(updatedBudgets);
        setStorageError(false);
      } catch (error) {
        console.error("Unable to refresh department budgets:", error);
        setStorageError(true);
      }
    });

    return unsubscribe;
  }, []);

  const showFeedback = (text, type = "info") => {
    setMessage(text);
    setMessageType(type);
  };

  const commitBudgets = (nextBudgets) => {
    try {
      saveDepartmentBudgets(nextBudgets);
      setBudgets(nextBudgets);
      setStorageError(false);
      return true;
    } catch (error) {
      console.error("Unable to save department budgets:", error);
      setStorageError(true);

      showFeedback(
        error?.message || "Unable to save the budget records.",
        "error",
      );

      return false;
    }
  };

  const periods = useMemo(
    () =>
      [...new Set(budgets.map((item) => item.period).filter(Boolean))].sort(),
    [budgets],
  );

  const filteredBudgets = useMemo(
    () =>
      budgets.filter((item) => {
        const periodMatches =
          selectedPeriod === "All Periods" || item.period === selectedPeriod;

        const departmentMatches =
          selectedDepartment === "All Departments" ||
          item.department === selectedDepartment;

        return periodMatches && departmentMatches;
      }),
    [budgets, selectedPeriod, selectedDepartment],
  );

  const totals = useMemo(() => {
    const approved = filteredBudgets.filter(
      (item) => item.status === "Approved",
    );

    const pending = filteredBudgets.filter(
      (item) => item.status === "Pending Approval",
    );

    const totalBudget = approved.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0,
    );

    const totalSpent = approved.reduce(
      (sum, item) => sum + Number(item.spent || 0),
      0,
    );

    return {
      totalBudget,
      totalSpent,
      remaining: totalBudget - totalSpent,
      pendingCount: pending.length,
      overspent: approved.filter(
        (item) => Number(item.spent || 0) > Number(item.amount || 0),
      ).length,
      pendingChanges: filteredBudgets.filter((item) =>
        isOpenChangeRequest(item.changeRequest?.status),
      ).length,
      hasApproved: approved.length > 0,
    };
  }, [filteredBudgets]);

  const departmentSummaries = useMemo(
    () =>
      departments.map((department) => {
        const records = filteredBudgets.filter(
          (item) =>
            item.department === department && item.status === "Approved",
        );

        const budget = records.reduce(
          (sum, item) => sum + Number(item.amount || 0),
          0,
        );

        const spent = records.reduce(
          (sum, item) => sum + Number(item.spent || 0),
          0,
        );

        return {
          department,
          budget,
          spent,
          remaining: budget - spent,
          hasBudget: records.length > 0,
        };
      }),
    [filteredBudgets],
  );

  const resetForm = () => {
    setShowForm(false);
    setEditingBudgetId(null);
    setFormMode("create");

    setFormData({
      department: "",
      period: defaultPeriod,
      amount: "",
      reason: "",
    });
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  const openCreateForm = () => {
    setFormMode("create");
    setEditingBudgetId(null);

    setFormData({
      department: "",
      period: selectedPeriod === "All Periods" ? defaultPeriod : selectedPeriod,
      amount: "",
      reason: "",
    });

    setMessage("");
    setShowForm(true);
  };

  const openEditForm = (budget) => {
    if (budget.status !== "Pending Approval") {
      showFeedback(
        "Approved budgets cannot be edited directly. Submit a change request instead.",
        "error",
      );
      return;
    }

    setFormMode("edit-pending");
    setEditingBudgetId(budget.id);

    setFormData({
      department: budget.department,
      period: budget.period,
      amount: String(budget.amount),
      reason: "",
    });

    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openChangeRequestForm = (budget) => {
    if (budget.status !== "Approved") {
      showFeedback(
        "Change requests are only available for approved budgets.",
        "error",
      );
      return;
    }

    if (isOpenChangeRequest(budget.changeRequest?.status)) {
      showFeedback(
        "This budget already has a change request awaiting a decision.",
        "error",
      );
      return;
    }

    setFormMode("request-change");
    setEditingBudgetId(budget.id);

    setFormData({
      department: budget.department,
      period: budget.period,
      amount: String(budget.amount),
      reason: "",
    });

    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteBudget = (budget) => {
    if (budget.status !== "Pending Approval") {
      showFeedback(
        "Approved budgets are protected and cannot be deleted.",
        "error",
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete the pending budget for ${budget.department} (${budget.period})?`,
    );

    if (!confirmed) return;

    const nextBudgets = budgets.filter((item) => item.id !== budget.id);

    if (!commitBudgets(nextBudgets)) return;

    if (editingBudgetId === budget.id) {
      resetForm();
    }

    showFeedback("Pending budget deleted.", "success");
  };

  const submitBudgetChangeRequest = (budget, proposedAmount, reason) => {
    try {
      const requests = readBudgetChangeRequests([]);

      const existingRequest = requests.find(
        (request) =>
          request.budgetId === budget.id && isOpenChangeRequest(request.status),
      );

      if (existingRequest) {
        showFeedback(
          "An adjustment request for this budget is already awaiting approval.",
          "error",
        );
        return false;
      }

      const submittedAt = new Date().toISOString();
      const difference = proposedAmount - Number(budget.amount);
      const requestId = createRecordId("BCR");

      const request = {
        id: requestId,
        budgetId: budget.id,
        department: budget.department,
        period: budget.period,
        requestedBy: "Department Head",
        requestType: difference > 0 ? "Budget Increase" : "Budget Reduction",
        currentAmount: Number(budget.amount),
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

      const nextBudgets = budgets.map((item) =>
        item.id === budget.id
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

      // These two localStorage writes are not atomic.
      // A backend transaction will be needed for reliable multi-user use.
      saveBudgetChangeRequests([...requests, request]);

      if (!commitBudgets(nextBudgets)) {
        showFeedback(
          "The change request was saved, but the linked budget could not be updated. Review the approval register before trying again.",
          "error",
        );
        return false;
      }

      return true;
    } catch (error) {
      showFeedback(
        error?.message || "Unable to submit the budget change request.",
        "error",
      );
      return false;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const amount = Number(formData.amount);
    const period = formData.period.trim();
    const reason = formData.reason.trim();

    if (
      !formData.department ||
      !departments.includes(formData.department) ||
      !period ||
      period.length > 60 ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) {
      showFeedback(
        "Please enter a valid department, budget period and positive whole-number amount.",
        "error",
      );
      return;
    }

    if (
      formMode === "request-change" &&
      (reason.length < 5 || reason.length > 1000)
    ) {
      showFeedback(
        "Please provide a clear reason between 5 and 1,000 characters.",
        "error",
      );
      return;
    }

    if (formMode === "create" || formMode === "edit-pending") {
      const duplicate = budgets.some(
        (item) =>
          item.id !== editingBudgetId &&
          item.department === formData.department &&
          item.period.toLowerCase() === period.toLowerCase(),
      );

      if (duplicate) {
        showFeedback(
          "A budget allocation already exists for this department and period.",
          "error",
        );
        return;
      }
    }

    if (formMode === "create") {
      const newBudget = {
        id: createRecordId("BUD"),
        department: formData.department,
        period,
        amount,
        spent: 0,
        status: "Pending Approval",
        changeRequest: null,
      };

      if (!commitBudgets([...budgets, newBudget])) return;

      setSelectedPeriod(newBudget.period);
      setSelectedDepartment("All Departments");

      resetForm();

      showFeedback(
        "New budget submitted for approval. It is not yet an approved allocation.",
        "success",
      );
      return;
    }

    if (formMode === "edit-pending") {
      const existingBudget = budgets.find(
        (item) => item.id === editingBudgetId,
      );

      if (!existingBudget || existingBudget.status !== "Pending Approval") {
        showFeedback(
          "The pending budget could not be found or is no longer editable.",
          "error",
        );
        return;
      }

      const nextBudgets = budgets.map((item) =>
        item.id === editingBudgetId
          ? {
              ...item,
              department: formData.department,
              period,
              amount,
            }
          : item,
      );

      if (!commitBudgets(nextBudgets)) return;

      setSelectedPeriod(period);
      setSelectedDepartment("All Departments");

      resetForm();

      showFeedback(
        "Pending budget updated. It still requires approval.",
        "success",
      );
      return;
    }

    if (formMode === "request-change") {
      const budget = budgets.find((item) => item.id === editingBudgetId);

      if (!budget || budget.status !== "Approved") {
        showFeedback(
          "The selected approved budget could not be found.",
          "error",
        );
        return;
      }

      if (isOpenChangeRequest(budget.changeRequest?.status)) {
        showFeedback(
          "This budget already has a change request awaiting approval.",
          "error",
        );
        return;
      }

      if (amount === Number(budget.amount)) {
        showFeedback(
          "The proposed amount is the same as the current approved amount.",
          "error",
        );
        return;
      }

      const submitted = submitBudgetChangeRequest(budget, amount, reason);

      if (!submitted) return;

      resetForm();

      showFeedback(
        "Change request submitted to Finance. The approved amount remains unchanged until the approval process is completed.",
        "success",
      );
    }
  };

  const getBudgetStatus = (item) => {
    if (item.status === "Pending Approval") return "pending";

    if (Number(item.spent || 0) > Number(item.amount || 0)) {
      return "overspent";
    }

    if (
      Number(item.amount || 0) > 0 &&
      Number(item.spent || 0) / Number(item.amount || 0) >= 0.8
    ) {
      return "warning";
    }

    return "within";
  };

  return (
    <div className="department-budgets">
      <div className="budget-page-heading">
        <div>
          <span>FINANCIAL PLANNING & CONTROL</span>
          <h2>Department Budgets</h2>
          <p>
            Allocate departmental funds, monitor expenditure and track available
            balances across ÉLAN HOMES.
          </p>
        </div>

        <button
          type="button"
          className="budget-primary-button"
          onClick={showForm ? resetForm : openCreateForm}
          disabled={storageError}
        >
          {showForm ? "Close Form" : "+ Allocate Budget"}
        </button>
      </div>

      {message && (
        <div
          className={`budget-message ${messageType}`}
          role="status"
          aria-live="polite"
        >
          {message}
        </div>
      )}

      {storageError && (
        <div className="budget-message error" role="alert">
          Financial records could not be loaded or saved correctly. Check the
          browser storage before making further changes. Existing stored data
          has not been intentionally deleted.
        </div>
      )}

      {showForm && (
        <form className="budget-form" onSubmit={handleSubmit}>
          <div className="budget-form-heading">
            <span>
              {formMode === "create"
                ? "NEW ALLOCATION"
                : formMode === "edit-pending"
                  ? "EDIT PENDING ALLOCATION"
                  : "APPROVED BUDGET CHANGE REQUEST"}
            </span>

            <h3>
              {formMode === "create"
                ? "Create Department Budget"
                : formMode === "edit-pending"
                  ? "Edit Pending Budget"
                  : "Request Budget Adjustment"}
            </h3>

            <p>
              {formMode === "create"
                ? "New allocations remain pending until authorised."
                : formMode === "edit-pending"
                  ? "You can edit the department, period and amount before approval."
                  : "Finance will review this request before forwarding it to the Director and CEO. The existing approved amount remains unchanged until Finance processes an approved request."}
            </p>
          </div>

          <div className="budget-form-grid">
            <label>
              Department
              <select
                name="department"
                value={formData.department}
                onChange={handleInputChange}
                disabled={formMode === "request-change"}
                required
              >
                <option value="">Select department</option>
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Budget period
              <input
                type="text"
                name="period"
                placeholder="e.g. December 2026"
                value={formData.period}
                onChange={handleInputChange}
                disabled={formMode === "request-change"}
                maxLength={60}
                required
              />
            </label>

            <label>
              {formMode === "request-change"
                ? "Proposed new amount (KSh)"
                : "Budget amount (KSh)"}
              <input
                type="number"
                name="amount"
                min="1"
                step="1"
                placeholder="Enter amount"
                value={formData.amount}
                onChange={handleInputChange}
                required
              />
            </label>

            {formMode === "request-change" && (
              <label className="budget-reason-field">
                Reason for increase or reduction
                <textarea
                  name="reason"
                  rows="4"
                  maxLength={1000}
                  placeholder="Explain why this budget adjustment is necessary..."
                  value={formData.reason}
                  onChange={handleInputChange}
                  required
                />
              </label>
            )}
          </div>

          {formMode === "request-change" && (
            <div className="budget-change-comparison">
              <span>Current approved amount</span>
              <strong>
                {formatCurrency(
                  budgets.find((item) => item.id === editingBudgetId)?.amount ||
                    0,
                )}
              </strong>

              <span>Proposed amount</span>
              <strong>{formatCurrency(Number(formData.amount) || 0)}</strong>
            </div>
          )}

          <div className="budget-form-actions">
            <button
              type="submit"
              className="budget-primary-button"
              disabled={storageError}
            >
              {formMode === "create"
                ? "Submit for Approval"
                : formMode === "edit-pending"
                  ? "Save Changes"
                  : "Submit Change Request"}
            </button>

            <button
              type="button"
              className="budget-cancel-button"
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="budget-filters">
        <label>
          Budget period
          <select
            value={selectedPeriod}
            onChange={(event) => setSelectedPeriod(event.target.value)}
          >
            <option value="All Periods">All Periods</option>
            {periods.map((period) => (
              <option key={period} value={period}>
                {period}
              </option>
            ))}
          </select>
        </label>

        <label>
          Department
          <select
            value={selectedDepartment}
            onChange={(event) => setSelectedDepartment(event.target.value)}
          >
            <option value="All Departments">All Departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="budget-summary-grid">
        <div className="budget-summary-card">
          <span>Total Approved Budget</span>
          <h3>
            {totals.hasApproved ? formatCurrency(totals.totalBudget) : "—"}
          </h3>
          <small>Approved allocations</small>
        </div>

        <div className="budget-summary-card">
          <span>Actual Expenditure</span>
          <h3>
            {totals.hasApproved ? formatCurrency(totals.totalSpent) : "—"}
          </h3>
          <small>Recorded departmental spending</small>
        </div>

        <div className="budget-summary-card">
          <span>Remaining Balance</span>
          <h3
            className={
              totals.remaining < 0 && totals.totalBudget > 0
                ? "budget-negative"
                : ""
            }
          >
            {totals.hasApproved ? formatCurrency(totals.remaining) : "—"}
          </h3>
          <small>Approved budget less expenditure</small>
        </div>

        <div className="budget-summary-card">
          <span>Pending Allocations</span>
          <h3>{totals.pendingCount}</h3>
          <small>Awaiting approval</small>
        </div>
      </div>

      {totals.pendingChanges > 0 && (
        <div className="budget-alert">
          <strong>Budget changes awaiting approval</strong>
          <p>
            {totals.pendingChanges} approved budget adjustment request(s) are
            moving through the Finance, Director and CEO approval process. The
            original approved amounts remain active until Finance processes an
            approved change.
          </p>
        </div>
      )}

      {totals.overspent > 0 && (
        <div className="budget-alert">
          <strong>Overspending warning</strong>
          <p>
            {totals.overspent} approved allocation(s) have expenditure above
            their approved budget. Review these records before authorising
            further spending.
          </p>
        </div>
      )}

      <div className="budget-section-heading">
        <div>
          <span>DEPARTMENTAL ALLOCATIONS</span>
          <h3>Budget Performance</h3>
          <p>
            Compare approved allocations with recorded departmental spending.
          </p>
        </div>
      </div>

      <div className="budget-department-grid">
        {departmentSummaries
          .filter(
            (item) =>
              selectedDepartment === "All Departments" ||
              item.department === selectedDepartment,
          )
          .map((item) => {
            const percentage =
              item.budget > 0
                ? Math.min((item.spent / item.budget) * 100, 100)
                : 0;

            const isOverspent = item.remaining < 0;
            const isWarning =
              item.budget > 0 && item.spent / item.budget >= 0.8;

            return (
              <div className="budget-department-card" key={item.department}>
                <div className="budget-department-card-heading">
                  <h4>{item.department}</h4>

                  <span
                    className={
                      !item.hasBudget
                        ? "budget-status no-budget"
                        : isOverspent
                          ? "budget-status overspent"
                          : isWarning
                            ? "budget-status warning"
                            : "budget-status within"
                    }
                  >
                    {!item.hasBudget
                      ? "No allocation"
                      : isOverspent
                        ? "Overspent"
                        : isWarning
                          ? "Near limit"
                          : "Within budget"}
                  </span>
                </div>

                <div className="budget-card-figures">
                  <div>
                    <small>Approved budget</small>
                    <strong>
                      {item.hasBudget ? formatCurrency(item.budget) : "—"}
                    </strong>
                  </div>

                  <div>
                    <small>Actual spending</small>
                    <strong>
                      {item.hasBudget ? formatCurrency(item.spent) : "—"}
                    </strong>
                  </div>
                </div>

                <div className="budget-progress-track">
                  <div
                    className={`budget-progress-fill ${
                      isOverspent ? "is-overspent" : ""
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="budget-remaining">
                  <span>Remaining balance</span>

                  {item.hasBudget ? (
                    <strong className={isOverspent ? "budget-negative" : ""}>
                      {formatCurrency(item.remaining)}
                    </strong>
                  ) : (
                    <strong>—</strong>
                  )}
                </div>

                {!item.hasBudget && (
                  <small className="budget-empty-note">
                    No approved allocation for this selection.
                  </small>
                )}
              </div>
            );
          })}
      </div>

      <div className="budget-section-heading">
        <div>
          <span>ALLOCATION REGISTER</span>
          <h3>Budget Records</h3>
          <p>
            Review allocations, make permitted edits and submit authorised
            change requests.
          </p>
        </div>
      </div>

      <div className="budget-table-wrapper">
        <table className="budget-table">
          <thead>
            <tr>
              <th>Department</th>
              <th>Period</th>
              <th>Allocated</th>
              <th>Expenditure</th>
              <th>Balance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredBudgets.length > 0 ? (
              filteredBudgets.map((item) => {
                const amount = Number(item.amount || 0);
                const spent = Number(item.spent || 0);
                const balance = amount - spent;
                const status = getBudgetStatus(item);
                const isPending = item.status === "Pending Approval";
                const changeStatus = item.changeRequest?.status;

                return (
                  <tr key={item.id}>
                    <td>{item.department}</td>
                    <td>{item.period}</td>
                    <td>{formatCurrency(amount)}</td>
                    <td>{formatCurrency(spent)}</td>

                    <td className={balance < 0 ? "budget-negative" : ""}>
                      {formatCurrency(balance)}
                    </td>

                    <td>
                      <span className={`budget-status ${status}`}>
                        {isPending
                          ? "Pending Approval"
                          : status === "overspent"
                            ? "Overspent"
                            : status === "warning"
                              ? "Near Limit"
                              : "Approved"}
                      </span>

                      {changeStatus && (
                        <small className="budget-change-pending-label">
                          {changeStatus === "Pending Finance Review"
                            ? "Awaiting Finance review"
                            : changeStatus === "Under Director Review"
                              ? "Under Director review"
                              : changeStatus === "Awaiting CEO Approval"
                                ? "Awaiting CEO decision"
                                : changeStatus ===
                                    "Approved - Awaiting Finance Update"
                                  ? "Approved - awaiting Finance update"
                                  : changeStatus === "Rejected"
                                    ? "Last request rejected"
                                    : changeStatus === "Completed"
                                      ? "Change completed"
                                      : ""}
                        </small>
                      )}
                    </td>

                    <td>
                      <div className="budget-record-actions">
                        {isPending ? (
                          <>
                            <button
                              type="button"
                              className="budget-edit-button"
                              onClick={() => openEditForm(item)}
                              disabled={storageError}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="budget-delete-button"
                              onClick={() => handleDeleteBudget(item)}
                              disabled={storageError}
                            >
                              Delete
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="budget-edit-button"
                            disabled={
                              storageError || isOpenChangeRequest(changeStatus)
                            }
                            onClick={() => openChangeRequestForm(item)}
                          >
                            Request Change
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="7" className="budget-empty-table">
                  No budget records found for this selection.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="budget-governance-note">
        <strong>Budget approval and financial controls</strong>
        <p>
          Pending allocations can be edited or deleted before approval. Approved
          allocations cannot be deleted. Budget adjustments must be initiated by
          the Department Head, reviewed by Finance, forwarded to the Company
          Director and submitted to the CEO for the final decision. Finance
          updates the official allocation only after CEO approval.
        </p>
      </div>

      <div className="budget-demo-note">
        <strong>Live records pending backend integration</strong>
        <p>
          No fictional approved allocations or expenditure figures are
          preloaded. Budget records created here are currently stored in this
          browser using local storage and are not shared securely between
          employees or devices. Employee permissions, verified approvals,
          notifications, permanent audit history and reliable multi-user
          financial records require backend integration.
        </p>
      </div>
    </div>
  );
};

export default DepartmentBudgets;
