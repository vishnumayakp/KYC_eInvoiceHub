import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import SupplierLayout from './layouts/SupplierLayout';
import AdminLogin from './pages/auth/AdminLogin';
import SupplierLogin from './pages/auth/SupplierLogin';
import ChangeDefaultPassword from './pages/auth/ChangeDefaultPassword';
import AdminDashboard from './pages/admin/AdminDashboard';
import SupplierManagement from './pages/admin/SupplierManagement';
import SupplierDashboard from './pages/supplier/SupplierDashboard';
import UnifiedSupplierFormPage from './pages/supplier/UnifiedSupplierFormPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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

          {/* Admin Protected Routes */}
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/suppliers" element={<SupplierManagement />} />
            </Route>
          </Route>

          {/* Default Redirects */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
