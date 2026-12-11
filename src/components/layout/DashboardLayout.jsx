import BankHeader from "./BankHeader";
import ModuleNavigation from "./ModuleNavigation";

const CURRENT_YEAR = new Date().getFullYear();

export default function DashboardLayout({ user, onLogout, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100/75">
      <BankHeader user={user} onLogout={onLogout} />
      <ModuleNavigation />

      <main className="flex-1 px-4 md:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>

      <footer className="px-4 md:px-8 py-3 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
        © {CURRENT_YEAR} Utkal Finance. All rights reserved.
      </footer>
    </div>
  );
}
