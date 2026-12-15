import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  // Not logged in → send to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Logged in but NOT an Admin → redirect to home, not dashboard
  if (user?.role !== "Admin") {
    return <Navigate to="/" replace />;
  }

  // Logged in AND Admin → allow access
  return children;
};

export default ProtectedRoute;