import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { ThemeModeProvider, useThemeMode } from '../../context/ThemeModeContext';
import ProtectedRoute from '../../routes/ProtectedRoute';
import AddSupplierDialog from '../../components/admin/AddSupplierDialog';
import ImportExcelDialog from '../../components/admin/ImportExcelDialog';
import CredentialsDialog from '../../components/admin/CredentialsDialog';
import { adminSupplierService } from '../../services/adminSupplierService';
import { SECTION_COMPONENTS } from '../../components/supplier-form/sections';
import { SupplierFormProvider } from '../../context/SupplierFormContext';
import { FORM_SECTIONS } from '../../constants/formSections';

vi.mock('../../services/adminSupplierService', () => ({
  adminSupplierService: {
    createSupplier: vi.fn(),
    downloadTemplate: vi.fn(),
    importFromExcel: vi.fn(),
    exportCredentials: vi.fn(),
  },
}));

vi.mock('../../services/supplierSectionService', () => ({
  supplierSectionService: {
    getHeader: vi.fn().mockResolvedValue({ supplierName: '', recipientCustomer: 'Safari Hypermarket LLC' }),
    getSectionA1: vi.fn().mockResolvedValue({}),
    getSectionA2: vi.fn().mockResolvedValue({}),
    getSectionA3: vi.fn().mockResolvedValue({}),
    getSectionB: vi.fn().mockResolvedValue({ representatives: [] }),
    getSectionC: vi.fn().mockResolvedValue({}),
    getSectionD: vi.fn().mockResolvedValue({}),
    getSectionE: vi.fn().mockResolvedValue({}),
    getSectionF: vi.fn().mockResolvedValue({}),
    getSectionG: vi.fn().mockResolvedValue({
      items: [{ code: 'TRADE_LICENCE', title: 'Valid Trade Licence', requirementStatus: 'Required', isRequiredNow: true, isUploaded: false, document: null }],
      totalRequired: 1,
      uploadedRequired: 0,
      isComplete: false,
    }),
    getSectionH: vi.fn().mockResolvedValue({}),
    downloadSignature: vi.fn().mockRejectedValue(new Error('none')),
    downloadCompanyStamp: vi.fn().mockRejectedValue(new Error('none')),
  },
}));

