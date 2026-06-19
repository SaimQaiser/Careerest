import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';

/**
 * Gate for authenticated areas.
 *  - no token            -> /login
 *  - token, onboarding ✗ -> /onboarding (unless already there)
 */
export default function RequireAuth({ children, requireOnboarding = true }) {
  const { token, onboardingComplete } = useAuthStore();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (requireOnboarding && !onboardingComplete && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

/** Inverse gate: keep authed users out of /login & /register. */
export function RedirectIfAuthed({ children }) {
  const { token, onboardingComplete } = useAuthStore();
  if (token) return <Navigate to={onboardingComplete ? '/app' : '/onboarding'} replace />;
  return children;
}
