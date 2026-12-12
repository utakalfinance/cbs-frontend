/**
 * Unified enterprise underline tab bar used across CBS modules.
 */
export default function UnderlineTabs({ tabs, activeTab, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-200">
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-[13px] transition-colors ${
              active
                ? "border-blue-900 font-semibold text-blue-900"
                : "border-transparent font-medium text-slate-500 hover:border-slate-300 hover:text-slate-800"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  active
                    ? "bg-blue-50 text-blue-900"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
