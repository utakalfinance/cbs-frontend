export const EMPTY_SUMMARY = {
  total: 0,
  pending: 0,
  active: 0,
  inactive: 0,
  dormant: 0,
  frozen: 0,
  closed: 0,
  rejected: 0,
};

export const EMPTY_NOMINEE_EDIT = {
  name: "",
  relationship: "",
  dateOfBirth: "",
  mobile: "",
  address: "",
  guardianName: "",
  guardianRelationship: "",
};

export const ALLOWED_NEXT_STATUSES = {
  active: ["frozen", "closed"],
  inactive: ["frozen", "closed"],
  dormant: ["frozen", "closed"],
  frozen: ["active", "closed"],
  closed: [],
  rejected: [],
};

export const formatNotificationNote = (notification) => {
  if (!notification) return "";
  if (notification.delivered) {
    return notification.mandatoryOverride
      ? " (Mandatory security email sent to customer.)"
      : " (Email notification sent to customer.)";
  }
  if (notification.reason === "communication_preference_sms") {
    return " (Email skipped: customer prefers SMS only.)";
  }
  if (notification.reason === "communication_preference_none") {
    return " (Email skipped: customer opted out of alerts.)";
  }
  if (notification.reason === "no_email_on_file") {
    return " (Email skipped: no email on file.)";
  }
  return "";
};

export const buildInitialNomineeEdit = (account) => ({
  name: account?.nominee?.name || "",
  relationship: account?.nominee?.relationship || "",
  dateOfBirth: account?.nominee?.dateOfBirth
    ? String(account.nominee.dateOfBirth).slice(0, 10)
    : "",
  mobile: account?.nominee?.mobile || "",
  address: account?.nominee?.address || "",
  guardianName: account?.nominee?.guardianName || "",
  guardianRelationship: account?.nominee?.guardianRelationship || "",
});
