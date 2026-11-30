import { useMemo, useState } from "react";
import { payrollDepartments, payrollRecords } from "./payrollData";
import "./PayrollDashboard.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount || 0);

function PayrollDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState("November 2026");
  const [selectedDepartment, setSelectedDepartment] = useState("all");

  const periods = [...new Set(payrollRecords.map((record) => record.period))];

  const filteredRecords = useMemo(() => {
    return payrollRecords.filter((record) => {
      const matchesPeriod = record.period === selectedPeriod;
      const matchesDepartment =
        selectedDepartment === "all" ||
        record.departmentId === selectedDepartment;

      return matchesPeriod && matchesDepartment;
    });
  }, [selectedPeriod, selectedDepartment]);

  const totals = useMemo(() => {
    return filteredRecords.reduce(
      (result, record) => {
        result.gross += record.grossSalary;
        result.deductions += record.deductions;
        result.net += record.netSalary;

        if (record.paymentStatus === "paid") {
          result.paid += record.netSalary;
          result.paidCount += 1;
        } else {
          result.outstanding += record.netSalary;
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

  const departmentSummary = payrollDepartments.map((department) => {
    const records = payrollRecords.filter(
      (record) =>
        record.period === selectedPeriod &&
        record.departmentId === department.id,
    );

    return {
      ...department,
      employeeCount: records.length,
      gross: records.reduce((sum, record) => sum + record.grossSalary, 0),
      net: records.reduce((sum, record) => sum + record.netSalary, 0),
      paid: records
        .filter((record) => record.paymentStatus === "paid")
        .reduce((sum, record) => sum + record.netSalary, 0),
      outstanding: records
        .filter((record) => record.paymentStatus === "outstanding")
        .reduce((sum, record) => sum + record.netSalary, 0),
    };
  });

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

        <div className="payroll-demo-label">DEMONSTRATION DATA</div>
      </div>

      {/* FILTERS */}

      <div className="payroll-filters">
        <div>
          <label htmlFor="payroll-period">Payroll period</label>
          <select
            id="payroll-period"
            value={selectedPeriod}
            onChange={(event) => setSelectedPeriod(event.target.value)}
          >
            {periods.map((period) => (
              <option key={period} value={period}>
                {period}
              </option>
            ))}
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
            {payrollDepartments.map((department) => (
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
          <h3>{formatCurrency(totals.gross)}</h3>
          <small>Before deductions</small>
        </article>

        <article className="payroll-summary-card">
          <span>Total Deductions</span>
          <h3>{formatCurrency(totals.deductions)}</h3>
          <small>Recorded deductions</small>
        </article>

        <article className="payroll-summary-card">
          <span>Net Payroll</span>
          <h3>{formatCurrency(totals.net)}</h3>
          <small>Employee take-home salaries</small>
        </article>

        <article className="payroll-summary-card">
          <span>Salary Paid</span>
          <h3>{formatCurrency(totals.paid)}</h3>
          <small>{totals.paidCount} payment records</small>
        </article>

        <article className="payroll-summary-card outstanding">
          <span>Outstanding Salaries</span>
          <h3>{formatCurrency(totals.outstanding)}</h3>
          <small>{totals.outstandingCount} unpaid records</small>
        </article>

        <article className="payroll-summary-card">
          <span>Employees on Payroll</span>
          <h3>{filteredRecords.length}</h3>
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
                  <td>{formatCurrency(department.gross)}</td>
                  <td>{formatCurrency(department.net)}</td>
                  <td className="payroll-paid">
                    {formatCurrency(department.paid)}
                  </td>
                  <td className="payroll-outstanding">
                    {formatCurrency(department.outstanding)}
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
                const department = payrollDepartments.find(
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
                    <td>{formatCurrency(record.grossSalary)}</td>
                    <td>{formatCurrency(record.deductions)}</td>
                    <td>{formatCurrency(record.netSalary)}</td>
                    <td>
                      <span
                        className={`payroll-status ${record.paymentStatus}`}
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
                  No payroll records found for this selection.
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
          Frontend demonstration only. No actual salaries are paid or employee
          records changed by this page.
        </small>
      </div>
    </section>
  );
}

export default PayrollDashboard;
