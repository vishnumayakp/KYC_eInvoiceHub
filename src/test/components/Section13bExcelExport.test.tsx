import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { AxiosError, AxiosHeaders } from 'axios';
import getTheme from '../../theme/theme';
import axiosInstance from '../../api/axiosInstance';
import {
  canAdminExportStatus,
  exportService,
  mapExportError,
  parseContentDispositionFileName,
  triggerBlobDownload,
} from '../../services/exportService';
import { ExportButton } from '../../components/common/ExportButton';
import SupplierDashboard from '../../pages/supplier/SupplierDashboard';
import FormStickyHeader from '../../components/supplier-form/FormStickyHeader';
import SubmissionSuccessScreen from '../../components/supplier-form/SubmissionSuccessScreen';
import VerificationDetailPage from '../../pages/admin/VerificationDetailPage';
import { SupplierFormProvider, type SupplierFormProviderValue } from '../../context/SupplierFormContext';
import { supplierFormService } from '../../services/supplierFormService';
import { adminVerificationService } from '../../services/adminVerificationService';
import { AuthProvider } from '../../context/AuthContext';
import type { FormSkeletonResponse, FormStatusResponse, OverallStatus } from '../../types/supplierForm';
import type { FullDossierResponse } from '../../types/adminReview';

vi.mock('../../services/supplierFormService', () => ({
  supplierFormService: {
    getFormStatus: vi.fn(),
    getForm: vi.fn(),
    submitForm: vi.fn(),
  },
}));

