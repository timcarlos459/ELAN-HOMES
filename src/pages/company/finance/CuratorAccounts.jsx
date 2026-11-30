import { useMemo, useState } from "react";
import "./CuratorAccounts.css";

const initialCurators = [
  {
    id: "CUR001",
    name: "Demo Curator One",
    email: "curator1@example.com",
    transactions: 8,
    totalEarned: 185000,
    totalPaid: 125000,
    pending: 60000,
    status: "Active",
  },
  {
    id: "CUR002",
    name: "Demo Curator Two",
    email: "curator2@example.com",
    transactions: 5,
    totalEarned: 120000,
    totalPaid: 90000,
    pending: 30000,
    status: "Active",
  },
  {
    id: "CUR003",
    name: "Demo Curator Three",
    email: "curator3@example.com",
    transactions: 4,
    totalEarned: 95000,
    totalPaid: 95000,
    pending: 0,
    status: "Active",
  },
  {
    id: "CUR004",
    name: "Demo Curator Four",
    email: "curator4@example.com",
    transactions: 3,
    totalEarned: 75000,
    totalPaid: 25000,
    pending: 50000,
    status: "Active",
  },
];

const initialPayments = [
  {
    id: "PAY001",
    curatorId: "CUR001",
    date: "2026-11-20",
    amount: 50000,
    reference: "DEMO-MPESA-001",
    status: "Paid",
  },
  {
    id: "PAY002",
    curatorId: "CUR002",
    date: "2026-11-22",
    amount: 40000,
    reference: "DEMO-MPESA-002",
    status: "Paid",
  },
  {
    id: "PAY003",
    curatorId: "CUR003",
    date: "2026-11-24",
    amount: 95000,
    reference: "DEMO-MPESA-003",
    status: "Paid",
  },
];

