export { formatINR } from "../../../utils/formatters";

export const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-slate-400 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100";

export const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-gray-700";

export const DOC_TYPE_OPTIONS = [
  "PAN / Income Proof",
  "Salary Slip (3 Months)",
  "6-Month Bank Statement",
  "ITR / GST Return",
  "Gold Appraisal Memo",
  "Vehicle Proforma Invoice / RC",
  "Property / Collateral Proof",
  "Other Supporting Document",
];

export const createEmptyDoc = () => ({
  documentType: "PAN / Income Proof",
  documentNumber: "",
  fileName: "",
  mimeType: "",
  contentBase64: "",
});

export const FREQUENCY_OPTIONS_BY_TYPE = {
  personal: [{ value: "monthly", label: "Monthly" }],
  group: [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "fortnightly", label: "15 Days" },
  ],
  business: [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "fortnightly", label: "15 Days" },
  ],
};

export const INSTALLMENT_LABEL_BY_FREQ = {
  monthly: "Monthly EMI",
  daily: "Daily Installment",
  weekly: "Weekly Installment",
  fortnightly: "15-Day Installment",
};

export const TENURE_INPUT_LABEL_BY_FREQ = {
  monthly: "No. of Months *",
  daily: "No. of Daily Installments *",
  weekly: "No. of Weekly Installments *",
  fortnightly: "No. of 15-Day Installments *",
};

export const DEFAULT_RATE_BY_TYPE = {
  personal: "14",
  group: "12",
  business: "13.5",
};

export const DEFAULT_TENURE_BY_FREQ = {
  monthly: "12",
  daily: "100",
  weekly: "24",
  fortnightly: "12",
};

export const FORM_STEPS = [
  { id: 1, title: "Loan & Borrower" },
  { id: 2, title: "Employment & Terms" },
  { id: 3, title: "Security & Docs" },
  { id: 4, title: "Review & Submit" },
];

export const INITIAL_FORM_STATE = {
  customerId: "",
  loanType: "personal",
  repaymentFrequency: "monthly",
  groupName: "",
  disbursementAccountId: "",
  principalAmount: "",
  interestRate: DEFAULT_RATE_BY_TYPE.personal,
  processingFeePercent: "1",
  installmentsCount: "12",
  monthlyIncome: "",
  existingMonthlyObligations: "0",
  purpose: "",
  collateralDetails: "",
  autoDebitEnabled: false,
};

export const INITIAL_EMPLOYMENT_STATE = {
  employmentType: "salaried",
  employerOrBusinessName: "",
  designationOrNature: "",
  workExperienceYears: "",
};

export const INITIAL_GUARANTOR_STATE = {
  hasGuarantor: false,
  fullName: "",
  relationship: "",
  phone: "",
  panNumber: "",
  monthlyIncome: "",
  address: "",
};

export const INITIAL_COLLATERAL_STATE = {
  goldGrossWeightGrams: "",
  goldNetWeightGrams: "",
  goldPurityKarat: "22",
  goldRatePerGram: "",
  goldPacketNumber: "",
  vehicleMakeModel: "",
  vehicleRegistrationNo: "",
  vehicleChassisNo: "",
  vehicleExShowroom: "",
  vehicleDownPayment: "",
  dealerName: "",
  assetDescription: "",
  estimatedValue: "",
  registrationOrSerialNo: "",
};

export const getPeriodicInterestRate = (annualRatePercent, frequency = "monthly") => {
  const annual = Number(annualRatePercent) || 0;
  if (annual <= 0) return 0;
  switch (frequency) {
    case "daily":
      return annual / (365 * 100);
    case "weekly":
      return (annual * 7) / (365 * 100);
    case "fortnightly":
      return (annual * 15) / (365 * 100);
    case "monthly":
    default:
      return annual / (12 * 100);
  }
};

export const toMonthlyEquivalent = (installmentRupees, frequency = "monthly") => {
  const amt = Number(installmentRupees) || 0;
  switch (frequency) {
    case "daily":
      return amt * 30;
    case "weekly":
      return amt * (30 / 7);
    case "fortnightly":
      return amt * 2;
    case "monthly":
    default:
      return amt;
  }
};

