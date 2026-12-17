import { useState } from "react";
import BankHeader from "./BankHeader";
import Sidebar from "./Sidebar";

const CURRENT_YEAR = new Date().getFullYear();

export default function DashboardLayout({ user, onLogout, children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-slate-900">
      <Sidebar
        user={user}
        onLogout={onLogout}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <BankHeader
          user={user}
          onLogout={onLogout}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((p) => !p)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 py-5">
          {user?.mustChangePassword && (
            <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              <strong>Security Reminder:</strong> You are signed in with a temporary onboarding password. Please change your password via{" "}
              <strong>Profile menu (top-right) &rarr; My Profile &rarr; Change Password</strong>.
            </div>
          )}
          <div className="w-full">{children}</div>
        </main>

        <footer className="px-4 sm:px-6 py-2.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            © {CURRENT_YEAR} New Utkal Finance Ltd. • Core Banking Operations
          </span>
          <span className="font-mono text-slate-400">
            Audit-Logged Session
          </span>
        </footer>
      </div>
    </div>
  );
}
