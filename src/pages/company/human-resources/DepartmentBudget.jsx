import { useEffect, useState } from "react";
import {
  readDepartmentBudgets,
  readBudgetChangeRequests,
  saveBudgetChangeRequests,
  subscribeToFinanceUpdates,
} from "../finance/financeBudgetStore";
import "./DepartmentBudget.css";

const DEPARTMENT = "Human Resources";

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const getId = () => `HRB-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

function DepartmentBudget() {
  const [initialData] = useState(() => ({
    budgets: readDepartmentBudgets() || [],
    requests: readBudgetChangeRequests() || [],
  }));

  const [budgets, setBudgets] = useState(initialData.budgets);
  const [requests, setRequests] = useState(initialData.requests);
  const [showForm, setShowForm] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [requestAmount, setRequestAmount] = useState("");
  const [reason, setReason] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToFinanceUpdates(() => {
      setBudgets(readDepartmentBudgets() || []);
      setRequests(readBudgetChangeRequests() || []);
    });

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  const departmentBudget = budgets.find(
    (budget) =>
      budget.department === DEPARTMENT || budget.departmentName === DEPARTMENT,
  );

  const allocation = Number(
    departmentBudget?.allocation ??
      departmentBudget?.allocated ??
      departmentBudget?.budget ??
      0,
  );

  const expenditure = Number(
    departmentBudget?.expenditure ??
      departmentBudget?.spent ??
      departmentBudget?.totalSpent ??
      0,
  );

  const remaining = allocation - expenditure;

  const departmentRequests = requests
    .filter(
      (request) =>
        request.department === DEPARTMENT ||
        request.departmentName === DEPARTMENT,
    )
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const pendingCount = departmentRequests.filter(
    (request) => request.status === "Pending",
  ).length;

  const filteredRequests = departmentRequests.filter((request) => {
    const matchesFilter = filter === "All" || request.status === filter;

    const searchText = [
      request.reference,
      request.reason,
      request.description,
      request.status,
    ]
      .join(" ")
      .toLowerCase();

    return matchesFilter && searchText.includes(search.toLowerCase());
  });

  const handleSubmit = (event) => {
    event.preventDefault();

    const amount = Number(requestAmount);

    if (!amount || amount <= 0 || !reason.trim()) {
      setNotice("Enter a valid amount and explain the reason.");
      return;
    }

    const newRequest = {
      id: getId(),
      reference: `HR-BUD-${Date.now()}`,
      department: DEPARTMENT,
      departmentName: DEPARTMENT,
      requestedAmount: amount,
      amount,
      reason: reason.trim(),
      description: reason.trim(),
      status: "Pending",
      financeComments: "",
      financeDecision: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [
        {
          action: "Budget change request submitted to Finance",
          department: DEPARTMENT,
          date: new Date().toISOString(),
        },
      ],
    };

    const updatedRequests = [...requests, newRequest];

    saveBudgetChangeRequests(updatedRequests);

    setRequests(updatedRequests);
    setRequestAmount("");
    setReason("");
    setShowForm(false);
    setNotice("Budget change request submitted to Finance.");
  };

  return (
    <div className="hrb-page">
      <div className="hrb-header">
        <div>
          <span className="hrb-eyebrow">FINANCIAL MANAGEMENT</span>
          <h2>Department Budget</h2>
          <p>
            View the Human Resources allocation and submit budget change
            requests to Finance &amp; Accounts.
          </p>
        </div>

        <button
          className="hrb-primary-btn"
          onClick={() => {
            setShowForm(!showForm);
            setNotice("");
          }}
        >
          {showForm ? "Close Form" : "+ Request Budget Change"}
        </button>
      </div>

      {notice && <div className="hrb-notice">{notice}</div>}

      <div className="hrb-stats">
        <div className="hrb-stat-card">
          <span>Approved Allocation</span>
          <strong>{formatCurrency(allocation)}</strong>
        </div>

        <div className="hrb-stat-card">
          <span>Recorded Expenditure</span>
          <strong>{formatCurrency(expenditure)}</strong>
        </div>

        <div className="hrb-stat-card">
          <span>Remaining Budget</span>
          <strong>{formatCurrency(remaining)}</strong>
        </div>

        <div className="hrb-stat-card">
          <span>Pending Requests</span>
          <strong>{pendingCount}</strong>
        </div>
      </div>

      <section className="hrb-panel">
        <div className="hrb-panel-heading">
          <div>
            <h3>Budget Allocation</h3>
            <p>Finance-approved Human Resources budget</p>
          </div>

          <span className="hrb-status">
            {departmentBudget ? "Finance Record" : "Awaiting Allocation"}
          </span>
        </div>

        {departmentBudget ? (
          <>
            <div className="hrb-budget-details">
              <div>
                <span>Department</span>
                <strong>{DEPARTMENT}</strong>
              </div>

              <div>
                <span>Allocation</span>
                <strong>{formatCurrency(allocation)}</strong>
              </div>

              <div>
                <span>Expenditure</span>
                <strong>{formatCurrency(expenditure)}</strong>
              </div>

              <div>
                <span>Remaining</span>
                <strong>{formatCurrency(remaining)}</strong>
              </div>
            </div>

            <div className="hrb-progress-track">
              <div
                className="hrb-progress-fill"
                style={{
                  width: `${
                    allocation > 0
                      ? Math.min((expenditure / allocation) * 100, 100)
                      : 0
                  }%`,
                }}
              />
            </div>

            <small className="hrb-progress-label">
              {allocation > 0
                ? `${((expenditure / allocation) * 100).toFixed(
                    1,
                  )}% of allocation recorded as expenditure`
                : "No approved allocation recorded yet"}
            </small>
          </>
        ) : (
          <div className="hrb-empty">
            No Human Resources budget allocation has been recorded by Finance
            yet.
          </div>
        )}
      </section>

      {showForm && (
        <section className="hrb-panel">
          <div className="hrb-panel-heading">
            <div>
              <h3>Request Budget Change</h3>
              <p>Finance &amp; Accounts must review and approve the request.</p>
            </div>
          </div>

          <form className="hrb-form" onSubmit={handleSubmit}>
            <label>
              Requested Amount (KSh)
              <input
                type="number"
                min="1"
                step="1"
                value={requestAmount}
                onChange={(event) => setRequestAmount(event.target.value)}
                placeholder="Enter requested amount"
                required
              />
            </label>

            <label>
              Reason for Request
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain why Human Resources needs this budget adjustment..."
                rows="4"
                required
              />
            </label>

            <div className="hrb-form-actions">
              <button
                type="button"
                className="hrb-secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button type="submit" className="hrb-primary-btn">
                Submit to Finance
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="hrb-panel">
        <div className="hrb-panel-heading">
          <div>
            <h3>Budget Change Requests</h3>
            <p>Track requests submitted to Finance &amp; Accounts.</p>
          </div>
        </div>

        <div className="hrb-toolbar">
          <input
            type="search"
            placeholder="Search requests..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="All">All Requests</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="hrb-empty">No budget change requests found.</div>
        ) : (
          <div className="hrb-table-wrap">
            <table className="hrb-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Requested Amount</th>
                  <th>Reason</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((request) => (
                  <tr key={request.id || request.reference}>
                    <td>{request.reference || "—"}</td>

                    <td>
                      {formatCurrency(
                        request.requestedAmount ?? request.amount,
                      )}
                    </td>

                    <td>{request.reason || request.description || "—"}</td>

                    <td>
                      {request.createdAt
                        ? new Date(request.createdAt).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <span
                        className={`hrb-request-status ${String(
                          request.status || "Pending",
                        ).toLowerCase()}`}
                      >
                        {request.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="hrb-view-btn"
                        onClick={() => setSelectedRequest(request)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRequest && (
        <div
          className="hrb-modal-backdrop"
          onClick={() => setSelectedRequest(null)}
        >
          <div
            className="hrb-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="hrb-modal-heading">
              <div>
                <span className="hrb-eyebrow">BUDGET REQUEST</span>
                <h3>{selectedRequest.reference}</h3>
              </div>

              <button
                onClick={() => setSelectedRequest(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="hrb-detail-grid">
              <div>
                <span>Department</span>
                <strong>{DEPARTMENT}</strong>
              </div>

              <div>
                <span>Requested Amount</span>
                <strong>
                  {formatCurrency(
                    selectedRequest.requestedAmount ?? selectedRequest.amount,
                  )}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedRequest.status || "Pending"}</strong>
              </div>

              <div>
                <span>Submitted</span>
                <strong>
                  {selectedRequest.createdAt
                    ? new Date(selectedRequest.createdAt).toLocaleString()
                    : "—"}
                </strong>
              </div>
            </div>

            <div className="hrb-detail-section">
              <h4>Reason for Request</h4>
              <p>
                {selectedRequest.reason ||
                  selectedRequest.description ||
                  "No reason provided."}
              </p>
            </div>

            <div className="hrb-detail-section">
              <h4>Finance Comments</h4>
              <p>
                {selectedRequest.financeComments ||
                  selectedRequest.financeDecision ||
                  "No Finance feedback recorded yet."}
              </p>
            </div>

            {selectedRequest.history?.length > 0 && (
              <div className="hrb-detail-section">
                <h4>Request History</h4>

                {selectedRequest.history.map((item, index) => (
                  <div className="hrb-history-item" key={index}>
                    <strong>{item.action}</strong>
                    <span>
                      {item.date ? new Date(item.date).toLocaleString() : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DepartmentBudget;
