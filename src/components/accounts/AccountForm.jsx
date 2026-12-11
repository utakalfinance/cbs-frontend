import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  Building2,
  FileCheck2,
  Landmark,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import api from "../../lib/api";

const isMinorDob = (dobStr) => {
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

const createIdempotencyKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const formatINR = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);

function SectionCard({ icon: Icon, title, subtitle, action, children }) {
  return (
    <section className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-3 pb-3.5 mb-4 border-b border-gray-100">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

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
  const [nominee, setNominee] = useState({
    name: "",
    relationship: "",
    dateOfBirth: "",
    mobile: "",
    address: "",
    guardianName: "",
    guardianRelationship: "",
  });
  const [services, setServices] = useState({
    chequeBook: false,
    passbook: true,
    eStatement: true,
    smsAlerts: true,
    emailAlerts: true,
    portalAccess: true,
  });
  const [accountPurpose, setAccountPurpose] = useState("");
  const [expectedMonthlyTurnover, setExpectedMonthlyTurnover] = useState("");
  const [eddRemarks, setEddRemarks] = useState("");
  const [includeInitialDeposit, setIncludeInitialDeposit] = useState(false);
  const [initialDeposit, setInitialDeposit] = useState({
    amount: "",
    paymentMode: "cash",
    depositorName: "",
    chequeNumber: "",
    chequeDate: "",
    bankName: "",
    remarks: "Initial account opening deposit",
  });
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
            ) || prodList.find((p) => (p.accountType || "savings") === "savings");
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

  const pickDefaultProductForType = (nextType, custType) => {
    const list = products.filter(
      (p) => (p.accountType || "savings") === nextType
    );
    if (nextType === "current") {
      const targetCode = custType === "corporate" ? "CA-CORP" : "CA-BASIC";
      return (
        list.find((p) => p.productCode === targetCode) ||
        list[0] ||
        null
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
      const corpProd = pickDefaultProductForType("current", "corporate");
      if (corpProd) setSavingsProductId(corpProd._id);
    } else if (chosen.customerType === "minor") {
      setAccountType("savings");
      setAccountMode("minor");
      setServices((prev) => ({
        ...prev,
        chequeBook: false,
        portalAccess: false,
      }));
      const minorScheme = pickDefaultProductForType("savings", "minor");
      if (minorScheme) setSavingsProductId(minorScheme._id);
    } else {
      const nextType = accountType;
      if (accountMode === "minor" || accountMode === "corporate") {
        setAccountMode("single");
      }
      const nextProd = pickDefaultProductForType(nextType, chosen.customerType);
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
    const prod = pickDefaultProductForType(nextType, selectedCustomer?.customerType);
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

    if (!customerId) {
      setError("Please select an eligible customer.");
      return;
    }

    if (hasPhotoDoc === false || hasSignatureDoc === false) {
      setError(
        "Primary customer is missing a Photograph or Specimen Signature in KYC Documents. Upload both before opening an account."
      );
      return;
    }

    if (requiresEdd && eddRemarks.trim().length < 10) {
      setError(
        "Enhanced Due Diligence (EDD) remarks (minimum 10 characters) are required for High-Risk / PEP customers."
      );
      return;
    }

    if (isMinor && accountMode !== "minor") {
      setError("Minor customers must use Minor account mode.");
      return;
    }

    let cleanedJointHolders = [];
    if (accountMode === "joint") {
      cleanedJointHolders = jointHolders.filter((h) => h.customerId);
      if (cleanedJointHolders.length === 0) {
        setError("Please select at least one joint co-holder.");
        return;
      }
    }

    let cleanedSignatories = [];
    if (accountMode === "corporate") {
      cleanedSignatories = authorizedSignatories.filter((s) => s.name.trim());
      if (cleanedSignatories.length === 0) {
        setError("Please enter at least one authorized signatory.");
        return;
      }
    }

    if (accountMode !== "corporate" && !nomineeOptOut) {
      if (!nominee.name.trim() || !nominee.relationship) {
        setError(
          "Please enter nominee name and relationship, or check the nominee opt-out declaration."
        );
        return;
      }
      if (nomineeIsMinor && !nominee.guardianName.trim()) {
        setError("Guardian name is required when the nominee is a minor.");
        return;
      }
    }

    if (includeInitialDeposit) {
      const amt = Number(initialDeposit.amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setError("Please enter a valid positive initial deposit amount.");
        return;
      }
      if (
        initialDeposit.paymentMode === "cheque" &&
        (!initialDeposit.chequeNumber.trim() || !initialDeposit.bankName.trim())
      ) {
        setError("Cheque number and bank name are required for initial cheque deposit.");
        return;
      }
    }

    onSubmit({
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
              initialDeposit.depositorName.trim() || selectedCustomer?.fullName || "",
            chequeNumber: initialDeposit.chequeNumber.trim(),
            chequeDate: initialDeposit.chequeDate || undefined,
            bankName: initialDeposit.bankName.trim(),
            remarks: initialDeposit.remarks.trim(),
          }
        : undefined,
      idempotencyKey,
    });
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-1.5 block text-xs font-medium text-gray-700";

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

      {/* 1. Primary Customer & Product */}
      <SectionCard
        icon={Landmark}
        title="Primary Customer, Account Type & Product Scheme"
        subtitle="Only active, approved, KYC-verified customers in your branch are eligible."
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className={labelClass}>
              Search & Select Primary Customer *
            </label>

            <input
              type="text"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Filter by customer name, code, or phone..."
              className={inputClass}
            />

            <select
              value={customerId}
              onChange={handleCustomerChange}
              className={inputClass}
              required
              disabled={loadingCustomers && primaryOptions.length === 0}
            >
              <option value="">
                {loadingCustomers
                  ? "Loading eligible customers..."
                  : "Choose an approved KYC-verified customer"}
              </option>

              {primaryOptions.map((customer) => (
                <option key={customer._id} value={customer._id}>
                  {customer.fullName} — {customer.customerCode} ({customer.customerType || "individual"})
                  {customer.homeBranch?.branchCode
                    ? ` • ${customer.homeBranch.branchCode}`
                    : ""}
                </option>
              ))}
            </select>

            {!loadingCustomers && primaryOptions.length === 0 && (
              <p className="mt-1 text-xs text-amber-700">
                No matching approved & KYC-verified customers found in your branch.
              </p>
            )}
          </div>

          {/* Photo / Signature & Risk Readiness Banner */}
          {selectedCustomer && (
            <div className="rounded-lg border border-gray-200 bg-slate-50/80 p-3 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-medium text-gray-800">
                  <ShieldCheck size={15} className="text-blue-800" />
                  <span>
                    Customer Type:{" "}
                    <strong className="capitalize">
                      {(selectedCustomer.customerType || "individual").replaceAll("_", " ")}
                    </strong>
                    {" • "}Risk:{" "}
                    <strong className="capitalize">
                      {selectedCustomer.riskCategory || "low"}
                    </strong>
                    {selectedCustomer.pepFlag ? " • PEP" : ""}
                  </span>
                </div>
                {hasPhotoDoc !== null && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        hasPhotoDoc
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {hasPhotoDoc ? "Photo ✓" : "Missing Photo ✕"}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        hasSignatureDoc
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {hasSignatureDoc ? "Signature ✓" : "Missing Signature ✕"}
                    </span>
                  </div>
                )}
              </div>

              {(hasPhotoDoc === false || hasSignatureDoc === false) && (
                <p className="text-red-700">
                  Upload Photograph and Specimen Signature under Customers → KYC Documents before opening this account.
                </p>
              )}
            </div>
          )}

          {requiresEdd && (
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-900">
                <AlertTriangle size={15} />
                Enhanced Due Diligence (EDD) Required — High-Risk / PEP Customer
              </div>
              <textarea
                value={eddRemarks}
                onChange={(e) => setEddRemarks(e.target.value)}
                rows={2}
                maxLength={500}
                required
                placeholder="Document source of wealth, purpose of relationship, and senior compliance verification (min 10 chars)..."
                className={inputClass}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Account Type *</label>
              <select
                value={accountType}
                onChange={(e) => handleAccountTypeChange(e.target.value)}
                className={inputClass}
                disabled={isCorporate || isMinor}
              >
                {!isCorporate && <option value="savings">Savings Account</option>}
                {!isMinor && <option value="current">Current Account</option>}
              </select>
            </div>

            <div>
              <label className={labelClass}>Product / Scheme *</label>
              <select
                value={selectedProduct?._id || savingsProductId}
                onChange={(e) => setSavingsProductId(e.target.value)}
                className={inputClass}
                required={filteredProducts.length > 0}
              >
                {filteredProducts.length === 0 ? (
                  <option value="">Default {accountType} Scheme</option>
                ) : (
                  filteredProducts.map((prod) => (
                    <option key={prod._id} value={prod._id}>
                      {prod.productName} ({prod.productCode}) — {prod.interestRate}% p.a.
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className={labelClass}>Account Mode *</label>
              <select
                value={accountMode}
                onChange={(e) => setAccountMode(e.target.value)}
                className={inputClass}
                required
                disabled={isCorporate || isMinor}
              >
                {!isCorporate && !isMinor && <option value="single">Single</option>}
                {!isCorporate && !isMinor && (
                  <option
                    value="joint"
                    disabled={selectedProduct && !selectedProduct.allowJoint}
                  >
                    Joint
                  </option>
                )}
                {!isCorporate && (
                  <option
                    value="minor"
                    disabled={
                      accountType === "current" ||
                      (selectedProduct && !selectedProduct.allowMinor)
                    }
                  >
                    Minor
                  </option>
                )}
                {isCorporate && <option value="corporate">Corporate / Business</option>}
              </select>
            </div>
          </div>

          {selectedProduct && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-gray-200 bg-slate-50/80 p-3 text-xs">
              <div>
                <p className="text-gray-500">Min Balance</p>
                <p className="font-semibold text-gray-900">
                  {formatINR(selectedProduct.minimumBalance)}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Interest Rate</p>
                <p className="font-semibold text-blue-900">
                  {selectedProduct.interestRate}% p.a.
                </p>
              </div>
              <div>
                <p className="text-gray-500">Daily WD / TRF</p>
                <p className="font-medium text-gray-800">
                  {formatINR(selectedProduct.dailyWithdrawalLimit)} /{" "}
                  {formatINR(selectedProduct.dailyTransferLimit)}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Online Portal</p>
                <p
                  className={`font-semibold ${
                    selectedProduct.portalEligible ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {selectedProduct.portalEligible ? "Eligible" : "Restricted"}
                </p>
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      {/* 2. Joint Holders (if Joint Mode) */}
      {accountMode === "joint" && (
        <SectionCard
          icon={Users}
          title="Joint Account Holders & Mode of Operation"
          subtitle="Search and add up to 4 KYC-verified adult co-holders."
          action={
            <button
              type="button"
              onClick={addJointHolder}
              disabled={jointHolders.length >= 4}
              className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors disabled:opacity-50"
            >
              + Add Co-Holder
            </button>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Mode of Operation *</label>
                <select
                  value={modeOfOperation}
                  onChange={(e) => setModeOfOperation(e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="either_or_survivor">Either or Survivor</option>
                  <option value="former_or_survivor">Former or Survivor</option>
                  <option value="jointly">Jointly (All Holders Sign)</option>
                  <option value="anyone_or_survivor">Anyone or Survivor</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Search Co-Holders</label>
                <input
                  type="text"
                  value={coHolderSearch}
                  onChange={(e) => setCoHolderSearch(e.target.value)}
                  placeholder="Search co-holder name, code, or phone..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {jointHolders.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-lg border border-gray-200 bg-slate-50/70 p-2.5"
                >
                  <div className="sm:col-span-6">
                    <select
                      value={row.customerId}
                      onChange={(e) =>
                        handleJointChange(idx, "customerId", e.target.value)
                      }
                      className={inputClass}
                      required
                    >
                      <option value="">Select verified adult co-holder</option>
                      {adultCoHolderCandidates.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.fullName} — {c.customerCode}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={row.relationship}
                      onChange={(e) =>
                        handleJointChange(idx, "relationship", e.target.value)
                      }
                      placeholder="Relationship (e.g. Spouse)"
                      maxLength={60}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2 text-right">
                    {jointHolders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeJointHolder(idx)}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      )}

      {/* 2B. Corporate Authorized Signatories */}
      {accountMode === "corporate" && (
        <SectionCard
          icon={Building2}
          title="Corporate Signing Mandate & Authorized Signatories"
          subtitle="Specify board/partnership signing instructions and authorized signatories."
          action={
            <button
              type="button"
              onClick={addSignatory}
              className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 transition-colors"
            >
              + Add Signatory
            </button>
          }
        >
          <div className="space-y-4">
            <div>
              <label className={labelClass}>Corporate Signing Mandate *</label>
              <select
                value={modeOfOperation}
                onChange={(e) => setModeOfOperation(e.target.value)}
                className={inputClass}
                required
              >
                <option value="authorized_signatory">
                  Authorized Signatory (As per Board Resolution)
                </option>
                <option value="any_two_jointly">Any Two Signatories Jointly</option>
                <option value="sole_proprietor">Sole Proprietor</option>
              </select>
            </div>

            <div className="space-y-2.5">
              {authorizedSignatories.map((sig, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center rounded-lg border border-gray-200 bg-slate-50/70 p-2.5"
                >
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={sig.name}
                      onChange={(e) =>
                        handleSignatoryChange(idx, "name", e.target.value)
                      }
                      placeholder="Signatory Full Name *"
                      maxLength={100}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={sig.designation}
                      onChange={(e) =>
                        handleSignatoryChange(idx, "designation", e.target.value)
                      }
                      placeholder="Designation (e.g. Director / Partner)"
                      maxLength={80}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={sig.idNumberMasked}
                      onChange={(e) =>
                        handleSignatoryChange(idx, "idNumberMasked", e.target.value)
                      }
                      placeholder="ID / PAN (optional)"
                      maxLength={30}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-1 text-right">
                    {authorizedSignatories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSignatory(idx)}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Del
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      )}

      {/* 3. Banking Kit & Services + Expected Turnover */}
      <SectionCard
        icon={Settings2}
        title="Banking Services Kit & Account Profile"
        subtitle="Select instruments, digital channels, and expected monthly turnover."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Purpose of Account</label>
              <input
                type="text"
                value={accountPurpose}
                onChange={(e) => setAccountPurpose(e.target.value)}
                maxLength={200}
                placeholder={
                  accountType === "current"
                    ? "e.g. Business collections & vendor payments"
                    : "e.g. Salary, household savings, investments"
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Expected Monthly Turnover</label>
              <select
                value={expectedMonthlyTurnover}
                onChange={(e) => setExpectedMonthlyTurnover(e.target.value)}
                className={inputClass}
              >
                <option value="">Select turnover band</option>
                <option value="below_1l">Below ₹1 Lakh</option>
                <option value="1l_to_5l">₹1 Lakh – ₹5 Lakhs</option>
                <option value="5l_to_25l">₹5 Lakhs – ₹25 Lakhs</option>
                <option value="above_25l">Above ₹25 Lakhs</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-gray-200 bg-slate-50/70 p-3 text-xs font-medium text-gray-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.chequeBook}
                disabled={accountMode === "minor"}
                onChange={(e) =>
                  setServices((p) => ({ ...p, chequeBook: e.target.checked }))
                }
              />
              Cheque Book Facility
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.passbook}
                onChange={(e) =>
                  setServices((p) => ({ ...p, passbook: e.target.checked }))
                }
              />
              Physical Passbook
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.eStatement}
                onChange={(e) =>
                  setServices((p) => ({ ...p, eStatement: e.target.checked }))
                }
              />
              Monthly E-Statement
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.smsAlerts}
                onChange={(e) =>
                  setServices((p) => ({ ...p, smsAlerts: e.target.checked }))
                }
              />
              SMS Alerts
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={services.emailAlerts}
                onChange={(e) =>
                  setServices((p) => ({ ...p, emailAlerts: e.target.checked }))
                }
              />
              Email Alerts
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={
                  accountMode === "minor" ||
                  (selectedProduct && !selectedProduct.portalEligible)
                    ? false
                    : services.portalAccess
                }
                disabled={
                  accountMode === "minor" ||
                  (selectedProduct && !selectedProduct.portalEligible)
                }
                onChange={(e) =>
                  setServices((p) => ({ ...p, portalAccess: e.target.checked }))
                }
              />
              NetBanking Portal
            </label>
          </div>
        </div>
      </SectionCard>

      {/* 4. Optional Initial Opening Deposit */}
      <SectionCard
        icon={Banknote}
        title="Initial Opening Pay-in Slip (Optional)"
        subtitle="Generates a pending pay-in slip for the Teller Cash Counter; funds credit to balance once the account is activated and the deposit slip is posted."
      >
        <div className="space-y-4">
          <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeInitialDeposit}
              onChange={(e) => setIncludeInitialDeposit(e.target.checked)}
              className="rounded border-gray-300 accent-blue-900"
            />
            Generate initial opening pay-in slip (awaiting Teller verification after activation)
          </label>

          {includeInitialDeposit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Opening Amount (INR) *</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required={includeInitialDeposit}
                  value={initialDeposit.amount}
                  onChange={(e) =>
                    setInitialDeposit((p) => ({ ...p, amount: e.target.value }))
                  }
                  placeholder="e.g. 5000"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Payment Mode *</label>
                <select
                  value={initialDeposit.paymentMode}
                  onChange={(e) =>
                    setInitialDeposit((p) => ({ ...p, paymentMode: e.target.value }))
                  }
                  className={inputClass}
                >
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Depositor Name</label>
                <input
                  type="text"
                  value={initialDeposit.depositorName}
                  onChange={(e) =>
                    setInitialDeposit((p) => ({
                      ...p,
                      depositorName: e.target.value,
                    }))
                  }
                  placeholder={selectedCustomer?.fullName || "Depositor full name"}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Remarks</label>
                <input
                  type="text"
                  value={initialDeposit.remarks}
                  onChange={(e) =>
                    setInitialDeposit((p) => ({ ...p, remarks: e.target.value }))
                  }
                  maxLength={250}
                  className={inputClass}
                />
              </div>

              {initialDeposit.paymentMode === "cheque" && (
                <>
                  <div>
                    <label className={labelClass}>Cheque Number *</label>
                    <input
                      type="text"
                      required
                      value={initialDeposit.chequeNumber}
                      onChange={(e) =>
                        setInitialDeposit((p) => ({
                          ...p,
                          chequeNumber: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Issuing Bank Name *</label>
                    <input
                      type="text"
                      required
                      value={initialDeposit.bankName}
                      onChange={(e) =>
                        setInitialDeposit((p) => ({
                          ...p,
                          bankName: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Cheque Date</label>
                    <input
                      type="date"
                      value={initialDeposit.chequeDate}
                      onChange={(e) =>
                        setInitialDeposit((p) => ({
                          ...p,
                          chequeDate: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {/* 5. Nominee Declaration (Individuals Only) */}
      {accountMode !== "corporate" && (
        <SectionCard
          icon={FileCheck2}
          title="Nominee Declaration (RBI Form DA-1)"
          subtitle="Record account nominee details or capture customer opt-out declaration."
        >
          <div className="space-y-4">
            <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={nomineeOptOut}
                onChange={(e) => setNomineeOptOut(e.target.checked)}
                className="rounded border-gray-300 accent-blue-900"
              />
              Customer opts out of nomination
            </label>

            {nomineeOptOut ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Nomination opt-out will be recorded on this account. The customer can
                register a nominee later via Account Details.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Nominee Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={nominee.name}
                    onChange={handleNomineeChange}
                    placeholder="Enter nominee name"
                    maxLength={100}
                    required={!nomineeOptOut}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Relationship *</label>
                  <select
                    name="relationship"
                    value={nominee.relationship}
                    onChange={handleNomineeChange}
                    required={!nomineeOptOut}
                    className={inputClass}
                  >
                    <option value="">Select relationship</option>
                    <option value="spouse">Spouse</option>
                    <option value="son">Son</option>
                    <option value="daughter">Daughter</option>
                    <option value="father">Father</option>
                    <option value="mother">Mother</option>
                    <option value="brother">Brother</option>
                    <option value="sister">Sister</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Nominee Date of Birth</label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={nominee.dateOfBirth}
                    onChange={handleNomineeChange}
                    max={todayDate}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Nominee Mobile</label>
                  <input
                    type="text"
                    name="mobile"
                    value={nominee.mobile}
                    onChange={handleNomineeChange}
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Nominee Address</label>
                  <input
                    type="text"
                    name="address"
                    value={nominee.address}
                    onChange={handleNomineeChange}
                    placeholder="Nominee residential address"
                    maxLength={250}
                    className={inputClass}
                  />
                </div>

                {nomineeIsMinor && (
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-amber-200 bg-amber-50/60 p-3.5">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-amber-900">
                        Minor Nominee Guardian Name *
                      </label>
                      <input
                        type="text"
                        name="guardianName"
                        value={nominee.guardianName}
                        onChange={handleNomineeChange}
                        placeholder="Guardian full name"
                        maxLength={100}
                        required={nomineeIsMinor}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-amber-900">
                        Guardian Relationship to Nominee
                      </label>
                      <input
                        type="text"
                        name="guardianRelationship"
                        value={nominee.guardianRelationship}
                        onChange={handleNomineeChange}
                        placeholder="e.g. Father / Mother"
                        maxLength={60}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </SectionCard>
      )}

      <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
        A structured check-digit account number will be assigned with{" "}
        <strong>Pending</strong> status, requiring maker-checker approval before
        activation.
      </div>

      {/* Sticky Drawer Action Bar */}
      <div className="sticky -bottom-5 -mx-6 mt-2 flex items-center justify-between gap-3 border-t border-gray-200 bg-white/95 px-6 py-3.5 backdrop-blur-xs z-10">
        <p className="hidden sm:block text-xs text-gray-500">
          Fields marked with <span className="font-semibold text-gray-700">*</span> are required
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
