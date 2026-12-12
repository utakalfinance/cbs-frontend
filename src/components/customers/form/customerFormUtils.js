export const INPUT_CLASS =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100";

export const LABEL_CLASS = "mb-1.5 block text-xs font-medium text-gray-700";

export const INITIAL_CUSTOMER_FORM = {
  homeBranch: "",
  customerType: "individual",
  fullName: "",
  fatherOrSpouseName: "",
  dateOfBirth: "",
  gender: "",
  phone: "",
  email: "",
  communicationPreference: "both",
  occupation: "",
  annualIncomeRange: "",
  sourceOfFunds: "",
  riskCategory: "low",
  pepFlag: false,
  taxIdType: "pan",
  aadhaarNumber: "",
  panNumber: "",
  kycDocumentType: "",
  kycDocumentNumber: "",
  kycDocumentExpiry: "",
  ovdCoversCurrentAddress: true,
  addressProof: {
    docType: "",
    maskedNumber: "",
  },
  consentAccepted: false,
  address: {
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
  },
  currentAddress: {
    sameAsPermanent: true,
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    residenceType: "",
    yearsAtCurrentAddress: "",
  },
  guardian: {
    name: "",
    relationship: "",
    phone: "",
  },
};

export const COMM_PREFS = [
  { value: "both", label: "SMS & Email" },
  { value: "sms", label: "SMS Only" },
  { value: "email", label: "Email Only" },
  { value: "none", label: "Opt Out" },
];

export const calcAge = (dobStr) => {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age;
};

export const getDobDateBounds = () => {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);

  const minorDate = new Date(now);
  minorDate.setFullYear(minorDate.getFullYear() - 18);
  minorDate.setDate(minorDate.getDate() + 1);
  const minMinorDobIso = minorDate.toISOString().slice(0, 10);

  const seniorDate = new Date(now);
  seniorDate.setFullYear(seniorDate.getFullYear() - 60);
  const maxSeniorDobIso = seniorDate.toISOString().slice(0, 10);

  return { todayIso, minMinorDobIso, maxSeniorDobIso };
};

export const getAgeTypeError = (age, customerType) => {
  if (age === null) return "";
  if (customerType === "minor" && age >= 18) {
    return `Minor customer type requires age below 18 years (entered DOB is ${age} yrs).`;
  }
  if (customerType === "senior_citizen" && age < 60) {
    return `Senior Citizen requires age 60 years or above (entered DOB is ${age} yrs).`;
  }
  if (age < 18 && customerType !== "minor") {
    return `Customers below 18 years (${age} yrs) must use Minor customer type.`;
  }
  return "";
};

export const buildInitialCustomerForm = (customer, branches, canPickBranch) => {
  if (customer) {
    return {
      homeBranch: customer.homeBranch?._id || customer.homeBranch || "",
      customerType: customer.customerType || "individual",
      fullName: customer.fullName || "",
      fatherOrSpouseName: customer.fatherOrSpouseName || "",
      dateOfBirth: customer.dateOfBirth
        ? customer.dateOfBirth.slice(0, 10)
        : "",
      gender: customer.gender || "",
      phone: customer.phone || "",
      email: customer.email || "",
      communicationPreference: customer.communicationPreference || "both",
      occupation: customer.occupation || "",
      annualIncomeRange: customer.annualIncomeRange || "",
      sourceOfFunds: customer.sourceOfFunds || "",
      riskCategory: customer.riskCategory || "low",
      pepFlag: Boolean(customer.pepFlag),
      taxIdType: customer.taxIdType || "pan",
      aadhaarNumber: "",
      panNumber: "",
      kycDocumentType:
        customer.kycDocumentType === "pan"
          ? ""
          : customer.kycDocumentType || "",
      kycDocumentNumber: "",
      kycDocumentExpiry: customer.kycDocumentExpiry
        ? customer.kycDocumentExpiry.slice(0, 10)
        : "",
      ovdCoversCurrentAddress: customer.ovdCoversCurrentAddress ?? true,
      addressProof: {
        ...INITIAL_CUSTOMER_FORM.addressProof,
        ...(customer.addressProof || {}),
      },
      consentAccepted: Boolean(customer.consentAccepted),
      address: {
        ...INITIAL_CUSTOMER_FORM.address,
        ...(customer.address || {}),
      },
      currentAddress: {
        ...INITIAL_CUSTOMER_FORM.currentAddress,
        ...(customer.currentAddress || {}),
        sameAsPermanent: customer.currentAddress?.sameAsPermanent ?? true,
        yearsAtCurrentAddress:
          customer.currentAddress?.yearsAtCurrentAddress ?? "",
      },
      guardian: {
        ...INITIAL_CUSTOMER_FORM.guardian,
        ...(customer.guardian || {}),
      },
    };
  }

  const defaultHo = branches.find((b) => b.isHeadOffice) || branches[0];
  return {
    ...INITIAL_CUSTOMER_FORM,
    homeBranch: canPickBranch && defaultHo ? defaultHo._id : "",
  };
};

export const buildCustomerPayload = (
  form,
  { customer, isMinor, resolvedHomeBranch }
) => {
  const payload = {
    ...form,
    homeBranch: resolvedHomeBranch,
  };
  if (!payload.homeBranch) delete payload.homeBranch;
  if (!isMinor) delete payload.guardian;
  if (payload.taxIdType === "form_60") {
    delete payload.panNumber;
  }
  if (!["passport", "driving_license"].includes(payload.kycDocumentType)) {
    delete payload.kycDocumentExpiry;
  }
  if (payload.ovdCoversCurrentAddress) {
    delete payload.addressProof;
  }
  if (payload.kycDocumentType === "aadhaar") {
    delete payload.aadhaarNumber;
  }
  if (payload.currentAddress?.sameAsPermanent) {
    payload.currentAddress = {
      sameAsPermanent: true,
      residenceType: payload.currentAddress.residenceType || "",
      yearsAtCurrentAddress:
        payload.currentAddress.yearsAtCurrentAddress !== "" &&
        payload.currentAddress.yearsAtCurrentAddress !== null
          ? Number(payload.currentAddress.yearsAtCurrentAddress)
          : null,
    };
  } else if (payload.currentAddress) {
    payload.currentAddress = {
      ...payload.currentAddress,
      yearsAtCurrentAddress:
        payload.currentAddress.yearsAtCurrentAddress !== "" &&
        payload.currentAddress.yearsAtCurrentAddress !== null
          ? Number(payload.currentAddress.yearsAtCurrentAddress)
          : null,
    };
  }

  if (customer) {
    if (customer.homeBranch?._id || customer.homeBranch) {
      delete payload.homeBranch;
    }
    if (!payload.aadhaarNumber?.trim()) delete payload.aadhaarNumber;
    if (!payload.panNumber?.trim()) delete payload.panNumber;
    if (!payload.kycDocumentNumber?.trim()) delete payload.kycDocumentNumber;
  }

  return payload;
};
