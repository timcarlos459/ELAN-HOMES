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

const initialBudgets = [
  {
    id: 1,
    department: "Property & Accommodation",
    period: "November 2026",
    amount: 450000,
    spent: 285000,
    status: "Approved",
    changeRequest: null,
  },
  {
    id: 2,
    department: "Curator Relations",
    period: "November 2026",
    amount: 250000,
    spent: 175000,
    status: "Approved",
    changeRequest: null,
  },
  {
    id: 3,
    department: "Finance & Accounts",
    period: "November 2026",
    amount: 180000,
    spent: 95000,
    status: "Approved",
    changeRequest: null,
  },
  {
    id: 4,
    department: "Customer Service",
    period: "November 2026",
    amount: 200000,
    spent: 165000,
    status: "Approved",
    changeRequest: null,
  },
  {
    id: 5,
    department: "Marketing",
    period: "November 2026",
    amount: 350000,
    spent: 390000,
    status: "Approved",
    changeRequest: null,
  },
  {
    id: 6,
    department: "Technology & IT",
    period: "November 2026",
    amount: 300000,
    spent: 190000,
    status: "Approved",
    changeRequest: null,
  },
  {
    id: 7,
    department: "Human Resources",
    period: "November 2026",
    amount: 160000,
    spent: 80000,
    status: "Approved",
    changeRequest: null,
  },
  {
    id: 8,
    department: "Legal & Compliance",
    period: "November 2026",
    amount: 220000,
    spent: 120000,
    status: "Approved",
    changeRequest: null,
  },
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

const DepartmentBudgets = () => {
  const [budgets, setBudgets] = useState(() =>
    readDepartmentBudgets(initialBudgets),
  );

  const [selectedPeriod, setSelectedPeriod] = useState("November 2026");

  const [selectedDepartment, setSelectedDepartment] =
    useState("All Departments");

  const [showForm, setShowForm] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [formMode, setFormMode] = useState("create");

  const [formData, setFormData] = useState({
    department: "",
    period: "November 2026",
    amount: "",
    reason: "",
  });

  const [message, setMessage] = useState("");

  // Keep this page updated when Finance processes an approval.
  useEffect(() => {
    const unsubscribe = subscribeToFinanceUpdates(() => {
      setBudgets(readDepartmentBudgets(initialBudgets));
    });

    return unsubscribe;
  }, []);

  // Save budget changes to the shared finance store.
  const commitBudgets = (nextBudgets) => {
    setBudgets(nextBudgets);
    saveDepartmentBudgets(nextBudgets);
  };

  const periods = useMemo(
    () => [...new Set(budgets.map((item) => item.period))].sort(),
    [budgets],
  );

  const filteredBudgets = useMemo(() => {
    return budgets.filter((item) => {
      const periodMatches =
        selectedPeriod === "All Periods" || item.period === selectedPeriod;

      const departmentMatches =
        selectedDepartment === "All Departments" ||
        item.department === selectedDepartment;

      return periodMatches && departmentMatches;
    });
  }, [budgets, selectedPeriod, selectedDepartment]);

  const totals = useMemo(() => {
    const approved = filteredBudgets.filter(
      (item) => item.status === "Approved",
    );

    const pending = filteredBudgets.filter(
      (item) => item.status === "Pending Approval",
    );

    const totalBudget = approved.reduce((sum, item) => sum + item.amount, 0);

    const totalSpent = approved.reduce((sum, item) => sum + item.spent, 0);

    return {
      totalBudget,
      totalSpent,
      remaining: totalBudget - totalSpent,
      pendingCount: pending.length,
      overspent: approved.filter((item) => item.spent > item.amount).length,
      pendingChanges: filteredBudgets.filter((item) =>
        isOpenChangeRequest(item.changeRequest?.status),
      ).length,
    };
  }, [filteredBudgets]);

  const departmentSummaries = useMemo(() => {
    return departments.map((department) => {
      const records = filteredBudgets.filter(
        (item) => item.department === department && item.status === "Approved",
      );

      const budget = records.reduce((sum, item) => sum + item.amount, 0);
      const spent = records.reduce((sum, item) => sum + item.spent, 0);

      return {
        department,
        budget,
        spent,
        remaining: budget - spent,
        hasBudget: records.length > 0,
      };
    });
  }, [filteredBudgets]);

  const resetForm = () => {
    setShowForm(false);
    setEditingBudgetId(null);
    setFormMode("create");

    setFormData({
      department: "",
      period: "November 2026",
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
      period:
        selectedPeriod === "All Periods" ? "November 2026" : selectedPeriod,
      amount: "",
      reason: "",
    });

    setMessage("");
    setShowForm(true);
  };

  const openEditForm = (budget) => {
    if (budget.status !== "Pending Approval") {
      setMessage(
        "Approved budgets cannot be edited directly. Submit a change request instead.",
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
      setMessage("Change requests are only available for approved budgets.");
      return;
    }

    if (isOpenChangeRequest(budget.changeRequest?.status)) {
      setMessage(
        "This budget already has a change request awaiting a decision.",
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
      setMessage("Approved budgets are protected and cannot be deleted.");
      return;
    }

    const confirmed = window.confirm(
      `Delete the pending budget for ${budget.department} (${budget.period})?`,
    );

    if (!confirmed) return;

    const nextBudgets = budgets.filter((item) => item.id !== budget.id);

    commitBudgets(nextBudgets);

    if (editingBudgetId === budget.id) {
      resetForm();
    }

    setMessage("Pending budget deleted.");
  };

  // Submit a change request to the shared approval workflow.
  const submitBudgetChangeRequest = (budget, proposedAmount, reason) => {
    const requests = readBudgetChangeRequests([]);

    // Prevent duplicate active requests for the same budget.
    const existingRequest = requests.find(
      (request) =>
        request.budgetId === budget.id && isOpenChangeRequest(request.status),
    );

    if (existingRequest) {
      setMessage(
        "An adjustment request for this budget is already awaiting approval.",
      );
      return false;
    }

    const requestId = `BCR-${Date.now()}`;
    const submittedAt = new Date().toISOString();

    const difference = proposedAmount - budget.amount;

    const request = {
      id: requestId,
      budgetId: budget.id,
      department: budget.department,
      period: budget.period,

      requestedBy: "Department Head",

      requestType:
        difference > 0
          ? "Budget Increase"
          : difference < 0
            ? "Budget Reduction"
            : "Budget Adjustment",

      currentAmount: budget.amount,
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

    // Save the request so it appears in Approval Requests.
    saveBudgetChangeRequests([...requests, request]);

    // Keep the original approved amount unchanged.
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

    commitBudgets(nextBudgets);

    return true;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const amount = Number(formData.amount);

    if (
      !formData.department ||
      !formData.period.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setMessage("Please enter a department, period and valid budget amount.");
      return;
    }

    if (formMode === "request-change" && !formData.reason.trim()) {
      setMessage("Please provide a reason for the proposed budget change.");
      return;
    }

    if (formMode === "create" || formMode === "edit-pending") {
      const duplicate = budgets.some(
        (item) =>
          item.id !== editingBudgetId &&
          item.department === formData.department &&
          item.period.toLowerCase() === formData.period.trim().toLowerCase(),
      );

      if (duplicate) {
        setMessage(
          "A budget allocation already exists for this department and period.",
        );
        return;
      }
    }

    if (formMode === "create") {
      const newBudget = {
        id: Date.now(),
        department: formData.department,
        period: formData.period.trim(),
        amount,
        spent: 0,
        status: "Pending Approval",
        changeRequest: null,
      };

      commitBudgets([...budgets, newBudget]);

      setSelectedPeriod(newBudget.period);
      setSelectedDepartment("All Departments");

      setMessage("New budget submitted for approval.");
    }

    if (formMode === "edit-pending") {
      const nextBudgets = budgets.map((item) =>
        item.id === editingBudgetId && item.status === "Pending Approval"
          ? {
              ...item,
              department: formData.department,
              period: formData.period.trim(),
              amount,
            }
          : item,
      );

      commitBudgets(nextBudgets);

      setSelectedPeriod(formData.period.trim());
      setSelectedDepartment("All Departments");

      setMessage("Pending budget updated. It still requires approval.");
    }

    if (formMode === "request-change") {
      const budget = budgets.find((item) => item.id === editingBudgetId);

      if (!budget || budget.status !== "Approved") {
        setMessage("The selected approved budget could not be found.");
        return;
      }

      if (isOpenChangeRequest(budget.changeRequest?.status)) {
        setMessage(
          "This budget already has a change request awaiting a decision.",
        );
        return;
      }

      if (amount === budget.amount) {
        setMessage(
          "The proposed amount is the same as the current approved amount.",
        );
        return;
      }

      const submitted = submitBudgetChangeRequest(
        budget,
        amount,
        formData.reason.trim(),
      );

      if (!submitted) return;

      setMessage(
        "Change request submitted to Finance for review. The approved amount has not changed.",
      );
    }

    resetForm();
  };

  const getBudgetStatus = (item) => {
    if (item.status === "Pending Approval") {
      return "pending";
    }

    if (item.spent > item.amount) {
      return "overspent";
    }

    if (item.amount > 0 && item.spent / item.amount >= 0.8) {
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
        >
          {showForm ? "Close Form" : "+ Allocate Budget"}
        </button>
      </div>

      {message && (
        <div className="budget-message" role="status">
          {message}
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
            <button type="submit" className="budget-primary-button">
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
          <h3>{formatCurrency(totals.totalBudget)}</h3>
          <small>Approved allocations</small>
        </div>

        <div className="budget-summary-card">
          <span>Actual Expenditure</span>
          <h3>{formatCurrency(totals.totalSpent)}</h3>
          <small>Recorded departmental spending</small>
        </div>

        <div className="budget-summary-card">
          <span>Remaining Balance</span>
          <h3 className={totals.remaining < 0 ? "budget-negative" : ""}>
            {formatCurrency(totals.remaining)}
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
                    <strong>{formatCurrency(item.budget)}</strong>
                  </div>

                  <div>
                    <small>Actual spending</small>
                    <strong>{formatCurrency(item.spent)}</strong>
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
                  <strong className={isOverspent ? "budget-negative" : ""}>
                    {formatCurrency(item.remaining)}
                  </strong>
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
                const balance = item.amount - item.spent;
                const status = getBudgetStatus(item);
                const isPending = item.status === "Pending Approval";
                const changeStatus = item.changeRequest?.status;

                return (
                  <tr key={item.id}>
                    <td>{item.department}</td>
                    <td>{item.period}</td>
                    <td>{formatCurrency(item.amount)}</td>
                    <td>{formatCurrency(item.spent)}</td>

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
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="budget-delete-button"
                              onClick={() => handleDeleteBudget(item)}
                            >
                              Delete
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="budget-edit-button"
                            disabled={isOpenChangeRequest(changeStatus)}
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
        <strong>Demonstration data</strong>
        <p>
          The current allocations and expenditure figures are fictional
          examples. Records and change requests are currently shared between the
          finance pages using browser local storage. Database integration,
          verified employee permissions, notifications and permanent audit
          history will be implemented during backend development.
        </p>
      </div>
    </div>
  );
};

export default DepartmentBudgets;
