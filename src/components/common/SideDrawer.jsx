import { useEffect, useState } from "react";
import { X } from "lucide-react";

export default function SideDrawer({
  title,
  subtitle,
  children,
  onClose,
  maxWidth = "max-w-3xl",
}) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => setEntered(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px] transition-opacity duration-200 print:static print:bg-transparent print:backdrop-blur-none ${
        entered ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex h-full w-full ${maxWidth} flex-col border-l border-slate-200 bg-slate-50 shadow-2xl transition-transform duration-250 ease-out print:max-w-none print:border-0 print:bg-white print:shadow-none print:transform-none print:translate-none ${
          entered ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="no-print shrink-0 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="min-w-0">
            <h2 className="font-semibold text-lg text-gray-900 truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 print:overflow-visible print:p-0">{children}</div>
      </div>
    </div>
  );
}
