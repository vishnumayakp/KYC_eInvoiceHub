import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material';
import UsersPage from '../../pages/admin/UsersPage';
import AddUserDialog from '../../components/admin/users/AddUserDialog';
import ResetPasswordDialog from '../../components/admin/users/ResetPasswordDialog';
import ProtectedRoute from '../../routes/ProtectedRoute';
import { adminUserService } from '../../services/adminUserService';
import {
  AdminUserApiError,
  evaluateAdminPasswordRules,
  type AdminUserItem,
  type PagedAdminUsersResponse,
} from '../../types/adminUser';

const mockUseAuth = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../../services/adminUserService', async () => {
  const actual = await vi.importActual<typeof import('../../services/adminUserService')>(
    '../../services/adminUserService',
  );
  return {
    ...actual,
    adminUserService: {
      getList: vi.fn(),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      resetPassword: vi.fn(),
      updateStatus: vi.fn(),
      generatePassword: vi.fn(),
    },
  };
});

const mockedService = vi.mocked(adminUserService);
const theme = createTheme();

const sampleUsers: AdminUserItem[] = [
  {
    id: 1,
    userName: 'superadmin',
    fullName: 'Super Admin',
    role: 'Admin',
    isActive: true,
    createdAt: '2026-11-01T10:00:00Z',
    lastLoginAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 2,
    userName: 'reviewer.ops',
    fullName: 'Ops Reviewer',
    role: 'Admin',
    isActive: true,
    createdAt: '2026-11-15T12:00:00Z',
    lastLoginAt: null,
  },
  {
    id: 3,
    userName: 'disabled.admin',
    fullName: 'Disabled Admin',
    role: 'User',
    isActive: false,
    createdAt: '2026-10-01T09:00:00Z',
    lastLoginAt: null,
  },
];

const samplePagedResponse: PagedAdminUsersResponse = {
  items: sampleUsers,
  totalCount: sampleUsers.length,
  page: 1,
  pageSize: 10,
};

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
}

