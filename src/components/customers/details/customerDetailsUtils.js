import { FileText, Landmark, ShieldCheck, UserCheck } from "lucide-react";
export { formatPaiseToINR as formatINR } from "../../../utils/formatters";

export const DOC_LABELS = {
  aadhaar: "Aadhaar Card",
  pan: "PAN Card (Legacy)",
  passport: "Passport",
  voter_id: "Voter ID (EPIC)",
  driving_license: "Driving License",
  nrega_job_card: "NREGA Job Card",
  npr_letter: "NPR Letter",
};

export const CUSTOMER_DETAIL_TABS = [
  { id: "profile", label: "Profile & Governance", icon: UserCheck },
  { id: "portfolio", label: "Accounts & Products", icon: Landmark },
  { id: "kyc", label: "KYC & Documents", icon: FileText },
  { id: "portal", label: "NetBanking Portal", icon: ShieldCheck },
];

export const buildCustomerProfileFields = ({ details, unmaskedPii }) => [
  ["Customer ID (CIF)", details.customerCode],
  [
    "Membership Status",
    details.membershipStatus === "active"
      ? `Active Member (₹${details.membershipFeeAmount || 200} Paid)`
      : details.membershipStatus || "none",
  ],
  ["Membership ID", details.membershipId || "Not assigned"],
  ["Membership Payment Ref", details.membershipPaymentId || "-"],
  ["Membership Source", (details.membershipSource || "-").replace("_", " ")],
  [
    "Home Branch",
    details.homeBranch?.branchCode
      ? `${details.homeBranch.branchCode} - ${details.homeBranch.branchName}`
      : "Unassigned",
  ],
  ["Customer Type", (details.customerType || "individual").replace("_", " ")],
  ["Full Name", details.fullName],
  ["Father / Spouse Name", details.fatherOrSpouseName],
  ["Date of Birth", details.dateOfBirth?.slice(0, 10)],
  ["Gender", details.gender],
  ["Phone", details.phone],
  ["Email", details.email],
  ["Occupation", details.occupation],
  ["Annual Income", (details.annualIncomeRange || "").replaceAll("_", " ")],
  [
    "AML Risk / PEP",
    `${details.riskCategory || "low"}${details.pepFlag ? " (PEP)" : ""}`,
  ],
  [
    "Tax ID (PAN / Form 60)",
    details.taxIdType === "form_60"
      ? "Form 60 Declared"
      : unmaskedPii
        ? unmaskedPii.panNumber || "Not provided"
        : details.panMasked,
  ],
  ["Primary OVD", DOC_LABELS[details.kycDocumentType] || details.kycDocumentType],
  [
    "OVD Number",
    unmaskedPii
      ? unmaskedPii.kycDocumentNumber || "Not provided"
      : details.kycDocumentMasked,
  ],
  [
    "OVD Expiry Date",
    details.kycDocumentExpiry
      ? new Date(details.kycDocumentExpiry).toLocaleDateString("en-IN")
      : "-",
  ],
  [
    "Aadhaar Number",
    unmaskedPii
      ? unmaskedPii.aadhaarNumber || "Not provided"
      : details.aadhaarMasked,
  ],
  ["KYC Status", details.kycStatus],
  [
    "Next Re-KYC Date",
    details.kycNextReviewDate
      ? new Date(details.kycNextReviewDate).toLocaleDateString("en-IN")
      : "-",
  ],
  ["Lifecycle Status", (details.status || "active").replace("_", " ")],
  ["Approval Status", details.approvalStatus || "approved"],
  [
    "Permanent Address",
    [
      details.address?.line1,
      details.address?.line2,
      details.address?.city,
      details.address?.state,
      details.address?.pincode,
    ]
      .filter(Boolean)
      .join(", "),
  ],
  [
    "Current / Correspondence Address",
    details.currentAddress?.sameAsPermanent === false
      ? [
          details.currentAddress?.line1,
          details.currentAddress?.line2,
          details.currentAddress?.city,
          details.currentAddress?.state,
          details.currentAddress?.pincode,
        ]
          .filter(Boolean)
          .join(", ")
      : "Same as Permanent Address",
  ],
  [
    "Residence & Tenure",
    details.currentAddress?.residenceType ||
    (details.currentAddress?.yearsAtCurrentAddress !== null &&
      details.currentAddress?.yearsAtCurrentAddress !== undefined)
      ? `${(details.currentAddress?.residenceType || "-").replace("_", " ")}${
          details.currentAddress?.yearsAtCurrentAddress !== null &&
          details.currentAddress?.yearsAtCurrentAddress !== undefined
            ? ` (${details.currentAddress.yearsAtCurrentAddress} yrs)`
            : ""
        }`
      : "-",
  ],
  ...(details.ovdCoversCurrentAddress === false
    ? [
        [
          "Current Address Proof",
          details.addressProof?.docType
            ? `${details.addressProof.docType.replace("_", " ")}${
                details.addressProof.maskedNumber
                  ? ` (${details.addressProof.maskedNumber})`
                  : ""
              }`
            : "Not provided",
        ],
      ]
    : []),
];
