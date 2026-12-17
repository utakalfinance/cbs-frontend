import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { useAuth } from "./hooks/useAuth";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import PermissionRoute from "./components/PermissionRoute";
import Unauthorized from "./pages/Unauthorized";
import Customers from "./pages/Customers";
import Members from "./pages/Members";
import Accounts from "./pages/Accounts";
import PendingApprovals from "./pages/PendingApprovals";
import Transactions from "./pages/Transactions";
import Deposits from "./pages/Deposits";
import Withdrawals from "./pages/Withdrawals";
import DailyCollections from "./pages/DailyCollections";
// import Transfers from "./pages/Transfers";
// import GeneralLedger from "./pages/GeneralLedger";
import TermDeposits from "./pages/TermDeposits";
import Loans from "./pages/Loans";
import Employees from "./pages/Employees";
import Branches from "./pages/Branches";
// import Reports from "./pages/Reports";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";
import CustomerPortal from "./pages/portal/CustomerPortal";

function CustomerOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div>Checking portal access...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!["customer", "associate"].includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={["customer", "associate"].includes(user.role) ? "/portal" : "/dashboard"}
      replace
    />
  );
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<CustomerOnlyRoute />}>
              <Route path="/portal" element={<CustomerPortal />} />
            </Route>

            <Route element={<PermissionRoute permission="dashboard.view" />}>
              <Route path="/dashboard" element={<Dashboard />}>
                <Route element={<PermissionRoute permission="customers.view" />}>
                  <Route path="customers" element={<Customers />} />
                </Route>

                <Route element={<PermissionRoute permission="members.view" />}>
                  <Route path="members" element={<Members />} />
                </Route>

                <Route element={<PermissionRoute permission="accounts.view" />}>
                  <Route path="accounts" element={<Accounts />} />
                </Route>

                <Route element={<PermissionRoute permission="transactions.view" />}>
                  <Route path="transactions" element={<Transactions />} />
                </Route>

                <Route element={<PermissionRoute permission="deposits.view" />}>
                  <Route path="deposits" element={<Deposits />} />
                </Route>

                <Route element={<PermissionRoute permission="withdrawals.view" />}>
                  <Route path="withdrawals" element={<Withdrawals />} />
                </Route>

                <Route element={<PermissionRoute permission="daily_collections.view" />}>
                  <Route path="daily-collections" element={<DailyCollections />} />
                </Route>

                {/* <Route element={<PermissionRoute permission="transfers.view" />}>
                  <Route path="transfers" element={<Transfers />} />
                </Route> */}

                {/* <Route element={<PermissionRoute permission="gl.view" />}>
                  <Route path="gl" element={<GeneralLedger />} />
                </Route> */}

                <Route element={<PermissionRoute permission="term_deposits.view" />}>
                  <Route path="term-deposits" element={<TermDeposits />} />
                </Route>

                <Route element={<PermissionRoute permission="loans.view" />}>
                  <Route path="loans" element={<Loans />} />
                </Route>

                <Route element={<PermissionRoute permission="employees.view" />}>
                  <Route path="employees" element={<Employees />} />
                </Route>

                <Route element={<PermissionRoute permission="branches.view" />}>
                  <Route path="branches" element={<Branches />} />
                </Route>

                {/* <Route element={<PermissionRoute permission="reports.view" />}>
                  <Route path="reports" element={<Reports />} />
                </Route> */}

                <Route element={<PermissionRoute permission="audit.view" />}>
                  <Route path="audit" element={<AuditLogs />} />
                </Route>

                <Route element={<PermissionRoute permission="settings.view" />}>
                  <Route path="settings" element={<Settings />} />
                </Route>

                <Route
                  element={
                    <PermissionRoute
                      permission={[
                        "deposits.approve",
                        "withdrawals.approve",
                        "transfers.approve",
                        "loans.approve",
                      ]}
                    />
                  }
                >
                  <Route path="pending-approvals" element={<PendingApprovals />} />
                </Route>
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