describe('Admin User Management Module (Part B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    mockUseAuth.mockReturnValue({
      token: 'fake-admin-jwt',
      role: 'Admin',
      username: 'superadmin',
      isAuthenticated: true,
      isLoading: false,
      isDefaultPassword: false,
      login: vi.fn(),
      logout: vi.fn(),
      markPasswordChanged: vi.fn(),
    });
    mockedService.getList.mockResolvedValue(samplePagedResponse);
    mockedService.generatePassword.mockResolvedValue('Xy9#mK2$pQ7!');
  });

  it('evaluates password validation rules and strength meter accurately', () => {
    const empty = evaluateAdminPasswordRules('', 'admin1');
    expect(empty.score).toBe(0);
    expect(empty.strengthLabel).toBe('Weak');

    const sameAsUser = evaluateAdminPasswordRules('Admin#1234', 'Admin#1234');
    expect(sameAsUser.notUserName).toBe(false);

    const strong = evaluateAdminPasswordRules('Strong#Pass99', 'admin.ops');
    expect(strong.minLength).toBe(true);
    expect(strong.hasUpper).toBe(true);
    expect(strong.hasLower).toBe(true);
    expect(strong.hasDigit).toBe(true);
    expect(strong.hasSymbol).toBe(true);
    expect(strong.notUserName).toBe(true);
    expect(strong.strengthLabel).toBe('Strong');
  });

  it('AddUserDialog: Generate fills both password fields, validates rules, and clears password on close', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    const { rerender } = renderWithTheme(
      <AddUserDialog open onClose={onClose} onSuccess={onSuccess} />,
    );

    const createBtn = screen.getByRole('button', { name: /create user/i });
    expect(createBtn).toBeDisabled();

    await user.type(screen.getByLabelText(/user name/i), 'finance.admin');
    await user.type(screen.getByLabelText(/full name/i), 'Finance Admin');

    // Click Generate strong password
    await user.click(screen.getByRole('button', { name: /generate strong password/i }));

    await waitFor(() => {
      expect(mockedService.generatePassword).toHaveBeenCalledTimes(1);
    });

    const passwordInput = screen.getByTestId('add-user-password-input') as HTMLInputElement;
    const confirmInput = screen.getByTestId('add-user-confirm-password-input') as HTMLInputElement;

    await waitFor(() => {
      expect(passwordInput.value).toBe('Xy9#mK2$pQ7!');
      expect(confirmInput.value).toBe('Xy9#mK2$pQ7!');
    });

    expect(screen.getByTestId('password-strength-label')).toHaveTextContent('Strong');
    await waitFor(() => {
      expect(createBtn).toBeEnabled();
    });

    // Verify password is never stored in browser storage
    expect(JSON.stringify(localStorage)).not.toContain('Xy9#mK2$pQ7!');
    expect(JSON.stringify(sessionStorage)).not.toContain('Xy9#mK2$pQ7!');

    // Close and reopen dialog -> password fields must be cleared from React state
    rerender(
      <ThemeProvider theme={theme}>
        <AddUserDialog open={false} onClose={onClose} onSuccess={onSuccess} />
      </ThemeProvider>,
    );
    rerender(
      <ThemeProvider theme={theme}>
        <AddUserDialog open onClose={onClose} onSuccess={onSuccess} />
      </ThemeProvider>,
    );

    const reopenedPassword = screen.getByTestId('add-user-password-input') as HTMLInputElement;
    const reopenedConfirm = screen.getByTestId('add-user-confirm-password-input') as HTMLInputElement;
    expect(reopenedPassword.value).toBe('');
    expect(reopenedConfirm.value).toBe('');
  });

  it('AddUserDialog: displays USERNAME_EXISTS inline on User Name field', async () => {
    const user = userEvent.setup();
    mockedService.create.mockRejectedValueOnce(
      new AdminUserApiError('An admin account with this user name already exists.', {
        statusCode: 409,
        code: 'USERNAME_EXISTS',
      }),
    );

    renderWithTheme(<AddUserDialog open onClose={vi.fn()} onSuccess={vi.fn()} />);

    await user.type(screen.getByLabelText(/user name/i), 'superadmin');
    await user.click(screen.getByRole('button', { name: /generate strong password/i }));

    const createBtn = screen.getByRole('button', { name: /create user/i });
    await waitFor(() => expect(createBtn).toBeEnabled());
    await user.click(createBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/an admin account with this user name already exists\./i),
      ).toBeInTheDocument();
    });
  });

  it('UsersPage: create user refreshes the list and announces success', async () => {
    const user = userEvent.setup();
    const created: AdminUserItem = {
      id: 4,
      userName: 'new.admin',
      fullName: '',
      role: 'User',
      isActive: true,
      createdAt: '2026-12-11T10:00:00Z',
      lastLoginAt: null,
    };
    mockedService.create.mockResolvedValueOnce(created);

    renderWithTheme(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText('superadmin')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /add user/i }));
    await user.type(screen.getByLabelText(/user name/i), 'new.admin');
    await user.click(screen.getByRole('button', { name: /generate strong password/i }));

    const createBtn = screen.getByRole('button', { name: /create user/i });
    await waitFor(() => expect(createBtn).toBeEnabled());
    await user.click(createBtn);

    await waitFor(() => {
      expect(mockedService.create).toHaveBeenCalledWith({
        userName: 'new.admin',
        fullName: undefined,
        password: 'Xy9#mK2$pQ7!',
        role: 'User',
      });
    });

    // Initial load + post-create refresh
    await waitFor(() => {
      expect(mockedService.getList).toHaveBeenCalledTimes(2);
    });
    expect(screen.getAllByText(/admin user "new\.admin" created\./i).length).toBeGreaterThan(0);
  });

  it('UsersPage: own row displays "You" chip and disables Deactivate and Reset Password actions', async () => {
    const user = userEvent.setup();
    renderWithTheme(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText('superadmin')).toBeInTheDocument();
    });

    // "You" chip appears on current admin's row
    expect(screen.getByText('You')).toBeInTheDocument();

    const selfActionBtn = screen.getByRole('button', { name: /actions for superadmin/i });
    await user.click(selfActionBtn);

    const deactivateItem = screen.getByRole('menuitem', { name: /deactivate/i });
    const resetItem = screen.getByRole('menuitem', { name: /reset password/i });

    expect(deactivateItem).toHaveAttribute('aria-disabled', 'true');
    expect(resetItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('UsersPage: confirm dialog deactivates another user and surfaces LAST_ADMIN error', async () => {
    const user = userEvent.setup();
    mockedService.updateStatus.mockRejectedValueOnce(
      new AdminUserApiError('Cannot deactivate the last active admin account.', {
        statusCode: 400,
        code: 'LAST_ADMIN',
      }),
    );

    renderWithTheme(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText('reviewer.ops')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /actions for reviewer\.ops/i }));
    await user.click(screen.getByRole('menuitem', { name: /deactivate/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/deactivate admin user/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^deactivate$/i }));

    await waitFor(() => {
      expect(mockedService.updateStatus).toHaveBeenCalledWith(2, false);
    });

    await waitFor(() => {
      expect(
        screen.getAllByText(/cannot deactivate the last active admin account\./i).length,
      ).toBeGreaterThan(0);
    });
  });

  it('UsersPage: confirm dialog activates an inactive user', async () => {
    const user = userEvent.setup();
    mockedService.updateStatus.mockResolvedValueOnce({
      ...sampleUsers[2],
      isActive: true,
    });

    renderWithTheme(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText('disabled.admin')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /actions for disabled\.admin/i }));
    await user.click(screen.getByRole('menuitem', { name: /^activate$/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/activate admin user/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^activate$/i }));

    await waitFor(() => {
      expect(mockedService.updateStatus).toHaveBeenCalledWith(3, true);
    });
    expect(screen.getAllByText(/admin user "disabled\.admin" activated\./i).length).toBeGreaterThan(0);
  });

  it('ResetPasswordDialog: generates password, submits reset, and clears state on close', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    mockedService.resetPassword.mockResolvedValueOnce();

    const { rerender } = renderWithTheme(
      <ResetPasswordDialog open user={sampleUsers[1]} onClose={onClose} onSuccess={onSuccess} />,
    );

    const submitBtn = screen.getByRole('button', { name: /reset password/i });
    expect(submitBtn).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /generate strong password/i }));

    await waitFor(() => expect(submitBtn).toBeEnabled());
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockedService.resetPassword).toHaveBeenCalledWith(2, {
        newPassword: 'Xy9#mK2$pQ7!',
      });
      expect(onSuccess).toHaveBeenCalledWith(sampleUsers[1]);
    });

    // Close and reopen -> password fields cleared
    rerender(
      <ThemeProvider theme={theme}>
        <ResetPasswordDialog open={false} user={null} onClose={onClose} onSuccess={onSuccess} />
      </ThemeProvider>,
    );
    rerender(
      <ThemeProvider theme={theme}>
        <ResetPasswordDialog open user={sampleUsers[1]} onClose={onClose} onSuccess={onSuccess} />
      </ThemeProvider>,
    );

    const newPwd = screen.getByTestId('reset-new-password-input') as HTMLInputElement;
    expect(newPwd.value).toBe('');
  });

  it('Guard test: a Supplier user cannot open /admin/users and is redirected to supplier dashboard', () => {
    mockUseAuth.mockReturnValue({
      token: 'fake-supplier-jwt',
      role: 'Supplier',
      isAuthenticated: true,
      isLoading: false,
      isDefaultPassword: false,
      user: {
        id: '10',
        supplierId: 10,
        role: 'Supplier',
      },
      login: vi.fn(),
      logout: vi.fn(),
      markPasswordChanged: vi.fn(),
    });

    renderWithTheme(
      <MemoryRouter initialEntries={['/admin/users']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
            <Route path="/admin/users" element={<UsersPage />} />
          </Route>
          <Route path="/supplier/dashboard" element={<div>Supplier Dashboard Redirect</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Supplier Dashboard Redirect')).toBeInTheDocument();
    expect(screen.queryByText(/create and manage admin portal accounts/i)).not.toBeInTheDocument();
    expect(mockedService.getList).not.toHaveBeenCalled();
  });
});
