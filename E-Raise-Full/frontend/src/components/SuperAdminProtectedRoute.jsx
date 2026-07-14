import { Navigate } from 'react-router-dom';
import { useSuperAdmin } from '../context/SuperAdminContext';

export default function SuperAdminProtectedRoute({ children }) {
  const { isAuthenticated } = useSuperAdmin();
  if (!isAuthenticated) return <Navigate to="/super-admin/login" replace />;
  return children;
}
