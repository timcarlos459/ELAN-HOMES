import { useMemo, useState } from "react";
import { payrollDepartments, payrollRecords } from "./payrollData";
import "./PayrollDepartments.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount || 0);

function PayrollDepartments() {
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState("all");

  const periods = [...new Set(payrollRecords.map((record) => record.period))];

  const departmentSummaries = useMemo(() => {
    return payrollDepartments.map((department) => {
      const records = payrollRecords.filter(
        (record) =>
          record.departmentId === department.id &&
          (selectedPeriod === "all" || record.period === selectedPeriod),
      );

      const paidRecords = records.filter(
        (record) => record.paymentStatus === "paid",
      );

      const outstandingRecords = records.filter(
        (record) => record.paymentStatus === "outstanding",
      );

      return {
        ...department,
        employeeCount: records.length,
        gross: records.reduce((sum, record) => sum + record.grossSalary, 0),
        deductions: records.reduce((sum, record) => sum + record.deductions, 0),
        net: records.reduce((sum, record) => sum + record.netSalary, 0),
        paid: paidRecords.reduce((sum, record) => sum + record.netSalary, 0),
        outstanding: outstandingRecords.reduce(
          (sum, record) => sum + record.netSalary,
          0,
        ),
        paidCount: paidRecords.length,
        outstandingCount: outstandingRecords.length,
        employees: records,
      };
    });
  }, [selectedPeriod]);

  const companyTotals = departmentSummaries.reduce(
    (result, department) => {
      result.employees += department.employeeCount;
      result.gross += department.gross;
      result.deductions += department.deductions;
      result.net += department.net;
      result.paid += department.paid;
      result.outstanding += department.outstanding;
      return result;
    },
    {
      employees: 0,
      gross: 0,
      deductions: 0,
      net: 0,
      paid: 0,
      outstanding: 0,
    },
  );

  const activeDepartment = departmentSummaries.find(
    (department) => department.id === selectedDepartment,
  );

  return (
    <section className="payroll-departments">
      <div className="payroll-departments-heading">
        <div>
          <span>FINANCE & ACCOUNTS / PAYROLL</span>
          <h2>Department Salary Breakdown</h2>
          <p>
            View employee numbers, salary expenditure and payment obligations
            across all eight company departments.
          </p>
        </div>

        <span className="payroll-departments-demo">DEMONSTRATION DATA</span>
      </div>

      {/* PERIOD FILTER */}

      <div className="payroll-department-period">
        <label htmlFor="department-payroll-period">Payroll period</label>

        <select
          id="department-payroll-period"
          value={selectedPeriod}
          onChange={(event) => {
            setSelectedPeriod(event.target.value);
            setSelectedDepartment(null);
          }}
        >
          <option value="all">All Available Periods</option>

          {periods.map((period) => (
            <option key={period} value={period}>
              {period}
            </option>
          ))}
        </select>
      </div>

      {/* COMPANY TOTALS */}

      <div className="payroll-department-totals">
        <article>
          <span>Total Employees</span>
          <h3>{companyTotals.employees}</h3>
        </article>

        <article>
          <span>Gross Payroll</span>
          <h3>{formatCurrency(companyTotals.gross)}</h3>
        </article>

        <article>
          <span>Net Payroll</span>
          <h3>{formatCurrency(companyTotals.net)}</h3>
        </article>

        <article>
          <span>Salary Paid</span>
          <h3>{formatCurrency(companyTotals.paid)}</h3>
        </article>

        <article className="department-outstanding-total">
          <span>Outstanding</span>
          <h3>{formatCurrency(companyTotals.outstanding)}</h3>
        </article>
      </div>

      {/* DEPARTMENT CARDS */}

      <div className="payroll-department-section-heading">
        <div>
          <span>COMPANY STRUCTURE</span>
          <h3>All Departments</h3>
          <p>
            Select a department to view its individual employee payroll records.
          </p>
        </div>
      </div>

      <div className="payroll-department-cards">
        {departmentSummaries.map((department, index) => (
          <button
            type="button"
            key={department.id}
            className={`payroll-department-card ${
              selectedDepartment === department.id ? "selected" : ""
            }`}
            onClick={() =>
              setSelectedDepartment(
                selectedDepartment === department.id ? null : department.id,
              )
            }
          >
            <div className="payroll-department-card-top">
              <span className="payroll-department-index">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="payroll-department-open">
                {selectedDepartment === department.id ? "−" : "+"}
              </span>
            </div>

            <h3>{department.name}</h3>

            <p>
              {department.employeeCount} employee
              {department.employeeCount === 1 ? "" : "s"}
            </p>

            <div className="payroll-department-card-divider" />

            <div className="payroll-department-card-amount">
              <small>Net Department Payroll</small>
              <strong>{formatCurrency(department.net)}</strong>
            </div>

            <div className="payroll-department-card-footer">
              <span>Paid: {formatCurrency(department.paid)}</span>
              <span>Outstanding: {formatCurrency(department.outstanding)}</span>
            </div>
          </button>
        ))}
      </div>

      {/* SELECTED DEPARTMENT DETAILS */}

      {activeDepartment && (
        <div className="payroll-selected-department">
          <div className="payroll-selected-heading">
            <div>
              <span>DEPARTMENT PAYROLL RECORDS</span>
              <h3>{activeDepartment.name}</h3>
              <p>
                {activeDepartment.employeeCount} employee records for the
                selected period.
              </p>
            </div>

            <button type="button" onClick={() => setSelectedDepartment(null)}>
              Close
            </button>
          </div>

          <div className="payroll-selected-summary">
            <div>
              <span>Gross</span>
              <strong>{formatCurrency(activeDepartment.gross)}</strong>
            </div>

            <div>
              <span>Deductions</span>
              <strong>{formatCurrency(activeDepartment.deductions)}</strong>
            </div>

            <div>
              <span>Net</span>
              <strong>{formatCurrency(activeDepartment.net)}</strong>
            </div>

            <div>
              <span>Paid</span>
              <strong className="department-paid-text">
                {formatCurrency(activeDepartment.paid)}
              </strong>
            </div>

            <div>
              <span>Outstanding</span>
              <strong className="department-outstanding-text">
                {formatCurrency(activeDepartment.outstanding)}
              </strong>
            </div>
          </div>

          <div className="payroll-department-table-wrapper">
            <table className="payroll-department-employee-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Position</th>
                  <th>Gross Salary</th>
                  <th>Deductions</th>
                  <th>Net Salary</th>
                  <th>Payment Status</th>
                </tr>
              </thead>

              <tbody>
                {activeDepartment.employees.length > 0 ? (
                  activeDepartment.employees.map((employee) => (
                    <tr key={employee.id}>
                      <td>
                        <strong>{employee.employeeName}</strong>
                        <small>{employee.employeeReference}</small>
                      </td>

                      <td>{employee.position}</td>
                      <td>{formatCurrency(employee.grossSalary)}</td>
                      <td>{formatCurrency(employee.deductions)}</td>
                      <td>{formatCurrency(employee.netSalary)}</td>

                      <td>
                        <span
                          className={`payroll-department-status ${employee.paymentStatus}`}
                        >
                          {employee.paymentStatus === "paid"
                            ? "Paid"
                            : "Outstanding"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="payroll-department-empty">
                      No employee payroll records are available for this
                      department and period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* GOVERNANCE */}

      <div className="payroll-department-governance">
        <strong>Department payroll governance</strong>
        <p>
          Finance maintains salary payment records, HR maintains employee
          information, Department Heads review their departmental payroll, the
          Company Director provides oversight and the CEO retains final
          authority.
        </p>
        <small>
          Demonstration figures only. Actual payroll approvals, employee access
          restrictions and payment verification will be enforced through the
          backend.
        </small>
      </div>
    </section>
  );
}

export default PayrollDepartments;
