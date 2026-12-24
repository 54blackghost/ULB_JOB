import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import { PageLoader, RequireAdmin, RequireAuth, RequireRecruiter } from "./features/auth/guards";
import { NotificationListener } from "./features/notifications/NotificationListener";

/** Charge à la demande un composant exporté par son nom. */
const page = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const billing = () => import("./components/admin/admin-billing");
const recruiter = () => import("./features/recruiter/RecruiterPages");
const candidate = () => import("./features/applications/CandidatePages");
const adminJobs = () => import("./components/admin/admin-jobs");
const directory = () => import("./components/admin/directory");
const inbox = () => import("./components/admin/admin-inbox");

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
const NotificationsPage = lazy(() => import("./features/notifications/NotificationsPage"));
const ProfileEditPage = lazy(() => import("./features/profile/ProfileEditPage"));
const ProfileViewPage = lazy(() => import("./features/profile/ProfileViewPage"));
const Dashboard = lazy(() => import("./components/admin/dashboard"));
const CompanyPage = lazy(() => import("./features/recruiter/CompanyPage"));
const ReceivedApplications = lazy(() => import("./features/recruiter/ReceivedApplications"));
const TeamPage = lazy(() => import("./features/recruiter/TeamPage"));
const PricingPage = lazy(() => import("./features/billing/PricingPage"));
const PaymentPage = lazy(() => import("./features/billing/PaymentPage"));
const CoachingPage = lazy(() => import("./features/billing/CoachingPage"));
const CvListPage = lazy(() => import("./features/cv/CvListPage"));
const CvEditorPage = lazy(() => import("./features/cv/CvEditorPage"));
const AdminPayments = page(billing, "AdminPayments");
const AdminCoaching = page(billing, "AdminCoaching");
const AdminReports = lazy(() => import("./components/admin/admin-reports"));
const RecruiterHome = page(recruiter, "RecruiterHome");
const CompanyEditor = page(recruiter, "CompanyEditor");
const RecruiterJobForm = page(recruiter, "RecruiterJobForm");
const MyApplications = page(candidate, "MyApplications");
const SavedJobs = page(candidate, "SavedJobs");
const AdminJobs = page(adminJobs, "AdminJobs");
const AdminJobForm = page(adminJobs, "AdminJobForm");
const AdminImport = lazy(() => import("./components/admin/admin-import"));
const AdminCategories = page(directory, "AdminCategories");
const AdminCompanies = page(directory, "AdminCompanies");
const AdminNewsletter = page(inbox, "AdminNewsletter");
const AdminMessages = page(inbox, "AdminMessages");
const AdminUsers = lazy(() => import("./components/admin/admin-users"));
const AdminSettings = lazy(() => import("./components/admin/admin-settings"));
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
      <NotificationListener />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/homepage" element={<HomePage />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:slug" element={<JobDetailPage />} />
        <Route path="/companies/:slug" element={<CompanyPage />} />
        <Route path="/stages" element={<Jobs category="Stage" />} />
        <Route path="/freelance" element={<Jobs category="Freelance" />} />
        <Route path="/remote" element={<Jobs remote />} />
        <Route path="/career-advice" element={<CareerPage />} />
        <Route path="/career-advice/:slug" element={<CareerPage />} />
        <Route path="/pricing" element={<PricingPage />} />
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
          <Route path="/account/applications" element={<MyApplications />} />
          <Route path="/account/notifications" element={<NotificationsPage />} />
          <Route path="/account/saved" element={<SavedJobs />} />
          <Route path="/account/cv" element={<CvListPage />} />
          <Route path="/account/cv/:id" element={<CvEditorPage />} />
          <Route path="/account/coaching" element={<CoachingPage />} />
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/recruiter" element={<RequireRecruiter />}>
            <Route index element={<RecruiterHome />} />
            <Route path="companies/new" element={<CompanyEditor key="new" />} />
            <Route path="companies/:id" element={<CompanyEditor key="edit" />} />
            <Route path="companies/:id/team" element={<TeamPage />} />
            <Route path="jobs/new" element={<RecruiterJobForm key="new" />} />
            <Route path="jobs/:id/edit" element={<RecruiterJobForm key="edit" />} />
            <Route path="jobs/:id/applications" element={<ReceivedApplications />} />
          </Route>
          <Route path="/profiles/:id" element={<ProfileViewPage />} />
          <Route path="/admin" element={<RequireAdmin />}>
            <Route index element={<Dashboard />} />
            <Route path="jobs" element={<AdminJobs />} />
            <Route path="jobs/new" element={<AdminJobForm key="new" />} />
            <Route path="jobs/import" element={<AdminImport />} />
            <Route path="jobs/:id/edit" element={<AdminJobForm key="edit" />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="companies" element={<AdminCompanies />} />
            <Route path="newsletter" element={<AdminNewsletter />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="coaching" element={<AdminCoaching />} />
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
