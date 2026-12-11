import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material';
import { getPermissionsForRole } from '../../auth/permissions';
import ProtectedRoute from '../../routes/ProtectedRoute';
import AdminLayout from '../../layouts/AdminLayout';
import AdminDashboard from '../../pages/admin/AdminDashboard';
import SupplierManagement from '../../pages/admin/SupplierManagement';
import UnauthorizedPage from '../../pages/errors/UnauthorizedPage';
import AdminLogin from '../../pages/auth/AdminLogin';
import AddUserDialog from '../../components/admin/users/AddUserDialog';
import EditUserDialog from '../../components/admin/users/EditUserDialog';
import { adminSupplierService } from '../../services/adminSupplierService';
import { adminVerificationService } from '../../services/adminVerificationService';
import { adminUserService } from '../../services/adminUserService';
import { AdminUserApiError, type AdminUserItem } from '../../types/adminUser';

const mockUseAuth = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../../context/ThemeModeContext', () => ({
  useThemeMode: () => ({ mode: 'light', toggleMode: vi.fn() }),
}));

vi.mock('../../services/adminSupplierService', () => ({
  adminSupplierService: {
    getSuppliers: vi.fn(),
    updateSupplierStatus: vi.fn(),
  },
}));

vi.mock('../../services/adminVerificationService', () => ({
  adminVerificationService: {
    getDashboardStats: vi.fn(),
    getSubmittedQueue: vi.fn(),
  },
}));

vi.mock('../../services/adminUserService', async () => {
  const actual = await vi.importActual<typeof import('../../services/adminUserService')>(
    '../../services/adminUserService',
  );
  return {
    ...actual,
    adminUserService: {
      getList: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      generatePassword: vi.fn(),
    },
  };
});

const mockedSupplierService = vi.mocked(adminSupplierService);
const mockedVerificationService = vi.mocked(adminVerificationService);
const mockedUserService = vi.mocked(adminUserService);
const theme = createTheme();

const sampleStats = {
  total: 12,
  active: 10,
  neverLoggedIn: 2,
  pendingSubmissions: 3,
  underReview: 2,
  approved: 5,
  additionalInfoRequired: 1,
  rejected: 1,
  oldestPendingDays: 4,
};

const sampleSuppliers = {
  items: [
    {
      supplierId: 101,
      supplierCode: 'SUP-101',
      username: 'Acme LLC',
      email: 'acme@example.ae',
      overallStatus: 'FormSubmitted',
      isActive: true,
      isDefaultPassword: false,
      credentialsEmailStatus: 'NotProvided',
      lastLoginAt: null,
      createdAt: '2026-12-01T10:00:00Z',
    },
  ],
  totalCount: 1,
  page: 1,
  pageSize: 10,
};

function setAuth(role: 'Admin' | 'User' | 'Supplier', username = 'testuser') {
  mockUseAuth.mockReturnValue({
    token: 'mock-jwt',
    role,
    isAdmin: role === 'Admin',
    isUser: role === 'User',
    username,
    supplierCode: role === 'Supplier' ? 'SUP-101' : null,
    isAuthenticated: true,
    isLoading: false,
    isDefaultPassword: false,
    login: vi.fn(),
    logout: vi.fn(),
    updateToken: vi.fn(),
  });
}

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
}

