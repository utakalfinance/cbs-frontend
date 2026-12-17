import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { ToastContext } from "./toastContextStore";

const MAX_VISIBLE_TOASTS = 4;

const TONE_STYLES = {
  success: {
    border: "border-l-4 border-l-emerald-600 border-slate-200",
    iconWrap: "text-emerald-700 bg-emerald-50",
    Icon: CheckCircle2,
    defaultDuration: 4200,
    role: "status",
  },
  error: {
    border: "border-l-4 border-l-red-600 border-slate-200",
    iconWrap: "text-red-700 bg-red-50",
    Icon: AlertCircle,
    defaultDuration: 6000,
    role: "alert",
  },
  warning: {
    border: "border-l-4 border-l-amber-500 border-slate-200",
    iconWrap: "text-amber-700 bg-amber-50",
    Icon: AlertTriangle,
    defaultDuration: 5200,
    role: "status",
  },
  info: {
    border: "border-l-4 border-l-blue-900 border-slate-200",
    iconWrap: "text-blue-900 bg-blue-50",
    Icon: Info,
    defaultDuration: 3600,
    role: "status",
  },
};

function ToastItem({ item, onDismiss }) {
  const style = TONE_STYLES[item.type] || TONE_STYLES.info;
  const { Icon } = style;
  const timerRef = useRef(null);
  const remainingRef = useRef(item.duration);
  const startedAtRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    if (!Number.isFinite(remainingRef.current) || remainingRef.current <= 0) {
      return;
    }
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onDismiss(item.id);
    }, remainingRef.current);
  }, [clearTimer, item.id, onDismiss]);

  useEffect(() => {
    startTimer();
    return clearTimer;
  }, [startTimer, clearTimer]);

  const handleMouseEnter = () => {
    if (startedAtRef.current > 0) {
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(400, remainingRef.current - elapsed);
    }
    clearTimer();
  };

  const handleMouseLeave = () => {
    startTimer();
  };

  return (
    <div
      role={style.role}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border bg-white px-3.5 py-3 shadow-lg transition-all ${style.border}`}
    >
      <div
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${style.iconWrap}`}
      >
        <Icon size={14} />
      </div>

      <div className="min-w-0 flex-1 text-xs leading-relaxed">
        {item.title && (
          <p className="font-semibold text-slate-900">{item.title}</p>
        )}
        <p className={item.title ? "text-slate-600" : "font-medium text-slate-800"}>
          {item.message}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const seqRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((type, message, options = {}) => {
    const cleanMsg = String(message || "").trim();
    if (!cleanMsg) return null;

    const style = TONE_STYLES[type] || TONE_STYLES.info;
    const duration =
      typeof options.duration === "number"
        ? options.duration
        : style.defaultDuration;

    seqRef.current += 1;
    const id = `cbs-toast-${seqRef.current}`;

    setToasts((prev) => {
      // Avoid stacking identical active messages back-to-back
      const filtered = prev.filter(
        (t) => !(t.type === type && t.message === cleanMsg)
      );
      const next = [
        ...filtered,
        {
          id,
          type,
          title: options.title ? String(options.title).trim() : "",
          message: cleanMsg,
          duration,
        },
      ];
      return next.slice(-MAX_VISIBLE_TOASTS);
    });

    return id;
  }, []);

  const toast = useMemo(
    () => ({
      success: (message, options) => push("success", message, options),
      error: (message, options) => push("error", message, options),
      warning: (message, options) => push("warning", message, options),
      info: (message, options) => push("info", message, options),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Notifications"
          className="pointer-events-none fixed top-4 left-1/2 z-[95] flex w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2"
        >
          {toasts.map((item) => (
            <ToastItem key={item.id} item={item} onDismiss={dismiss} />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};
