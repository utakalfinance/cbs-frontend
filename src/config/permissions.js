/**
 * Evaluates permission checks against the permission list supplied by the backend
 * (`/api/auth/me` and `/api/auth/login`), keeping `backend/src/config/permissions.js`
 * as the single source of truth for ROLE_PERMISSIONS.
 */
export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === "super_admin") return true;

  const permissions = Array.isArray(user.permissions) ? user.permissions : [];
  if (permissions.includes("*")) return true;

  if (Array.isArray(permission)) {
    return permission.some((perm) => permissions.includes(perm));
  }

  return permissions.includes(permission);
};
