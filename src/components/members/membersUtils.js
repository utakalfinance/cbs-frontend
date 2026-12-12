import { env } from "../../config/env";
import { formatDate as formatShortDate } from "../../utils/formatters";

export const STATUS_BADGES = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  inactive: "bg-slate-100 text-slate-600 border-slate-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
};

export const SYNC_BADGES = {
  synced: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending_sync: "bg-amber-50 text-amber-700 border-amber-200",
  ineligible: "bg-slate-100 text-slate-600 border-slate-200",
};

export const KYC_BADGES = {
  verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

export const EMAIL_BADGES = {
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  pending: "bg-slate-100 text-slate-600 border-slate-200",
  failed: "bg-red-50 text-red-700 border-red-200",
};

export const formatDate = (value) => formatShortDate(value, "—");

export const formatCurrency = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
};

export const isSafeUrl = (url) =>
  typeof url === "string" && /^(https?:\/\/|\/)/i.test(url.trim());

export const resolveDocUrl = (url) => {
  const clean = String(url || "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.startsWith("/") && env.websiteUrl) {
    return `${env.websiteUrl}${clean}`;
  }
  return clean;
};

export const formatBoolean = (val) => {
  if (val === true) return "Yes";
  if (val === false) return "No";
  return "—";
};

export const renderMemberAddress = (addr, comm = false) => {
  if (!addr) return "—";
  const parts = comm
    ? [
        addr.commAddress1,
        addr.commAddress2,
        addr.commVillageTown,
        addr.commDistrict,
        addr.commState,
        addr.commPincode,
        addr.commCountry,
      ]
    : [
        addr.address1,
        addr.address2,
        addr.villageTown,
        addr.district,
        addr.state,
        addr.pincode,
        addr.country,
      ];
  return parts.filter(Boolean).join(", ") || "—";
};

export const KNOWN_MEMBER_KEYS = new Set([
  "_id",
  "__v",
  "memberId",
  "applicationId",
  "applicationRefId",
  "userId",
  "name",
  "email",
  "mobile",
  "membershipType",
  "role",
  "branch",
  "introducer",
  "empId",
  "membershipAmount",
  "numberOfShares",
  "shareValue",
  "processingFee",
  "totalContribution",
  "status",
  "joiningDate",
  "credentialsEmailStatus",
  "personalDetails",
  "contactDetails",
  "addressDetails",
  "nomineeDetails",
  "membershipDetails",
  "documentDetails",
  "paymentDetails",
  "applicationDetails",
  "createdAt",
  "updatedAt",
  "paidAmount",
  "syncState",
  "eligibleForSync",
  "syncErrorReason",
  "cbsCustomer",
]);