export const computeEmiPreview = ({
  principalRupees,
  annualRatePercent,
  installmentsCount,
  repaymentFrequency = "monthly",
  processingFeePercent,
}) => {
  const principalPaise = Math.round((Number(principalRupees) || 0) * 100);
  const count = Number.parseInt(installmentsCount, 10);
  const rate = Number(annualRatePercent);

  if (
    principalPaise < 100 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 1825 ||
    !Number.isFinite(rate) ||
    rate < 0 ||
    rate > 48
  ) {
    return null;
  }

  const periodicRate = getPeriodicInterestRate(rate, repaymentFrequency);
  let emiPaise;
  if (periodicRate === 0) {
    emiPaise = Math.round(principalPaise / count);
  } else {
    const factor = Math.pow(1 + periodicRate, count);
    emiPaise = Math.round(
      (principalPaise * periodicRate * factor) / (factor - 1)
    );
  }

  let remaining = principalPaise;
  let totalInterestPaise = 0;
  let totalPayablePaise = 0;
  for (let i = 1; i <= count; i += 1) {
    const interestPaise =
      periodicRate === 0 ? 0 : Math.round(remaining * periodicRate);
    let principalComp;
    let instAmt;
    if (i === count) {
      principalComp = remaining;
      instAmt = principalComp + interestPaise;
    } else {
      principalComp = Math.min(
        remaining,
        Math.max(0, emiPaise - interestPaise)
      );
      instAmt = principalComp + interestPaise;
    }
    remaining -= principalComp;
    totalInterestPaise += interestPaise;
    totalPayablePaise += instAmt;
  }

  const processingFeePaise = Math.round(
    principalPaise * ((Number(processingFeePercent) || 0) / 100)
  );
  const netDisbursalPaise = Math.max(0, principalPaise - processingFeePaise);

  return {
    emi: emiPaise / 100,
    totalInterest: totalInterestPaise / 100,
    totalPayable: totalPayablePaise / 100,
    processingFee: processingFeePaise / 100,
    netDisbursal: netDisbursalPaise / 100,
  };
};

export const computeFoirSummary = ({
  monthlyIncome,
  existingMonthlyObligations,
  repaymentFrequency,
  preview,
}) => {
  const income = Number(monthlyIncome) || 0;
  const existing = Number(existingMonthlyObligations) || 0;
  if (income <= 0 || !preview) return null;

  const monthlyEquivalentInstallment = toMonthlyEquivalent(
    preview.emi,
    repaymentFrequency
  );
  const maxAllowedTotal = income * 0.5;
  const maxEligibleEmi = Math.max(0, maxAllowedTotal - existing);
  const totalObligations = existing + monthlyEquivalentInstallment;
  const ratioPercent = (totalObligations / income) * 100;
  const eligible = totalObligations <= maxAllowedTotal;

  return {
    ratioPercent,
    maxEligibleEmi,
    monthlyEquivalentInstallment,
    totalObligations,
    eligible,
  };
};

export const computeGoldLtv = ({
  loanType,
  goldNetWeightGrams,
  goldRatePerGram,
  principalAmount,
}) => {
  if (loanType !== "gold") return null;
  const net = Number(goldNetWeightGrams) || 0;
  const rate = Number(goldRatePerGram) || 0;
  const principal = Number(principalAmount) || 0;
  if (net <= 0 || rate <= 0) return null;

  const valuation = net * rate;
  const maxLtv = 75;
  const maxLoan = valuation * (maxLtv / 100);
  const ltvPercent = principal > 0 ? (principal / valuation) * 100 : 0;

  return {
    valuation,
    maxLtv,
    maxLoan,
    ltvPercent,
    eligible: principal <= 0 || ltvPercent <= maxLtv,
  };
};

export const computeVehicleLtv = ({
  loanType,
  vehicleExShowroom,
  principalAmount,
}) => {
  if (loanType !== "vehicle") return null;
  const exShowroom = Number(vehicleExShowroom) || 0;
  const principal = Number(principalAmount) || 0;
  if (exShowroom <= 0 || principal <= 0) return null;

  const maxLtv = 85;
  const ltvPercent = (principal / exShowroom) * 100;
  return {
    maxLtv,
    ltvPercent,
    eligible: ltvPercent <= maxLtv,
  };
};

