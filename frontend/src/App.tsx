import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { UsersManagementPage } from './pages/admin/UsersManagementPage';
import { ConfirmEmailPage } from './pages/auth/ConfirmEmailPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { DeliveriesPage } from './pages/deliveries/DeliveriesPage';
import { DeliveryDetailPage } from './pages/deliveries/DeliveryDetailPage';
import { AddDonationPage } from './pages/donations/AddDonationPage';
import { DonationDetailPage } from './pages/donations/DonationDetailPage';
import { DonationsListPage } from './pages/donations/DonationsListPage';
import { LandingPage } from './pages/LandingPage';
import { SmartMatchingPage } from './pages/matching/SmartMatchingPage';
import { NotificationPreferencesPage } from './pages/notifications/NotificationPreferencesPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { CreateRequestPage } from './pages/requests/CreateRequestPage';
import { RequestsManagementPage } from './pages/requests/RequestsManagementPage';
import { ReservationsPage } from './pages/reservations/ReservationsPage';
import { SheltersDirectoryPage } from './pages/shelters/SheltersDirectoryPage';
import { NotFoundPage, UnauthorizedPage } from './pages/StatusPages';
import { OpportunitiesPage } from './pages/volunteer/OpportunitiesPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/confirm-email" element={<ConfirmEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Authenticated shell */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/shelters" element={<SheltersDirectoryPage />} />
          <Route path="/requests" element={<RequestsManagementPage />} />
          <Route path="/reservations" element={<ReservationsPage />} />
          <Route path="/deliveries" element={<DeliveriesPage />} />
          <Route path="/deliveries/:id" element={<DeliveryDetailPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/notifications/preferences" element={<NotificationPreferencesPage />} />

          {/* Donation Inventory (NGO_ADMIN & CENTRE_MANAGER) */}
          <Route element={<ProtectedRoute allowedRoles={['NGO_ADMIN', 'CENTRE_MANAGER']} />}>
            <Route path="/donations" element={<DonationsListPage />} />
            <Route path="/donations/new" element={<AddDonationPage />} />
            <Route path="/donations/:id" element={<DonationDetailPage />} />
          </Route>

          {/* Request Creation (NGO_ADMIN & SHELTER_MANAGER) */}
          <Route element={<ProtectedRoute allowedRoles={['NGO_ADMIN', 'SHELTER_MANAGER']} />}>
            <Route path="/requests/new" element={<CreateRequestPage />} />
          </Route>

          {/* Smart Matching (NGO_ADMIN, CENTRE_MANAGER, SHELTER_MANAGER) */}
          <Route element={<ProtectedRoute allowedRoles={['NGO_ADMIN', 'CENTRE_MANAGER', 'SHELTER_MANAGER']} />}>
            <Route path="/matching" element={<SmartMatchingPage />} />
          </Route>

          {/* Volunteer Opportunities (VOLUNTEER & NGO_ADMIN) */}
          <Route element={<ProtectedRoute allowedRoles={['VOLUNTEER', 'NGO_ADMIN']} />}>
            <Route path="/opportunities" element={<OpportunitiesPage />} />
          </Route>

          {/* Admin-only pages */}
          <Route element={<ProtectedRoute allowedRoles={['NGO_ADMIN']} />}>
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/users" element={<UsersManagementPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
