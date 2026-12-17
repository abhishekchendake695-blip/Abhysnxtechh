import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout, ProtectedRoute, PublicLayout, ScrollToTop } from './layout';
import { SkeletonCard } from './ui';

/* Marketing */
const HomePage = lazy(() => import('./marketing').then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('./marketing').then((m) => ({ default: m.AboutPage })));
const PricingPage = lazy(() => import('./marketing').then((m) => ({ default: m.PricingPage })));
const FAQPage = lazy(() => import('./marketing').then((m) => ({ default: m.FAQPage })));

/* Services and portfolio */
const ServicesPage = lazy(() => import('./catalog').then((m) => ({ default: m.ServicesPage })));
const ServiceDetailPage = lazy(() => import('./catalog').then((m) => ({ default: m.ServiceDetailPage })));
const PortfolioPage = lazy(() => import('./catalog').then((m) => ({ default: m.PortfolioPage })));
const ProjectDetailPage = lazy(() => import('./catalog').then((m) => ({ default: m.ProjectDetailPage })));

/* Contact, legal, 404 */
const ContactPage = lazy(() => import('./support').then((m) => ({ default: m.ContactPage })));
const PrivacyPolicyPage = lazy(() => import('./support').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./support').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('./support').then((m) => ({ default: m.NotFoundPage })));

const GetQuotePage = lazy(() => import('./quote').then((m) => ({ default: m.GetQuotePage })));

/* Auth */
const LoginPage = lazy(() => import('./auth').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./auth').then((m) => ({ default: m.RegisterPage })));
const AdminLoginPage = lazy(() => import('./auth').then((m) => ({ default: m.AdminLoginPage })));
const ForgotPasswordPage = lazy(() => import('./auth').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./auth').then((m) => ({ default: m.ResetPasswordPage })));

/* Client portal */
const ClientDashboardPage = lazy(() => import('./client').then((m) => ({ default: m.ClientDashboardPage })));
const ClientProjectsPage = lazy(() => import('./client').then((m) => ({ default: m.ClientProjectsPage })));
const ClientProjectDetailPage = lazy(() => import('./client').then((m) => ({ default: m.ClientProjectDetailPage })));
const ClientInvoicesPage = lazy(() => import('./client').then((m) => ({ default: m.ClientInvoicesPage })));
const ClientQuotationsPage = lazy(() => import('./client').then((m) => ({ default: m.ClientQuotationsPage })));
const ClientMessagesPage = lazy(() => import('./client').then((m) => ({ default: m.ClientMessagesPage })));
const ClientSettingsPage = lazy(() => import('./client').then((m) => ({ default: m.ClientSettingsPage })));

/* Admin */
const AdminDashboardPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminDashboardPage })));
const AdminInquiriesPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminInquiriesPage })));
const AdminProjectsPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminProjectsPage })));
const AdminProjectDetailPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminProjectDetailPage })));
const AdminClientsPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminClientsPage })));
const AdminFinancePage = lazy(() => import('./admin').then((m) => ({ default: m.AdminFinancePage })));
const AdminMessagesPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminMessagesPage })));
const AdminContentPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminContentPage })));
const AdminSettingsPage = lazy(() => import('./admin').then((m) => ({ default: m.AdminSettingsPage })));

function RouteFallback() {
  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-3xl space-y-3">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:slug" element={<ServiceDetailPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/portfolio/:slug" element={<ProjectDetailPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faq" element={<FAQPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/quote" element={<GetQuotePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/client" element={<DashboardLayout variant="client" />}>
              <Route index element={<ClientDashboardPage />} />
              <Route path="projects" element={<ClientProjectsPage />} />
              <Route path="projects/:id" element={<ClientProjectDetailPage />} />
              <Route path="invoices" element={<ClientInvoicesPage />} />
              <Route path="quotations" element={<ClientQuotationsPage />} />
              <Route path="messages" element={<ClientMessagesPage />} />
              <Route path="settings" element={<ClientSettingsPage />} />
              <Route path="*" element={<Navigate to="/client" replace />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute requireAdmin />}>
            <Route path="/admin" element={<DashboardLayout variant="admin" />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="inquiries" element={<AdminInquiriesPage />} />
              <Route path="projects" element={<AdminProjectsPage />} />
              <Route path="projects/:id" element={<AdminProjectDetailPage />} />
              <Route path="clients" element={<AdminClientsPage />} />
              <Route path="finance" element={<AdminFinancePage />} />
              <Route path="messages" element={<AdminMessagesPage />} />
              <Route path="content" element={<AdminContentPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
