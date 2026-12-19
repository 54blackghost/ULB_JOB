import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import { PageLoader, RequireAdmin, RequireAuth } from "./features/auth/guards";

// Chargées à la demande : la page d'accueil reste légère.
const HomePage = lazy(() => import("./pages/HomePage"));
const Jobs = lazy(() => import("./pages/Job/Jobs"));
const JobDetailPage = lazy(() => import("./pages/Job/JobDetailPage"));
const CareerPage = lazy(() => import("./pages/CareerPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const LoginPage = lazy(() => import("./features/auth/Login"));
const SigninPage = lazy(() => import("./features/auth/Signin"));
const ForgotPage = lazy(() => import("./features/auth/forgot"));
const ResetPage = lazy(() => import("./features/auth/reset"));
const AccountPage = lazy(() => import("./features/account/AccountPage"));
const ProfileEditPage = lazy(() => import("./features/profile/ProfileEditPage"));
const ProfileViewPage = lazy(() => import("./features/profile/ProfileViewPage"));
const Dashboard = lazy(() => import("./components/admin/dashboard"));
const AdminJobs = lazy(() => import("./components/admin/admin-jobs"));
const JobForm = lazy(() => import("./components/admin/job-form"));
const Directory = lazy(() => import("./components/admin/directory"));
const AdminUsers = lazy(() => import("./components/admin/admin-users"));
const AdminSettings = lazy(() => import("./components/admin/admin-settings"));
const AdminNewsletter = lazy(() =>
  import("./components/admin/admin-inbox").then((m) => ({ default: m.AdminNewsletter })),
);
const AdminMessages = lazy(() =>
  import("./components/admin/admin-inbox").then((m) => ({ default: m.AdminMessages })),
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
};

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/homepage" element={<HomePage />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:slug" element={<JobDetailPage />} />
        <Route path="/stages" element={<Jobs category="Stage" />} />
        <Route path="/freelance" element={<Jobs category="Freelance" />} />
        <Route path="/remote" element={<Jobs remote />} />
        <Route path="/career-advice" element={<CareerPage />} />
        <Route path="/career-advice/:slug" element={<CareerPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

        <Route path="/login" element={<LoginPage />} />
        {/* Historique : /signin est la page d'inscription. */}
        <Route path="/signin" element={<SigninPage />} />
        <Route path="/signup" element={<Navigate to="/signin" replace />} />
        <Route path="/forgot-password" element={<ForgotPage />} />
        <Route path="/reset-password" element={<ResetPage />} />

        <Route element={<RequireAuth />}>
          <Route path="/account" element={<AccountPage />} />
          <Route path="/account/profile" element={<ProfileEditPage />} />
          <Route path="/profiles/:id" element={<ProfileViewPage />} />
          <Route path="/admin" element={<RequireAdmin />}>
            <Route index element={<Dashboard />} />
            <Route path="jobs" element={<AdminJobs />} />
            <Route path="jobs/new" element={<JobForm key="new" />} />
            <Route path="jobs/:id/edit" element={<JobForm key="edit" />} />
            <Route path="categories" element={<Directory key="categories" type="categories" />} />
            <Route path="companies" element={<Directory key="companies" type="companies" />} />
            <Route path="newsletter" element={<AdminNewsletter />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default App;
