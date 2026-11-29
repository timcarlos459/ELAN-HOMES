import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./CuratorWallet.css";

const WITHDRAWALS_KEY = "elanCuratorWithdrawals";
const EARNINGS_KEY = "elanCuratorEarnings";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const readStorage = (key) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const readWithdrawals = () => {
  const saved = readStorage(WITHDRAWALS_KEY);

  return Array.isArray(saved)
    ? saved.filter(
        (item) =>
          item !== null && typeof item === "object" && !Array.isArray(item),
      )
    : [];
};

const readEarnings = () => {
  const saved = readStorage(EARNINGS_KEY);

  return {
    transactions: Array.isArray(saved?.transactions)
      ? saved.transactions.filter(
          (item) =>
            item !== null && typeof item === "object" && !Array.isArray(item),
        )
      : [],
  };
};

const getValidAmount = (amount) => {
  const value = Number(amount);

  return Number.isFinite(value) && value > 0 ? value : 0;
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getStatusClass = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "paid":
      return "paid";
    case "processing":
      return "processing";
    case "failed":
      return "failed";
    case "rejected":
      return "rejected";
    case "requested":
    case "demo request":
      return "requested";
    default:
      return "default";
  }
};

function CuratorWallet() {
  const [withdrawals, setWithdrawals] = useState(readWithdrawals);
  const [earnings, setEarnings] = useState(readEarnings);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  useEffect(() => {
    document.title = "Curator Wallet | ÉLAN HOMES";

    const refreshWallet = () => {
      setWithdrawals(readWithdrawals());
      setEarnings(readEarnings());
    };

    window.addEventListener("storage", refreshWallet);

    return () => {
      window.removeEventListener("storage", refreshWallet);
      document.title = "ÉLAN HOMES";
    };
  }, []);

  // Calculate commission balances from the earnings records.
  const pendingEarnings = earnings.transactions.reduce((total, transaction) => {
    const status = String(transaction.status || "").toLowerCase();

    return status === "pending"
      ? total + getValidAmount(transaction.amount)
      : total;
  }, 0);

  const confirmedEarnings = earnings.transactions.reduce(
    (total, transaction) => {
      const status = String(transaction.status || "").toLowerCase();

      return status === "confirmed" || status === "available"
        ? total + getValidAmount(transaction.amount)
        : total;
    },
    0,
  );

  const totalWithdrawn = withdrawals.reduce((total, withdrawal) => {
    return String(withdrawal.status || "").toLowerCase() === "paid"
      ? total + getValidAmount(withdrawal.amount)
      : total;
  }, 0);

  // Requested and processing withdrawals reserve funds.
  // Failed and rejected requests release reserved funds.
  const reservedWithdrawals = withdrawals.reduce((total, withdrawal) => {
    const status = String(withdrawal.status || "").toLowerCase();

    return status === "requested" || status === "processing"
      ? total + getValidAmount(withdrawal.amount)
      : total;
  }, 0);

  const availableBalance = Math.max(
    0,
    confirmedEarnings - totalWithdrawn - reservedWithdrawals,
  );

  const handleWithdrawalRequest = (event) => {
    event.preventDefault();

    setMessage("");
    setMessageType("error");

    const numericAmount = Number(amount);
    const cleanedPhone = phone.replace(/\s+/g, "");

    if (!/^2547\d{8}$/.test(cleanedPhone)) {
      setMessage("Enter a valid M-Pesa number in the format 2547XXXXXXXX.");
      return;
    }

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      !Number.isInteger(numericAmount)
    ) {
      setMessage("Enter a valid whole-number withdrawal amount.");
      return;
    }

    if (numericAmount > availableBalance) {
      setMessage("Your available balance is not sufficient for this request.");
      return;
    }

    const request = {
      id: `ELW-${crypto.randomUUID()}`,
      phone: cleanedPhone,
      amount: numericAmount,
      status: "Requested",
      date: new Date().toISOString(),
      receiptNumber: "",
    };

    const updated = [request, ...withdrawals];

    try {
      localStorage.setItem(WITHDRAWALS_KEY, JSON.stringify(updated));

      setWithdrawals(updated);
      setPhone("");
      setAmount("");
      setMessageType("success");
      setMessage(
        "Your demo withdrawal request has been recorded in this browser. No M-Pesa payment has been sent.",
      );
    } catch {
      setMessageType("error");
      setMessage(
        "The request could not be saved. Please check your browser storage.",
      );
    }
  };

  return (
    <div className="curator-wallet-page">
      <header className="curator-wallet-header">
        <Link to="/curator" className="curator-wallet-back">
          ← Back to Dashboard
        </Link>

        <div className="curator-wallet-brand">ÉLAN HOMES</div>
      </header>

      <main className="curator-wallet-container">
        <section className="curator-wallet-hero">
          <span className="curator-wallet-eyebrow">
            CURATOR FINANCIAL CENTRE
          </span>

          <h1>My Wallet</h1>

          <p>
            Track your commissions, monitor your earnings and request M-Pesa
            withdrawals from your eligible balance.
          </p>
        </section>

        <section className="curator-wallet-summary">
          <article className="curator-wallet-balance-card">
            <span>Available to Withdraw</span>
            <h2>{formatCurrency(availableBalance)}</h2>
            <p>Your confirmed and eligible commission balance</p>
          </article>

          <article className="curator-wallet-stat">
            <span>Pending Earnings</span>
            <h3>{formatCurrency(pendingEarnings)}</h3>
            <p>Awaiting verification and settlement</p>
          </article>

          <article className="curator-wallet-stat">
            <span>Total Withdrawn</span>
            <h3>{formatCurrency(totalWithdrawn)}</h3>
            <p>Successfully paid commissions</p>
          </article>
        </section>

        <div className="curator-wallet-notice">
          <strong>Connected earnings preview</strong>

          <p>
            Wallet balances are calculated from the commission records on your
            Earnings page and your withdrawal history. These are browser-based
            demonstration records, not verified payments. Real commission
            approval and M-Pesa payouts require secure backend integration.
          </p>
        </div>

        <section className="curator-wallet-content">
          <div className="curator-wallet-withdraw">
            <div className="curator-wallet-section-heading">
              <span>MPESA PAYOUT</span>
              <h2>Request a Withdrawal</h2>

              <p>
                Withdraw eligible commission earnings to your registered M-Pesa
                number.
              </p>
            </div>

            <form onSubmit={handleWithdrawalRequest}>
              <label htmlFor="wallet-phone">M-Pesa Phone Number</label>

              <input
                id="wallet-phone"
                type="tel"
                placeholder="2547XXXXXXXX"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
                required
              />

              <label htmlFor="wallet-amount">Withdrawal Amount (KES)</label>

              <input
                id="wallet-amount"
                type="number"
                min="1"
                max={availableBalance}
                step="1"
                placeholder="Enter amount"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />

              {message && (
                <div
                  className={`curator-wallet-message ${messageType}`}
                  role="status"
                  aria-live="polite"
                >
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={availableBalance <= 0}
                className="curator-wallet-submit"
              >
                Request M-Pesa Withdrawal
              </button>

              <small>
                Withdrawal requests are subject to account verification and
                payout approval.
              </small>
            </form>
          </div>

          <div className="curator-wallet-information">
            <span>HOW IT WORKS</span>
            <h2>Your Earnings, Made Simple</h2>

            <div className="curator-wallet-step">
              <span>01</span>

              <div>
                <h3>Earn Commission</h3>
                <p>
                  Earn commission when an eligible booking or property
                  transaction is completed and verified.
                </p>
              </div>
            </div>

            <div className="curator-wallet-step">
              <span>02</span>

              <div>
                <h3>Balance Confirmation</h3>
                <p>
                  Your eligible commission appears in your available wallet
                  balance after verification.
                </p>
              </div>
            </div>

            <div className="curator-wallet-step">
              <span>03</span>

              <div>
                <h3>Receive M-Pesa Payment</h3>
                <p>
                  Submit a withdrawal request and receive payment after approval
                  and processing.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="curator-wallet-history">
          <div className="curator-wallet-section-heading">
            <span>TRANSACTION RECORDS</span>
            <h2>Withdrawal History</h2>

            <p>
              Review your M-Pesa withdrawal requests and their payment status.
            </p>
          </div>

          {withdrawals.length === 0 ? (
            <div className="curator-wallet-empty">
              <div className="curator-wallet-empty-icon">KSh</div>

              <h3>No withdrawals yet</h3>

              <p>
                Your M-Pesa withdrawal requests and payment records will appear
                here.
              </p>
            </div>
          ) : (
            <div className="curator-wallet-table-wrap">
              <table className="curator-wallet-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>M-Pesa Number</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Receipt</th>
                    <th>Date Requested</th>
                  </tr>
                </thead>

                <tbody>
                  {withdrawals.map((item, index) => (
                    <tr
                      key={item.id || item.reference || `withdrawal-${index}`}
                    >
                      <td>{item.id || item.reference || "—"}</td>
                      <td>{item.phone || "—"}</td>
                      <td>{formatCurrency(item.amount)}</td>

                      <td>
                        <span
                          className={`curator-wallet-status ${getStatusClass(
                            item.status,
                          )}`}
                        >
                          {item.status || "Requested"}
                        </span>
                      </td>

                      <td>{item.receiptNumber || "—"}</td>
                      <td>{formatDate(item.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="curator-wallet-footer">
          <p>ÉLAN HOMES Curator Wallet · Commission and payout records</p>
        </footer>
      </main>
    </div>
  );
}

export default CuratorWallet;
