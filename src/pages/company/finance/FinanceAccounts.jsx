import { useState } from "react";
import "./FinanceAccounts.css";

import PayrollDashboard from "./payroll/PayrollDashboard";
import PayrollEmployees from "./payroll/PayrollEmployees";
import PayrollDepartments from "./payroll/PayrollDepartments";

import CompanyIncome from "./CompanyIncome";
import Expenses from "./Expenses";
import TransactionsReservations from "./TransactionsReservations";
import CuratorAccounts from "./CuratorAccounts";
import DepartmentBudgets from "./DepartmentBudgets";
import ApprovalRequests from "./ApprovalRequests";
import WeeklyExpenditureReports from "./WeeklyExpenditureReports";
import Invoices from "./Invoices";
import Reconciliation from "./Reconciliation";
import FinancialReports from "./FinancialReports";
import AuditTrail from "./AuditTrail";
import DepartmentCoordination from "./DepartmentCoordination";
import FinancialRecordRequests from "./FinancialRecordRequests";

const menuItems = [
  { id: "overview", icon: "▦", label: "Overview" },
  { id: "income", icon: "↗", label: "Company Income" },
  { id: "expenses", icon: "↘", label: "Expenses" },
  { id: "transactions", icon: "◇", label: "Transactions & Reservations" },
  { id: "curators", icon: "♙", label: "Curator Accounts" },
  { id: "payroll", icon: "♧", label: "Staff Payroll" },
  { id: "budgets", icon: "▤", label: "Department Budgets" },
  { id: "weekly-reports", icon: "▥", label: "Weekly Expenditure Reports" },
  { id: "invoices", icon: "▣", label: "Invoices" },
  { id: "reconciliation", icon: "⇄", label: "Reconciliation" },
  { id: "reports", icon: "▧", label: "Financial Reports" },
  { id: "approvals", icon: "✓", label: "Approval Requests" },
  { id: "record-requests", icon: "⌑", label: "Financial Record Requests" },
  {
    id: "coordination",
    icon: "⇄",
    label: "Internal Communication & Shared Records",
  },
  { id: "audit", icon: "◉", label: "Audit Trail & Security" },
];

const payrollViews = [
  { id: "dashboard", label: "Payroll Overview" },
  { id: "employees", label: "Individual Employee Payroll" },
  { id: "departments", label: "Department Salaries" },
];

const overviewItems = [
  {
    label: "Total Company Income",
    value: "—",
    description: "Awaiting verified income records",
    icon: "↗",
  },
  {
    label: "Total Expenses",
    value: "—",
    description: "Awaiting verified expense records",
    icon: "↘",
  },
  {
    label: "Outstanding Curator Payments",
    value: "—",
    description: "Awaiting verified commission records",
    icon: "♙",
  },
  {
    label: "Pending Approvals",
    value: "—",
    description: "Awaiting connected approval records",
    icon: "◷",
  },
];

const departments = [
  "Property & Accommodation",
  "Curator Relations",
  "Finance & Accounts",
  "Customers & Reservations",
  "Customer Service",
  "Marketing",
  "Technology & IT",
  "Human Resources",
  "Legal & Compliance",
];

