
import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../config/permissions";

const usePermission = () => {
  const { user } = useAuth();
  const role = user?.role;

  const can = useCallback(
    (permission) => (role ? hasPermission(role, permission) : false),
    [role]
  );

  return { can };
};

export default usePermission;
