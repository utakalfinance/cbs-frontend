import { useEffect, useState } from "react";
import api from "../../lib/api";
import CustomerAndProductSection from "./form/CustomerAndProductSection";
import JointAndCorporateSection from "./form/JointAndCorporateSection";
import ServicesAndDepositSection from "./form/ServicesAndDepositSection";
import NomineeSection from "./form/NomineeSection";
import {
  INITIAL_DEPOSIT,
  INITIAL_NOMINEE,
  INITIAL_SERVICES,
  buildAccountSubmission,
  createIdempotencyKey,
  isMinorDob,
  pickDefaultProductForType,
} from "./form/accountFormUtils";

export default function AccountForm({
  onSubmit,
  onCancel,
  loading,
  serverError = "",
}) {
  const [customers, setCustomers] = useState([]);
  const [coHolderSearch, setCoHolderSearch] = useState("");
  const [coHolderPool, setCoHolderPool] = useState([]);
  const [products, setProducts] = useState([]);
  const [accountType, setAccountType] = useState("savings");
  const [savingsProductId, setSavingsProductId] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [selectedPrimaryCustomer, setSelectedPrimaryCustomer] = useState(null);
  const [primaryCustomerDetail, setPrimaryCustomerDetail] = useState(null);
  const [accountMode, setAccountMode] = useState("single");
  const [modeOfOperation, setModeOfOperation] = useState("either_or_survivor");
  const [jointHolders, setJointHolders] = useState([
    { customerId: "", relationship: "" },
  ]);
  const [authorizedSignatories, setAuthorizedSignatories] = useState([
    { name: "", designation: "", idNumberMasked: "" },
  ]);
  const [nomineeOptOut, setNomineeOptOut] = useState(false);
  const [nominee, setNominee] = useState(INITIAL_NOMINEE);
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [accountPurpose, setAccountPurpose] = useState("");
  const [expectedMonthlyTurnover, setExpectedMonthlyTurnover] = useState("");
  const [eddRemarks, setEddRemarks] = useState("");
  const [includeInitialDeposit, setIncludeInitialDeposit] = useState(false);
  const [initialDeposit, setInitialDeposit] = useState(INITIAL_DEPOSIT);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [error, setError] = useState("");
  const [idempotencyKey] = useState(createIdempotencyKey);
  const [todayDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      try {
        const prodRes = await api.get("/accounts/products", {
          params: { status: "active" },
        });
        if (active) {
          const prodList = prodRes.data.data || [];
          setProducts(prodList);
          const def =
            prodList.find(
              (p) => (p.accountType || "savings") === "savings" && p.isDefault
            ) ||
            prodList.find((p) => (p.accountType || "savings") === "savings");
          if (def) {
            setSavingsProductId((prev) => prev || def._id);
          }
        }
      } catch {
        // Primary fetch surfaces customer load errors
      }
    };
    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingCustomers(true);
      try {
        const response = await api.get("/customers", {
          params: {
            status: "active",
            kycStatus: "verified",
            approvalStatus: "approved",
            search: customerSearch.trim() || undefined,
            page: 1,
            limit: 50,
          },
        });

        if (active) {
          setCustomers(response.data.data || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load eligible customers."
          );
        }
      } finally {
        if (active) {
          setLoadingCustomers(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  useEffect(() => {
    if (accountMode !== "joint") return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get("/customers", {
          params: {
            status: "active",
            kycStatus: "verified",
            approvalStatus: "approved",
            search: coHolderSearch.trim() || undefined,
            page: 1,
            limit: 50,
          },
        });
        if (active) {
          setCoHolderPool(res.data.data || []);
        }
      } catch {
        // Keep existing pool on transient error
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [accountMode, coHolderSearch]);

  useEffect(() => {
    if (!customerId) return undefined;
    let active = true;
    api
      .get(`/customers/${customerId}`)
      .then((res) => {
        if (active) {
          setPrimaryCustomerDetail(res.data?.data || null);
        }
      })
      .catch(() => {
        if (active) setPrimaryCustomerDetail(null);
      });
    return () => {
      active = false;
    };
  }, [customerId]);

  const primaryOptions =
    selectedPrimaryCustomer &&
    !customers.some((c) => c._id === selectedPrimaryCustomer._id)
      ? [selectedPrimaryCustomer, ...customers]
      : customers;

  const selectedCustomer =
    primaryCustomerDetail ||
    primaryOptions.find((c) => c._id === customerId) ||
    selectedPrimaryCustomer;

  const filteredProducts = products.filter(
    (p) => (p.accountType || "savings") === accountType
  );
  const selectedProduct =
    filteredProducts.find((p) => p._id === savingsProductId) ||
    filteredProducts[0] ||
    null;

  const nomineeIsMinor = !nomineeOptOut && isMinorDob(nominee.dateOfBirth);

  const kycDocs = Array.isArray(selectedCustomer?.kycDocuments)
    ? selectedCustomer.kycDocuments
    : null;
  const hasPhotoDoc = kycDocs
    ? kycDocs.some(
        (d) =>
          (d.docCategory === "photo" || d.docType === "photo") &&
          d.reviewStatus !== "rejected"
      )
    : null;
  const hasSignatureDoc = kycDocs
    ? kycDocs.some(
        (d) =>
          (d.docCategory === "signature" || d.docType === "signature") &&
          d.reviewStatus !== "rejected"
      )
    : null;

  const requiresEdd = Boolean(
    selectedCustomer?.pepFlag || selectedCustomer?.riskCategory === "high"
  );
  const isCorporate = selectedCustomer?.customerType === "corporate";
  const isMinor = selectedCustomer?.customerType === "minor";

  const handleCustomerChange = (e) => {
    const nextId = e.target.value;
    setCustomerId(nextId);
    setPrimaryCustomerDetail(null);
    const chosen = primaryOptions.find((c) => c._id === nextId) || null;
    setSelectedPrimaryCustomer(chosen);

    if (!chosen) return;

    if (chosen.customerType === "corporate") {
      setAccountType("current");
      setAccountMode("corporate");
      setModeOfOperation("authorized_signatory");
      setServices((prev) => ({
        ...prev,
        chequeBook: true,
        passbook: false,
      }));
      const corpProd = pickDefaultProductForType(
        products,
        "current",
        "corporate"
      );
      if (corpProd) setSavingsProductId(corpProd._id);
    } else if (chosen.customerType === "minor") {
      setAccountType("savings");
      setAccountMode("minor");
      setServices((prev) => ({
        ...prev,
        chequeBook: false,
        portalAccess: false,
      }));
      const minorScheme = pickDefaultProductForType(
        products,
        "savings",
        "minor"
      );
      if (minorScheme) setSavingsProductId(minorScheme._id);
    } else {
      if (accountMode === "minor" || accountMode === "corporate") {
        setAccountMode("single");
      }
      const nextProd = pickDefaultProductForType(
        products,
        accountType,
        chosen.customerType
      );
      if (nextProd) setSavingsProductId(nextProd._id);
    }
  };

  const handleAccountTypeChange = (nextType) => {
    setAccountType(nextType);
    if (nextType === "current") {
      if (isCorporate) {
        setAccountMode("corporate");
        setModeOfOperation("authorized_signatory");
      } else if (accountMode === "minor") {
        setAccountMode("single");
      }
      setServices((prev) => ({
        ...prev,
        chequeBook: true,
        passbook: false,
      }));
    } else {
      if (accountMode === "corporate") {
        setAccountMode("single");
      }
      setServices((prev) => ({
        ...prev,
        passbook: true,
      }));
    }
    const prod = pickDefaultProductForType(
      products,
      nextType,
      selectedCustomer?.customerType
    );
    if (prod) setSavingsProductId(prod._id);
  };

  const handleNomineeChange = (e) => {
    const { name, value } = e.target;
    setNominee((prev) => ({ ...prev, [name]: value }));
  };

  const handleJointChange = (index, field, value) => {
    setJointHolders((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const addJointHolder = () => {
    if (jointHolders.length >= 4) return;
    setJointHolders((prev) => [...prev, { customerId: "", relationship: "" }]);
  };

  const removeJointHolder = (index) => {
    setJointHolders((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSignatoryChange = (index, field, value) => {
    setAuthorizedSignatories((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const addSignatory = () => {
    setAuthorizedSignatories((prev) => [
      ...prev,
      { name: "", designation: "", idNumberMasked: "" },
    ]);
  };

  const removeSignatory = (index) => {
    setAuthorizedSignatories((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const result = buildAccountSubmission({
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
    });

    if (result.error) {
      setError(result.error);
      return;
    }

    onSubmit(result.payload);
  };

  const mergedPoolMap = new Map();
  for (const c of [...coHolderPool, ...customers]) {
    mergedPoolMap.set(c._id, c);
  }
  const adultCoHolderCandidates = Array.from(mergedPoolMap.values()).filter(
    (c) =>
      c._id !== customerId &&
      c.customerType !== "minor" &&
      c.customerType !== "corporate"
  );

  const displayError = error || serverError;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {displayError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {displayError}
        </div>
      )}

      <CustomerAndProductSection
        customerSearch={customerSearch}
        onCustomerSearchChange={setCustomerSearch}
        customerId={customerId}
        onCustomerChange={handleCustomerChange}
        loadingCustomers={loadingCustomers}
        primaryOptions={primaryOptions}
        selectedCustomer={selectedCustomer}
        hasPhotoDoc={hasPhotoDoc}
        hasSignatureDoc={hasSignatureDoc}
        requiresEdd={requiresEdd}
        eddRemarks={eddRemarks}
        onEddRemarksChange={setEddRemarks}
        accountType={accountType}
        onAccountTypeChange={handleAccountTypeChange}
        isCorporate={isCorporate}
        isMinor={isMinor}
        selectedProduct={selectedProduct}
        savingsProductId={savingsProductId}
        onSavingsProductChange={setSavingsProductId}
        filteredProducts={filteredProducts}
        accountMode={accountMode}
        onAccountModeChange={setAccountMode}
      />

      <JointAndCorporateSection
        accountMode={accountMode}
        modeOfOperation={modeOfOperation}
        onModeOfOperationChange={setModeOfOperation}
        coHolderSearch={coHolderSearch}
        onCoHolderSearchChange={setCoHolderSearch}
        jointHolders={jointHolders}
        adultCoHolderCandidates={adultCoHolderCandidates}
        onAddJointHolder={addJointHolder}
        onJointChange={handleJointChange}
        onRemoveJointHolder={removeJointHolder}
        authorizedSignatories={authorizedSignatories}
        onAddSignatory={addSignatory}
        onSignatoryChange={handleSignatoryChange}
        onRemoveSignatory={removeSignatory}
      />

      <ServicesAndDepositSection
        accountType={accountType}
        accountMode={accountMode}
        selectedProduct={selectedProduct}
        selectedCustomerName={selectedCustomer?.fullName}
        accountPurpose={accountPurpose}
        onAccountPurposeChange={setAccountPurpose}
        expectedMonthlyTurnover={expectedMonthlyTurnover}
        onExpectedMonthlyTurnoverChange={setExpectedMonthlyTurnover}
        services={services}
        onServiceToggle={(field, value) =>
          setServices((p) => ({ ...p, [field]: value }))
        }
        includeInitialDeposit={includeInitialDeposit}
        onIncludeInitialDepositChange={setIncludeInitialDeposit}
        initialDeposit={initialDeposit}
        onInitialDepositChange={(field, value) =>
          setInitialDeposit((p) => ({ ...p, [field]: value }))
        }
      />

      {accountMode !== "corporate" && (
        <NomineeSection
          nomineeOptOut={nomineeOptOut}
          onNomineeOptOutChange={setNomineeOptOut}
          nominee={nominee}
          onNomineeChange={handleNomineeChange}
          nomineeIsMinor={nomineeIsMinor}
          todayDate={todayDate}
        />
      )}

      <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
        A structured check-digit account number will be assigned with{" "}
        <strong>Pending</strong> status, requiring maker-checker approval before
        activation.
      </div>

      {/* Sticky Drawer Action Bar */}
      <div className="sticky -bottom-5 -mx-6 mt-2 flex items-center justify-between gap-3 border-t border-gray-200 bg-white/95 px-6 py-3.5 backdrop-blur-xs z-10">
        <p className="hidden sm:block text-xs text-gray-500">
          Fields marked with{" "}
          <span className="font-semibold text-gray-700">*</span> are required
        </p>
        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading || !customerId}
            className="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-800 transition-colors disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Application"}
          </button>
        </div>
      </div>
    </form>
  );
}
