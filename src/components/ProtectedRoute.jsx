
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import InactivityTimeoutGuard from "./common/InactivityTimeoutGuard";

const ProtectedRoute = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Checking authentication...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <InactivityTimeoutGuard />
      <Outlet />
    </>
  );
};

export default ProtectedRoute;
