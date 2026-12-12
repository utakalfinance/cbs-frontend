export const INPUT_CLASS =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100";

export const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-gray-700";

export const INITIAL_NOMINEE = {
  name: "",
  relationship: "",
  dateOfBirth: "",
  mobile: "",
  address: "",
  guardianName: "",
  guardianRelationship: "",
};

export const INITIAL_SERVICES = {
  chequeBook: false,
  passbook: true,
  eStatement: true,
  smsAlerts: true,
  emailAlerts: true,
  portalAccess: true,
};

export const INITIAL_DEPOSIT = {
  amount: "",
  paymentMode: "cash",
  depositorName: "",
  chequeNumber: "",
  chequeDate: "",
  bankName: "",
  remarks: "Initial account opening deposit",
};

export const isMinorDob = (dobStr) => {
  if (!dobStr) return false;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age < 18;
};

export const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export { formatINR } from "../../../utils/formatters";

export const pickDefaultProductForType = (products, nextType, custType) => {
  const list = products.filter(
    (p) => (p.accountType || "savings") === nextType
  );
  if (nextType === "current") {
    const targetCode = custType === "corporate" ? "CA-CORP" : "CA-BASIC";
    return (
      list.find((p) => p.productCode === targetCode) || list[0] || null
    );
  }
  if (custType === "minor") {
    return (
      list.find((p) => p.allowMinor || p.schemeCategory === "minor") ||
      list[0] ||
      null
    );
  }
  if (custType === "senior_citizen") {
    return (
      list.find((p) => p.schemeCategory === "senior_citizen") ||
      list.find((p) => p.isDefault) ||
      list[0] ||
      null
    );
  }
  return list.find((p) => p.isDefault) || list[0] || null;
};

export const buildAccountSubmission = ({
  customerId,
  hasPhotoDoc,
  hasSignatureDoc,
  requiresEdd,
  eddRemarks,
  isMinor,
  accountMode,
  jointHolders,
  authorizedSignatories,
  nomineeOptOut,
  nominee,
  nomineeIsMinor,
  includeInitialDeposit,
  initialDeposit,
  selectedCustomer,
  selectedProduct,
  savingsProductId,
  accountType,
  modeOfOperation,
  services,
  accountPurpose,
  expectedMonthlyTurnover,
  idempotencyKey,
}) => {
  if (!customerId) {
    return { error: "Please select an eligible customer." };
  }

  if (hasPhotoDoc === false || hasSignatureDoc === false) {
    return {
      error:
        "Primary customer is missing a Photograph or Specimen Signature in KYC Documents. Upload both before opening an account.",
    };
  }

  if (requiresEdd && eddRemarks.trim().length < 10) {
    return {
      error:
        "Enhanced Due Diligence (EDD) remarks (minimum 10 characters) are required for High-Risk / PEP customers.",
    };
  }

  if (isMinor && accountMode !== "minor") {
    return { error: "Minor customers must use Minor account mode." };
  }

  let cleanedJointHolders = [];
  if (accountMode === "joint") {
    cleanedJointHolders = jointHolders.filter((h) => h.customerId);
    if (cleanedJointHolders.length === 0) {
      return { error: "Please select at least one joint co-holder." };
    }
  }

  let cleanedSignatories = [];
  if (accountMode === "corporate") {
    cleanedSignatories = authorizedSignatories.filter((s) => s.name.trim());
    if (cleanedSignatories.length === 0) {
      return { error: "Please enter at least one authorized signatory." };
    }
  }

  if (accountMode !== "corporate" && !nomineeOptOut) {
    if (!nominee.name.trim() || !nominee.relationship) {
      return {
        error:
          "Please enter nominee name and relationship, or check the nominee opt-out declaration.",
      };
    }
    if (nomineeIsMinor && !nominee.guardianName.trim()) {
      return {
        error: "Guardian name is required when the nominee is a minor.",
      };
    }
  }

  if (includeInitialDeposit) {
    const amt = Number(initialDeposit.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return {
        error: "Please enter a valid positive initial deposit amount.",
      };
    }
    if (
      initialDeposit.paymentMode === "cheque" &&
      (!initialDeposit.chequeNumber.trim() || !initialDeposit.bankName.trim())
    ) {
      return {
        error:
          "Cheque number and bank name are required for initial cheque deposit.",
      };
    }
  }

  return {
    payload: {
      customerId,
      accountType,
      savingsProductId: selectedProduct?._id || savingsProductId || undefined,
      accountMode,
      modeOfOperation:
        accountMode === "joint" || accountMode === "corporate"
          ? modeOfOperation
          : accountMode === "minor"
            ? "minor_with_guardian"
            : "single",
      jointHolders: cleanedJointHolders,
      authorizedSignatories: cleanedSignatories,
      nomineeOptOut: accountMode === "corporate" ? true : nomineeOptOut,
      nominee:
        accountMode === "corporate" || nomineeOptOut ? undefined : nominee,
      services,
      accountPurpose: accountPurpose.trim(),
      expectedMonthlyTurnover,
      eddRemarks: eddRemarks.trim(),
      initialDeposit: includeInitialDeposit
        ? {
            amount: Number(initialDeposit.amount),
            paymentMode: initialDeposit.paymentMode,
            depositorName:
              initialDeposit.depositorName.trim() ||
              selectedCustomer?.fullName ||
              "",
            chequeNumber: initialDeposit.chequeNumber.trim(),
            chequeDate: initialDeposit.chequeDate || undefined,
            bankName: initialDeposit.bankName.trim(),
            remarks: initialDeposit.remarks.trim(),
          }
        : undefined,
      idempotencyKey,
    },
  };
};
