import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'sonner';
import ErrorBoundary from './components/common/ErrorBoundary';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

// Authentication Pages
const Login = lazy(() => import('./pages/auth/Login'));
const Setup2FA = lazy(() => import('./pages/auth/Setup2FA'));
const Verify2FA = lazy(() => import('./pages/auth/Verify2FA'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const ActivateAccount = lazy(() => import('./pages/auth/ActivateAccount'));

// Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const StaffList = lazy(() => import('./pages/admin/StaffList'));
const StaffForm = lazy(() => import('./pages/admin/StaffForm'));
const UserAccounts = lazy(() => import('./pages/admin/UserAccounts'));
const PrisonManagement = lazy(() => import('./pages/admin/PrisonManagement'));
const AuditLogs = lazy(() => import('./pages/admin/AuditLogs'));
const SecurityMonitoring = lazy(() => import('./pages/admin/SecurityMonitoring'));

// Common & Role Dashboards
const Profile = lazy(() => import('./pages/Profile'));
const SecuritySettings = lazy(() => import('./pages/SecuritySettings'));
const OfficerDashboard = lazy(() => import('./pages/OfficerDashboard'));
const LegalDashboard = lazy(() => import('./pages/legal/LegalDashboard'));
const MedicalDashboard = lazy(() => import('./pages/medical/MedicalDashboard'));
const RehabilitationDashboard = lazy(() => import('./pages/rehabilitation/RehabilitationDashboard'));
const ReportsPage = lazy(() => import('./pages/reports/ReportsPage'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));

function RootRedirect() {
  const { user, loading, getDashboardRoute } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (user) return <Navigate to={getDashboardRoute()} replace />;
  return <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user, loading, getDashboardRoute } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (user) return <Navigate to={getDashboardRoute()} replace />;
  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner fullScreen />}>
      <Routes>
      {/* Root redirect */}
      <Route path="/" element={<RootRedirect />} />

      {/* Public Authentication Flow */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/login/admin"
        element={
          <PublicRoute>
            <Login defaultPortal="ADMIN" />
          </PublicRoute>
        }
      />
      <Route
        path="/login/staff"
        element={
          <PublicRoute>
            <Login defaultPortal="STAFF" />
          </PublicRoute>
        }
      />
      <Route path="/setup-2fa" element={<Setup2FA />} />
      <Route path="/verify-2fa" element={<Verify2FA />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/activate" element={<ActivateAccount />} />

      {/* Admin Protected Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/staff"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <StaffList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/staff/add"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <StaffForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/staff/edit/:id"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <StaffForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/accounts"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <UserAccounts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/prisons"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <PrisonManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <AuditLogs />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/security"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <SecurityMonitoring />
          </ProtectedRoute>
        }
      />

      {/* Officer Dashboards */}
      <Route
        path="/officer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['PRISON_OFFICER']}>
            <OfficerDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="/officer/discipline" element={<Navigate to="/unauthorized" replace />} />
      <Route path="/officer/discipline/*" element={<Navigate to="/unauthorized" replace />} />
      <Route
        path="/rehabilitation/dashboard"
        element={
          <ProtectedRoute allowedRoles={['REHABILITATION_OFFICER']}>
            <RehabilitationDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/medical/dashboard"
        element={
          <ProtectedRoute allowedRoles={['MEDICAL_OFFICER']}>
            <MedicalDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/legal/dashboard"
        element={
          <ProtectedRoute allowedRoles={['LEGAL_OFFICER']}>
            <LegalDashboard />
          </ProtectedRoute>
        }
      />

      {/* Authenticated Common Profile & Security */}
      <Route
        path="/reports"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN', 'PRISON_OFFICER', 'LEGAL_OFFICER', 'MEDICAL_OFFICER', 'REHABILITATION_OFFICER']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/officer/reports"
        element={
          <ProtectedRoute allowedRoles={['PRISON_OFFICER']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/legal/reports"
        element={
          <ProtectedRoute allowedRoles={['LEGAL_OFFICER']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/medical/reports"
        element={
          <ProtectedRoute allowedRoles={['MEDICAL_OFFICER']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/rehabilitation/reports"
        element={
          <ProtectedRoute allowedRoles={['REHABILITATION_OFFICER']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/security-settings"
        element={
          <ProtectedRoute>
            <SecuritySettings />
          </ProtectedRoute>
        }
      />

      {/* Unauthorized access notice */}
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Toaster position="top-right" richColors />
        <AppRoutes />
      </AuthProvider>
    </ErrorBoundary>
  );
}