import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/api";
import BrandMark from "../components/common/BrandMark";

const CURRENT_YEAR = new Date().getFullYear();

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const sessionExpired = searchParams.get("reason") === "expired";

  // "login" | "forgot_email" | "forgot_reset"
  const [mode, setMode] = useState("login");
  const [portalType, setPortalType] = useState("customer"); // "customer" | "staff"

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Forgot-password state
  const [resetEmail, setResetEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = setTimeout(() => {
      setResendSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const clearReasonParam = () => {
    if (searchParams.has("reason")) {
      const next = new URLSearchParams(searchParams);
      next.delete("reason");
      setSearchParams(next, { replace: true });
    }
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePasswordKeyEvent = (e) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const handlePortalSwitch = (nextType) => {
    setPortalType(nextType);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    clearReasonParam();
    setLoading(true);

    try {
      const data = await login({ ...form, portalType });
      const target = ["customer", "associate"].includes(data?.user?.role)
        ? "/portal"
        : "/dashboard";
      navigate(target, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const openForgotPassword = () => {
    setResetEmail(form.email.trim());
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setSuccessMsg("");
    clearReasonParam();
    setMode("forgot_email");
  };

  const backToLogin = () => {
    setMode("login");
    setError("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setSuccessMsg("");

    const emailToSend = resetEmail.trim();
    if (!emailToSend) {
      setError("Please enter your registered email address.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", {
        email: emailToSend,
      });
      setSuccessMsg(
        data?.message ||
          "If an active account is registered with this email, a 6-digit OTP has been sent."
      );
      setResendSeconds(60);
      setMode("forgot_reset");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send OTP right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", {
        email: resetEmail.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setForm((prev) => ({
        ...prev,
        email: resetEmail.trim(),
        password: "",
      }));
      setSuccessMsg(
        data?.message ||
          "Password updated successfully. Please sign in with your new password."
      );
      setMode("login");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to reset password. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const isCustomerTab = portalType === "customer";

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F6F9] px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="h-1.5 w-full bg-[#0B192C]" />

        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-5 mb-5">
            <BrandMark className="h-11 w-11 rounded-md" />
            <div className="leading-tight">
              <p className="text-base font-semibold text-slate-900">
                New Utkal Finance Ltd.
              </p>
              <p className="text-xs text-slate-500">
                Core Banking System &amp; NetBanking
              </p>
            </div>
          </div>

          {sessionExpired && mode === "login" && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800"
            >
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>
                Your session expired due to inactivity. Please sign in again.
              </span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800"
            >
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === "login" && (
            <>
              <div
                role="tablist"
                aria-label="Portal type"
                className="mb-5 grid grid-cols-2 rounded-md border border-slate-200 bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isCustomerTab}
                  onClick={() => handlePortalSwitch("customer")}
                  className={`flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                    isCustomerTab
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <User size={13} />
                  <span>Customer NetBanking</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isCustomerTab}
                  onClick={() => handlePortalSwitch("staff")}
                  className={`flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                    !isCustomerTab
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Building2 size={13} />
                  <span>Staff CBS</span>
                </button>
              </div>

              <div className="mb-5">
                <h1 className="text-lg font-semibold text-slate-900">
                  {isCustomerTab
                    ? "Personal NetBanking Sign In"
                    : "Staff CBS Sign In"}
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  {isCustomerTab
                    ? "Access your accounts, passbook, statements, deposits, and loans."
                    : "Sign in with your authorized branch or head-office staff credentials."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="login-email"
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      autoComplete="username"
                      placeholder={
                        isCustomerTab
                          ? "customer@email.com"
                          : "staff@newutkalfinance.com"
                      }
                      className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Password <span className="text-red-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={openForgotPassword}
                      className="text-xs font-medium text-blue-900 hover:text-blue-700 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      onKeyUp={handlePasswordKeyEvent}
                      onKeyDown={handlePasswordKeyEvent}
                      onBlur={() => setCapsLockOn(false)}
                      required
                      autoComplete="current-password"
                      placeholder="Enter password"
                      className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                      <AlertTriangle size={12} />
                      <span>Caps Lock is ON</span>
                    </p>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-md bg-blue-900 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-60"
                >
                  {loading && <Loader2 size={15} className="animate-spin" />}
                  <span>{loading ? "Authenticating..." : "Sign In"}</span>
                </button>
              </form>
            </>
          )}

          {mode === "forgot_email" && (
            <>
              <button
                type="button"
                onClick={backToLogin}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft size={13} />
                <span>Back to Sign In</span>
              </button>

              <div className="mb-5">
                <h1 className="text-lg font-semibold text-slate-900">
                  Reset Password
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Enter your registered email address to receive a 6-digit
                  verification OTP.
                </p>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    Registered Email Address <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reset-email"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      autoComplete="email"
                      placeholder="Enter your registered email"
                      className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-900 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-60"
                >
                  {loading && <Loader2 size={15} className="animate-spin" />}
                  <span>{loading ? "Sending OTP..." : "Send 6-Digit OTP"}</span>
                </button>
              </form>
            </>
          )}

          {mode === "forgot_reset" && (
            <>
              <button
                type="button"
                onClick={backToLogin}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft size={13} />
                <span>Back to Sign In</span>
              </button>

              <div className="mb-4">
                <h1 className="text-lg font-semibold text-slate-900">
                  Verify OTP &amp; Set New Password
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Enter the 6-digit OTP sent to{" "}
                  <span className="font-medium text-slate-700">{resetEmail}</span>{" "}
                  and choose a strong new password.
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="reset-otp"
                      className="block text-xs font-medium text-slate-700"
                    >
                      6-Digit OTP <span className="text-red-600">*</span>
                    </label>
                    <button
                      type="button"
                      disabled={loading || resendSeconds > 0}
                      onClick={() => handleSendOtp()}
                      className="text-xs font-medium text-blue-900 hover:underline disabled:text-slate-400 disabled:no-underline"
                    >
                      {resendSeconds > 0
                        ? `Resend in ${resendSeconds}s`
                        : "Resend OTP"}
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      required
                      placeholder="Enter 6-digit OTP"
                      className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm tracking-widest font-mono text-slate-900 placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    New Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reset-new-password"
                      type={showNewPwd ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      placeholder="Min 8 chars (A-Z, a-z, 0-9, symbol)"
                      className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((prev) => !prev)}
                      aria-label={showNewPwd ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                    >
                      {showNewPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    Confirm New Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPwd ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      placeholder="Re-enter new password"
                      className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-900 focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd((prev) => !prev)}
                      aria-label={
                        showConfirmPwd ? "Hide password" : "Show password"
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                    >
                      {showConfirmPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-900 py-2.5 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-60"
                >
                  {loading && <Loader2 size={15} className="animate-spin" />}
                  <span>{loading ? "Updating Password..." : "Reset Password"}</span>
                </button>
              </form>
            </>
          )}

          <div className="mt-5 flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600">
            <ShieldCheck
              size={14}
              className="mt-0.5 shrink-0 text-slate-500"
            />
            <span>
              <strong>Security Notice:</strong> Never share your password or
              OTP. New Utkal Finance Ltd. staff will never ask for your login
              credentials.
            </span>
          </div>
        </div>
      </div>

      <p className="mt-5 text-center text-[11px] text-slate-500">
        © {CURRENT_YEAR} New Utkal Finance Ltd. • Protected &amp; Audit-Logged Session
      </p>
    </div>
  );
};

export default Login;
