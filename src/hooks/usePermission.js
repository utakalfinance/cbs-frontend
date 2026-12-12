import { useCallback } from "react";
import { useAuth } from "./useAuth";
import { hasPermission } from "../config/permissions";

const usePermission = () => {
  const { user } = useAuth();

  const can = useCallback(
    (permission) => hasPermission(user, permission),
    [user]
  );

  return { can };
};

export default usePermission;
