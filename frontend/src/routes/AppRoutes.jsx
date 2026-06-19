import { Routes, Route, Navigate } from 'react-router-dom';

import PublicLayout from '../components/layout/PublicLayout.jsx';
import PortalLayout from '../components/layout/PortalLayout.jsx';
import RequireAuth, { RedirectIfAuthed } from '../components/auth/RequireAuth.jsx';
import RequireAdmin from '../components/auth/RequireAdmin.jsx';

import LandingPage from '../pages/LandingPage/LandingPage.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage.jsx';
import OnboardingPage from '../pages/onboarding/OnboardingPage.jsx';
import AssessmentPage from '../pages/assessment/AssessmentPage.jsx';

import PortalDashboard from '../pages/portal/PortalDashboard.jsx';
import MatchesPage from '../pages/portal/MatchesPage.jsx';
import ProfilePage from '../pages/portal/ProfilePage.jsx';
import ComingSoon from '../pages/portal/ComingSoon.jsx';

import CareersPage from '../pages/CareersPage/CareersPage.jsx';
import RoleLadderPage from '../pages/RoleLadderPage/RoleLadderPage.jsx';
import SimulationPage from '../pages/SimulationPage/SimulationPage.jsx';
import AdminPage from '../pages/admin/AdminPage.jsx';
import AdminRolePage from '../pages/admin/AdminRolePage.jsx';
import JobPostingsPage from '../pages/admin/JobPostingsPage.jsx';
import AdminPrescreenPage from '../pages/admin/AdminPrescreenPage.jsx';
import PrescreenModulePage from '../pages/prescreen/PrescreenModulePage.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public marketing */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
      </Route>

      {/* Auth */}
      <Route path="/login" element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>} />
      <Route path="/register" element={<RedirectIfAuthed><RegisterPage /></RedirectIfAuthed>} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Onboarding (auth required, onboarding not yet required) */}
      <Route
        path="/onboarding"
        element={<RequireAuth requireOnboarding={false}><OnboardingPage /></RequireAuth>}
      />

      {/* Focused assessment flow (full screen) */}
      <Route path="/assessment" element={<RequireAuth><AssessmentPage /></RequireAuth>} />

      {/* Authenticated portal */}
      <Route path="/app" element={<RequireAuth><PortalLayout /></RequireAuth>}>
        <Route index element={<PortalDashboard />} />
        <Route path="matches" element={<MatchesPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="simulation" element={<CareersPage />} />
        <Route path="simulation/:careerId" element={<RoleLadderPage />} />
        <Route path="simulation/:careerId/role/:roleId" element={<SimulationPage />} />
        <Route path="prescreen" element={<Navigate to="/app/prescreen/hr-assessment" replace />} />
        <Route path="prescreen/:moduleSlug" element={<PrescreenModulePage />} />
        <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
        <Route path="admin/roles/:roleId" element={<RequireAdmin><AdminRolePage /></RequireAdmin>} />
        <Route path="admin/postings" element={<RequireAdmin><JobPostingsPage /></RequireAdmin>} />
        <Route path="admin/postings/:postingId" element={<RequireAdmin><AdminPrescreenPage /></RequireAdmin>} />
        <Route path="events" element={<ComingSoon title="Career Events" blurb="Contextual events — promotions, layoffs, toxic managers, viral launches — each with branching choices and long-term consequences." />} />
        <Route path="roadmap" element={<ComingSoon title="Roadmap Generator" blurb="Personalized 30-day, 90-day, 6-month, 1-year and 3-year plans with skills, certifications and projects." />} />
        <Route path="analytics" element={<ComingSoon title="Analytics" blurb="Career trajectory, income growth, stress vs income and What-If decision comparisons." />} />
        <Route path="achievements" element={<ComingSoon title="Achievements" blurb="Badges and milestones: Millionaire by 30, Startup Founder, AI Expert, Burnout Survivor, CTO and more." />} />
        <Route path="settings" element={<ComingSoon title="Settings" blurb="Account, preferences, AI provider and notification settings." />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
