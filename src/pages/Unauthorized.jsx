import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

const Unauthorized = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] px-4">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center space-y-3">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-700">
          <ShieldAlert size={20} />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">
          403 — Access Denied
        </h1>
        <p className="text-xs text-slate-500">
          Your role does not include permission to access this module.
        </p>
        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center rounded-md bg-blue-900 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
