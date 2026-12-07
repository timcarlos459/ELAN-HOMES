import { useEffect, useMemo, useState } from "react";
import "./CuratorAccounts.css";

import {
  readTransactions,
  subscribeToTransactionUpdates,
} from "../../../data/transactionStore";

const PAYOUT_STORAGE_KEY = "elanCuratorPayoutRequests";
const PAYOUT_UPDATE_EVENT = "elanCuratorPayoutRequestsUpdated";

const emptyPaymentForm = {
  amount: "",
  proposedDate: "",
  note: "",
};

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const createPayoutRequestId = () => {
  const uniqueId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  return `CPR-${uniqueId}`;
};

const readPayoutRequests = () => {
  try {
    const saved = window.localStorage.getItem(PAYOUT_STORAGE_KEY);

    if (!saved) return [];

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      throw new Error("Invalid payout request records.");
    }

    return parsed;
  } catch (error) {
    console.error("Could not read curator payout requests:", error);
    return [];
  }
};

const savePayoutRequests = (requests) => {
  if (!Array.isArray(requests)) {
    throw new Error("Payout requests must be an array.");
  }

  window.localStorage.setItem(PAYOUT_STORAGE_KEY, JSON.stringify(requests));

  window.dispatchEvent(new Event(PAYOUT_UPDATE_EVENT));

  return requests;
};

