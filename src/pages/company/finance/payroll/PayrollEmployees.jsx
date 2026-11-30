import { useMemo, useState } from "react";
import { payrollDepartments, payrollRecords } from "./payrollData";
import "./PayrollEmployees.css";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount || 0);

function PayrollEmployees() {
  const [records, setRecords] = useState(payrollRecords);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10),
  );

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        record.employeeName.toLowerCase().includes(search) ||
        record.employeeReference.toLowerCase().includes(search) ||
        record.id.toLowerCase().includes(search);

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
    .reduce((sum, record) => sum + record.netSalary, 0);

  const outstandingTotal = records
    .filter((record) => record.paymentStatus === "outstanding")
    .reduce((sum, record) => sum + record.netSalary, 0);

  const openPaymentForm = (record) => {
    setSelectedRecord(record);
    setPaymentReference(record.paymentReference || "");
    setPaymentDate(new Date().toISOString().slice(0, 10));
  };

  const recordPayment = (event) => {
    event.preventDefault();

    if (!selectedRecord || !paymentReference.trim() || !paymentDate) {
      window.alert("Please enter the payment date and payment reference.");
      return;
    }

    const confirmed = window.confirm(
      `Record a demonstration payment of ${formatCurrency(
        selectedRecord.netSalary,
      )} for ${selectedRecord.employeeName}?`,
    );

    if (!confirmed) return;

    setRecords((previousRecords) =>
      previousRecords.map((record) =>
        record.id === selectedRecord.id
          ? {
              ...record,
              paymentStatus: "paid",
              paymentDate,
              paymentReference: paymentReference.trim(),
            }
          : record,
      ),
    );

    setSelectedRecord(null);
    setPaymentReference("");
    window.alert("Demonstration payment record updated.");
  };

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

        <span className="payroll-employees-demo">DEMONSTRATION DATA</span>
      </div>

      {/* SUMMARY */}

      <div className="payroll-employee-summary">
        <article>
          <span>Total Salary Paid</span>
          <h3>{formatCurrency(paidTotal)}</h3>
        </article>

        <article>
          <span>Outstanding Salaries</span>
          <h3>{formatCurrency(outstandingTotal)}</h3>
        </article>

        <article>
          <span>Employee Records</span>
          <h3>{records.length}</h3>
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
              <th>Action</th>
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
                    <td>{record.period}</td>
                    <td>{formatCurrency(record.grossSalary)}</td>
                    <td>{formatCurrency(record.deductions)}</td>
                    <td>{formatCurrency(record.netSalary)}</td>

                    <td>
                      <span
                        className={`payroll-employee-status ${record.paymentStatus}`}
                      >
                        {record.paymentStatus === "paid"
                          ? "Paid"
                          : "Outstanding"}
                      </span>
                    </td>

                    <td>
                      {record.paymentStatus === "paid" ? (
                        <>
                          <strong>{record.paymentDate}</strong>
                          <small>{record.paymentReference}</small>
                        </>
                      ) : (
                        <span className="payroll-no-payment">
                          Awaiting payment
                        </span>
                      )}
                    </td>

                    <td>
                      {record.paymentStatus === "outstanding" ? (
                        <button
                          type="button"
                          className="payroll-record-payment"
                          onClick={() => openPaymentForm(record)}
                        >
                          Record Payment
                        </button>
                      ) : (
                        <span className="payroll-payment-complete">
                          Recorded
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="9" className="payroll-employee-empty">
                  No employee payroll records match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* PAYMENT FORM */}

      {selectedRecord && (
        <div className="payroll-payment-overlay">
          <form className="payroll-payment-form" onSubmit={recordPayment}>
            <button
              type="button"
              className="payroll-payment-close"
              onClick={() => setSelectedRecord(null)}
              aria-label="Close payment form"
            >
              ×
            </button>

            <span>PAYROLL PAYMENT RECORD</span>
            <h3>Record Employee Payment</h3>

            <div className="payroll-payment-employee">
              <strong>{selectedRecord.employeeName}</strong>
              <small>{selectedRecord.employeeReference}</small>
              <h2>{formatCurrency(selectedRecord.netSalary)}</h2>
              <small>Net salary payable</small>
            </div>

            <div className="payroll-payment-field">
              <label htmlFor="payroll-payment-date">Payment date</label>
              <input
                id="payroll-payment-date"
                type="date"
                value={paymentDate}
                onChange={(event) => setPaymentDate(event.target.value)}
                required
              />
            </div>

            <div className="payroll-payment-field">
              <label htmlFor="payroll-payment-reference">
                Payment reference
              </label>
              <input
                id="payroll-payment-reference"
                type="text"
                placeholder="Enter bank or M-Pesa reference"
                value={paymentReference}
                onChange={(event) => setPaymentReference(event.target.value)}
                required
              />
            </div>

            <div className="payroll-payment-warning">
              This is a demonstration record only. It does not transfer money or
              verify a bank or M-Pesa payment.
            </div>

            <button type="submit" className="payroll-payment-submit">
              Save Demonstration Record
            </button>

            <button
              type="button"
              className="payroll-payment-cancel"
              onClick={() => setSelectedRecord(null)}
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      <div className="payroll-employee-note">
        <strong>Financial record protection</strong>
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
