import { useEffect, useState } from "react";
import { X } from "lucide-react";

/**
 * Unified slide-over drawer and centered modal container across all CBS modules.
 */
export default function SideDrawer({
  title,
  subtitle,
  children,
  onClose,
  maxWidth = "max-w-3xl",
  variant = "drawer",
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

  if (variant === "center") {
    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 transition-opacity duration-150 ${
          entered ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl transition-transform duration-150 ${
            entered ? "scale-100" : "scale-95"
          }`}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-5">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end bg-slate-900/50 transition-opacity duration-150 print:static print:bg-transparent ${
        entered ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex h-full w-full ${maxWidth} flex-col border-l border-slate-200 bg-[#F4F6F9] shadow-xl transition-transform duration-200 ease-out print:max-w-none print:border-0 print:bg-white print:shadow-none print:transform-none print:translate-none ${
          entered ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="no-print shrink-0 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cbs-scroll flex-1 overflow-y-auto px-6 py-5 print:overflow-visible print:p-0">
          {children}
        </div>
      </div>
    </div>
  );
}
