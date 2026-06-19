import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import RequireAuth from './RequireAuth.jsx';

/**
 * Gate for admin-only areas: must be authenticated AND an admin.
 * Non-admins are sent back to the portal home.
 */
export default function RequireAdmin({ children }) {
  const { user } = useAuthStore();
  return (
    <RequireAuth>
      {user?.is_admin ? children : <Navigate to="/app" replace />}
    </RequireAuth>
  );
}
