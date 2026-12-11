import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import SupplierLayout from './layouts/SupplierLayout';
import ErrorBoundary from './components/common/ErrorBoundary';
import LoadingState from './components/common/LoadingState';
import RouteProgressBar from './components/common/RouteProgressBar';

// Route-level code splitting
const AdminLogin = lazy(() => import('./pages/auth/AdminLogin'));
const SupplierLogin = lazy(() => import('./pages/auth/SupplierLogin'));
const ChangeDefaultPassword = lazy(() => import('./pages/auth/ChangeDefaultPassword'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ReviewQueuePage = lazy(() => import('./pages/admin/ReviewQueuePage'));
const VerificationDetailPage = lazy(() => import('./pages/admin/VerificationDetailPage'));
const SupplierManagement = lazy(() => import('./pages/admin/SupplierManagement'));
const UsersPage = lazy(() => import('./pages/admin/UsersPage'));
const SupplierDashboard = lazy(() => import('./pages/supplier/SupplierDashboard'));
const UnifiedSupplierFormPage = lazy(() => import('./pages/supplier/UnifiedSupplierFormPage'));
const NotFoundPage = lazy(() => import('./pages/errors/NotFoundPage'));
const UnauthorizedPage = lazy(() => import('./pages/errors/UnauthorizedPage'));

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <RouteProgressBar />
          <Suspense fallback={<LoadingState variant="page" />}>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<SupplierLogin />} />
              <Route path="/supplier/login" element={<SupplierLogin />} />
              <Route path="/admin/login" element={<AdminLogin />} />

              {/* Supplier First-Time Password Change */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={['Supplier']} requirePasswordChanged={false} />
                }
              >
                <Route path="/supplier/change-password" element={<ChangeDefaultPassword />} />
              </Route>

              {/* Supplier Protected Routes */}
              <Route element={<ProtectedRoute allowedRoles={['Supplier']} />}>
                <Route element={<SupplierLayout />}>
                  <Route path="/supplier/dashboard" element={<SupplierDashboard />} />
                  <Route path="/supplier/form" element={<UnifiedSupplierFormPage />} />
                </Route>
              </Route>

              {/* Admin Portal Protected Routes (Admin & User) */}
              <Route element={<ProtectedRoute allowedRoles={['Admin', 'User']} />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/reviews" element={<ReviewQueuePage />} />
                  <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
                  <Route path="/admin/suppliers" element={<SupplierManagement />} />

                  {/* Admin-Only Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                    <Route path="/admin/users" element={<UsersPage />} />
                  </Route>
                </Route>
              </Route>

              {/* Error & Default Routes */}
              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