function makeJwt(payload: Record<string, unknown>): string {
  const b64 = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.sig`;
}

function AuthProbe() {
  const { isAuthenticated, role, username, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? `${role}:${username}` : 'anon'}</span>
      <button
        type="button"
        onClick={() =>
          login({
            token: makeJwt({ role: 'Admin', name: 'adm1', exp: Math.floor(Date.now() / 1000) + 3600 }),
            role: 'Admin',
            username: 'adm1',
          })
        }
      >
        Do Login
      </button>
      <button type="button" onClick={logout}>
        Do Logout
      </button>
    </div>
  );
}

function ThemeProbe() {
  const { mode, toggleMode } = useThemeMode();
  return (
    <div>
      <span data-testid="theme-mode">{mode}</span>
      <button type="button" onClick={toggleMode}>
        Toggle Theme
      </button>
    </div>
  );
}

describe('Phase 12a: Frontend Coverage Gaps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('AuthContext persists login, clears on logout, and auto-clears expired tokens', async () => {
    // Seed an expired token -> should auto-clear on mount
    localStorage.setItem('auth_token', makeJwt({ role: 'Admin', exp: Math.floor(Date.now() / 1000) - 60 }));
    localStorage.setItem('auth_role', 'Admin');

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('anon');
    });

    await userEvent.click(screen.getByRole('button', { name: 'Do Login' }));
    expect(screen.getByTestId('auth-state')).toHaveTextContent('Admin:adm1');
    expect(localStorage.getItem('auth_role')).toBe('Admin');

    await userEvent.click(screen.getByRole('button', { name: 'Do Logout' }));
    expect(screen.getByTestId('auth-state')).toHaveTextContent('anon');
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('ProtectedRoute enforces roles and default-password redirect', async () => {
    const validSupplierToken = makeJwt({
      role: 'Supplier',
      name: 'sup1',
      pwdChanged: 'false',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    localStorage.setItem('auth_token', validSupplierToken);
    localStorage.setItem('auth_role', 'Supplier');
    localStorage.setItem('auth_is_default_password', 'true');

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/supplier/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute allowedRoles={['Supplier']} />}>
              <Route path="/supplier/dashboard" element={<div>Supplier Home</div>} />
            </Route>
            <Route path="/supplier/change-password" element={<div data-testid="pwd-change-page">Change Pwd</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(await screen.findByTestId('pwd-change-page')).toBeInTheDocument();
  });

  it('ThemeModeContext toggles light/dark mode and persists to localStorage', async () => {
    localStorage.setItem('supplierkyc_theme_mode', 'light');

    render(
      <ThemeModeProvider>
        <ThemeProbe />
      </ThemeModeProvider>,
    );

    expect(screen.getByTestId('theme-mode')).toHaveTextContent('light');
    await userEvent.click(screen.getByRole('button', { name: 'Toggle Theme' }));
    expect(screen.getByTestId('theme-mode')).toHaveTextContent('dark');
    expect(localStorage.getItem('supplierkyc_theme_mode')).toBe('dark');
  });

  it('AddSupplierDialog validates formula-leading input and submits valid supplier', async () => {
    const onSuccess = vi.fn();
    vi.mocked(adminSupplierService.createSupplier).mockResolvedValue({
      supplierCode: 'SUP-900',
      username: 'new_sup',
      email: 'new@sup.ae',
      temporaryPassword: 'Abc@1234',
      emailStatus: 'Sent',
    });

    render(<AddSupplierDialog open onClose={vi.fn()} onSuccess={onSuccess} />);

    await userEvent.type(screen.getByLabelText(/Supplier ID/i), '=BAD');
    await userEvent.type(screen.getByLabelText(/Username/i), 'new_sup');
    await userEvent.click(screen.getByRole('button', { name: /create supplier/i }));

    expect(await screen.findByText(/cannot start with =, \+, -, or @/i)).toBeInTheDocument();

    const codeInput = screen.getByLabelText(/Supplier ID/i);
    await userEvent.clear(codeInput);
    await userEvent.type(codeInput, 'SUP-900');
    await userEvent.click(screen.getByRole('button', { name: /create supplier/i }));

    await waitFor(() => {
      expect(adminSupplierService.createSupplier).toHaveBeenCalledWith(
        expect.objectContaining({ supplierCode: 'SUP-900', username: 'new_sup' }),
      );
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('ImportExcelDialog renders upload and template download controls', () => {
    render(<ImportExcelDialog open onClose={vi.fn()} onSuccess={vi.fn()} />);
    expect(screen.getByText(/Bulk Import Suppliers from Excel/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download sample template/i })).toBeInTheDocument();
  });

  it('CredentialsDialog masks password by default and clears on close when credentials become null', async () => {
    const creds = {
      supplierCode: 'SUP-900',
      username: 'new_sup',
      email: 'new@sup.ae',
      temporaryPassword: 'Temp@9988',
      emailStatus: 'NotProvided',
      tempPasswordExpiresAt: '2026-12-08T00:00:00Z',
    };

    const { rerender } = render(
      <CredentialsDialog open credentials={creds} onClose={vi.fn()} />,
    );

    const pwdInput = screen.getByDisplayValue('Temp@9988') as HTMLInputElement;
    expect(pwdInput.type).toBe('password');

    rerender(<CredentialsDialog open={false} credentials={null} onClose={vi.fn()} />);
    expect(screen.queryByDisplayValue('Temp@9988')).not.toBeInTheDocument();
  });

  it('Every section component renders mandatory markers', async () => {
    const mockCtx = {
      loading: false,
      error: null,
      refresh: vi.fn().mockResolvedValue(undefined),
      status: null,
      form: {
        supplierCode: 'SUP-1',
        supplierName: 'Test LLC',
        username: 'test',
        lastLoginAt: null,
        recipientCustomer: 'Safari Hypermarket LLC',
        overallStatus: 'Draft' as const,
        isLocked: false,
        sections: FORM_SECTIONS.map((s) => ({ sectionCode: s.code, title: s.title, status: 'NotStarted' as const, lastSavedAt: null })),
      },
      sections: FORM_SECTIONS.map((s) => ({ sectionCode: s.code, title: s.title, status: 'NotStarted' as const, lastSavedAt: null })),
      overallStatus: 'Draft' as const,
      completionPercent: 0,
      completedCount: 0,
      totalSections: 11,
      isLocked: false,
      canSubmit: false,
      missingSections: [],
      firstIncompleteSection: 'HEADER' as const,
      activeSection: 'HEADER' as const,
      setActiveSection: vi.fn(),
      isDirty: false,
      setDirty: vi.fn(),
    };

    for (const def of FORM_SECTIONS) {
      const Comp = SECTION_COMPONENTS[def.code];
      const { unmount } = render(
        <SupplierFormProvider value={mockCtx}>
          <Comp />
        </SupplierFormProvider>,
      );

      await waitFor(() => {
        const hasMarker =
          screen.queryAllByText(/\*/).length > 0 ||
          screen.queryAllByText(/Required/i).length > 0;
        expect(hasMarker).toBe(true);
      });
      unmount();
    }
  });
});
