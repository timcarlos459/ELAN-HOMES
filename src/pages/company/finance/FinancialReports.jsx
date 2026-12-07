import { useEffect, useMemo, useState } from "react";
import "./FinancialReports.css";

const STORAGE_KEY = "elanFinanceReports";
const UPDATE_EVENT = "elanFinanceReportsUpdated";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const readReports = () => {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) return [];

  const parsed = JSON.parse(saved);

  if (!Array.isArray(parsed)) {
    throw new Error("Financial report records are invalid.");
  }

  return parsed.filter(
    (report) =>
      report &&
      report.id !== undefined &&
      typeof report.period === "string" &&
      ["Monthly", "Annual"].includes(report.category) &&
      ["income", "expenses", "curatorPayments", "payroll", "budget"].every(
        (field) =>
          report[field] === undefined ||
          (Number.isFinite(Number(report[field])) &&
            Number(report[field]) >= 0),
      ),
  );
};

const FinancialReports = () => {
  const [reports, setReports] = useState([]);
  const [storageError, setStorageError] = useState(false);
  const [periodFilter, setPeriodFilter] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const loadReports = () => {
      try {
        setReports(readReports());
        setStorageError(false);
      } catch (error) {
        console.error("Unable to load financial reports:", error);
        setReports([]);
        setStorageError(true);
      }
    };

    loadReports();

    window.addEventListener(UPDATE_EVENT, loadReports);
    window.addEventListener("storage", loadReports);

    return () => {
      window.removeEventListener(UPDATE_EVENT, loadReports);
      window.removeEventListener("storage", loadReports);
    };
  }, []);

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

  const hasReports = filteredReports.length > 0;
  const netResult = totals.income - totals.expenses;

  const exportCSV = () => {
    if (!hasReports || storageError) return;

    const headings = [
      "Reporting Period",
      "Company Income",
      "Company Expenses",
      "Curator Payments",
      "Staff Payroll",
      "Department Budget",
      "Net Result",
    ];

    const escapeCSV = (value) => {
      const safeValue = String(value ?? "");

      // Prevent spreadsheet formula injection.
      const protectedValue = /^[\s]*[=+\-@]/.test(safeValue)
        ? `'${safeValue}`
        : safeValue;

      return `"${protectedValue.replace(/"/g, '""')}"`;
    };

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
      .map((row) => row.map(escapeCSV).join(","))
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

  const displayTotal = (value) => (hasReports ? formatCurrency(value) : "—");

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

        <button
          type="button"
          onClick={exportCSV}
          disabled={!hasReports || storageError}
        >
          ↓ Export CSV
        </button>
      </div>

      <div className="financial-reports-notice">
        <strong>Financial reporting status</strong>
        <p>
          Reports are displayed from records available in this browser. Figures
          are not independently verified, and this local frontend prototype does
          not replace official company accounts.
        </p>
      </div>

      {storageError && (
        <div
          className="financial-report-message financial-report-error"
          role="alert"
        >
          Financial report records could not be read. Check the saved data
          before continuing. Existing records have not been overwritten.
        </div>
      )}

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
          <h3>{displayTotal(totals.income)}</h3>
          <small>For selected reports</small>
        </div>

        <div className="financial-report-card">
          <span>Total Expenses</span>
          <h3>{displayTotal(totals.expenses)}</h3>
          <small>Recorded expenditure</small>
        </div>

        <div className="financial-report-card">
          <span>Net Financial Result</span>
          <h3 className={netResult < 0 ? "negative" : "positive"}>
            {displayTotal(netResult)}
          </h3>
          <small>Income minus expenses</small>
        </div>

        <div className="financial-report-card">
          <span>Curator Payments</span>
          <h3>{displayTotal(totals.curatorPayments)}</h3>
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

        {!hasReports ? (
          <div className="financial-report-empty">
            {storageError
              ? "Reports are unavailable until the saved records can be read."
              : "No financial reports have been recorded yet."}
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
            <strong>{displayTotal(totals.payroll)}</strong>
          </div>

          <div>
            <span>Curator Payments</span>
            <strong>{displayTotal(totals.curatorPayments)}</strong>
          </div>

          <div>
            <span>Department Budgets</span>
            <strong>{displayTotal(totals.budget)}</strong>
          </div>

          <div>
            <span>Net Financial Result</span>
            <strong className={netResult < 0 ? "negative" : "positive"}>
              {displayTotal(netResult)}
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