const formatCurrency = (amount) =>
  `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;

const CuratorAccounts = () => {
  const [curators, setCurators] = useState(initialCurators);
  const [payments, setPayments] = useState(initialPayments);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedCurator, setSelectedCurator] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    date: "",
    amount: "",
    reference: "",
  });

  const filteredCurators = useMemo(() => {
    return curators.filter((curator) => {
      const matchesSearch = [curator.id, curator.name, curator.email]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || curator.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [curators, search, statusFilter]);

  const totals = useMemo(() => {
    return {
      curators: curators.length,
      earned: curators.reduce((sum, curator) => sum + curator.totalEarned, 0),
      paid: curators.reduce((sum, curator) => sum + curator.totalPaid, 0),
      pending: curators.reduce((sum, curator) => sum + curator.pending, 0),
    };
  }, [curators]);

  const curatorPayments = selectedCurator
    ? payments.filter((payment) => payment.curatorId === selectedCurator.id)
    : [];

  const openCurator = (curator) => {
    setSelectedCurator(curator);
    setShowPaymentForm(false);
    setPaymentForm({
      date: "",
      amount: "",
      reference: "",
    });
  };

  const recordPayment = (event) => {
    event.preventDefault();

    if (
      !selectedCurator ||
      !paymentForm.date ||
      !paymentForm.amount ||
      !paymentForm.reference.trim()
    ) {
      window.alert("Please complete all payment fields.");
      return;
    }

    const amount = Number(paymentForm.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      window.alert("Enter a valid payment amount.");
      return;
    }

    if (amount > selectedCurator.pending) {
      window.alert(
        "The payment cannot exceed the curator's outstanding balance.",
      );
      return;
    }

    const duplicate = payments.some(
      (payment) =>
        payment.reference.toLowerCase() ===
        paymentForm.reference.trim().toLowerCase(),
    );

    if (duplicate) {
      window.alert("This payment reference already exists.");
      return;
    }

    const confirmed = window.confirm(
      "Add this demonstration payment record? This does not transfer money or verify an actual payment.",
    );

    if (!confirmed) return;

    const newPayment = {
      id: `PAY${String(Date.now()).slice(-6)}`,
      curatorId: selectedCurator.id,
      date: paymentForm.date,
      amount,
      reference: paymentForm.reference.trim(),
      status: "Recorded - Unverified",
    };

    setPayments((previous) => [newPayment, ...previous]);

    const updatedCurator = {
      ...selectedCurator,
      totalPaid: selectedCurator.totalPaid + amount,
      pending: selectedCurator.pending - amount,
    };

    setCurators((previous) =>
      previous.map((curator) =>
        curator.id === selectedCurator.id ? updatedCurator : curator,
      ),
    );

    setSelectedCurator(updatedCurator);
    setPaymentForm({
      date: "",
      amount: "",
      reference: "",
    });
    setShowPaymentForm(false);

    window.alert(
      "Demonstration payment record added. Actual payment verification is still required.",
    );
  };

  return (
    <div className="curator-accounts-page">
      <div className="curator-accounts-heading">
        <div>
          <span>CURATOR COMMISSION MANAGEMENT</span>
          <h2>Individual Curator Accounts</h2>
          <p>
            Monitor curator earnings, payment history and outstanding commission
            balances.
          </p>
        </div>
      </div>

      <div className="curator-accounts-stats">
        <div className="curator-account-stat">
          <span>Registered Curators</span>
          <h3>{totals.curators}</h3>
          <small>Linked curator records</small>
        </div>

        <div className="curator-account-stat">
          <span>Total Commissions Earned</span>
          <h3>{formatCurrency(totals.earned)}</h3>
          <small>Recorded earnings</small>
        </div>

        <div className="curator-account-stat">
          <span>Total Payments Recorded</span>
          <h3>{formatCurrency(totals.paid)}</h3>
          <small>Includes demonstration payments</small>
        </div>

        <div className="curator-account-stat">
          <span>Outstanding Commissions</span>
          <h3>{formatCurrency(totals.pending)}</h3>
          <small>Awaiting payment</small>
        </div>
      </div>

      {selectedCurator ? (
        <section className="curator-account-details">
          <button
            type="button"
            className="curator-account-back"
            onClick={() => {
              setSelectedCurator(null);
              setShowPaymentForm(false);
            }}
          >
            ← Back to Curator Accounts
          </button>

          <div className="curator-detail-heading">
            <div>
              <span>INDIVIDUAL FINANCIAL STATEMENT</span>
              <h3>{selectedCurator.name}</h3>
              <p>
                {selectedCurator.id} · {selectedCurator.email}
              </p>
            </div>

            <span className="curator-account-active">
              {selectedCurator.status}
            </span>
          </div>

          <div className="curator-detail-stats">
            <div>
              <span>Total Earned</span>
              <strong>{formatCurrency(selectedCurator.totalEarned)}</strong>
            </div>

            <div>
              <span>Total Paid</span>
              <strong>{formatCurrency(selectedCurator.totalPaid)}</strong>
            </div>

            <div>
              <span>Outstanding</span>
              <strong>{formatCurrency(selectedCurator.pending)}</strong>
            </div>

            <div>
              <span>Transactions</span>
              <strong>{selectedCurator.transactions}</strong>
            </div>
          </div>

          <div className="curator-payment-heading">
            <div>
              <span>PAYMENT HISTORY</span>
              <h3>Commission Payments</h3>
            </div>

            <button
              type="button"
              className="curator-account-primary"
              onClick={() => setShowPaymentForm((previous) => !previous)}
              disabled={selectedCurator.pending <= 0}
            >
              {showPaymentForm ? "Close Form" : "+ Record Payment"}
            </button>
          </div>

          {showPaymentForm && (
            <form className="curator-payment-form" onSubmit={recordPayment}>
              <h4>Record Curator Payment</h4>

              <div className="curator-payment-form-grid">
                <label>
                  Payment Date
                  <input
                    type="date"
                    value={paymentForm.date}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        date: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Amount (KSh)
                  <input
                    type="number"
                    min="1"
                    max={selectedCurator.pending}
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
                  Payment Reference
                  <input
                    type="text"
                    placeholder="M-Pesa or bank reference"
                    value={paymentForm.reference}
                    onChange={(event) =>
                      setPaymentForm((previous) => ({
                        ...previous,
                        reference: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
              </div>

              <p className="curator-payment-balance">
                Outstanding balance: {formatCurrency(selectedCurator.pending)}
              </p>

              <button type="submit" className="curator-account-primary">
                Save Demonstration Payment
              </button>
            </form>
          )}

          <div className="curator-payment-table-wrapper">
            <table className="curator-payment-table">
              <thead>
                <tr>
                  <th>Payment Reference</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {curatorPayments.length > 0 ? (
                  curatorPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <strong>{payment.reference}</strong>
                        <small>{payment.id}</small>
                      </td>
                      <td>{payment.date}</td>
                      <td>{formatCurrency(payment.amount)}</td>
                      <td>
                        <span
                          className={`curator-payment-status ${
                            payment.status === "Paid" ? "paid" : "unverified"
                          }`}
                        >
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="curator-payment-empty">
                      No payment records available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="curator-account-note">
            <strong>Payment verification</strong>
            <p>
              A recorded payment is not proof that money was transferred.
              Finance must match the payment reference against verified bank or
              M-Pesa evidence before marking it as paid.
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
              placeholder="Search curator name, ID or email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All curators</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="curator-account-table-wrapper">
            <table className="curator-account-table">
              <thead>
                <tr>
                  <th>Curator</th>
                  <th>Transactions</th>
                  <th>Total Earned</th>
                  <th>Total Paid</th>
                  <th>Outstanding</th>
                  <th>Status</th>
                  <th>Statement</th>
                </tr>
              </thead>

              <tbody>
                {filteredCurators.length > 0 ? (
                  filteredCurators.map((curator) => (
                    <tr key={curator.id}>
                      <td>
                        <strong>{curator.name}</strong>
                        <small>
                          {curator.id} · {curator.email}
                        </small>
                      </td>
                      <td>{curator.transactions}</td>
                      <td>{formatCurrency(curator.totalEarned)}</td>
                      <td>{formatCurrency(curator.totalPaid)}</td>
                      <td>
                        <strong>{formatCurrency(curator.pending)}</strong>
                      </td>
                      <td>
                        <span className="curator-account-active">
                          {curator.status}
                        </span>
                      </td>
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
                    <td colSpan="7" className="curator-payment-empty">
                      No matching curator accounts found.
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
          These are fictional demonstration records. The live system will
          retrieve curator identities and earnings from the existing Curator
          Dashboard. Authorised Finance updates will synchronise with the
          curator's own statement after backend integration.
        </p>
      </div>

      <div className="curator-account-demo">
        Demonstration only — recording a payment here does not transfer money,
        verify a payment or update a real curator account.
      </div>
    </div>
  );
};

export default CuratorAccounts;
