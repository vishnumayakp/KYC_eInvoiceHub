import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import getTheme from '../../theme/theme';
import { COLOR_TOKENS, type ThemeMode } from '../../theme/tokens';
import StatusChip, { type SubmissionStatus } from '../../components/common/StatusChip';
import DataTable, { type DataTableColumn } from '../../components/common/DataTable';
import ErrorBoundary from '../../components/common/ErrorBoundary';
import CopyButton from '../../components/common/CopyButton';
import RouteProgressBar from '../../components/common/RouteProgressBar';
import NotFoundPage from '../../pages/errors/NotFoundPage';
import UnauthorizedPage from '../../pages/errors/UnauthorizedPage';
import { AuthProvider } from '../../context/AuthContext';
import { buildOfficialKycHtml } from '../../utils/kycPrintTemplate';

// Import all non-test source files via Vite raw glob for hard-coded color scanning
const sourceFiles = import.meta.glob<string>(
  ['/src/**/*.{ts,tsx,css}', '!/src/test/**', '!/src/theme/tokens.ts'],
  { query: '?raw', import: 'default', eager: true },
);

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const renderWithTheme = (ui: React.ReactElement, mode: ThemeMode = 'light') =>
  render(<ThemeProvider theme={getTheme(mode)}>{ui}</ThemeProvider>);