const CuratorAccounts = () => {
  const [transactions, setTransactions] = useState(() => readTransactions());

  const [payoutRequests, setPayoutRequests] = useState(() =>
    readPayoutRequests(),
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedCurator, setSelectedCurator] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [feedback, setFeedback] = useState(null);

  // Listen for changes from the shared Finance transaction register.
  useEffect(() => {
    const refreshTransactions = () => {
      setTransactions(readTransactions());
    };

    const unsubscribe = subscribeToTransactionUpdates(refreshTransactions);

    return unsubscribe;
  }, []);

  // Keep payout requests synchronised between browser tabs.
  useEffect(() => {
    const refreshPayoutRequests = () => {
      setPayoutRequests(readPayoutRequests());
    };

    const handleStorage = (event) => {
      if (event.key === null || event.key === PAYOUT_STORAGE_KEY) {
        refreshPayoutRequests();
      }
    };

    window.addEventListener(PAYOUT_UPDATE_EVENT, refreshPayoutRequests);

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(PAYOUT_UPDATE_EVENT, refreshPayoutRequests);

      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Build curator accounts from shared transaction records.
  const curators = useMemo(() => {
    const grouped = new Map();

    transactions.forEach((transaction) => {
      const name = String(transaction.curator || "").trim();

      if (!name) return;

      const key = name.toLowerCase();

      if (!grouped.has(key)) {
        grouped.set(key, {
          id: key,
          name,
          transactions: 0,
          totalEarned: 0,
          eligibleForReview: 0,
          pendingTransactions: 0,
        });
      }

      const curator = grouped.get(key);
      const earnings = Number(transaction.curatorEarnings || 0);

      curator.transactions += 1;
      curator.totalEarned += earnings;

      if (
        transaction.status === "Completed" &&
        transaction.paymentStatus === "Received"
      ) {
        curator.eligibleForReview += earnings;
      } else {
        curator.pendingTransactions += 1;
      }
    });

    return Array.from(grouped.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [transactions]);

  const filteredCurators = useMemo(() => {
    return curators.filter((curator) => {
      const matchesSearch = [curator.name, curator.id]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "With Earnings"
          ? curator.totalEarned > 0
          : curator.totalEarned === 0);

      return matchesSearch && matchesStatus;
    });
  }, [curators, search, statusFilter]);

  const totals = useMemo(() => {
    return {
      curators: curators.length,
      transactions: transactions.length,

      earned: curators.reduce((sum, curator) => sum + curator.totalEarned, 0),

      eligible: curators.reduce(
        (sum, curator) => sum + curator.eligibleForReview,
        0,
      ),

      pending: curators.reduce(
        (sum, curator) => sum + curator.pendingTransactions,
        0,
      ),
    };
  }, [curators, transactions]);

  const selectedCuratorData = selectedCurator
    ? curators.find((curator) => curator.id === selectedCurator)
    : null;

  const curatorTransactions = selectedCuratorData
    ? transactions.filter(
        (transaction) =>
          String(transaction.curator || "")
            .trim()
            .toLowerCase() === selectedCuratorData.id,
      )
    : [];

  const curatorPayoutRequests = selectedCuratorData
    ? payoutRequests.filter(
        (request) => String(request.curatorId) === selectedCuratorData.id,
      )
    : [];

  const openCurator = (curator) => {
    setSelectedCurator(curator.id);
    setShowPaymentForm(false);
    setPaymentForm(emptyPaymentForm);
    setFeedback(null);
  };

  // ID and timestamp generation happen only after the user submits.
  const recordPayoutRequest = (event) => {
    event.preventDefault();
    setFeedback(null);

    if (!selectedCuratorData) return;

    const amount = Number(paymentForm.amount);

    if (
      !paymentForm.amount ||
      !paymentForm.proposedDate ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setFeedback({
        type: "error",
        message: "Enter a valid amount and proposed payment date.",
      });
      return;
    }

    if (amount > selectedCuratorData.eligibleForReview) {
      setFeedback({
        type: "error",
        message:
          "The proposed amount exceeds the curator's earnings eligible for Finance review.",
      });
      return;
    }

    try {
      const newRequest = {
        id: createPayoutRequestId(),
        curatorId: selectedCuratorData.id,
        curatorName: selectedCuratorData.name,
        amount,
        proposedDate: paymentForm.proposedDate,
        note: paymentForm.note.trim(),
        status: "Pending Finance Review",
        createdAt: new Date().toISOString(),
      };

      const existingRequests = readPayoutRequests();

      const updatedRequests = [newRequest, ...existingRequests];

      savePayoutRequests(updatedRequests);
      setPayoutRequests(updatedRequests);

      setPaymentForm(emptyPaymentForm);
      setShowPaymentForm(false);

      setFeedback({
        type: "success",
        message:
          "Payout request recorded. It is awaiting Finance review and is not a completed payment.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message || "Could not save the payout request.",
      });
    }
  };

  return (
    <div className="curator-accounts-page">
      <div className="curator-accounts-heading">
        <div>
          <span>CURATOR COMMISSION MANAGEMENT</span>
          <h2>Individual Curator Accounts</h2>
          <p>
            Monitor curator earnings, transaction records and proposed
            commission payouts using the shared transaction register.
          </p>
        </div>
      </div>

      <div className="curator-accounts-stats">
        <div className="curator-account-stat">
          <span>Linked Curators</span>
          <h3>{totals.curators}</h3>
          <small>Curators found in transactions</small>
        </div>

        <div className="curator-account-stat">
          <span>Total Transactions</span>
          <h3>{totals.transactions}</h3>
          <small>Shared transaction records</small>
        </div>

        <div className="curator-account-stat">
          <span>Recorded Earnings</span>
          <h3>{formatCurrency(totals.earned)}</h3>
          <small>All recorded curator commissions</small>
        </div>

        <div className="curator-account-stat">
          <span>Eligible for Review</span>
          <h3>{formatCurrency(totals.eligible)}</h3>
          <small>Completed transactions marked Received</small>
        </div>
      </div>

      {selectedCuratorData ? (
        <section className="curator-account-details">
          <button
            type="button"
            className="curator-account-back"
            onClick={() => {
              setSelectedCurator(null);
              setShowPaymentForm(false);
              setFeedback(null);
            }}
          >
            ← Back to Curator Accounts
          </button>

          <div className="curator-detail-heading">
            <div>
              <span>INDIVIDUAL FINANCIAL STATEMENT</span>
              <h3>{selectedCuratorData.name}</h3>
              <p>Linked transaction reference: {selectedCuratorData.id}</p>
            </div>

            <span className="curator-account-active">Transaction Linked</span>
          </div>

          <div className="curator-detail-stats">
            <div>
              <span>Total Recorded</span>
              <strong>{formatCurrency(selectedCuratorData.totalEarned)}</strong>
            </div>

            <div>
              <span>Eligible for Review</span>
              <strong>
                {formatCurrency(selectedCuratorData.eligibleForReview)}
              </strong>
            </div>

            <div>
              <span>Pending Transactions</span>
              <strong>{selectedCuratorData.pendingTransactions}</strong>
            </div>

            <div>
              <span>Transactions</span>
              <strong>{selectedCuratorData.transactions}</strong>
            </div>
          </div>

          <div className="curator-payment-heading">
            <div>
              <span>COMMISSION MANAGEMENT</span>
              <h3>Proposed Payout Requests</h3>
            </div>

            <button
              type="button"
              className="curator-account-primary"
              onClick={() => {
                setShowPaymentForm((previous) => !previous);
                setFeedback(null);
              }}
              disabled={selectedCuratorData.eligibleForReview <= 0}
            >
              {showPaymentForm ? "Close Form" : "+ Request Payout"}
            </button>
          </div>

          {feedback && (
            <div
              className={`curator-account-feedback ${feedback.type}`}
              role={feedback.type === "error" ? "alert" : "status"}
            >
              {feedback.message}
            </div>
          )}

          {showPaymentForm && (
            <form
              className="curator-payment-form"
              onSubmit={recordPayoutRequest}
            >
              <h4>Record Proposed Curator Payout</h4>

              <p>
                This creates a request for Finance review. It does not transfer
                money or mark any commission as paid.
              </p>

              <div className="curator-payment-form-grid">
                <label>
                  Proposed Payment Date
                  <input
                    type="date"
                    value={paymentForm.proposedDate}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        proposedDate: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Proposed Amount (KSh)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    max={selectedCuratorData.eligibleForReview}
                    value={paymentForm.amount}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        amount: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Notes (Optional)
                  <input
                    type="text"
                    placeholder="Reason or payment details"
                    value={paymentForm.note}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        note: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <p className="curator-payment-balance">
                Earnings eligible for review:{" "}
                {formatCurrency(selectedCuratorData.eligibleForReview)}
              </p>

              <button type="submit" className="curator-account-primary">
                Save Payout Request
              </button>
            </form>
          )}

          <div className="curator-payment-table-wrapper">
            <table className="curator-payment-table">
              <thead>
                <tr>
                  <th>Request Reference</th>
                  <th>Proposed Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {curatorPayoutRequests.length > 0 ? (
                  curatorPayoutRequests.map((request) => (
                    <tr key={request.id}>
                      <td>
                        <strong>{request.id}</strong>
                        <small>{request.note || "No additional notes"}</small>
                      </td>

                      <td>{request.proposedDate}</td>

                      <td>{formatCurrency(request.amount)}</td>

                      <td>
                        <span className="curator-payment-status unverified">
                          {request.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="curator-payment-empty">
                      No payout requests have been recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="curator-payment-heading">
            <div>
              <span>SHARED TRANSACTION REGISTER</span>
              <h3>Commission Earning History</h3>
            </div>
          </div>

          <div className="curator-payment-table-wrapper">
            <table className="curator-payment-table">
              <thead>
                <tr>
                  <th>Transaction Reference</th>
                  <th>Date</th>
                  <th>Transaction Type</th>
                  <th>Gross Amount</th>
                  <th>Commission</th>
                  <th>Transaction Status</th>
                  <th>Payment Status</th>
                </tr>
              </thead>

              <tbody>
                {curatorTransactions.length > 0 ? (
                  curatorTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td>
                        <strong>{transaction.reference}</strong>
                        <small>{transaction.id}</small>
                      </td>

                      <td>{transaction.date || "—"}</td>

                      <td>{transaction.type || "—"}</td>

                      <td>{formatCurrency(transaction.grossAmount)}</td>

                      <td>{formatCurrency(transaction.curatorEarnings)}</td>

                      <td>{transaction.status || "Pending"}</td>

                      <td>
                        <span className="curator-payment-status unverified">
                          {transaction.paymentStatus || "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="curator-payment-empty">
                      No transaction records found for this curator.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="curator-account-note">
            <strong>Payment verification</strong>
            <p>
              Earnings eligible for review are calculated from completed
              transactions marked Received. This does not independently verify
              customer payments or confirm that a curator has been paid. Finance
              must verify payment evidence and process authorised payouts
              through the secure backend.
            </p>
          </div>
        </section>
      ) : (
        <section className="curator-account-register">
          <div className="curator-account-register-heading">
            <div>
              <span>CURATOR FINANCIAL REGISTER</span>
              <h3>Curator Statements</h3>
            </div>
          </div>

          <div className="curator-account-filters">
            <input
              type="search"
              placeholder="Search curator name..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search curator accounts"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter curator accounts"
            >
              <option value="All">All curators</option>
              <option value="With Earnings">With recorded earnings</option>
              <option value="Without Earnings">
                Without recorded earnings
              </option>
            </select>
          </div>

          <div className="curator-account-table-wrapper">
            <table className="curator-account-table">
              <thead>
                <tr>
                  <th>Curator</th>
                  <th>Transactions</th>
                  <th>Total Earned</th>
                  <th>Eligible for Review</th>
                  <th>Pending Transactions</th>
                  <th>Statement</th>
                </tr>
              </thead>

              <tbody>
                {filteredCurators.length > 0 ? (
                  filteredCurators.map((curator) => (
                    <tr key={curator.id}>
                      <td>
                        <strong>{curator.name}</strong>
                        <small>Linked to shared transactions</small>
                      </td>

                      <td>{curator.transactions}</td>

                      <td>{formatCurrency(curator.totalEarned)}</td>

                      <td>
                        <strong>
                          {formatCurrency(curator.eligibleForReview)}
                        </strong>
                      </td>

                      <td>{curator.pendingTransactions}</td>

                      <td>
                        <button
                          type="button"
                          className="curator-account-view"
                          onClick={() => openCurator(curator)}
                        >
                          View Statement →
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="curator-payment-empty">
                      {curators.length === 0
                        ? "No curator transactions are available yet."
                        : "No matching curator accounts found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="curator-account-governance">
        <strong>Finance & Curator Dashboard integration</strong>
        <p>
          Curator earnings are read from the shared transaction register.
          Curator identities and account details will be linked to the official
          Curator Dashboard after backend integration. Payout requests remain
          pending until authorised and processed.
        </p>
      </div>

      <div className="curator-account-demo">
        Frontend demonstration only — payout requests do not transfer money,
        verify payments or update a curator's actual paid balance.
      </div>
    </div>
  );
};

export default CuratorAccounts;
