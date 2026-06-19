import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ------------------------------------------------------------
// Auth store (zustand, persisted to localStorage)
// ------------------------------------------------------------
// Holds the JWT, the current user, and whether onboarding is done.
// API calls live in services/api.js; components call those, then
// push the result here via setAuth — keeping this store dependency
// free (no circular import with the api layer).
// ------------------------------------------------------------
export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      onboardingComplete: false,

      setAuth: ({ token, user, onboardingComplete }) =>
        set((s) => ({
          token: token ?? s.token,
          user: user ?? s.user,
          onboardingComplete:
            onboardingComplete != null ? onboardingComplete : s.onboardingComplete,
        })),

      setOnboardingComplete: (v) => set({ onboardingComplete: v }),

      logout: () => set({ token: null, user: null, onboardingComplete: false }),
    }),
    { name: 'cv-auth' }
  )
);

/** Non-react accessor used by the axios interceptor. */
export const getToken = () => useAuthStore.getState().token;