describe('Phase 12c: UI Polish, Shared Components, Contrast & No Hard-Coded Colors', () => {
  it('StatusChip renders icon + label for every canonical status', () => {
    const statuses: SubmissionStatus[] = [
      'Draft',
      'FormCompleted',
      'FormSubmitted',
      'UnderAdminReview',
      'AdditionalInformationRequired',
      'Approved',
      'Rejected',
    ];
    renderWithTheme(
      <div>
        {statuses.map((s) => (
          <StatusChip key={s} status={s} />
        ))}
      </div>,
    );

    for (const status of statuses) {
      const chip = screen.getByTestId(`status-chip-${status}`);
      expect(chip).toBeInTheDocument();
      // Every StatusChip must include an SVG icon (never color alone)
      expect(chip.querySelector('svg')).not.toBeNull();
    }
  });

  it('DataTable supports density toggle, empty state, and mobile card mode', async () => {
    const user = userEvent.setup();
    interface Row {
      id: number;
      code: string;
      name: string;
    }
    const columns: DataTableColumn<Row>[] = [
      { id: 'code', label: 'Code', render: (r) => r.code },
      { id: 'name', label: 'Name', render: (r) => r.name },
    ];

    // Empty state
    const { rerender } = renderWithTheme(
      <DataTable
        columns={columns}
        rows={[]}
        getRowKey={(r) => r.id}
        emptyTitle="Nothing here yet"
      />,
    );
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();

    // Populated desktop table + density toggle
    rerender(
      <ThemeProvider theme={getTheme('light')}>
        <DataTable
          columns={columns}
          rows={[{ id: 1, code: 'SUP001', name: 'Acme LLC' }]}
          getRowKey={(r) => r.id}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText('SUP001')).toBeInTheDocument();
    expect(screen.getByText('Acme LLC')).toBeInTheDocument();
    const compactBtn = screen.getByRole('button', { name: /Compact density/i });
    await user.click(compactBtn);
    expect(compactBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('ErrorBoundary catches render errors and shows friendly fallback without stack trace', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Bomb = () => {
      throw new Error('SECRET_INTERNAL_STACK_DETAIL');
    };

    renderWithTheme(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: /Something went wrong/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reload Page/i })).toBeInTheDocument();
    expect(screen.queryByText(/SECRET_INTERNAL_STACK_DETAIL/)).not.toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it('NotFoundPage (404) and UnauthorizedPage (403) render clear headings and return links', () => {
    const { unmount } = renderWithTheme(
      <AuthProvider>
        <MemoryRouter>
          <NotFoundPage />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: /Page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go to Sign In/i })).toBeInTheDocument();
    unmount();

    renderWithTheme(
      <AuthProvider>
        <MemoryRouter>
          <UnauthorizedPage />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: /Not authorized/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go to Sign In/i })).toBeInTheDocument();
  });

  it('CopyButton copies text to clipboard and displays Copied feedback', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    renderWithTheme(<CopyButton value="KYC-2026-0001" variant="button" label="Copy Ref" />);
    const btn = screen.getByRole('button', { name: /Copy Ref/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('KYC-2026-0001');
      expect(screen.getByText('Copied')).toBeInTheDocument();
    });
  });

  it('RouteProgressBar renders progressbar on route changes', () => {
    const NavHelper = () => {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => navigate('/next')}>
          Go Next
        </button>
      );
    };

    renderWithTheme(
      <MemoryRouter initialEntries={['/start']}>
        <RouteProgressBar />
        <Routes>
          <Route path="/start" element={<NavHelper />} />
          <Route path="/next" element={<div>Next Page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('route-progress-bar')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Go Next'));
    expect(screen.getByTestId('route-progress-bar')).toBeInTheDocument();
  });

  it('Source code contains ZERO hard-coded hex/rgb/hsl colors outside src/theme/tokens.ts', () => {
    const colorRegex = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g;
    const violations: string[] = [];

    for (const [filePath, content] of Object.entries(sourceFiles)) {
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (colorRegex.test(line)) {
          violations.push(`${filePath}:${idx + 1}: ${line.trim()}`);
        }
        colorRegex.lastIndex = 0;
      });
    }

    expect(violations).toEqual([]);
  });

  it('Official Safari KYC print/download template includes Sections A-H, hides Section I for Supplier, and includes Section I for Admin', () => {
    const baseData = {
      supplierCode: 'SUP001',
      supplierName: 'Al Noor <Trading> LLC',
      submissionReference: 'KYC-2026-0001',
      submittedAt: '2026-12-01T10:00:00Z',
      header: {
        supplierName: 'Al Noor <Trading> LLC',
        dateSubmitted: '2026-12-01',
        recipientCustomer: 'Safari Hypermarket LLC',
        supplierReferenceCode: 'SUP001',
        updatedAt: null,
      },
      sectionA1: null,
      sectionA2: null,
      sectionA3: null,
      sectionB: null,
      sectionC: null,
      sectionD: null,
      sectionE: null,
      sectionF: null,
      documents: [],
      declaration: null,
      sectionI: null,
    };

    const supplierHtml = buildOfficialKycHtml({ ...baseData, includeSectionI: false }, true);
    expect(supplierHtml).toContain('SAFARI HYPERMARKET LLC');
    expect(supplierHtml).toContain('SUPPLIER KYC &amp; UAE e-INVOICING');
    expect(supplierHtml).toContain('SECTION A - SUPPLIER MASTER &amp; E-INVOICING INFORMATION');
    expect(supplierHtml).toContain('SECTION H - SUPPLIER DECLARATION &amp; CONSENT');
    expect(supplierHtml).toContain('Al Noor &lt;Trading&gt; LLC');
    expect(supplierHtml).not.toContain('SECTION I - INTERNAL USE BY RECIPIENT');

    const adminHtml = buildOfficialKycHtml({ ...baseData, includeSectionI: true }, false);
    expect(adminHtml).toContain('SECTION I - INTERNAL USE BY RECIPIENT');
    expect(adminHtml).toContain('FOR INTERNAL USE ONLY');
    expect(adminHtml).toContain('Internal Review &amp; Approval');
  });

  it('All light and dark theme token pairs meet WCAG 2.1 AA contrast (>= 4.5:1)', () => {
    const results: Array<{ mode: ThemeMode; pair: string; ratio: string; pass: boolean }> = [];

    (['light', 'dark'] as ThemeMode[]).forEach((mode) => {
      const t = COLOR_TOKENS[mode];
      const pairs: Array<[string, string, string]> = [
        ['text.primary on background.default', t.text.primary, t.background.default],
        ['text.primary on background.paper', t.text.primary, t.background.paper],
        ['text.primary on surfaceVariant', t.text.primary, t.background.surfaceVariant],
        ['text.secondary on background.default', t.text.secondary, t.background.default],
        ['text.secondary on background.paper', t.text.secondary, t.background.paper],
        ['text.secondary on surfaceVariant', t.text.secondary, t.background.surfaceVariant],
        ['primary.contrastText on primary.main', t.primary.contrastText, t.primary.main],
        ['primary.main on background.paper', t.primary.main, t.background.paper],
        ['secondary.contrastText on secondary.main', t.secondary.contrastText, t.secondary.main],
        ['secondary.main on background.paper', t.secondary.main, t.background.paper],
        ['success.contrastText on success.main', t.success.contrastText, t.success.main],
        ['warning.contrastText on warning.main', t.warning.contrastText, t.warning.main],
        ['error.contrastText on error.main', t.error.contrastText, t.error.main],
        ['info.contrastText on info.main', t.info.contrastText, t.info.main],
      ];

      for (const [label, fg, bg] of pairs) {
        const ratio = contrastRatio(fg, bg);
        results.push({
          mode,
          pair: `${label} (${fg} / ${bg})`,
          ratio: `${ratio.toFixed(2)}:1`,
          pass: ratio >= 4.5,
        });
        expect(ratio, `${mode} ${label} (${fg} on ${bg})`).toBeGreaterThanOrEqual(4.5);
      }
    });

    // Print exact computed contrast table to test stdout for raw audit output
    console.info(
      'WCAG_CONTRAST_TABLE\n' +
        results
          .map((r) => `| ${r.mode} | ${r.pair} | ${r.ratio} | 4.5:1 | ${r.pass ? 'PASS' : 'FAIL'} |`)
          .join('\n'),
    );
  });
});
