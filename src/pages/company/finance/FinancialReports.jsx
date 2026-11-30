import { useMemo, useState } from "react";
import "./FinancialReports.css";

const initialReports = [
  {
    id: 1,
    period: "November 2026",
    income: 485000,
    expenses: 172000,
    curatorPayments: 95000,
    payroll: 125000,
    budget: 250000,
    category: "Monthly",
  },
  {
    id: 2,
    period: "October 2026",
    income: 420000,
    expenses: 158000,
    curatorPayments: 82000,
    payroll: 120000,
    budget: 240000,
    category: "Monthly",
  },
  {
    id: 3,
    period: "September 2026",
    income: 390000,
    expenses: 145000,
    curatorPayments: 76000,
    payroll: 118000,
    budget: 230000,
    category: "Monthly",
  },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const FinancialReports = () => {
  const [reports] = useState(() => {
    try {
      const saved = localStorage.getItem("elanFinanceReports");

      if (!saved) return initialReports;

      const parsed = JSON.parse(saved);

      return Array.isArray(parsed) ? parsed : initialReports;
    } catch (error) {
      console.error("Unable to load financial reports:", error);
      return initialReports;
    }
  });

  const [periodFilter, setPeriodFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesPeriod =
        periodFilter === "All" || report.category === periodFilter;

      const matchesSearch = String(report.period || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesPeriod && matchesSearch;
    });
  }, [reports, periodFilter, search]);

  const totals = useMemo(() => {
    return filteredReports.reduce(
      (result, report) => ({
        income: result.income + Number(report.income || 0),
        expenses: result.expenses + Number(report.expenses || 0),
        curatorPayments:
          result.curatorPayments + Number(report.curatorPayments || 0),
        payroll: result.payroll + Number(report.payroll || 0),
        budget: result.budget + Number(report.budget || 0),
      }),
      {
        income: 0,
        expenses: 0,
        curatorPayments: 0,
        payroll: 0,
        budget: 0,
      },
    );
  }, [filteredReports]);

  const netResult = totals.income - totals.expenses;

  const exportCSV = () => {
    const headings = [
      "Reporting Period",
      "Company Income",
      "Company Expenses",
      "Curator Payments",
      "Staff Payroll",
      "Department Budget",
      "Net Result",
    ];

    const rows = filteredReports.map((report) => [
      report.period || "",
      Number(report.income || 0),
      Number(report.expenses || 0),
      Number(report.curatorPayments || 0),
      Number(report.payroll || 0),
      Number(report.budget || 0),
      Number(report.income || 0) - Number(report.expenses || 0),
    ]);

    const csv = [headings, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "elan-homes-financial-reports.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="financial-reports">
      <div className="financial-reports-heading">
        <div>
          <span>FINANCIAL PERFORMANCE</span>
          <h2>Financial Reports</h2>
          <p>
            Review company income, expenditure, payroll, curator payments and
            departmental budgets.
          </p>
        </div>

        <button type="button" onClick={exportCSV}>
          ↓ Export CSV
        </button>
      </div>

      <div className="financial-reports-notice">
        <strong>Demonstration financial data</strong>
        <p>
          These figures are sample records for the frontend development stage.
          They are not verified company accounts or actual financial results.
        </p>
      </div>

      <div className="financial-report-filters">
        <input
          type="search"
          placeholder="Search reporting period..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={periodFilter}
          onChange={(event) => setPeriodFilter(event.target.value)}
        >
          <option value="All">All report types</option>
          <option value="Monthly">Monthly reports</option>
          <option value="Annual">Annual reports</option>
        </select>
      </div>

      <div className="financial-report-summary">
        <div className="financial-report-card">
          <span>Total Company Income</span>
          <h3>{formatCurrency(totals.income)}</h3>
          <small>For selected reports</small>
        </div>

        <div className="financial-report-card">
          <span>Total Expenses</span>
          <h3>{formatCurrency(totals.expenses)}</h3>
          <small>Recorded expenditure</small>
        </div>

        <div className="financial-report-card">
          <span>Net Financial Result</span>
          <h3 className={netResult < 0 ? "negative" : "positive"}>
            {formatCurrency(netResult)}
          </h3>
          <small>Income minus expenses</small>
        </div>

        <div className="financial-report-card">
          <span>Curator Payments</span>
          <h3>{formatCurrency(totals.curatorPayments)}</h3>
          <small>Recorded curator payments</small>
        </div>
      </div>

      <div className="financial-report-section">
        <div className="financial-report-section-heading">
          <div>
            <span>FINANCIAL RECORDS</span>
            <h3>Reporting Periods</h3>
          </div>

          <small>{filteredReports.length} reports</small>
        </div>

        {filteredReports.length === 0 ? (
          <div className="financial-report-empty">
            No reports match your search.
          </div>
        ) : (
          <div className="financial-report-table-wrap">
            <table className="financial-report-table">
              <thead>
                <tr>
                  <th>Reporting Period</th>
                  <th>Income</th>
                  <th>Expenses</th>
                  <th>Curator Payments</th>
                  <th>Staff Payroll</th>
                  <th>Department Budget</th>
                  <th>Net Result</th>
                </tr>
              </thead>

              <tbody>
                {filteredReports.map((report) => {
                  const result =
                    Number(report.income || 0) - Number(report.expenses || 0);

                  return (
                    <tr key={report.id}>
                      <td>
                        <strong>{report.period}</strong>
                        <small>{report.category} report</small>
                      </td>
                      <td>{formatCurrency(report.income)}</td>
                      <td>{formatCurrency(report.expenses)}</td>
                      <td>{formatCurrency(report.curatorPayments)}</td>
                      <td>{formatCurrency(report.payroll)}</td>
                      <td>{formatCurrency(report.budget)}</td>
                      <td className={result < 0 ? "negative" : "positive"}>
                        {formatCurrency(result)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="financial-report-section">
        <div className="financial-report-section-heading">
          <div>
            <span>DEPARTMENTAL ACCOUNTABILITY</span>
            <h3>Financial Breakdown</h3>
          </div>
        </div>

        <div className="financial-report-breakdown">
          <div>
            <span>Staff Payroll</span>
            <strong>{formatCurrency(totals.payroll)}</strong>
          </div>

          <div>
            <span>Curator Payments</span>
            <strong>{formatCurrency(totals.curatorPayments)}</strong>
          </div>

          <div>
            <span>Department Budgets</span>
            <strong>{formatCurrency(totals.budget)}</strong>
          </div>

          <div>
            <span>Net Financial Result</span>
            <strong className={netResult < 0 ? "negative" : "positive"}>
              {formatCurrency(netResult)}
            </strong>
          </div>
        </div>
      </div>

      <div className="financial-reports-footer">
        Financial reports should be reviewed by Finance & Accounts, overseen by
        the Company Director and submitted to the CEO for final authority where
        required.
      </div>
    </div>
  );
};

export default FinancialReports;