export const validateLoanApplicationStep = ({
  targetStep,
  form,
  loanType,
  prefillData,
  uniqueGroupMemberIds,
  guarantor,
}) => {
  if (targetStep === 1) {
    if (!form.customerId) {
      return "Please select an active Applicant Customer.";
    }
    if (
      prefillData?.customer?.kycStatus &&
      prefillData.customer.kycStatus !== "verified"
    ) {
      return "Customer KYC must be verified before applying for a loan.";
    }
    if (
      prefillData?.customer?.membershipStatus &&
      prefillData.customer.membershipStatus !== "active"
    ) {
      return "Customer must have active membership before applying for a loan.";
    }
    if (loanType === "group" && uniqueGroupMemberIds.length < 3) {
      return "Group loan requires at least 3 distinct existing CBS members (1 lead borrower + at least 2 co-members).";
    }
  }

  if (targetStep === 2) {
    const principal = Number(form.principalAmount);
    if (!Number.isFinite(principal) || principal < 1) {
      return "Please enter a valid Loan Amount (INR).";
    }
    const rate = Number(form.interestRate);
    if (
      form.interestRate === "" ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 48
    ) {
      return "Please enter a valid Interest Rate between 0% and 48% p.a.";
    }
    const count = Number.parseInt(form.installmentsCount, 10);
    if (!Number.isInteger(count) || count < 1 || count > 1825) {
      return "Installments count must be an integer between 1 and 1825.";
    }
    const income = Number(form.monthlyIncome);
    if (!Number.isFinite(income) || income <= 0) {
      return "Please enter a valid Monthly Income (INR) for FOIR eligibility.";
    }
  }

  if (targetStep === 3 && guarantor.hasGuarantor) {
    if (!guarantor.fullName.trim() || !guarantor.relationship.trim()) {
      return "Guarantor full name and relationship are required.";
    }
    if (
      guarantor.phone.trim() &&
      !/^[6-9]\d{9}$/.test(guarantor.phone.trim())
    ) {
      return "Guarantor phone must be a valid 10-digit Indian mobile number.";
    }
    if (
      guarantor.panNumber.trim() &&
      !/^[A-Za-z]{5}\d{4}[A-Za-z]$/.test(guarantor.panNumber.trim())
    ) {
      return "Guarantor PAN must follow valid Indian PAN format (e.g. ABCDE1234F).";
    }
  }

  return "";
};

export const countValidDocuments = (documents) =>
  documents.filter(
    (d) => d.documentType.trim() && (d.documentNumber.trim() || d.contentBase64)
  ).length;

export const buildLoanApplicationPayload = ({
  form,
  loanType,
  uniqueGroupMemberIds,
  employment,
  guarantor,
  collateral,
  documents,
}) => ({
  customerId: form.customerId,
  loanType,
  repaymentFrequency: form.repaymentFrequency,
  ...(loanType === "group"
    ? {
        groupName: form.groupName.trim(),
        groupMemberIds: uniqueGroupMemberIds,
      }
    : {}),
  ...(form.disbursementAccountId
    ? { disbursementAccountId: form.disbursementAccountId }
    : {}),
  principalAmount: form.principalAmount,
  interestRate: Number(form.interestRate),
  processingFeePercent: Number(form.processingFeePercent || 0),
  installmentsCount: Number.parseInt(form.installmentsCount, 10),
  monthlyIncome: form.monthlyIncome,
  existingMonthlyObligations: form.existingMonthlyObligations || 0,
  purpose: form.purpose.trim(),
  collateralDetails: form.collateralDetails.trim(),
  autoDebitEnabled: Boolean(form.autoDebitEnabled && form.disbursementAccountId),
  employmentProfile: {
    employmentType: employment.employmentType,
    employerOrBusinessName: employment.employerOrBusinessName.trim(),
    designationOrNature: employment.designationOrNature.trim(),
    workExperienceYears:
      employment.workExperienceYears === ""
        ? null
        : Number(employment.workExperienceYears),
  },
  guarantor: guarantor.hasGuarantor
    ? {
        hasGuarantor: true,
        fullName: guarantor.fullName.trim(),
        relationship: guarantor.relationship.trim(),
        phone: guarantor.phone.trim(),
        panNumber: guarantor.panNumber.trim().toUpperCase(),
        monthlyIncome: guarantor.monthlyIncome || 0,
        address: guarantor.address.trim(),
      }
    : { hasGuarantor: false },
  collateral:
    loanType === "gold"
      ? {
          goldGrossWeightGrams: collateral.goldGrossWeightGrams,
          goldNetWeightGrams: collateral.goldNetWeightGrams,
          goldPurityKarat: collateral.goldPurityKarat,
          goldRatePerGram: collateral.goldRatePerGram,
          goldPacketNumber: collateral.goldPacketNumber.trim(),
        }
      : loanType === "vehicle"
        ? {
            vehicleMakeModel: collateral.vehicleMakeModel.trim(),
            vehicleRegistrationNo: collateral.vehicleRegistrationNo.trim(),
            vehicleChassisNo: collateral.vehicleChassisNo.trim(),
            vehicleExShowroom: collateral.vehicleExShowroom,
            vehicleDownPayment: collateral.vehicleDownPayment,
            dealerName: collateral.dealerName.trim(),
          }
        : {
            assetDescription: collateral.assetDescription.trim(),
            estimatedValue: collateral.estimatedValue,
            registrationOrSerialNo: collateral.registrationOrSerialNo.trim(),
          },
  documents: documents
    .filter(
      (d) =>
        d.documentType.trim() && (d.documentNumber.trim() || d.contentBase64)
    )
    .map((d) => ({
      documentType: d.documentType.trim(),
      documentNumber:
        d.documentNumber.trim() || d.fileName || "Attached Document",
      ...(d.contentBase64
        ? {
            fileName: d.fileName,
            mimeType: d.mimeType,
            contentBase64: d.contentBase64,
          }
        : {}),
    })),
});
