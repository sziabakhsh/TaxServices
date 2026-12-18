import { Suspense, lazy } from 'react'
import { Route, Routes, useParams } from 'react-router-dom'
import '@theme/App.css'
import HomePage from './pages/HomePage'
import ProtectedRoute from './components/ProtectedRoute'

// Route-level code splitting: each page is downloaded only when its route is visited.
// HomePage stays eager so the landing page paints without an extra request.
const AboutPage = lazy(() => import('./pages/public/AboutPage'))
const ServicesPage = lazy(() => import('./pages/public/ServicesPage'))
const ServiceDetailPage = lazy(() => import('./pages/public/ServiceDetailPage'))
const ContactPage = lazy(() => import('./pages/public/ContactPage'))
const FaqPage = lazy(() => import('./pages/public/FaqPage'))
const WorkflowPage = lazy(() => import('./pages/public/Workflow'))
const StaffDashboardPage = lazy(() => import('./pages/staff/StaffDashboardPage'))
const StaffDocumentsPage = lazy(() => import('./pages/staff/StaffDocumentsPage'))
const CreateClientPage = lazy(() => import('./pages/staff/CreateClientPage'))
const EditClientPage = lazy(() => import('./pages/staff/EditClientPage'))
const SecurityPage = lazy(() => import('./pages/auth/SecurityPage'))
const SignatureDetailsPage = lazy(() => import('./pages/portal/SignatureDetailsPage'))
const InvoicesPage = lazy(() => import('./pages/portal/InvoicesPage'))
const InvoiceDetailsPage = lazy(() => import('./pages/portal/InvoiceDetailsPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const PaymentSuccessPage = lazy(() => import('./pages/portal/PaymentSuccessPage'))
const PaymentCancelledPage = lazy(() => import('./pages/portal/PaymentCancelledPage'))
const PortalPage = lazy(() => import('./pages/portal/PortalPage'))
const ClientPortalLayout = lazy(() => import('./layouts/ClientPortalLayout/ClientPortalLayout'))
const ProfilePage = lazy(() => import('./pages/portal/ProfilePage'))
const CasesPage = lazy(() => import('./pages/portal/CasesPage'))
const CaseDetailsPage = lazy(() => import('./pages/portal/CaseDetailsPage'))
const ChangePasswordPage = lazy(() => import('./pages/auth/ChangePasswordPage'))
const DocumentsPage = lazy(() => import('./pages/portal/DocumentsPage'))
const SetPasswordPage = lazy(() => import('./pages/auth/SetPasswordPage'))
const ConfirmEmailPage = lazy(() => import('./pages/auth/ConfirmEmailPage'))
const StaffTaxCasesPage = lazy(() => import('./pages/staff/StaffTaxCasesPage'))
const StaffPortalLayout = lazy(() => import('./layouts/StaffPortalLayout/StaffPortalLayout'))
const ClientsPage = lazy(() => import('./pages/staff/ClientsPage'))
const StaffClientDocumentsPage = lazy(() => import('./pages/staff/StaffClientDocumentsPage'))
const StaffClientCasesPage = lazy(() => import('./pages/staff/StaffClientCasesPage'))
const StaffTaxCaseDetailsPage = lazy(() => import('./pages/staff/StaffTaxCaseDetailsPage'))
const EmployeesPage = lazy(() => import('./pages/staff/EmployeesPage'))
const StaffServicesPage = lazy(() => import('./pages/staff/StaffServicesPage'))
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'))
const SignaturesPage = lazy(() => import('./pages/portal/SignaturesPage'))
const StaffInvoicesPage = lazy(() => import('./pages/staff/StaffInvoicesPage'))
const FinancialReportsPage = lazy(() => import('./pages/staff/FinancialReportsPage'))
const CreateInvoicePage = lazy(() => import('./pages/staff/CreateInvoicePage'))
const StaffInvoiceDetailsPage = lazy(() => import('./pages/staff/StaffInvoiceDetailsPage'))

function RouteFallback() {
  return (
    <div className="route-fallback" role="status" aria-live="polite">
      <span className="route-fallback__spinner" aria-hidden="true" />
      <span className="route-fallback__label">Loading...</span>
    </div>
  )
}

function SimplePage({ title }: { title: string }) {
  return (
    <div className="simple-page">
      <h1 className="simple-page__title">{title}</h1>

      <p className="simple-page__text">
        This public page is reserved for the next content pass.
      </p>
    </div>
  )
}

function ServiceDetailRoute() {
  const { slug = 'individual-tax' } = useParams()

  return <ServiceDetailPage slug={slug} />
}

function RolePlaceholder({ title }: { title: string }) {
  return (
    <main className="role-placeholder">
      <div className="role-placeholder__content">
        <p className="section-eyebrow role-placeholder__eyebrow">
          AUTHENTICATED AREA
        </p>

        <h1 className="section-title">
          {title}
        </h1>

        <p className="section-copy role-placeholder__copy">
          The authenticated foundation is ready. This area will be
          implemented in the next dashboard phase.
        </p>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/services/:slug" element={<ServiceDetailRoute />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/workflow" element={<WorkflowPage />} />
      <Route path="/privacy" element={<SimplePage title="Privacy Policy" />} />
      <Route path="/terms" element={<SimplePage title="Terms of Service" />} />

      {/* Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/confirm-email" element={<ConfirmEmailPage />} />
      <Route
        path="/set-password"
        element={<SetPasswordPage />}
      />
      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        {/* Client portal */}
        {/* <Route path="/portal" element={<ClientPortalLayout />}>
          <Route index element={<PortalPage />} />
        </Route> */}
{/* Client portal */}
<Route path="/portal" element={<ClientPortalLayout />}>
  <Route index element={<PortalPage />} />

  <Route
    path="profile"
    element={<ProfilePage />}
  />

  <Route
    path="cases"
    element={<CasesPage />}
  />

  <Route
    path="cases/:id"
    element={<CaseDetailsPage />}
  />

  <Route
    path="change-password"
    element={<ChangePasswordPage />}
  />

  <Route
    path="security"
    element={<SecurityPage />}
  />

  <Route
    path="documents"
    element={<DocumentsPage />}
  />

  <Route
    path="signatures"
    element={<SignaturesPage />}
  />

  <Route
    path="signatures/:id"
    element={<SignatureDetailsPage />}
  />

  <Route
    path="invoices"
    element={<InvoicesPage />}
  />

<Route
  path="invoices/payment-success"
  element={<PaymentSuccessPage />}
/>

<Route
  path="invoices/payment-cancelled"
  element={<PaymentCancelledPage />}
/>

  <Route
    path="invoices/:id"
    element={<InvoiceDetailsPage />}
  />
</Route>

        {/* Staff portal */}
          <Route element={<ProtectedRoute roles={['Admin', 'Employee']} /> }>
            <Route path="/staff" element={<StaffPortalLayout />} >
            <Route index element={<StaffDashboardPage />} />
            <Route path="clients" element={<ClientsPage />} />
            <Route path="clients/new" element={<CreateClientPage />} />
            <Route path="clients/:clientId/edit" element={<EditClientPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="documents" element={<StaffDocumentsPage />} />
            <Route path="clients/:clientId/documents" element={<StaffClientDocumentsPage />} />
            <Route path="clients/:clientId/cases" element={<StaffClientCasesPage />} />
            <Route path="invoices" element={<StaffInvoicesPage />} />
            <Route path="financial-reports" element={<FinancialReportsPage />} />
            <Route
              path="invoices/new"
              element={<CreateInvoicePage />}
            />            
            <Route
              path="invoices/:id"
              element={<StaffInvoiceDetailsPage />}
            />
            <Route
              path="cases"
              element={<StaffTaxCasesPage />}
            />

            <Route
              path="cases/:id"
              element={<StaffTaxCaseDetailsPage />}
            />
            <Route
              path="services"
              element={<StaffServicesPage />}
            />
          
          <Route path="change-password" element={<ChangePasswordPage />} />
          <Route
              path="security"
              element={<SecurityPage />}
            />
          </Route>
        </Route>
        {/* Admin portal */}
        <Route
          path="/admin"
          element={<RolePlaceholder title="Admin Portal" />}
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<HomePage />} />
    </Routes>
    </Suspense>
  )
}