const FinanceAccounts = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [activePayrollView, setActivePayrollView] = useState("dashboard");

  const openWorkspace = (id) => {
    setActiveTab(id);

    if (id === "payroll") {
      setActivePayrollView("dashboard");
    }
  };

  const openPayrollView = (view) => {
    setActivePayrollView(view);
  };

  return (
    <div className="finance-portal">
      <aside className="finance-sidebar">
        <div className="finance-brand">
          <h2>ÉLAN</h2>
          <span>H O M E S</span>
          <small>FINANCE & ACCOUNTS</small>
        </div>

        <nav className="finance-menu" aria-label="Finance workspaces">
          <p className="finance-menu-heading">FINANCE MANAGEMENT</p>

          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={activeTab === item.id ? "active" : ""}
              aria-current={activeTab === item.id ? "page" : undefined}
              onClick={() => openWorkspace(item.id)}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="finance-sidebar-bottom">
          <a href="/company/dashboard">Company Dashboard</a>
          <a href="/company/login">Sign Out</a>
        </div>
      </aside>

      <main className="finance-main">
        <header className="finance-header">
          <div>
            <span className="finance-eyebrow">ÉLAN HOMES / FINANCE</span>
            <h1>Finance & Accounts</h1>
            <p>Financial oversight, accountability and reporting.</p>
          </div>

          <div className="finance-profile">
            <div className="finance-avatar">FA</div>
            <div>
              <strong>Finance Department</strong>
              <small>Department Portal</small>
            </div>
          </div>
        </header>

        <section className="finance-content">
          <div className="finance-welcome">
            <span>FINANCIAL MANAGEMENT</span>
            <h2>Welcome to Finance & Accounts</h2>
            <p>
              Manage company revenue, expenses, curator commissions, staff
              payroll, budgets, invoices and financial accountability from one
              central workspace.
            </p>
          </div>

          {activeTab === "overview" && (
            <>
              <div className="finance-authority-panel">
                <div>
                  <span>COMPANY FINANCIAL GOVERNANCE</span>
                  <strong>Director oversight · CEO final authority</strong>
                  <p>
                    Financial approvals, protected records and accountable
                    departmental operations.
                  </p>
                </div>
                <div className="finance-authority-icon">§</div>
              </div>

              <div className="finance-stat-grid">
                {overviewItems.map((item) => (
                  <div className="finance-stat-card" key={item.label}>
                    <div className="finance-stat-top">
                      <span>{item.label}</span>
                      <span aria-hidden="true">{item.icon}</span>
                    </div>
                    <h3>{item.value}</h3>
                    <small>{item.description}</small>
                  </div>
                ))}
              </div>

              <div className="finance-section-heading">
                <div>
                  <span>DEPARTMENT WORKSPACE</span>
                  <h2>Financial Operations</h2>
                  <p>
                    Select an area to manage its financial records and
                    activities.
                  </p>
                </div>
              </div>

              <div className="finance-operation-grid">
                {menuItems.slice(1).map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => openWorkspace(item.id)}
                  >
                    <span aria-hidden="true">{item.icon}</span>
                    <strong>{item.label}</strong>
                    <small>Open {item.label.toLowerCase()} workspace</small>
                  </button>
                ))}
              </div>

              <div className="finance-section-heading">
                <div>
                  <span>ORGANISATIONAL PAYROLL</span>
                  <h2>Department Salary Structure</h2>
                  <p>
                    Payroll organisation across all nine company departments.
                  </p>
                </div>
              </div>

              <div className="finance-department-list">
                {departments.map((department, index) => (
                  <div className="finance-department-row" key={department}>
                    <span className="finance-department-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <strong>{department}</strong>
                    <small>Employee records pending</small>
                  </div>
                ))}
              </div>

              <div className="finance-development-note">
                <strong>Financial data connection</strong>
                <p>
                  Overview figures will display when verified financial records
                  are connected. The figures are intentionally not estimated or
                  presented as live company balances.
                </p>
              </div>
            </>
          )}

          {activeTab === "income" && <CompanyIncome />}
          {activeTab === "expenses" && <Expenses />}
          {activeTab === "transactions" && <TransactionsReservations />}
          {activeTab === "curators" && <CuratorAccounts />}
          {activeTab === "budgets" && <DepartmentBudgets />}
          {activeTab === "weekly-reports" && <WeeklyExpenditureReports />}
          {activeTab === "invoices" && <Invoices />}
          {activeTab === "reconciliation" && <Reconciliation />}
          {activeTab === "reports" && <FinancialReports />}
          {activeTab === "approvals" && <ApprovalRequests />}
          {activeTab === "record-requests" && <FinancialRecordRequests />}
          {activeTab === "coordination" && <DepartmentCoordination />}
          {activeTab === "audit" && <AuditTrail />}

          {activeTab === "payroll" && (
            <div className="finance-payroll-module">
              <button
                type="button"
                className="finance-back-button"
                onClick={() => setActiveTab("overview")}
              >
                ← Back to Finance Overview
              </button>

              <div className="finance-workspace-heading">
                <span>EMPLOYEE SALARY MANAGEMENT</span>
                <h2>Staff Payroll</h2>
                <p>
                  Manage employee salaries, payment records and departmental
                  payroll across all nine ÉLAN HOMES departments.
                </p>
              </div>

              <nav
                className="finance-payroll-navigation"
                aria-label="Payroll workspaces"
              >
                {payrollViews.map((view) => (
                  <button
                    key={view.id}
                    type="button"
                    className={activePayrollView === view.id ? "active" : ""}
                    aria-current={
                      activePayrollView === view.id ? "page" : undefined
                    }
                    onClick={() => openPayrollView(view.id)}
                  >
                    {view.label}
                  </button>
                ))}
              </nav>

              <div className="finance-payroll-content">
                {activePayrollView === "dashboard" && <PayrollDashboard />}
                {activePayrollView === "employees" && <PayrollEmployees />}
                {activePayrollView === "departments" && <PayrollDepartments />}
              </div>

              <div className="finance-development-note">
                <strong>Payroll development stage</strong>
                <p>
                  Payroll records are currently part of the application
                  prototype. Verified employee information, HR records,
                  authorised salary approvals and actual payment processing
                  require backend integration. Displayed records should not be
                  treated as confirmed salary payments.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default FinanceAccounts;
