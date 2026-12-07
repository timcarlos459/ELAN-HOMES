import { useMemo, useState } from "react";
import { payrollDepartments, payrollRecords } from "./payrollData";
import "./PayrollDashboard.css";

const records = Array.isArray(payrollRecords) ? payrollRecords : [];
const departments = Array.isArray(payrollDepartments) ? payrollDepartments : [];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const getAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
};

function PayrollDashboard() {
  const periods = useMemo(() => {
    return [
      ...new Set(
        records
          .map((record) => record.period)
          .filter((period) => typeof period === "string" && period.trim()),
      ),
    ].sort((a, b) => {
      const dateA = Date.parse(`1 ${a}`);
      const dateB = Date.parse(`1 ${b}`);

      if (Number.isNaN(dateA) || Number.isNaN(dateB)) {
        return b.localeCompare(a);
      }

      return dateB - dateA;
    });
  }, []);

  const [selectedPeriod, setSelectedPeriod] = useState(() => periods[0] || "");
  const [selectedDepartment, setSelectedDepartment] = useState("all");

  const activePeriod = periods.includes(selectedPeriod)
    ? selectedPeriod
    : periods[0] || "";

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesPeriod = record.period === activePeriod;
      const matchesDepartment =
        selectedDepartment === "all" ||
        record.departmentId === selectedDepartment;

      return matchesPeriod && matchesDepartment;
    });
  }, [activePeriod, selectedDepartment]);

  const totals = useMemo(() => {
    return filteredRecords.reduce(
      (result, record) => {
        const gross = getAmount(record.grossSalary);
        const deductions = getAmount(record.deductions);
        const net = getAmount(record.netSalary);

        result.gross += gross;
        result.deductions += deductions;
        result.net += net;

        if (record.paymentStatus === "paid") {
          result.paid += net;
          result.paidCount += 1;
        } else {
          result.outstanding += net;
          result.outstandingCount += 1;
        }

        return result;
      },
      {
        gross: 0,
        deductions: 0,
        net: 0,
        paid: 0,
        outstanding: 0,
        paidCount: 0,
        outstandingCount: 0,
      },
    );
  }, [filteredRecords]);

  const departmentSummary = useMemo(() => {
    return departments.map((department) => {
      const departmentRecords = records.filter(
        (record) =>
          record.period === activePeriod &&
          record.departmentId === department.id,
      );

      return {
        ...department,
        employeeCount: departmentRecords.length,
        gross: departmentRecords.reduce(
          (sum, record) => sum + getAmount(record.grossSalary),
          0,
        ),
        net: departmentRecords.reduce(
          (sum, record) => sum + getAmount(record.netSalary),
          0,
        ),
        paid: departmentRecords
          .filter((record) => record.paymentStatus === "paid")
          .reduce((sum, record) => sum + getAmount(record.netSalary), 0),
        outstanding: departmentRecords
          .filter((record) => record.paymentStatus !== "paid")
          .reduce((sum, record) => sum + getAmount(record.netSalary), 0),
      };
    });
  }, [activePeriod]);

  const hasPayrollRecords = filteredRecords.length > 0;

  return (
    <section className="payroll-dashboard">
      <div className="payroll-page-heading">
        <div>
          <span>FINANCE & ACCOUNTS / PAYROLL</span>
          <h2>Staff Payroll & Department Salaries</h2>
          <p>
            Monitor employee salaries, departmental payroll costs, deductions
            and payment status.
          </p>
        </div>
      </div>

      {/* FILTERS */}

      <div className="payroll-filters">
        <div>
          <label htmlFor="payroll-period">Payroll period</label>
          <select
            id="payroll-period"
            value={activePeriod}
            disabled={periods.length === 0}
            onChange={(event) => setSelectedPeriod(event.target.value)}
          >
            {periods.length > 0 ? (
              periods.map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))
            ) : (
              <option value="">No payroll periods available</option>
            )}
          </select>
        </div>

        <div>
          <label htmlFor="payroll-department">Department</label>
          <select
            id="payroll-department"
            value={selectedDepartment}
            onChange={(event) => setSelectedDepartment(event.target.value)}
          >
            <option value="all">All Departments</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* PAYROLL SUMMARY */}

      <div className="payroll-summary-grid">
        <article className="payroll-summary-card">
          <span>Total Gross Salary</span>
          <h3>{hasPayrollRecords ? formatCurrency(totals.gross) : "—"}</h3>
          <small>Before deductions</small>
        </article>

        <article className="payroll-summary-card">
          <span>Total Deductions</span>
          <h3>{hasPayrollRecords ? formatCurrency(totals.deductions) : "—"}</h3>
          <small>Recorded deductions</small>
        </article>

        <article className="payroll-summary-card">
          <span>Net Payroll</span>
          <h3>{hasPayrollRecords ? formatCurrency(totals.net) : "—"}</h3>
          <small>Employee take-home salaries</small>
        </article>

        <article className="payroll-summary-card">
          <span>Salary Paid</span>
          <h3>{hasPayrollRecords ? formatCurrency(totals.paid) : "—"}</h3>
          <small>
            {hasPayrollRecords
              ? `${totals.paidCount} payment records`
              : "No records"}
          </small>
        </article>

        <article className="payroll-summary-card outstanding">
          <span>Outstanding Salaries</span>
          <h3>
            {hasPayrollRecords ? formatCurrency(totals.outstanding) : "—"}
          </h3>
          <small>
            {hasPayrollRecords
              ? `${totals.outstandingCount} outstanding records`
              : "No records"}
          </small>
        </article>

        <article className="payroll-summary-card">
          <span>Employees on Payroll</span>
          <h3>{hasPayrollRecords ? filteredRecords.length : "—"}</h3>
          <small>Records in selected period</small>
        </article>
      </div>

      {/* DEPARTMENT SUMMARY */}

      <div className="payroll-section-heading">
        <div>
          <span>DEPARTMENT BREAKDOWN</span>
          <h3>Payroll by Department</h3>
          <p>Salary expenditure and payment position for each department.</p>
        </div>
      </div>

      <div className="payroll-department-table-wrapper">
        <table className="payroll-table">
          <thead>
            <tr>
              <th>Department</th>
              <th>Employees</th>
              <th>Gross Salary</th>
              <th>Net Salary</th>
              <th>Paid</th>
              <th>Outstanding</th>
            </tr>
          </thead>

          <tbody>
            {departmentSummary
              .filter(
                (department) =>
                  selectedDepartment === "all" ||
                  department.id === selectedDepartment,
              )
              .map((department) => (
                <tr key={department.id}>
                  <td>{department.name}</td>
                  <td>{department.employeeCount}</td>
                  <td>
                    {department.employeeCount
                      ? formatCurrency(department.gross)
                      : "—"}
                  </td>
                  <td>
                    {department.employeeCount
                      ? formatCurrency(department.net)
                      : "—"}
                  </td>
                  <td className="payroll-paid">
                    {department.employeeCount
                      ? formatCurrency(department.paid)
                      : "—"}
                  </td>
                  <td className="payroll-outstanding">
                    {department.employeeCount
                      ? formatCurrency(department.outstanding)
                      : "—"}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* EMPLOYEE RECORDS */}

      <div className="payroll-section-heading">
        <div>
          <span>INDIVIDUAL SALARY RECORDS</span>
          <h3>Employee Payroll Details</h3>
          <p>Review individual salary amounts and their payment status.</p>
        </div>
      </div>

      <div className="payroll-department-table-wrapper">
        <table className="payroll-table employee-payroll-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Position</th>
              <th>Gross</th>
              <th>Deductions</th>
              <th>Net Salary</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {filteredRecords.length > 0 ? (
              filteredRecords.map((record) => {
                const department = departments.find(
                  (item) => item.id === record.departmentId,
                );

                return (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.employeeName}</strong>
                      <small>{record.employeeReference}</small>
                    </td>
                    <td>{department?.name || "Unassigned"}</td>
                    <td>{record.position}</td>
                    <td>{formatCurrency(getAmount(record.grossSalary))}</td>
                    <td>{formatCurrency(getAmount(record.deductions))}</td>
                    <td>{formatCurrency(getAmount(record.netSalary))}</td>
                    <td>
                      <span
                        className={`payroll-status ${
                          record.paymentStatus === "paid"
                            ? "paid"
                            : "outstanding"
                        }`}
                      >
                        {record.paymentStatus === "paid"
                          ? "Paid"
                          : "Outstanding"}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="7" className="payroll-empty">
                  No payroll records available. Employee salary records will
                  appear here once genuine payroll information is added.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* GOVERNANCE */}

      <div className="payroll-governance">
        <strong>Payroll approval and record protection</strong>
        <p>
          Payroll changes, salary adjustments and payment approvals must follow
          the company's approval structure. The Company Director provides
          oversight, while the CEO retains final authority. Payment history must
          be preserved for audit purposes.
        </p>
        <small>
          Payroll records are not yet connected to a verified employee or
          payment system. Displayed payment statuses must not be treated as
          proof of actual salary payment.
        </small>
      </div>
    </section>
  );
}

export default PayrollDashboard;
