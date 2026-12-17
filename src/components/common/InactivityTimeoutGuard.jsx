import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, Loader2, LogOut, ShieldAlert } from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";

const ACTIVITY_STORAGE_KEY = "cbs_last_activity";
const WARNING_SECONDS = 60;
const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
  "click",
];

const readStoredActivity = () => {
  try {
    const val = Number(localStorage.getItem(ACTIVITY_STORAGE_KEY));
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
};

const writeStoredActivity = (ts) => {
  try {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, String(ts));
  } catch {
    // Ignore storage quota / private mode issues
  }
};

export default function InactivityTimeoutGuard() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const timeoutMinutes = Math.max(
    1,
    Number(user?.sessionTimeoutMinutes) || 60
  );
  const totalTimeoutMs = timeoutMinutes * 60 * 1000;
  const warningThresholdSec = Math.min(
    WARNING_SECONDS,
    Math.max(10, Math.floor((timeoutMinutes * 60) / 2))
  );

  const [warningOpen, setWarningOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(warningThresholdSec);
  const [extending, setExtending] = useState(false);

  const lastActivityRef = useRef(0);
  const lastSyncRef = useRef(0);
  const warningOpenRef = useRef(false);
  const expiredRef = useRef(false);

  const resetActivityClock = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    lastSyncRef.current = now;
    writeStoredActivity(now);
  }, []);

  const handleStaySignedIn = async () => {
    try {
      setExtending(true);
      const { data } = await api.get("/auth/me");
      if (data?.user) {
        setUser(data.user);
      }
      resetActivityClock();
      warningOpenRef.current = false;
      setWarningOpen(false);
    } catch {
      // 401 interceptor or catch will redirect if already expired on server
      warningOpenRef.current = false;
      setWarningOpen(false);
      setUser(null);
      navigate("/login?reason=expired", { replace: true });
    } finally {
      setExtending(false);
    }
  };

  const handleLogoutNow = async () => {
    expiredRef.current = true;
    warningOpenRef.current = false;
    setWarningOpen(false);
    try {
      await logout();
    } catch {
      setUser(null);
    }
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!user) return undefined;

    expiredRef.current = false;
    warningOpenRef.current = false;
    resetActivityClock();

    const onUserActivity = () => {
      if (warningOpenRef.current || expiredRef.current) return;
      const now = Date.now();
      if (now - lastSyncRef.current < 1000) return;
      lastActivityRef.current = now;
      lastSyncRef.current = now;
      writeStoredActivity(now);
    };

    const onStorageChange = (e) => {
      if (e.key === ACTIVITY_STORAGE_KEY && e.newValue) {
        const externalTs = Number(e.newValue);
        if (Number.isFinite(externalTs) && externalTs > lastActivityRef.current) {
          lastActivityRef.current = externalTs;
          if (warningOpenRef.current) {
            const idleSec = Math.floor((Date.now() - externalTs) / 1000);
            const remaining = Math.ceil(totalTimeoutMs / 1000) - idleSec;
            if (remaining > warningThresholdSec) {
              warningOpenRef.current = false;
              setWarningOpen(false);
            }
          }
        }
      }
    };

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, onUserActivity, { passive: true });
    }
    window.addEventListener("storage", onStorageChange);

    const intervalId = setInterval(() => {
      if (expiredRef.current) return;

      const latestActivity = Math.max(
        lastActivityRef.current,
        readStoredActivity()
      );
      const idleMs = Date.now() - latestActivity;
      const remainingSec = Math.ceil((totalTimeoutMs - idleMs) / 1000);

      if (remainingSec <= 0) {
        expiredRef.current = true;
        warningOpenRef.current = false;
        setWarningOpen(false);
        void (async () => {
          try {
            await logout();
          } catch {
            setUser(null);
          }
          navigate("/login?reason=expired", { replace: true });
        })();
        return;
      }

      if (remainingSec <= warningThresholdSec) {
        if (!warningOpenRef.current) {
          warningOpenRef.current = true;
          setWarningOpen(true);
        }
        setSecondsLeft(remainingSec);
      } else if (warningOpenRef.current) {
        warningOpenRef.current = false;
        setWarningOpen(false);
      }
    }, 1000);

    return () => {
      clearInterval(intervalId);
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, onUserActivity);
      }
      window.removeEventListener("storage", onStorageChange);
    };
  }, [
    user,
    totalTimeoutMs,
    warningThresholdSec,
    resetActivityClock,
    logout,
    setUser,
    navigate,
  ]);

  if (!user || !warningOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-timeout-title"
        className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-700">
              <ShieldAlert size={16} />
            </div>
            <div>
              <h3
                id="session-timeout-title"
                className="text-sm font-semibold text-slate-900"
              >
                Session Timeout Warning
              </h3>
              <p className="text-[11px] text-slate-500">
                Inactivity security control ({timeoutMinutes} min limit)
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800 tabular-nums">
            <Clock size={12} />
            {secondsLeft}s
          </span>
        </div>

        <div className="px-5 py-4 space-y-2.5 text-[13px] text-slate-600 leading-5">
          <p>
            You have been inactive. Your session will automatically expire in{" "}
            <strong className="font-mono text-slate-900 tabular-nums">
              {secondsLeft} second{secondsLeft === 1 ? "" : "s"}
            </strong>{" "}
            to protect customer and banking data.
          </p>
          <p className="text-xs text-slate-500">
            Click <strong>Stay Signed In</strong> to continue working without
            losing your current screen.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3 rounded-b-lg">
          <button
            type="button"
            disabled={extending}
            onClick={handleLogoutNow}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <LogOut size={13} />
            Logout
          </button>
          <button
            type="button"
            disabled={extending}
            onClick={handleStaySignedIn}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {extending && <Loader2 size={13} className="animate-spin" />}
            {extending ? "Refreshing..." : "Stay Signed In"}
          </button>
        </div>
      </div>
    </div>
  );
}
