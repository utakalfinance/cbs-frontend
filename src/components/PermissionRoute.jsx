
import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { hasPermission } from "../config/permissions";

const PermissionRoute = ({ permission }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Checking permissions...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!hasPermission(user.role, permission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export default PermissionRoute;
