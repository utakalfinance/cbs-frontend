import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight } from "lucide-react";
import api from "../../lib/api";
import { LoanStepperHeader } from "./application/LoanFormShared";
import StepEmploymentAndTerms from "./application/StepEmploymentAndTerms";
import StepLoanBorrower from "./application/StepLoanBorrower";
import StepReviewAndSubmit from "./application/StepReviewAndSubmit";
import StepSecurityAndDocs from "./application/StepSecurityAndDocs";
import {
  buildLoanApplicationPayload,
  computeEmiPreview,
  computeFoirSummary,
  computeGoldLtv,
  computeVehicleLtv,
  createEmptyDoc,
  DEFAULT_RATE_BY_TYPE,
  DEFAULT_TENURE_BY_FREQ,
  FORM_STEPS,
  FREQUENCY_OPTIONS_BY_TYPE,
  INITIAL_COLLATERAL_STATE,
  INITIAL_EMPLOYMENT_STATE,
  INITIAL_FORM_STATE,
  INITIAL_GUARANTOR_STATE,
  validateLoanApplicationStep,
} from "./application/loanApplicationUtils";

const ALLOWED_DOC_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const fetchActiveCustomers = (search) =>
  api.get("/customers", {
    params: {
      status: "active",
      limit: 30,
      search: search.trim() || undefined,
    },
  });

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

  const [form, setForm] = useState(INITIAL_FORM_STATE);
  const [employment, setEmployment] = useState(INITIAL_EMPLOYMENT_STATE);
  const [guarantor, setGuarantor] = useState(INITIAL_GUARANTOR_STATE);
  const [collateral, setCollateral] = useState(INITIAL_COLLATERAL_STATE);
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
        const { data } = await fetchActiveCustomers(groupSearch);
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
        const { data } = await fetchActiveCustomers(customerSearch);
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

  const foirSummary = useMemo(
    () =>
      computeFoirSummary({
        monthlyIncome: form.monthlyIncome,
        existingMonthlyObligations: form.existingMonthlyObligations,
        repaymentFrequency: form.repaymentFrequency,
        preview,
      }),
    [
      form.monthlyIncome,
      form.existingMonthlyObligations,
      form.repaymentFrequency,
      preview,
    ]
  );

  const goldLtv = useMemo(
    () =>
      computeGoldLtv({
        loanType,
        goldNetWeightGrams: collateral.goldNetWeightGrams,
        goldRatePerGram: collateral.goldRatePerGram,
        principalAmount: form.principalAmount,
      }),
    [
      loanType,
      collateral.goldNetWeightGrams,
      collateral.goldRatePerGram,
      form.principalAmount,
    ]
  );

  const vehicleLtv = useMemo(
    () =>
      computeVehicleLtv({
        loanType,
        vehicleExShowroom: collateral.vehicleExShowroom,
        principalAmount: form.principalAmount,
      }),
    [loanType, collateral.vehicleExShowroom, form.principalAmount]
  );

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
        next.installmentsCount =
          value === "personal"
            ? "12"
            : DEFAULT_TENURE_BY_FREQ[next.repaymentFrequency] || "12";
      }
      if (name === "repaymentFrequency") {
        next.installmentsCount = DEFAULT_TENURE_BY_FREQ[value] || "12";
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
    setLoadingPrefill(true);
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
    if (!memberObj?._id || memberObj._id === form.customerId) return;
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
    if (file.type && !ALLOWED_DOC_MIMES.has(file.type.toLowerCase())) {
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

  const runStepValidation = (targetStep) =>
    validateLoanApplicationStep({
      targetStep,
      form,
      loanType,
      prefillData,
      uniqueGroupMemberIds,
      guarantor,
    });

  const handleNextStep = () => {
    const validationError = runStepValidation(step);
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
      const err = runStepValidation(s);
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
      const err = runStepValidation(s);
      if (err) {
        setError(err);
        setStep(s);
        return;
      }
    }

    const payload = buildLoanApplicationPayload({
      form,
      loanType,
      uniqueGroupMemberIds,
      employment,
      guarantor,
      collateral,
      documents,
    });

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

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-full flex flex-col justify-between gap-4"
    >
      <div className="space-y-4">
        <LoanStepperHeader step={step} onStepClick={handleStepClick} />

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 1 && (
          <StepLoanBorrower
            form={form}
            loanType={loanType}
            frequencyOptions={frequencyOptions}
            onChange={handleChange}
            leadCustomerObj={leadCustomerObj}
            customerSearch={customerSearch}
            onCustomerSearchChange={setCustomerSearch}
            loadingCustomers={loadingCustomers}
            customers={customers}
            onSelectCustomer={handleSelectCustomer}
            onClearCustomer={handleClearCustomer}
            loadingPrefill={loadingPrefill}
            prefillData={prefillData}
            uniqueGroupMemberIds={uniqueGroupMemberIds}
            groupSearch={groupSearch}
            onGroupSearchChange={setGroupSearch}
            loadingGroupCandidates={loadingGroupCandidates}
            groupCandidates={groupCandidates}
            groupMemberObjects={groupMemberObjects}
            onAddGroupMember={handleAddGroupMember}
            onRemoveGroupMember={handleRemoveGroupMember}
          />
        )}

        {step === 2 && (
          <StepEmploymentAndTerms
            form={form}
            onChange={handleChange}
            employment={employment}
            setEmployment={setEmployment}
            customerAccounts={customerAccounts}
            preview={preview}
            foirSummary={foirSummary}
          />
        )}

        {step === 3 && (
          <StepSecurityAndDocs
            form={form}
            onChange={handleChange}
            loanType={loanType}
            collateral={collateral}
            setCollateral={setCollateral}
            goldLtv={goldLtv}
            vehicleLtv={vehicleLtv}
            guarantor={guarantor}
            setGuarantor={setGuarantor}
            prefillData={prefillData}
            documents={documents}
            setDocuments={setDocuments}
            onDocFileChange={handleDocFileChange}
          />
        )}

        {step === 4 && (
          <StepReviewAndSubmit
            form={form}
            loanType={loanType}
            leadCustomerObj={leadCustomerObj}
            prefillData={prefillData}
            uniqueGroupMemberIds={uniqueGroupMemberIds}
            groupMemberObjects={groupMemberObjects}
            preview={preview}
            foirSummary={foirSummary}
            employment={employment}
            collateral={collateral}
            guarantor={guarantor}
            documents={documents}
          />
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