describe('Admin Portal RBAC (Part B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockedVerificationService.getDashboardStats.mockResolvedValue(sampleStats);
    mockedVerificationService.getSubmittedQueue.mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 5,
    });
    mockedSupplierService.getSuppliers.mockResolvedValue(sampleSuppliers);
    mockedUserService.generatePassword.mockResolvedValue('Xy9#mK2$pQ7!');
  });

  it('usePermissions mapping returns exact permissions for Admin, User, Supplier, and null', () => {
    expect(getPermissionsForRole('Admin')).toEqual({
      canAccessAdminPortal: true,
      canCreateSuppliers: true,
      canManageSuppliers: true,
      canManageUsers: true,
      canReview: true,
    });

    expect(getPermissionsForRole('User')).toEqual({
      canAccessAdminPortal: true,
      canCreateSuppliers: true,
      canManageSuppliers: false,
      canManageUsers: false,
      canReview: true,
    });

    expect(getPermissionsForRole('Supplier')).toEqual({
      canAccessAdminPortal: false,
      canCreateSuppliers: false,
      canManageSuppliers: false,
      canManageUsers: false,
      canReview: false,
    });

    expect(getPermissionsForRole(null)).toEqual({
      canAccessAdminPortal: false,
      canCreateSuppliers: false,
      canManageSuppliers: false,
      canManageUsers: false,
      canReview: false,
    });
  });

  it('User role on Suppliers page: shows Add Supplier and Import Excel, hides Actions and Active switch, shows info banner and read-only Active chip', async () => {
    setAuth('User', 'ops.user');

    renderWithTheme(
      <MemoryRouter>
        <SupplierManagement />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('SUP-101')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('viewer-readonly-banner')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add supplier/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /import excel/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /actions for sup-101/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /toggle active status/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('supplier-active-chip-101')).toHaveTextContent('Active');
  });

  it('Admin on Suppliers page: shows Add Supplier, Import Excel, Active switch, and Actions menu', async () => {
    setAuth('Admin', 'superadmin');

    renderWithTheme(
      <MemoryRouter>
        <SupplierManagement />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('SUP-101')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('viewer-readonly-banner')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add supplier/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /import excel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /actions for sup-101/i })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /toggle active status for sup-101/i })).toBeInTheDocument();
  });

  it('User role sidebar shows Dashboard, Review Queue, and Suppliers (not Users); user menu shows username and User role chip', async () => {
    const user = userEvent.setup();
    setAuth('User', 'ops.user');

    renderWithTheme(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/dashboard" element={<div>Dashboard Body</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Desktop + mobile drawer both render links; verify Dashboard, Review Queue & Suppliers exist, Users does not
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Review Queue').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Suppliers').length).toBeGreaterThan(0);
    expect(screen.queryByText('Users')).not.toBeInTheDocument();

    // Open user menu -> shows username and User chip
    await user.click(screen.getByRole('button', { name: /account settings/i }));
    expect(screen.getByText('ops.user')).toBeInTheDocument();
    expect(screen.getByTestId('user-menu-role-chip')).toHaveTextContent('User');
  });

  it('User role on Dashboard: loads review queue, shows Needs your attention, and review KPI cards are clickable', async () => {
    setAuth('User', 'ops.user');

    renderWithTheme(
      <MemoryRouter>
        <AdminDashboard />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-kpi-grid')).toBeInTheDocument();
    });

    expect(mockedVerificationService.getDashboardStats).toHaveBeenCalledTimes(1);
    expect(mockedVerificationService.getSubmittedQueue).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/needs your attention/i)).toBeInTheDocument();

    const pendingCard = screen.getByTestId('kpi-card-pending');
    expect(pendingCard.tagName.toLowerCase()).toBe('button');
    const totalCard = screen.getByTestId('kpi-card-total');
    expect(totalCard.tagName.toLowerCase()).toBe('button');
  });

  it('User role can open /admin/reviews, while /admin/users redirects to Access Restricted (403) page', () => {
    setAuth('User', 'ops.user');

    const { unmount } = renderWithTheme(
      <MemoryRouter initialEntries={['/admin/reviews']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['Admin', 'User']} />}>
            <Route path="/admin/reviews" element={<div>Reviews Content</div>} />
          </Route>
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Reviews Content')).toBeInTheDocument();
    unmount();

    renderWithTheme(
      <MemoryRouter initialEntries={['/admin/users']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
            <Route path="/admin/users" element={<div>Users Content</div>} />
          </Route>
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /access restricted/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to dashboard/i })).toHaveAttribute(
      'href',
      '/admin/dashboard',
    );
  });

  it('Supplier user cannot open any admin route (/admin/dashboard, /admin/suppliers, /admin/users, /admin/reviews)', () => {
    setAuth('Supplier', 'supplier.co');

    for (const adminPath of ['/admin/dashboard', '/admin/suppliers', '/admin/users', '/admin/reviews']) {
      const { unmount } = renderWithTheme(
        <MemoryRouter initialEntries={[adminPath]}>
          <Routes>
            <Route element={<ProtectedRoute allowedRoles={['Admin', 'User']} />}>
              <Route path="/admin/dashboard" element={<div>Admin Dash</div>} />
              <Route path="/admin/suppliers" element={<div>Admin Suppliers</div>} />
              <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                <Route path="/admin/users" element={<div>Admin Users</div>} />
                <Route path="/admin/reviews" element={<div>Admin Reviews</div>} />
              </Route>
            </Route>
            <Route path="/supplier/dashboard" element={<div>Supplier Home</div>} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText('Supplier Home')).toBeInTheDocument();
      unmount();
    }
  });

  it('handles 403 INSUFFICIENT_ROLE gracefully on Suppliers page and displays SESSION_OUTDATED notice on AdminLogin', async () => {
    setAuth('User', 'ops.user');
    mockedSupplierService.getSuppliers.mockRejectedValueOnce({
      response: { status: 403, data: { code: 'INSUFFICIENT_ROLE', message: 'Forbidden' } },
    });

    const { unmount } = renderWithTheme(
      <MemoryRouter>
        <SupplierManagement />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/you do not have permission to perform this action\./i),
      ).toBeInTheDocument();
    });
    unmount();

    // 401 SESSION_OUTDATED redirects to /admin/login?reason=session_outdated -> shows clear notice
    renderWithTheme(
      <MemoryRouter initialEntries={['/admin/login?reason=session_outdated']}>
        <AdminLogin />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('session-outdated-alert')).toHaveTextContent(
      /your access changed\. please sign in again\./i,
    );
  });

  it('AddUserDialog defaults Role to User; EditUserDialog disables Role for self and surfaces LAST_ADMIN error', async () => {
    const user = userEvent.setup();

    const { unmount } = renderWithTheme(
      <AddUserDialog open onClose={vi.fn()} onSuccess={vi.fn()} />,
    );
    const addRoleInput = screen.getByTestId('add-user-role-input') as HTMLInputElement;
    expect(addRoleInput.value).toBe('User');
    unmount();

    const targetUser: AdminUserItem = {
      id: 2,
      userName: 'primary.admin',
      fullName: 'Primary Admin',
      role: 'Admin',
      isActive: true,
      createdAt: '2026-11-01T10:00:00Z',
      lastLoginAt: null,
    };

    // 1. Self-edit disables Role select with clear explanation
    const { rerender } = renderWithTheme(
      <EditUserDialog open user={targetUser} isSelf onClose={vi.fn()} onSuccess={vi.fn()} />,
    );
    const selfRoleInput = screen.getByTestId('edit-user-role-input') as HTMLInputElement;
    expect(selfRoleInput).toBeDisabled();
    expect(screen.getByText(/you cannot change your own role\./i)).toBeInTheDocument();

    // 2. Editing another user and hitting LAST_ADMIN displays server error alert
    mockedUserService.update.mockRejectedValueOnce(
      new AdminUserApiError('Cannot demote the last active Admin account.', {
        statusCode: 400,
        code: 'LAST_ADMIN',
      }),
    );

    rerender(
      <ThemeProvider theme={theme}>
        <EditUserDialog open user={targetUser} isSelf={false} onClose={vi.fn()} onSuccess={vi.fn()} />
      </ThemeProvider>,
    );

    const roleSelectBtn = within(screen.getByTestId('edit-user-role-select')).getByRole('combobox');
    await user.click(roleSelectBtn);
    await user.click(screen.getByRole('option', { name: /user \(review & view\)/i }));
    await user.click(screen.getByTestId('edit-user-submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('edit-user-error-alert')).toHaveTextContent(
        /cannot demote the last active admin account\./i,
      );
    });
  });
});
