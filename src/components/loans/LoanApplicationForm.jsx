import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calculator,
  Check,
  CheckCircle2,
  FileText,
  Plus,
  Search,
  Shield,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import api from "../../lib/api";

const formatINR = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const DOC_TYPE_OPTIONS = [
  "PAN / Income Proof",
  "Salary Slip (3 Months)",
  "6-Month Bank Statement",
  "ITR / GST Return",
  "Gold Appraisal Memo",
  "Vehicle Proforma Invoice / RC",
  "Property / Collateral Proof",
  "Other Supporting Document",
];

const createEmptyDoc = () => ({
  documentType: "PAN / Income Proof",
  documentNumber: "",
  fileName: "",
  mimeType: "",
  contentBase64: "",
});

const FREQUENCY_OPTIONS_BY_TYPE = {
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

const INSTALLMENT_LABEL_BY_FREQ = {
  monthly: "Monthly EMI",
  daily: "Daily Installment",
  weekly: "Weekly Installment",
  fortnightly: "15-Day Installment",
};

const TENURE_INPUT_LABEL_BY_FREQ = {
  monthly: "No. of Months *",
  daily: "No. of Daily Installments *",
  weekly: "No. of Weekly Installments *",
  fortnightly: "No. of 15-Day Installments *",
};

const DEFAULT_RATE_BY_TYPE = {
  personal: "14",
  group: "12",
  business: "13.5",
};

const FORM_STEPS = [
  { id: 1, title: "Loan & Borrower" },
  { id: 2, title: "Employment & Terms" },
  { id: 3, title: "Security & Docs" },
  { id: 4, title: "Review & Submit" },
];

const getPeriodicInterestRate = (annualRatePercent, frequency = "monthly") => {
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

const toMonthlyEquivalent = (installmentRupees, frequency = "monthly") => {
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

const computeEmiPreview = ({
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

function SectionCard({ icon: Icon, title, subtitle, action, children }) {
  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-3 pb-3.5 mb-4 border-b border-slate-100">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function LoanApplicationForm({ onSuccess, onCancel }) {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [groupCandidates, setGroupCandidates] = useState([]);
  const [groupMemberObjects, setGroupMemberObjects] = useState([]);
  const [customerAccounts, setCustomerAccounts] = useState([]);
  const [prefillData, setPrefillData] = useState(null);
  const [loadingPrefill, setLoadingPrefill] = useState(false);
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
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
  });

  const [employment, setEmployment] = useState({
    employmentType: "salaried",
    employerOrBusinessName: "",
    designationOrNature: "",
    workExperienceYears: "",
  });

  const [guarantor, setGuarantor] = useState({
    hasGuarantor: false,
    fullName: "",
    relationship: "",
    phone: "",
    panNumber: "",
    monthlyIncome: "",
    address: "",
  });

  const [collateral, setCollateral] = useState({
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
  });

  const [documents, setDocuments] = useState([createEmptyDoc()]);

  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [loadingGroupCandidates, setLoadingGroupCandidates] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (form.loanType !== "group") return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setLoadingGroupCandidates(true);
        const { data } = await api.get("/customers", {
          params: {
            status: "active",
            limit: 30,
            search: groupSearch.trim() || undefined,
          },
        });
        if (!cancelled) setGroupCandidates(data.data || []);
      } catch {
        if (!cancelled) setGroupCandidates([]);
      } finally {
        if (!cancelled) setLoadingGroupCandidates(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.loanType, groupSearch]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setLoadingCustomers(true);
        const { data } = await api.get("/customers", {
          params: {
            status: "active",
            limit: 30,
            search: customerSearch.trim() || undefined,
          },
        });
        if (!cancelled) setCustomers(data.data || []);
      } catch {
        if (!cancelled) setCustomers([]);
      } finally {
        if (!cancelled) setLoadingCustomers(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  useEffect(() => {
    if (!form.customerId) return;
    let cancelled = false;
    setLoadingPrefill(true);

    Promise.all([
      api.get("/accounts", {
        params: {
          customerId: form.customerId,
          accountType: "savings",
          status: "active",
          limit: 20,
        },
      }),
      api.get(`/loans/customer-prefill/${form.customerId}`),
    ])
      .then(([accountsRes, prefillRes]) => {
        if (cancelled) return;
        setCustomerAccounts(accountsRes.data?.data || []);
        const prefill = prefillRes.data?.data || null;
        setPrefillData(prefill);

        if (prefill?.suggestedPrefill) {
          const {
            employmentType,
            designationOrNature,
            monthlyIncome,
            suggestedDoc,
          } = prefill.suggestedPrefill;

          setEmployment((prev) => ({
            ...prev,
            employmentType: employmentType || prev.employmentType,
            designationOrNature: designationOrNature || "",
          }));

          if (monthlyIncome) {
            setForm((prev) =>
              prev.monthlyIncome
                ? prev
                : { ...prev, monthlyIncome: String(monthlyIncome) }
            );
          }

          if (suggestedDoc?.documentNumber) {
            setDocuments((prev) => {
              if (
                prev.length === 1 &&
                !prev[0].documentNumber &&
                !prev[0].contentBase64
              ) {
                return [
                  {
                    ...prev[0],
                    documentType: suggestedDoc.documentType,
                    documentNumber: suggestedDoc.documentNumber,
                  },
                ];
              }
              return prev;
            });
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCustomerAccounts([]);
          setPrefillData(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPrefill(false);
      });

    return () => {
      cancelled = true;
    };
  }, [form.customerId]);

  const loanType = form.loanType || "personal";
  const frequencyOptions =
    FREQUENCY_OPTIONS_BY_TYPE[loanType] || FREQUENCY_OPTIONS_BY_TYPE.personal;

  const preview = useMemo(() => {
    if (form.interestRate === "") return null;
    return computeEmiPreview({
      principalRupees: form.principalAmount,
      annualRatePercent: form.interestRate,
      installmentsCount: form.installmentsCount,
      repaymentFrequency: form.repaymentFrequency,
      processingFeePercent: form.processingFeePercent,
    });
  }, [
    form.principalAmount,
    form.interestRate,
    form.installmentsCount,
    form.repaymentFrequency,
    form.processingFeePercent,
  ]);

  const foirSummary = useMemo(() => {
    const income = Number(form.monthlyIncome) || 0;
    const existing = Number(form.existingMonthlyObligations) || 0;
    if (income <= 0 || !preview) return null;

    const monthlyEquivalentInstallment = toMonthlyEquivalent(
      preview.emi,
      form.repaymentFrequency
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
  }, [
    form.monthlyIncome,
    form.existingMonthlyObligations,
    form.repaymentFrequency,
    preview,
  ]);

  const goldLtv = useMemo(() => {
    if (loanType !== "gold") return null;
    const net = Number(collateral.goldNetWeightGrams) || 0;
    const rate = Number(collateral.goldRatePerGram) || 0;
    const principal = Number(form.principalAmount) || 0;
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
  }, [
    loanType,
    collateral.goldNetWeightGrams,
    collateral.goldRatePerGram,
    form.principalAmount,
  ]);

  const vehicleLtv = useMemo(() => {
    if (loanType !== "vehicle") return null;
    const exShowroom = Number(collateral.vehicleExShowroom) || 0;
    const principal = Number(form.principalAmount) || 0;
    if (exShowroom <= 0 || principal <= 0) return null;

    const maxLtv = 85;
    const ltvPercent = (principal / exShowroom) * 100;
    return {
      maxLtv,
      ltvPercent,
      eligible: ltvPercent <= maxLtv,
    };
  }, [
    loanType,
    collateral.vehicleExShowroom,
    form.principalAmount,
  ]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: type === "checkbox" ? checked : value };
      if (name === "loanType") {
        const allowed =
          FREQUENCY_OPTIONS_BY_TYPE[value] || FREQUENCY_OPTIONS_BY_TYPE.personal;
        if (!allowed.some((opt) => opt.value === next.repaymentFrequency)) {
          next.repaymentFrequency = allowed[0].value;
        }
        next.interestRate = DEFAULT_RATE_BY_TYPE[value] || "12";
        if (value === "personal") {
          next.installmentsCount = "12";
        } else if (next.repaymentFrequency === "daily") {
          next.installmentsCount = "100";
        } else if (next.repaymentFrequency === "weekly") {
          next.installmentsCount = "24";
        } else if (next.repaymentFrequency === "fortnightly") {
          next.installmentsCount = "12";
        }
      }
      if (name === "repaymentFrequency") {
        if (value === "daily") next.installmentsCount = "100";
        else if (value === "weekly") next.installmentsCount = "24";
        else if (value === "fortnightly") next.installmentsCount = "12";
        else next.installmentsCount = "12";
      }
      if (name === "customerId") {
        next.disbursementAccountId = "";
        next.autoDebitEnabled = false;
        if (!value) {
          setCustomerAccounts([]);
          setPrefillData(null);
        }
        setGroupMemberObjects((prevMembers) =>
          prevMembers.filter((m) => m._id !== value)
        );
      }
      if (name === "disbursementAccountId" && !value) {
        next.autoDebitEnabled = false;
      }
      return next;
    });
  };

  const handleSelectCustomer = (customer) => {
    if (!customer?._id) return;
    setSelectedCustomer(customer);
    setError("");
    setForm((prev) => ({
      ...prev,
      customerId: customer._id,
      disbursementAccountId: "",
      autoDebitEnabled: false,
    }));
    setGroupMemberObjects((prevMembers) =>
      prevMembers.filter((m) => m._id !== customer._id)
    );
  };

  const handleClearCustomer = () => {
    setSelectedCustomer(null);
    setCustomerAccounts([]);
    setPrefillData(null);
    setForm((prev) => ({
      ...prev,
      customerId: "",
      disbursementAccountId: "",
      autoDebitEnabled: false,
    }));
  };

  const leadCustomerObj = useMemo(
    () =>
      selectedCustomer ||
      customers.find((c) => c._id === form.customerId) ||
      null,
    [selectedCustomer, customers, form.customerId]
  );

  const uniqueGroupMemberIds = useMemo(() => {
    const ids = [
      ...(form.customerId ? [form.customerId] : []),
      ...groupMemberObjects.map((m) => m._id),
    ];
    return Array.from(new Set(ids));
  }, [form.customerId, groupMemberObjects]);

  const handleAddGroupMember = (memberObj) => {
    if (!memberObj?._id) return;
    if (memberObj._id === form.customerId) return;
    setGroupMemberObjects((prev) =>
      prev.some((m) => m._id === memberObj._id) ? prev : [...prev, memberObj]
    );
  };

  const handleRemoveGroupMember = (memberId) => {
    setGroupMemberObjects((prev) => prev.filter((m) => m._id !== memberId));
  };

  const handleDocFileChange = (idx, file, inputEl = null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Uploaded document must be 2 MB or smaller.");
      if (inputEl) inputEl.value = "";
      return;
    }
    const allowedTypes = new Set([
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "application/pdf",
    ]);
    if (file.type && !allowedTypes.has(file.type.toLowerCase())) {
      setError("Unsupported file format. Please attach PDF, JPG, PNG, or WebP.");
      if (inputEl) inputEl.value = "";
      return;
    }
    const normalizedMime =
      file.type?.toLowerCase() === "image/jpg" ? "image/jpeg" : file.type;
    const reader = new FileReader();
    reader.onload = () => {
      setError("");
      setDocuments((prev) =>
        prev.map((doc, i) =>
          i === idx
            ? {
                ...doc,
                documentNumber: doc.documentNumber.trim()
                  ? doc.documentNumber
                  : file.name,
                fileName: file.name,
                mimeType: normalizedMime,
                contentBase64: String(reader.result || ""),
              }
            : doc
        )
      );
      if (inputEl) inputEl.value = "";
    };
    reader.onerror = () => {
      setError("Unable to read the selected file. Please try again.");
      if (inputEl) inputEl.value = "";
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (targetStep) => {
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

  const handleNextStep = () => {
    const validationError = validateStep(step);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleBackStep = () => {
    setError("");
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleStepClick = (targetId) => {
    if (targetId === step) return;
    if (targetId < step) {
      setError("");
      setStep(targetId);
      return;
    }
    for (let s = step; s < targetId; s += 1) {
      const err = validateStep(s);
      if (err) {
        setError(err);
        return;
      }
    }
    setError("");
    setStep(targetId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < 4) {
      handleNextStep();
      return;
    }
    setError("");

    for (const s of [1, 2, 3]) {
      const err = validateStep(s);
      if (err) {
        setError(err);
        setStep(s);
        return;
      }
    }

    const payload = {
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
      autoDebitEnabled: Boolean(
        form.autoDebitEnabled && form.disbursementAccountId
      ),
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
            d.documentType.trim() &&
            (d.documentNumber.trim() || d.contentBase64)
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
    };

    try {
      setSubmitting(true);
      const { data } = await api.post("/loans", payload);
      onSuccess?.(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit loan application"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-slate-400 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100";
  const labelClass = "mb-1.5 block text-xs font-medium text-gray-700";

  return (
    <form onSubmit={handleSubmit} className="min-h-full flex flex-col justify-between gap-4">
      <div className="space-y-4">
      {/* Stepper Header */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {FORM_STEPS.map((s) => {
            const isActive = step === s.id;
            const isCompleted = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-left text-[11px] transition ${
                  isActive
                    ? "border-blue-900 bg-blue-900 text-white shadow-2xs"
                    : isCompleted
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70"
                      : "border-slate-200 bg-slate-50/70 text-slate-500 hover:border-slate-300"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isActive
                      ? "bg-white text-blue-900"
                      : isCompleted
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {isCompleted ? <Check size={12} /> : s.id}
                </span>
                <span className="font-medium leading-tight">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 1 && (
        <>
      {/* 1. Loan Type, Repayment Frequency & Borrower */}
      <SectionCard
        icon={UserCheck}
        title="Loan Type, Frequency & Borrower"
        subtitle="Choose Personal (Monthly), Group (Daily / Weekly / 15 Days), or Business (Daily / Weekly / 15 Days)."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Loan Type *</label>
              <select
                name="loanType"
                value={form.loanType}
                onChange={handleChange}
                required
                className={inputClass}
              >
                <option value="personal">Personal Loan (Monthly)</option>
                <option value="group">
                  Group Loan (Daily / Weekly / 15 Days • Min 3 Members)
                </option>
                <option value="business">
                  Business Loan (Daily / Weekly / 15 Days)
                </option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Repayment Frequency *</label>
              <select
                name="repaymentFrequency"
                value={form.repaymentFrequency}
                onChange={handleChange}
                disabled={frequencyOptions.length === 1}
                required
                className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600`}
              >
                {frequencyOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {frequencyOptions.length === 1 && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Personal loans use fixed monthly EMIs.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className={labelClass}>
              {loanType === "group"
                ? "Group Leader / Primary Borrower (Member #1) *"
                : "Applicant Customer *"}
            </label>

            {form.customerId && leadCustomerObj ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {leadCustomerObj.fullName}{" "}
                    <span className="font-mono text-xs font-medium text-blue-900">
                      ({leadCustomerObj.customerCode})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {leadCustomerObj.phone || "No phone"}
                    {leadCustomerObj.kycStatus ? ` • KYC: ${leadCustomerObj.kycStatus}` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleClearCustomer}
                  className="shrink-0 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-900 hover:bg-blue-50 transition-colors"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search active customer by name, CIF code, or phone..."
                    className={`${inputClass} pl-9`}
                  />
                </div>

                <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                  {loadingCustomers ? (
                    <p className="p-3 text-xs text-slate-500">
                      Searching active customers...
                    </p>
                  ) : customers.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500">
                      No active customers matched your search.
                    </p>
                  ) : (
                    customers.map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => handleSelectCustomer(c)}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs hover:bg-blue-50/70 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {c.fullName}{" "}
                            <span className="font-mono text-blue-900">
                              ({c.customerCode})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {c.phone || "No phone"}
                            {c.membershipId ? ` • ${c.membershipId}` : ""}
                          </p>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${
                              c.kycStatus === "verified"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            }`}
                          >
                            KYC: {c.kycStatus || "pending"}
                          </span>
                          <span className="text-[11px] font-medium text-blue-800">
                            Select
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {form.customerId && (
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs space-y-2">
                {loadingPrefill ? (
                  <p className="text-slate-500">
                    Fetching customer &amp; website application details...
                  </p>
                ) : prefillData ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700">
                        Fetched Applicant &amp; Application Profile
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            prefillData.customer?.kycStatus === "verified"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          KYC: {prefillData.customer?.kycStatus}
                        </span>
                        {prefillData.application?.applicationId && (
                          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] text-blue-900">
                            App: {prefillData.application.applicationId}
                          </span>
                        )}
                        {prefillData.customer?.membershipId && (
                          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] text-indigo-700">
                            {prefillData.customer.membershipId}
                          </span>
                        )}
                      </div>
                    </div>

                    {prefillData.customer?.kycStatus !== "verified" && (
                      <p className="text-[11px] font-medium text-amber-800">
                        Note: Customer KYC must be verified before applying for a loan.
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px] text-slate-600">
                      <div>
                        <span className="text-slate-400">Branch: </span>
                        <span className="font-medium text-gray-900">
                          {prefillData.application?.branch ||
                            (prefillData.customer?.homeBranch?.branchName
                              ? `${prefillData.customer.homeBranch.branchCode} - ${prefillData.customer.homeBranch.branchName}`
                              : "—")}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Occupation: </span>
                        <span className="font-medium text-gray-900">
                          {prefillData.application?.occupation ||
                            prefillData.customer?.occupation ||
                            "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">PAN / ID: </span>
                        <span className="font-mono font-medium text-gray-900">
                          {prefillData.application?.pan ||
                            prefillData.customer?.panMasked ||
                            prefillData.application?.documentDetails
                              ?.idProofNumber ||
                            prefillData.customer?.kycDocumentMasked ||
                            "—"}
                        </span>
                      </div>
                      {prefillData.application?.introducer && (
                        <div>
                          <span className="text-slate-400">Introducer: </span>
                          <span className="font-medium text-gray-900">
                            {prefillData.application.introducer}
                            {prefillData.application.empId
                              ? ` (${prefillData.application.empId})`
                              : ""}
                          </span>
                        </div>
                      )}
                      {prefillData.application?.nominee && (
                        <div>
                          <span className="text-slate-400">Nominee: </span>
                          <span className="font-medium text-gray-900">
                            {prefillData.application.nominee.fullName} (
                            {prefillData.application.nominee.relationship ||
                              "Nominee"}
                            )
                          </span>
                        </div>
                      )}
                      {prefillData.application?.witness1 && (
                        <div>
                          <span className="text-slate-400">Witness: </span>
                          <span className="font-medium text-gray-900">
                            {prefillData.application.witness1.fullName} (
                            {prefillData.application.witness1.mobile || "—"})
                          </span>
                        </div>
                      )}
                      {prefillData.application?.addressText && (
                        <div className="sm:col-span-2 lg:col-span-3">
                          <span className="text-slate-400">Address: </span>
                          <span className="font-medium text-gray-900">
                            {prefillData.application.addressText}
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            )}
          </div>

          {loanType === "group" && (
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                    Group Members (Minimum 3 Existing CBS Members Required)
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Select at least 2 co-members in addition to the Group Leader. All members must be active with verified KYC.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    uniqueGroupMemberIds.length >= 3
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {uniqueGroupMemberIds.length} / 3 Selected
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Group / SHG Name</label>
                  <input
                    type="text"
                    name="groupName"
                    value={form.groupName}
                    onChange={handleChange}
                    maxLength={120}
                    placeholder="e.g. Maa Tarini Women SHG"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    Search Existing CBS Customers to Add
                  </label>
                  <input
                    type="text"
                    value={groupSearch}
                    onChange={(e) => setGroupSearch(e.target.value)}
                    placeholder="Search co-member by name, code, or phone..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Selected Members ({uniqueGroupMemberIds.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {leadCustomerObj ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900">
                      1. {leadCustomerObj.fullName} ({leadCustomerObj.customerCode})
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px]">
                        Lead
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Select a Group Leader above first.
                    </span>
                  )}

                  {groupMemberObjects.map((m, idx) => (
                    <span
                      key={m._id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-800"
                    >
                      {idx + 2}. {m.fullName} ({m.customerCode})
                      <button
                        type="button"
                        onClick={() => handleRemoveGroupMember(m._id)}
                        className="text-red-500 hover:text-red-700"
                        title="Remove co-member"
                      >
                        <Trash2 size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                {loadingGroupCandidates ? (
                  <p className="p-3 text-xs text-slate-500">
                    Searching active customers...
                  </p>
                ) : (
                  groupCandidates
                    .filter((c) => !uniqueGroupMemberIds.includes(c._id))
                    .map((c) => (
                      <div
                        key={c._id}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-slate-50"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">
                            {c.fullName}{" "}
                            <span className="font-mono text-slate-500">
                              ({c.customerCode})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {c.phone} • KYC: {c.kycStatus} • Membership:{" "}
                            {c.membershipStatus}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddGroupMember(c)}
                          className="shrink-0 inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100"
                        >
                          <Plus size={12} /> Add
                        </button>
                      </div>
                    ))
                )}
                {!loadingGroupCandidates &&
                  groupCandidates.filter(
                    (c) => !uniqueGroupMemberIds.includes(c._id)
                  ).length === 0 && (
                    <p className="p-3 text-xs text-slate-500">
                      No additional active customers match this search.
                    </p>
                  )}
              </div>
            </div>
          )}
        </div>
      </SectionCard>
        </>
      )}

      {step === 2 && (
        <>
      {/* 2. Employment / Business Profile */}
      <SectionCard
        icon={Briefcase}
        title="Employment / Business Profile"
        subtitle="Verify borrower occupation stability and repayment source."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Employment Type</label>
            <select
              value={employment.employmentType}
              onChange={(e) =>
                setEmployment((p) => ({ ...p, employmentType: e.target.value }))
              }
              className={inputClass}
            >
              <option value="salaried">Salaried</option>
              <option value="self_employed">Self-Employed / Professional</option>
              <option value="business">Business Owner / Trader</option>
              <option value="agriculture">Agriculture / Allied</option>
              <option value="retired">Retired / Pensioner</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Employer / Business Name</label>
            <input
              type="text"
              value={employment.employerOrBusinessName}
              onChange={(e) =>
                setEmployment((p) => ({
                  ...p,
                  employerOrBusinessName: e.target.value,
                }))
              }
              maxLength={120}
              placeholder="e.g. Utkal Agro Traders / TCS"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Designation / Business Nature</label>
            <input
              type="text"
              value={employment.designationOrNature}
              onChange={(e) =>
                setEmployment((p) => ({
                  ...p,
                  designationOrNature: e.target.value,
                }))
              }
              maxLength={100}
              placeholder="e.g. Senior Engineer / Retail Hardware"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Experience / Vintage (Years)</label>
            <input
              type="number"
              min="0"
              max="70"
              step="0.5"
              value={employment.workExperienceYears}
              onChange={(e) =>
                setEmployment((p) => ({
                  ...p,
                  workExperienceYears: e.target.value,
                }))
              }
              placeholder="e.g. 4"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
        </div>
      </SectionCard>

      {/* 3. Loan Terms & Live EMI / FOIR Assessment */}
      <SectionCard
        icon={Calculator}
        title="Loan Terms & Eligibility Assessment"
        subtitle="Configure principal, tenure, disbursement mode, and borrower FOIR capacity."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className={labelClass}>Loan Amount (INR) *</label>
              <input
                type="number"
                name="principalAmount"
                value={form.principalAmount}
                onChange={handleChange}
                min="100"
                step="0.01"
                placeholder="e.g. 50000"
                required
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={labelClass}>Interest Rate (% p.a.) *</label>
              <input
                type="number"
                name="interestRate"
                value={form.interestRate}
                onChange={handleChange}
                min="0"
                max="48"
                step="0.01"
                placeholder="e.g. 14"
                required
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={labelClass}>
                {TENURE_INPUT_LABEL_BY_FREQ[form.repaymentFrequency] ||
                  "Installments *"}
              </label>
              <input
                type="number"
                name="installmentsCount"
                value={form.installmentsCount}
                onChange={handleChange}
                min="1"
                max="1825"
                required
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={labelClass}>Processing Fee (%)</label>
              <input
                type="number"
                name="processingFeePercent"
                value={form.processingFeePercent}
                onChange={handleChange}
                min="0"
                max="10"
                step="0.1"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Disbursement Savings Account</label>
            <select
              name="disbursementAccountId"
              value={form.disbursementAccountId}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Cash / Direct Payout</option>
              {customerAccounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.accountNumber}
                </option>
              ))}
            </select>
          </div>

          {form.disbursementAccountId && (
            <label className="flex items-center gap-2.5 rounded-lg border border-blue-200/80 bg-blue-50/50 px-3.5 py-2.5 text-xs sm:text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="autoDebitEnabled"
                checked={form.autoDebitEnabled}
                onChange={handleChange}
                className="rounded border-gray-300 accent-blue-900"
              />
              Enable Standing Instruction (SI) Auto-Debit on EMI due dates from this savings account
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Monthly Income (INR) *</label>
              <input
                type="number"
                name="monthlyIncome"
                value={form.monthlyIncome}
                onChange={handleChange}
                min="1"
                step="0.01"
                required
                placeholder="Used for 50% FOIR eligibility check"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={labelClass}>
                Existing Monthly Obligations (INR)
              </label>
              <input
                type="number"
                name="existingMonthlyObligations"
                value={form.existingMonthlyObligations}
                onChange={handleChange}
                min="0"
                step="0.01"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          {preview && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Live EMI &amp; Disbursal Preview
                </span>
                {foirSummary && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      foirSummary.eligible
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {foirSummary.eligible ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <AlertCircle size={13} />
                    )}
                    FOIR {foirSummary.ratioPercent.toFixed(1)}%{" "}
                    {foirSummary.eligible ? "(Eligible ≤ 50%)" : "(Exceeds 50% limit)"}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">
                    {INSTALLMENT_LABEL_BY_FREQ[form.repaymentFrequency] ||
                      "Installment"}
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-blue-900 tabular-nums">
                    {formatINR(preview.emi)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Processing Fee</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900 tabular-nums">
                    {formatINR(preview.processingFee)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Net Disbursal</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                    {formatINR(preview.netDisbursal)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Total Interest</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900 tabular-nums">
                    {formatINR(preview.totalInterest)}
                  </p>
                </div>
              </div>

              {foirSummary && form.repaymentFrequency !== "monthly" && (
                <p className="text-[11px] text-slate-500">
                  Monthly equivalent obligation for FOIR:{" "}
                  <strong className="font-mono text-slate-700 tabular-nums">
                    {formatINR(foirSummary.monthlyEquivalentInstallment)}/mo
                  </strong>
                </p>
              )}

              {foirSummary && !foirSummary.eligible && (
                <p className="text-xs text-red-700">
                  Maximum eligible EMI at 50% FOIR is{" "}
                  <strong className="font-mono tabular-nums">
                    {formatINR(foirSummary.maxEligibleEmi)}
                  </strong>
                  . Increase tenure or reduce requested principal.
                </p>
              )}
            </div>
          )}
        </div>
      </SectionCard>
        </>
      )}

      {step === 3 && (
        <>
      {/* 4. Product-Specific Collateral & Purpose */}
      <SectionCard
        icon={Shield}
        title={
          loanType === "gold"
            ? "Gold Pledge Valuation & LTV Check"
            : loanType === "vehicle"
              ? "Vehicle Asset & Margin Details"
              : loanType === "group"
                ? "Group Loan & Security Details"
                : loanType === "business" || loanType === "other"
                  ? "Security / Collateral Details"
                  : "Loan Purpose & Optional Security"
        }
        subtitle={
          loanType === "gold"
            ? "Capture ornament weights, purity, and validate RBI LTV cap."
            : loanType === "vehicle"
              ? "Record vehicle details, invoice valuation, and down payment margin."
              : loanType === "group"
                ? "Specify group / JLG details, loan purpose, and optional security."
                : "Specify loan purpose and any pledged asset or collateral."
        }
      >
        <div className="space-y-4">
          {loanType === "gold" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Gross Weight (grams) *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    required
                    value={collateral.goldGrossWeightGrams}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldGrossWeightGrams: e.target.value,
                      }))
                    }
                    placeholder="e.g. 22.5"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Net Gold Weight (grams) *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    required
                    value={collateral.goldNetWeightGrams}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldNetWeightGrams: e.target.value,
                      }))
                    }
                    placeholder="e.g. 20.0"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Purity (Karat) *</label>
                  <select
                    value={collateral.goldPurityKarat}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldPurityKarat: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="22">22K (916 Hallmarked)</option>
                    <option value="24">24K (999 Pure)</option>
                    <option value="20">20K</option>
                    <option value="18">18K</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Gold Rate (₹ / gram) *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={collateral.goldRatePerGram}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldRatePerGram: e.target.value,
                      }))
                    }
                    placeholder="e.g. 6800"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Vault Packet / Seal Number</label>
                  <input
                    type="text"
                    value={collateral.goldPacketNumber}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        goldPacketNumber: e.target.value,
                      }))
                    }
                    maxLength={60}
                    placeholder="e.g. PKT-GLD-2026-041"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              {goldLtv && (
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    goldLtv.eligible
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-900"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Appraised Value:{" "}
                      <strong className="font-mono tabular-nums">
                        {formatINR(goldLtv.valuation)}
                      </strong>{" "}
                      • Max Eligible ({goldLtv.maxLtv}% LTV):{" "}
                      <strong className="font-mono tabular-nums">
                        {formatINR(goldLtv.maxLoan)}
                      </strong>
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      LTV: {goldLtv.ltvPercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              )}
            </>
          )}

          {loanType === "vehicle" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Vehicle Make &amp; Model *</label>
                  <input
                    type="text"
                    required
                    value={collateral.vehicleMakeModel}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleMakeModel: e.target.value,
                      }))
                    }
                    placeholder="e.g. Maruti Swift VXi 2026"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Dealer / Seller Name</label>
                  <input
                    type="text"
                    value={collateral.dealerName}
                    onChange={(e) =>
                      setCollateral((p) => ({ ...p, dealerName: e.target.value }))
                    }
                    placeholder="Authorized dealership name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    Ex-Showroom / IDV Value (INR) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={collateral.vehicleExShowroom}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleExShowroom: e.target.value,
                      }))
                    }
                    placeholder="e.g. 750000"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Down Payment / Margin (INR)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={collateral.vehicleDownPayment}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleDownPayment: e.target.value,
                      }))
                    }
                    placeholder="e.g. 150000"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelClass}>RC / Registration No.</label>
                  <input
                    type="text"
                    value={collateral.vehicleRegistrationNo}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleRegistrationNo: e.target.value,
                      }))
                    }
                    placeholder="e.g. OD02AB1234"
                    className={`${inputClass} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Chassis / Engine No.</label>
                  <input
                    type="text"
                    value={collateral.vehicleChassisNo}
                    onChange={(e) =>
                      setCollateral((p) => ({
                        ...p,
                        vehicleChassisNo: e.target.value,
                      }))
                    }
                    placeholder="17-char VIN / Chassis"
                    className={`${inputClass} font-mono uppercase`}
                  />
                </div>
              </div>

              {vehicleLtv && (
                <div
                  className={`rounded-xl border p-3 text-xs flex items-center justify-between ${
                    vehicleLtv.eligible
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-900"
                  }`}
                >
                  <span>
                    Max Vehicle Financing LTV: <strong>{vehicleLtv.maxLtv}%</strong>
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    Requested LTV: {vehicleLtv.ltvPercent.toFixed(1)}%
                  </span>
                </div>
              )}
            </>
          )}

          {(loanType === "business" ||
            loanType === "group" ||
            loanType === "other") && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Security / Asset Description
                </label>
                <input
                  type="text"
                  value={collateral.assetDescription}
                  onChange={(e) =>
                    setCollateral((p) => ({
                      ...p,
                      assetDescription: e.target.value,
                    }))
                  }
                  placeholder="e.g. Commercial shop inventory, machinery, FD lien"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Estimated Value (INR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={collateral.estimatedValue}
                  onChange={(e) =>
                    setCollateral((p) => ({
                      ...p,
                      estimatedValue: e.target.value,
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Purpose of Loan</label>
              <input
                type="text"
                name="purpose"
                value={form.purpose}
                onChange={handleChange}
                placeholder="e.g. Working capital, medical, gold pledge"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Additional Collateral / Notes (Optional)
              </label>
              <input
                type="text"
                name="collateralDetails"
                value={form.collateralDetails}
                onChange={handleChange}
                placeholder="Summary remarks on pledged security"
                className={inputClass}
              />
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 5. Guarantor / Co-Signer (Optional) */}
      <SectionCard
        icon={Users}
        title="Guarantor / Co-Signer"
        subtitle="Attach a co-obligor or personal guarantor if required by policy."
        action={
          (prefillData?.application?.nominee ||
            prefillData?.application?.witness1) && (
            <div className="flex flex-wrap gap-1.5">
              {prefillData.application.nominee && (
                <button
                  type="button"
                  onClick={() =>
                    setGuarantor({
                      hasGuarantor: true,
                      fullName: prefillData.application.nominee.fullName || "",
                      relationship:
                        prefillData.application.nominee.relationship ||
                        "Nominee",
                      phone: prefillData.application.nominee.mobile || "",
                      panNumber: "",
                      monthlyIncome: "",
                      address: prefillData.application.nominee.address || "",
                    })
                  }
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100"
                >
                  Fill from Nominee
                </button>
              )}
              {prefillData.application.witness1 && (
                <button
                  type="button"
                  onClick={() =>
                    setGuarantor({
                      hasGuarantor: true,
                      fullName: prefillData.application.witness1.fullName || "",
                      relationship:
                        prefillData.application.witness1.relationship ||
                        "Witness",
                      phone: prefillData.application.witness1.mobile || "",
                      panNumber: "",
                      monthlyIncome: "",
                      address: prefillData.application.witness1.address || "",
                    })
                  }
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100"
                >
                  Fill from Witness
                </button>
              )}
            </div>
          )
        }
      >
        <div className="space-y-4">
          <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={guarantor.hasGuarantor}
              onChange={(e) =>
                setGuarantor((p) => ({ ...p, hasGuarantor: e.target.checked }))
              }
              className="rounded border-gray-300 accent-blue-900"
            />
            Include a Guarantor / Co-Signer on this application
          </label>

          {guarantor.hasGuarantor && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Guarantor Full Name *</label>
                <input
                  type="text"
                  required={guarantor.hasGuarantor}
                  value={guarantor.fullName}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, fullName: e.target.value }))
                  }
                  placeholder="Enter guarantor name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Relationship *</label>
                <input
                  type="text"
                  required={guarantor.hasGuarantor}
                  value={guarantor.relationship}
                  onChange={(e) =>
                    setGuarantor((p) => ({
                      ...p,
                      relationship: e.target.value,
                    }))
                  }
                  placeholder="e.g. Spouse, Business Partner, Father"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Mobile Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={guarantor.phone}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder="10-digit mobile"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>PAN Number</label>
                <input
                  type="text"
                  pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
                  maxLength={10}
                  value={guarantor.panNumber}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, panNumber: e.target.value }))
                  }
                  placeholder="e.g. ABCDE1234F"
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelClass}>Monthly Income (INR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={guarantor.monthlyIncome}
                  onChange={(e) =>
                    setGuarantor((p) => ({
                      ...p,
                      monthlyIncome: e.target.value,
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Address</label>
                <input
                  type="text"
                  value={guarantor.address}
                  onChange={(e) =>
                    setGuarantor((p) => ({ ...p, address: e.target.value }))
                  }
                  placeholder="Guarantor residential address"
                  className={inputClass}
                />
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      {/* 6. Supporting Documents & Encrypted File Upload */}
      <SectionCard
        icon={FileText}
        title="Supporting Documents & File Upload"
        subtitle="Attach income, bank statement, or collateral valuation files (AES-256 encrypted, ≤ 2 MB)."
        action={
          <button
            type="button"
            onClick={() => setDocuments((p) => [...p, createEmptyDoc()])}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
          >
            <Plus size={13} /> Add Document
          </button>
        }
      >
        <div className="space-y-3">
          {documents.map((doc, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Document Type</label>
                  <select
                    value={doc.documentType}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, documentType: e.target.value } : d
                        )
                      )
                    }
                    className={inputClass}
                  >
                    {DOC_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>
                    Document Reference / Number
                  </label>
                  <input
                    type="text"
                    value={doc.documentNumber}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx
                            ? { ...d, documentNumber: e.target.value }
                            : d
                        )
                      )
                    }
                    placeholder="e.g. Salary slip / Appraisal #042"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-slate-50 cursor-pointer">
                  <Upload size={13} className="text-blue-900" />
                  <span>
                    {doc.fileName
                      ? `Attached: ${doc.fileName}`
                      : "Attach File (PDF / JPG / PNG / WebP)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) =>
                      handleDocFileChange(idx, e.target.files?.[0], e.target)
                    }
                    className="sr-only"
                  />
                </label>

                {documents.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDocuments((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
        </>
      )}

      {step === 4 && (
        <SectionCard
          icon={CheckCircle2}
          title="Review & Submit Loan Application"
          subtitle="Verify borrower, group members, terms, installment preview, and attachments before submission."
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
                  Loan Type &amp; Frequency
                </p>
                <p className="mt-0.5 text-sm font-semibold text-gray-900 capitalize">
                  {loanType} Loan •{" "}
                  {form.repaymentFrequency === "fortnightly"
                    ? "15 Days"
                    : form.repaymentFrequency}
                </p>
              </div>
              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
                  {loanType === "group" ? "Lead Borrower" : "Applicant"}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-gray-900">
                  {leadCustomerObj?.fullName ||
                    prefillData?.customer?.fullName ||
                    "—"}{" "}
                  {(leadCustomerObj?.customerCode ||
                    prefillData?.customer?.customerCode) && (
                    <span className="font-mono text-xs text-slate-500">
                      (
                      {leadCustomerObj?.customerCode ||
                        prefillData?.customer?.customerCode}
                      )
                    </span>
                  )}
                </p>
              </div>
              {loanType === "group" && (
                <div className="sm:col-span-2 pt-2 border-t border-slate-200/80">
                  <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
                    Group Members ({uniqueGroupMemberIds.length})
                    {form.groupName ? ` • ${form.groupName}` : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {leadCustomerObj && (
                      <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-900">
                        1. {leadCustomerObj.fullName} (Lead)
                      </span>
                    )}
                    {groupMemberObjects.map((m, idx) => (
                      <span
                        key={m._id}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-gray-800"
                      >
                        {idx + 2}. {m.fullName} ({m.customerCode})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5">
              <div>
                <p className="text-slate-500">Principal Amount</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-gray-900 tabular-nums">
                  {formatINR(form.principalAmount)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Interest Rate</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-gray-900 tabular-nums">
                  {form.interestRate}% p.a.
                </p>
              </div>
              <div>
                <p className="text-slate-500">Installments</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-gray-900 tabular-nums">
                  {form.installmentsCount}
                </p>
              </div>
              <div>
                <p className="text-slate-500">
                  {INSTALLMENT_LABEL_BY_FREQ[form.repaymentFrequency] ||
                    "Installment"}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-blue-900 tabular-nums">
                  {preview ? formatINR(preview.emi) : "—"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Processing Fee</p>
                <p className="mt-0.5 font-mono font-semibold text-gray-900 tabular-nums">
                  {preview ? formatINR(preview.processingFee) : "—"} (
                  {form.processingFeePercent || 0}%)
                </p>
              </div>
              <div>
                <p className="text-slate-500">Net Disbursal</p>
                <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums">
                  {preview ? formatINR(preview.netDisbursal) : "—"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Total Interest</p>
                <p className="mt-0.5 font-mono font-semibold text-gray-900 tabular-nums">
                  {preview ? formatINR(preview.totalInterest) : "—"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">FOIR</p>
                <p
                  className={`mt-0.5 font-mono font-semibold tabular-nums ${
                    foirSummary?.eligible ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {foirSummary
                    ? `${foirSummary.ratioPercent.toFixed(1)}%`
                    : "—"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
                  Employment &amp; Income
                </p>
                <p className="mt-0.5 text-gray-900 capitalize">
                  {employment.employmentType.replace("_", " ")}
                  {employment.designationOrNature
                    ? ` • ${employment.designationOrNature}`
                    : ""}
                </p>
                <p className="text-slate-500 mt-0.5">
                  Monthly Income: {formatINR(form.monthlyIncome)} • Obligations:{" "}
                  {formatINR(form.existingMonthlyObligations || 0)}
                </p>
              </div>

              <div>
                <p className="text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
                  Security, Guarantor &amp; Docs
                </p>
                <p className="mt-0.5 text-gray-900">
                  {form.purpose || "No purpose entered"}
                  {collateral.assetDescription
                    ? ` • ${collateral.assetDescription}`
                    : ""}
                </p>
                <p className="text-slate-500 mt-0.5">
                  Guarantor:{" "}
                  {guarantor.hasGuarantor
                    ? `${guarantor.fullName} (${guarantor.relationship})`
                    : "None"}{" "}
                  • Docs:{" "}
                  {
                    documents.filter(
                      (d) =>
                        d.documentType.trim() &&
                        (d.documentNumber.trim() || d.contentBase64)
                    ).length
                  }
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      )}
      </div>

      {/* Sticky Drawer Action Bar */}
      <div className="sticky -bottom-5 -mx-6 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-6 py-3.5 backdrop-blur-xs z-10">
        <div className="flex items-center gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={handleBackStep}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              <ArrowLeft size={15} />
              Back
            </button>
          )}
          <span className="hidden sm:inline text-xs text-slate-500">
            Step {step} of {FORM_STEPS.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          )}
          {step < 4 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-800 transition-colors"
            >
              Next
              <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={
                submitting ||
                (loanType === "group" && uniqueGroupMemberIds.length < 3)
              }
              className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-800 transition-colors disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
