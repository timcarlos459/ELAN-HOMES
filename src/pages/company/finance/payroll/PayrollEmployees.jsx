import { useMemo, useState } from "react";
import { payrollDepartments, payrollRecords } from "./payrollData";
import "./PayrollEmployees.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function PayrollEmployees() {
  const [records] = useState(payrollRecords);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        String(record.employeeName || "")
          .toLowerCase()
          .includes(search) ||
        String(record.employeeReference || "")
          .toLowerCase()
          .includes(search) ||
        String(record.id || "")
          .toLowerCase()
          .includes(search);

      const matchesDepartment =
        selectedDepartment === "all" ||
        record.departmentId === selectedDepartment;

      const matchesStatus =
        selectedStatus === "all" || record.paymentStatus === selectedStatus;

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [records, searchTerm, selectedDepartment, selectedStatus]);

  const paidTotal = records
    .filter((record) => record.paymentStatus === "paid")
    .reduce((sum, record) => sum + (Number(record.netSalary) || 0), 0);

  const outstandingTotal = records
    .filter((record) => record.paymentStatus !== "paid")
    .reduce((sum, record) => sum + (Number(record.netSalary) || 0), 0);

  const hasRecords = records.length > 0;

  return (
    <section className="payroll-employees">
      <div className="payroll-employees-heading">
        <div>
          <span>FINANCE & ACCOUNTS / PAYROLL</span>
          <h2>Individual Employee Payroll</h2>
          <p>
            Review employee salary records and monitor payment completion across
            the company.
          </p>
        </div>
      </div>

      {/* SUMMARY */}

      <div className="payroll-employee-summary">
        <article>
          <span>Total Salary Paid</span>
          <h3>{hasRecords ? formatCurrency(paidTotal) : "—"}</h3>
        </article>

        <article>
          <span>Outstanding Salaries</span>
          <h3>{hasRecords ? formatCurrency(outstandingTotal) : "—"}</h3>
        </article>

        <article>
          <span>Employee Records</span>
          <h3>{records.length || "—"}</h3>
        </article>
      </div>

      {/* FILTERS */}

      <div className="payroll-employee-filters">
        <div className="payroll-employee-search">
          <label htmlFor="employee-search">Search employee</label>
          <input
            id="employee-search"
            type="search"
            placeholder="Name, employee ID or payroll reference..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="employee-department">Department</label>
          <select
            id="employee-department"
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

        <div>
          <label htmlFor="employee-payment-status">Payment status</label>
          <select
            id="employee-payment-status"
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="outstanding">Outstanding</option>
          </select>
        </div>
      </div>

      {/* EMPLOYEE TABLE */}

      <div className="payroll-employee-table-wrapper">
        <table className="payroll-employee-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Period</th>
              <th>Gross Salary</th>
              <th>Deductions</th>
              <th>Net Salary</th>
              <th>Status</th>
              <th>Payment Details</th>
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
                    <td>{record.period || "—"}</td>
                    <td>{formatCurrency(record.grossSalary)}</td>
                    <td>{formatCurrency(record.deductions)}</td>
                    <td>{formatCurrency(record.netSalary)}</td>

                    <td>
                      <span
                        className={`payroll-employee-status ${
                          record.paymentStatus || "outstanding"
                        }`}
                      >
                        {record.paymentStatus === "paid"
                          ? "Paid"
                          : "Outstanding"}
                      </span>
                    </td>

                    <td>
                      {record.paymentStatus === "paid" ? (
                        <>
                          <strong>{record.paymentDate || "—"}</strong>
                          <small>{record.paymentReference || "—"}</small>
                        </>
                      ) : (
                        <span className="payroll-no-payment">
                          Awaiting payment
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="8" className="payroll-employee-empty">
                  {records.length === 0
                    ? "No employee payroll records have been added yet."
                    : "No employee payroll records match your search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* FINANCIAL RECORD PROTECTION */}

      <div className="payroll-employee-note">
        <strong>Financial Record Protection</strong>
        <p>
          Paid payroll records must not be permanently deleted. Corrections and
          reversals should preserve the original payment history and follow the
          company's approval process.
        </p>
      </div>
    </section>
  );
}

export default PayrollEmployees;
