import { Check } from "lucide-react";
import { FORM_STEPS } from "./loanApplicationUtils";

export function SectionCard({ icon: Icon, title, subtitle, action, children }) {
  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-3 pb-3.5 mb-4 border-b border-slate-100">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function LoanStepperHeader({ step, onStepClick }) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {FORM_STEPS.map((s) => {
          const isActive = step === s.id;
          const isCompleted = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onStepClick(s.id)}
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-left text-[11px] transition ${
                isActive
                  ? "border-blue-900 bg-blue-900 text-white shadow-2xs"
                  : isCompleted
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70"
                    : "border-slate-200 bg-slate-50/70 text-slate-500 hover:border-slate-300"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  isActive
                    ? "bg-white text-blue-900"
                    : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-600"
                }`}
              >
                {isCompleted ? <Check size={12} /> : s.id}
              </span>
              <span className="font-medium leading-tight">{s.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