vi.mock('../../services/adminVerificationService', () => ({
  adminVerificationService: {
    getSubmittedQueue: vi.fn(),
    getFullDossier: vi.fn(),
    saveSectionI: vi.fn(),
    requestAdditionalInfo: vi.fn(),
    approveSupplier: vi.fn(),
    rejectSupplier: vi.fn(),
    getAuditHistory: vi.fn().mockResolvedValue([]),
    getSubmissionSnapshots: vi.fn().mockResolvedValue([]),
  },
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={getTheme('light')}>{ui}</ThemeProvider>);

function makeAxiosBlobError(status: number, body: Record<string, unknown>): AxiosError {
  const blob = new Blob([JSON.stringify(body)], { type: 'application/json' });
  const headers = new AxiosHeaders({ 'content-type': 'application/json' });
  return new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_REQUEST',
    { headers },
    undefined,
    {
      data: blob,
      status,
      statusText: String(status),
      headers,
      config: { headers },
    },
  );
}

function makeForm(overallStatus: OverallStatus): FormSkeletonResponse {
  return {
    supplierCode: 'SUP-0101',
    supplierName: 'Al Noor Trading LLC',
    username: 'alnoor',
    lastLoginAt: '2026-12-01T08:00:00Z',
    recipientCustomer: 'Safari Hypermarket LLC',
    overallStatus,
    isLocked: overallStatus === 'Approved' || overallStatus === 'Rejected',
    submittedAt: overallStatus === 'Draft' ? null : '2026-12-01T10:00:00Z',
    submissionReference: overallStatus === 'Draft' ? null : 'KYC-2026-00101',
    adminRemarks: null,
    sections: [
      { sectionCode: 'HEADER', title: 'Initial Information', status: 'Completed', lastSavedAt: '2026-12-01T08:00:00Z' },
    ],
  };
}

function makeStatus(overallStatus: OverallStatus): FormStatusResponse {
  return {
    overallStatus,
    completionPercent: overallStatus === 'Draft' ? 45 : 100,
    completedCount: overallStatus === 'Draft' ? 5 : 11,
    totalSections: 11,
    canSubmit: false,
    missingSections: [],
    adminRemarks: null,
    sections: [
      { sectionCode: 'HEADER', title: 'Initial Information', status: 'Completed', lastSavedAt: '2026-12-01T08:00:00Z' },
    ],
    report: {
      canSubmit: false,
      sections: [],
      missingDocuments: [],
      crossSectionErrors: [],
      warnings: [],
    },
  };
}

function makeDossier(status: FullDossierResponse['status']): FullDossierResponse {
  return {
    supplierId: 42,
    supplierCode: 'SUP-0042',
    supplierName: 'Desert Star LLC',
    username: 'desertstar',
    email: 'info@desertstar.ae',
    status,
    statusTransitionedToUnderReview: false,
    submittedAt: status === 'Draft' ? null : '2026-12-01T09:00:00Z',
    submissionReference: status === 'Draft' ? null : 'KYC-2026-00042',
    reviewStartedAt: null,
    daysWaiting: 2,
    rejectionReason: null,
    isReadOnly: status === 'Approved' || status === 'Rejected',
    header: null,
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
    sectionI: {
      supplierCategory: null,
      standardVerificationCompleted: false,
      enhancedVerificationRequired: false,
      tradeLicenceVerified: false,
      trnVerified: 'NA',
      addressVerified: false,
      authorisedRepresentativeVerified: false,
      bankDetailsVerified: false,
      supportingDocumentsComplete: false,
      publicSourceReviewCompleted: 'NA',
      supplierApproved: false,
      additionalInformationRequired: false,
      additionalInformationDetails: null,
      referredForTaxComplianceReview: false,
      preparedBy: null,
      reviewedBy: null,
      approvedBy: null,
      date: null,
      nextReviewDate: null,
      version: 'AAAA',
      lastSavedByAdmin: null,
      updatedAt: null,
    },
    riskFlags: [],
  };
}

describe('Phase 13b: Excel Export Service, ExportButton, and Supplier/Admin UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('exportService helpers', () => {
    it('parses plain, quoted, UTF-8 filename*, and missing Content-Disposition headers', () => {
      expect(
        parseContentDispositionFileName('attachment; filename=SupplierKYC_SUP-001.xlsx'),
      ).toBe('SupplierKYC_SUP-001.xlsx');

      expect(
        parseContentDispositionFileName('attachment; filename="SupplierKYC_SUP-002.xlsx"'),
      ).toBe('SupplierKYC_SUP-002.xlsx');

      expect(
        parseContentDispositionFileName(
          "attachment; filename=\"ascii.xlsx\"; filename*=UTF-8''SupplierKYC_Al%20Noor.xlsx",
        ),
      ).toBe('SupplierKYC_Al Noor.xlsx');

      expect(parseContentDispositionFileName(undefined)).toBe('SupplierKYC.xlsx');
    });

    it('triggerBlobDownload creates object URL, clicks anchor, revokes URL, and removes anchor', () => {
      const createSpy = vi.fn().mockReturnValue('blob:http://localhost/test-xlsx');
      const revokeSpy = vi.fn();
      const origCreate = URL.createObjectURL;
      const origRevoke = URL.revokeObjectURL;
      URL.createObjectURL = createSpy;
      URL.revokeObjectURL = revokeSpy;

      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      const initialAnchors = document.querySelectorAll('a').length;

      try {
        triggerBlobDownload(new Blob(['xlsx-bytes']), 'SupplierKYC_Test.xlsx');
        expect(createSpy).toHaveBeenCalledTimes(1);
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(revokeSpy).toHaveBeenCalledWith('blob:http://localhost/test-xlsx');
        expect(document.querySelectorAll('a').length).toBe(initialAnchors);
      } finally {
        URL.createObjectURL = origCreate;
        URL.revokeObjectURL = origRevoke;
      }
    });

    it('requests Excel via authenticated blob endpoint with no token in URL', async () => {
      const getSpy = vi.spyOn(axiosInstance, 'get').mockResolvedValue({
        data: new Blob(['xlsx']),
        headers: { 'content-disposition': 'attachment; filename="SupplierKYC_SUP-001_20261202.xlsx"' },
      });
      const origCreate = URL.createObjectURL;
      const origRevoke = URL.revokeObjectURL;
      URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

      try {
        const name = await exportService.downloadSupplierExcel();
        expect(name).toBe('SupplierKYC_SUP-001_20261202.xlsx');
        expect(getSpy).toHaveBeenCalledWith('/supplier/export/excel', { responseType: 'blob' });
        const calledUrl = String(getSpy.mock.calls[0]?.[0] ?? '');
        expect(calledUrl).not.toContain('token');
        expect(calledUrl).not.toContain('jwt');
      } finally {
        URL.createObjectURL = origCreate;
        URL.revokeObjectURL = origRevoke;
      }
    });

    it('maps 409, 429, 403, 401, and network errors accurately with retryable flags', async () => {
      const e409 = await mapExportError(
        makeAxiosBlobError(409, { errorCode: 'EXPORT_NOT_AVAILABLE', message: 'Not submitted' }),
      );
      expect(e409.status).toBe(409);
      expect(e409.code).toBe('EXPORT_NOT_AVAILABLE');
      expect(e409.retryable).toBe(false);
      expect(e409.message).toBe('This form can be downloaded after the supplier submits it.');

      const e429 = await mapExportError(makeAxiosBlobError(429, { message: 'Rate limited' }));
      expect(e429.status).toBe(429);
      expect(e429.retryable).toBe(true);
      expect(e429.message).toBe('Too many downloads. Please wait a minute and try again.');

      const e403 = await mapExportError(makeAxiosBlobError(403, { message: 'Forbidden' }));
      expect(e403.status).toBe(403);
      expect(e403.retryable).toBe(false);
      expect(e403.message).toBe('You do not have access to this download.');

      const e401 = await mapExportError(makeAxiosBlobError(401, { message: 'Unauthorized' }));
      expect(e401.status).toBe(401);
      expect(e401.retryable).toBe(false);

      const eNet = await mapExportError(new Error('Network Error'));
      expect(eNet.status).toBeUndefined();
      expect(eNet.code).toBe('NETWORK_ERROR');
      expect(eNet.retryable).toBe(true);
      expect(eNet.message).toContain('Network error');
    });

    it('canAdminExportStatus allows submitted/reviewed statuses and blocks Draft/FormCompleted', () => {
      expect(canAdminExportStatus('Draft')).toBe(false);
      expect(canAdminExportStatus('FormCompleted')).toBe(false);
      expect(canAdminExportStatus('FormSubmitted')).toBe(true);
      expect(canAdminExportStatus('UnderAdminReview')).toBe(true);
      expect(canAdminExportStatus('AdditionalInformationRequired')).toBe(true);
      expect(canAdminExportStatus('Approved')).toBe(true);
      expect(canAdminExportStatus('Rejected')).toBe(true);
    });
  });

  describe('ExportButton component', () => {
    it('renders Excel (.xlsx) with helper text and PDF menu options, supports Escape focus return', async () => {
      const user = userEvent.setup();
      const onExcel = vi.fn();
      const onPdf = vi.fn();

      renderWithTheme(
        <ExportButton
          label="Download"
          onExcel={onExcel}
          onPdf={onPdf}
          excelHelperText="Includes internal review sheet (admin only)"
        />,
      );

      const trigger = screen.getByTestId('export-button');
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      await user.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menuitem', { name: /Excel \(\.xlsx\)/i })).toBeInTheDocument();
      expect(screen.getByText('Includes internal review sheet (admin only)')).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: /PDF/i })).toBeInTheDocument();

      await user.keyboard('{Escape}');
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));

      await user.click(trigger);
      await user.click(screen.getByTestId('export-button-excel'));
      expect(onExcel).toHaveBeenCalledTimes(1);

      await user.click(trigger);
      await user.click(screen.getByTestId('export-button-pdf'));
      expect(onPdf).toHaveBeenCalledTimes(1);
    });

    it('renders single direct button when onPdf is omitted and blocks clicks during loading', async () => {
      const user = userEvent.setup();
      const onExcel = vi.fn();

      const { rerender } = renderWithTheme(<ExportButton label="Download Excel" onExcel={onExcel} />);
      const btn = screen.getByTestId('export-button');
      expect(btn).not.toHaveAttribute('aria-haspopup');

      await user.click(btn);
      expect(onExcel).toHaveBeenCalledTimes(1);

      rerender(
        <ThemeProvider theme={getTheme('light')}>
          <ExportButton label="Download Excel" onExcel={onExcel} loading />
        </ThemeProvider>,
      );
      expect(screen.getByTestId('export-button')).toBeDisabled();
      expect(screen.getByText('Downloading...')).toBeInTheDocument();
    });

    it('exposes disabledReason via aria-describedby and tooltip wrapper when disabled', () => {
      renderWithTheme(
        <ExportButton
          label="Download"
          onExcel={vi.fn()}
          disabled
          disabledReason="Available after the supplier submits the form."
        />,
      );

      const btn = screen.getByTestId('export-button');
      expect(btn).toBeDisabled();
      const descId = btn.getAttribute('aria-describedby');
      expect(descId).toBeTruthy();
      expect(document.getElementById(descId!)?.textContent).toBe(
        'Available after the supplier submits the form.',
      );
    });
  });

  describe('Supplier UI Excel export integration', () => {
    it('SupplierDashboard shows Download my form button, calls downloadSupplierExcel, and shows filename snackbar', async () => {
      const user = userEvent.setup();
      vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(makeStatus('Draft'));
      vi.mocked(supplierFormService.getForm).mockResolvedValue(makeForm('Draft'));
      const downloadSpy = vi
        .spyOn(exportService, 'downloadSupplierExcel')
        .mockResolvedValue('SupplierKYC_SUP-0101_20261202.xlsx');

      renderWithTheme(
        <MemoryRouter>
          <SupplierDashboard />
        </MemoryRouter>,
      );

      const exportBtn = await screen.findByTestId('dashboard-export-btn');
      expect(exportBtn).toHaveTextContent('Download my form');

      await user.click(exportBtn);
      await user.click(screen.getByTestId('dashboard-export-btn-excel'));

      await waitFor(() => expect(downloadSpy).toHaveBeenCalledTimes(1));
      const alert = await screen.findByRole('alert');
      expect(within(alert).getByText('Excel downloaded: SupplierKYC_SUP-0101_20261202.xlsx')).toBeInTheDocument();
    });

    it('FormStickyHeader shows draft tooltip ONLY in Draft status and hides it when FormSubmitted', async () => {
      const user = userEvent.setup();
      const makeCtx = (overallStatus: OverallStatus): SupplierFormProviderValue => {
        const form = makeForm(overallStatus);
        const status = makeStatus(overallStatus);
        return {
          loading: false,
          error: null,
          refresh: vi.fn().mockResolvedValue(undefined),
          status,
          form,
          sections: status.sections,
          overallStatus,
          completionPercent: status.completionPercent,
          completedCount: status.completedCount,
          totalSections: status.totalSections,
          isLocked: form.isLocked,
          canSubmit: status.canSubmit,
          missingSections: status.missingSections,
          firstIncompleteSection: 'HEADER',
          activeSection: 'HEADER',
          setActiveSection: vi.fn(),
          isDirty: false,
          setDirty: vi.fn(),
        };
      };

      const { unmount } = renderWithTheme(
        <MemoryRouter>
          <SupplierFormProvider value={makeCtx('Draft')}>
            <FormStickyHeader />
          </SupplierFormProvider>
        </MemoryRouter>,
      );

      const draftBtn = await screen.findByTestId('form-header-export-btn');
      await user.hover(draftBtn);
      expect(
        await screen.findByText('Draft - not yet submitted. The file will be marked as a draft.'),
      ).toBeInTheDocument();
      unmount();

      renderWithTheme(
        <MemoryRouter>
          <SupplierFormProvider value={makeCtx('FormSubmitted')}>
            <FormStickyHeader />
          </SupplierFormProvider>
        </MemoryRouter>,
      );

      const submittedBtn = await screen.findByTestId('form-header-export-btn');
      await user.hover(submittedBtn);
      expect(
        screen.queryByText('Draft - not yet submitted. The file will be marked as a draft.'),
      ).not.toBeInTheDocument();
    });

    it('SubmissionSuccessScreen shows Download Excel and Download PDF buttons next to reference', async () => {
      const user = userEvent.setup();
      const downloadSpy = vi
        .spyOn(exportService, 'downloadSupplierExcel')
        .mockResolvedValue('SupplierKYC_SUP-0101_20261202.xlsx');

      renderWithTheme(
        <MemoryRouter>
          <SubmissionSuccessScreen
            submissionReference="KYC-2026-00101"
            submittedAt="2026-12-01T10:00:00Z"
            wasResubmission={false}
            supplierName="Al Noor Trading LLC"
            supplierCode="SUP-0101"
            sections={makeStatus('FormSubmitted').sections}
          />
        </MemoryRouter>,
      );

      const excelBtn = screen.getByTestId('success-download-excel-btn');
      const pdfBtn = screen.getByTestId('success-download-pdf-btn');
      expect(excelBtn).toHaveTextContent('Download Excel');
      expect(pdfBtn).toHaveTextContent('Download PDF');

      await user.click(excelBtn);
      await waitFor(() => expect(downloadSpy).toHaveBeenCalledTimes(1));
    });
  });

  describe('Admin UI Excel export integration', () => {
    it('VerificationDetailPage disables Download for Draft and enables with admin helper text for FormSubmitted', async () => {
      const user = userEvent.setup();
      vi.mocked(adminVerificationService.getFullDossier).mockResolvedValueOnce(makeDossier('Draft'));

      const { unmount } = renderWithTheme(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/reviews/42']}>
            <Routes>
              <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      const draftBtn = await screen.findByTestId('dossier-download-btn');
      expect(draftBtn).toBeDisabled();
      const descId = draftBtn.getAttribute('aria-describedby');
      expect(document.getElementById(descId!)?.textContent).toBe(
        'Available after the supplier submits the form.',
      );
      unmount();

      vi.mocked(adminVerificationService.getFullDossier).mockResolvedValueOnce(makeDossier('FormSubmitted'));
      const adminDownloadSpy = vi
        .spyOn(exportService, 'downloadAdminSupplierExcel')
        .mockResolvedValue('SupplierKYC_SUP-0042_20261202.xlsx');

      renderWithTheme(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/reviews/42']}>
            <Routes>
              <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      const submittedBtn = await screen.findByTestId('dossier-download-btn');
      expect(submittedBtn).not.toBeDisabled();

      await user.click(submittedBtn);
      expect(screen.getByText('Includes internal review sheet (admin only)')).toBeInTheDocument();
      await user.click(screen.getByTestId('dossier-download-btn-excel'));
      await waitFor(() => expect(adminDownloadSpy).toHaveBeenCalledWith(42));
      const alert = await screen.findByRole('alert');
      expect(within(alert).getByText('Excel downloaded: SupplierKYC_SUP-0042_20261202.xlsx')).toBeInTheDocument();
    });
  });
});
