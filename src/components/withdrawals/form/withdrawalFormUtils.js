export const DENOMINATIONS = [500, 200, 100, 50, 20, 10, 5, 2, 1];

export const createInitialDenominations = () =>
  Object.fromEntries(DENOMINATIONS.map((d) => [d, ""]));

export const INITIAL_WITHDRAWAL_FORM = {
  accountId: "",
  withdrawalMode: "cash",
  amount: "",
  isThirdParty: false,
  payeeName: "",
  collectorPhone: "",
  collectorIdType: "aadhaar",
  collectorIdNumber: "",
  signatureVerified: false,
  panDeclaration: "pan_on_file",
  panReference: "",
  chequeNumber: "",
  chequeDate: "",
  chequeBearerType: "self",
  transferRail: "dd",
  payoutReference: "",
  beneficiaryBank: "",
  beneficiaryAccount: "",
  beneficiaryIfsc: "",
  remarks: "",
};

import { formatINR } from "../../../utils/formatters";
export { formatINR as formatBalance } from "../../../utils/formatters";

export const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `wdr-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const buildWithdrawalPayload = ({
  form,
  needsSignatureCheck,
  hasDenomInput,
  tallyMatches,
  tallyTotal,
  numericAmount,
  denominationEntries,
  requiresPanCompliance,
}) => {
  if (!form.accountId) {
    return { error: "Please select a source account." };
  }

  if (needsSignatureCheck && !form.signatureVerified) {
    return {
      error:
        "Please verify the account holder's photo & specimen signature before submitting counter payout.",
    };
  }

  if (form.withdrawalMode === "cash" && hasDenomInput && !tallyMatches) {
    return {
      error: `Cash denomination tally (${formatINR(tallyTotal)}) does not match payout Amount (${formatINR(numericAmount)}).`,
    };
  }

  const payload = {
    accountId: form.accountId,
    withdrawalMode: form.withdrawalMode,
    amount: form.amount,
    isThirdParty: form.isThirdParty,
    payeeName: form.payeeName.trim(),
    signatureVerified: form.signatureVerified,
    remarks: form.remarks.trim(),
  };

  if (form.isThirdParty) {
    payload.collectorPhone = form.collectorPhone.trim();
    payload.collectorIdType = form.collectorIdType;
    payload.collectorIdNumber = form.collectorIdNumber.trim();
  }

  if (form.withdrawalMode === "cash") {
    if (hasDenomInput) {
      payload.cashDenominations = denominationEntries.filter(
        (d) => d.count > 0
      );
    }
    if (requiresPanCompliance) {
      payload.panDeclaration = form.panDeclaration;
      if (form.panDeclaration === "pan_provided") {
        payload.panReference = form.panReference.trim().toUpperCase();
      }
    }
  }

  if (form.withdrawalMode === "cheque") {
    payload.chequeNumber = form.chequeNumber.trim();
    payload.chequeBearerType = form.chequeBearerType;
    if (form.chequeDate) {
      payload.chequeDate = form.chequeDate;
    }
  }

  if (form.withdrawalMode === "transfer") {
    payload.transferRail = form.transferRail;
    payload.payoutReference = form.payoutReference.trim();
    payload.beneficiaryBank = form.beneficiaryBank.trim();
    payload.beneficiaryAccount = form.beneficiaryAccount.trim();
    payload.beneficiaryIfsc = form.beneficiaryIfsc.trim().toUpperCase();
  }

  return { payload };
};
