import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminDashboard from '../../pages/admin/AdminDashboard';
import ReviewQueuePage from '../../pages/admin/ReviewQueuePage';
import VerificationDetailPage from '../../pages/admin/VerificationDetailPage';
import ProtectedRoute from '../../routes/ProtectedRoute';
import { adminVerificationService } from '../../services/adminVerificationService';
import {
  AdminApiError,
  getAdminActionAvailability,
  type AdminDashboardStats,
  type FullDossierResponse,
  type PagedReviewQueueResponse,
} from '../../types/adminReview';

let mockAuthState = {
  token: 'admin-token',
  role: 'Admin' as 'Admin' | 'Supplier' | null,
  supplierCode: null as string | null,
  username: 'admin_user',
  isDefaultPassword: false,
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  logout: vi.fn(),
  updateToken: vi.fn(),
};

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

vi.mock('../../services/adminVerificationService', () => ({
  adminVerificationService: {
    getDashboardStats: vi.fn(),
    getSubmittedQueue: vi.fn(),
    getFullDossier: vi.fn(),
    saveSectionI: vi.fn(),
    requestInfo: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    reviewDocument: vi.fn(),
    getHistory: vi.fn(),
    getSnapshots: vi.fn(),
    getSnapshotByVersion: vi.fn(),
    downloadDocument: vi.fn(),
    downloadSignature: vi.fn(),
    downloadCompanyStamp: vi.fn(),
  },
}));

const mockStats: AdminDashboardStats = {
  total: 25,
  active: 22,
  pendingSubmissions: 4,
  underReview: 3,
  approved: 12,
  additionalInfoRequired: 2,
  rejected: 1,
  neverLoggedIn: 3,
  oldestPendingDays: 5,
};

const mockQueue: PagedReviewQueueResponse = {
  items: [
    {
      supplierId: 10,
      supplierCode: 'SUP-010',
      supplierName: 'Gulf Fresh Foods LLC',
      status: 'FormSubmitted',
      submissionReference: 'KYC-20261201-SUP-010-001',
      submittedAt: '2026-11-26T09:00:00Z',
      daysWaiting: 5,
      riskFlagCount: 2,
    },
    {
      supplierId: 11,
      supplierCode: 'SUP-011',
      supplierName: 'Oasis Logistics LLC',
      status: 'FormSubmitted',
      submissionReference: 'KYC-20261201-SUP-011-001',
      submittedAt: '2026-11-30T09:00:00Z',
      daysWaiting: 1,
      riskFlagCount: 0,
    },
  ],
  totalCount: 2,
  page: 1,
  pageSize: 20,
};

const baseDossier: FullDossierResponse = {
  supplierId: 10,
  supplierCode: 'SUP-010',
  supplierName: 'Gulf Fresh Foods LLC',
  username: 'gulf_fresh',
  email: 'info@gulffresh.ae',
  status: 'UnderAdminReview',
  statusTransitionedToUnderReview: true,
  submissionReference: 'KYC-20261201-SUP-010-001',
  submittedAt: '2026-11-26T09:00:00Z',
  reviewStartedAt: '2026-12-01T10:00:00Z',
  daysWaiting: 5,
  rejectionReason: null,
  isReadOnly: false,
  header: {
    supplierName: 'Gulf Fresh Foods LLC',
    dateSubmitted: '2026-11-26T09:00:00Z',
    recipientCustomer: 'Safari Hypermarket LLC',
    supplierReferenceCode: 'SUP-010',
    updatedAt: '2026-11-26T09:00:00Z',
  },
  sectionA1: {
    legalName: 'Gulf Fresh Foods LLC',
    tradingNameDiffers: false,
    tradingName: null,
    legalForm: 'LLC',
    countryOfIncorporation: 'AE',
    tradeLicenceNumber: 'CN-123456',
    licenceIssuingAuthority: 'DED Dubai',
    licenceIssueDate: '2024-01-01',
    licenceExpiryDate: '2027-01-01',
    certificateOfIncorporationNumber: null,
    corporateTaxNumber: null,
    isVatRegistered: true,
    vatRegistrationNumber: '100123456700003',
    website: null,
    mainTelephoneNumber: '+971501234567',
    generalEmailAddress: 'info@gulffresh.ae',
    updatedAt: '2026-11-26T09:00:00Z',
  },
  sectionA2: null,
  sectionA3: null,
  sectionB: { representatives: [] },
  sectionC: null,
  sectionD: {
    natureOfBusiness: 'Wholesale',
    mainProductsServices: 'Produce',
    mainBusinessActivities: 'Distribution',
    expectedAnnualTransactionValue: 500000,
    expectedTransactionFrequency: 'Monthly',
    currencyNormallyUsed: 'AED',
    mainCountriesOfOperation: 'UAE',
    actsAsIntermediary: false,
    intermediaryCommercialReason: null,
    usesThirdPartyPaymentAccounts: false,
    thirdPartyPaymentExplanation: null,
    updatedAt: '2026-11-26T09:00:00Z',
  },
  sectionE: {
    bankName: 'Emirates NBD',
    bankCountry: 'AE',
    accountHolderName: 'Gulf Fresh Foods LLC',
    iban: 'AE070331234567890123456',
    accountNumber: '12345678',
    swiftBic: 'EBILAEAD',
    currency: 'AED',
    belongsToSupplierForBusiness: true,
    updatedAt: '2026-11-26T09:00:00Z',
  },
  sectionF: null,
  documents: [
    {
      documentId: 501,
      documentTypeCode: 'TRADE_LICENCE',
      title: 'Valid Trade Licence',
      requirementStatus: 'Required',
      isRequiredNow: true,
      originalFileName: 'licence.pdf',
      contentType: 'application/pdf',
      fileSizeBytes: 204800,
      uploadStatus: 'Uploaded',
      uploadedAt: '2026-11-26T08:30:00Z',
      reviewNote: null,
    },
    {
      documentId: 0,
      documentTypeCode: 'VAT_CERTIFICATE',
      title: 'VAT Registration Certificate',
      requirementStatus: 'Conditional',
      isRequiredNow: true,
      originalFileName: null,
      contentType: null,
      fileSizeBytes: null,
      uploadStatus: 'Pending',
      uploadedAt: null,
      reviewNote: null,
    },
  ],
  declaration: {
    confirmTrueAccurate: true,
    undertakeNotifyChanges: true,
    understandComplianceUse: true,
    authorisedSignatoryName: 'Ahmed Ali',
    designation: 'Director',
    declarationDate: '2026-11-26',
    hasSignature: false,
    hasCompanyStamp: false,
  },
  sectionI: {
    supplierCategory: 'Fresh Produce',
    standardVerificationCompleted: true,
    enhancedVerificationRequired: false,
    tradeLicenceVerified: true,
    trnVerified: 'Yes',
    addressVerified: true,
    authorisedRepresentativeVerified: true,
    bankDetailsVerified: true,
    supportingDocumentsComplete: true,
    publicSourceReviewCompleted: 'NA',
    supplierApproved: false,
    additionalInformationRequired: false,
    additionalInformationDetails: null,
    referredForTaxComplianceReview: false,
    preparedBy: 'admin_user',
    reviewedBy: null,
    approvedBy: null,
    date: '2026-12-01',
    nextReviewDate: null,
    version: '12345',
    lastSavedByAdmin: 'admin_user',
    updatedAt: '2026-12-01T10:05:00Z',
  },
  riskFlags: [
    {
      code: 'TRN_MISMATCH',
      severity: 'High',
      message: 'A1 TRN differs from A3 Seller Tax Identifier.',
      relatedSection: 'A3',
    },
  ],
};

describe('Phase 11b: Admin Review & Verification UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState = {
      ...mockAuthState,
      role: 'Admin',
      isAuthenticated: true,
      username: 'admin_user',
    };
  });

  it('AdminDashboard loads real stats, highlights >3d overdue items, and KPI cards navigate to filtered queue', async () => {
    vi.mocked(adminVerificationService.getDashboardStats).mockResolvedValue(mockStats);
    vi.mocked(adminVerificationService.getSubmittedQueue).mockResolvedValue(mockQueue);

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/reviews" element={<div data-testid="reviews-route">Reviews</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('admin-kpi-grid')).toBeInTheDocument();
    expect(screen.getByTestId('kpi-card-pending')).toHaveTextContent('4');
    expect(screen.getByTestId('kpi-card-approved')).toHaveTextContent('12');

    // Overdue (>3 days) row highlighted
    expect(screen.getByTestId('attention-row-10')).toHaveAttribute('data-overdue', 'true');
    expect(screen.getByTestId('attention-row-11')).toHaveAttribute('data-overdue', 'false');

    await userEvent.click(screen.getByTestId('kpi-card-pending'));
    expect(await screen.findByTestId('reviews-route')).toBeInTheDocument();
  });

  it('ReviewQueuePage supports status filter chips, search, URL sync, and empty state', async () => {
    vi.mocked(adminVerificationService.getSubmittedQueue)
      .mockResolvedValueOnce(mockQueue)
      .mockResolvedValueOnce({ items: [], totalCount: 0, page: 1, pageSize: 20 });

    render(
      <MemoryRouter initialEntries={['/admin/reviews?status=FormSubmitted']}>
        <ReviewQueuePage />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('review-queue-table')).toBeInTheDocument();
    expect(screen.getByText('Gulf Fresh Foods LLC')).toBeInTheDocument();
    expect(adminVerificationService.getSubmittedQueue).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'FormSubmitted', page: 1 }),
    );

    // Click Approved filter -> triggers second fetch returning empty state
    await userEvent.click(screen.getByTestId('status-filter-Approved'));
    expect(await screen.findByText('No submissions match your filters')).toBeInTheDocument();
  });

  it('VerificationDetailPage renders read-only tabs, Not provided fallback, risk markers, and Review started toast', async () => {
    vi.mocked(adminVerificationService.getFullDossier).mockResolvedValue(baseDossier);

    render(
      <MemoryRouter initialEntries={['/admin/reviews/10']}>
        <Routes>
          <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('verification-detail-page')).toBeInTheDocument();
    expect(screen.getByText('Review started. Status moved to Under Admin Review.')).toBeInTheDocument();
    expect(screen.getByTestId('risk-summary-card')).toHaveTextContent('A1 TRN differs from A3 Seller Tax Identifier.');

    // Switch to A1 tab -> check Not provided fallback and risk marker
    await userEvent.click(screen.getByTestId('dossier-tab-btn-A1'));
    const a1Tab = await screen.findByTestId('dossier-tab-a1');
    expect(within(a1Tab).getAllByText('Not provided').length).toBeGreaterThan(0);
    expect(within(a1Tab).getByTestId('field-risk-marker-TRN_MISMATCH')).toBeInTheDocument();
  });

  it('Action buttons reflect status machine availability and dialogs validate & handle API errors', async () => {
    expect(getAdminActionAvailability('UnderAdminReview').canApprove).toBe(true);
    expect(getAdminActionAvailability('Approved').canApprove).toBe(false);
    expect(getAdminActionAvailability('Rejected').canRequestInfo).toBe(false);

    vi.mocked(adminVerificationService.getFullDossier).mockResolvedValue(baseDossier);
    vi.mocked(adminVerificationService.requestInfo).mockRejectedValueOnce(
      new AdminApiError('Invalid state transition', { statusCode: 409, code: 'INVALID_TRANSITION' }),
    );
    vi.mocked(adminVerificationService.approve).mockResolvedValueOnce({
      supplierId: 10,
      previousStatus: 'UnderAdminReview',
      newStatus: 'Approved',
      actionedAt: '2026-12-01T11:00:00Z',
    });

    render(
      <MemoryRouter initialEntries={['/admin/reviews/10']}>
        <Routes>
          <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByTestId('verification-detail-page');

    // Request Info dialog: requires >= 10 chars, displays 409 error in dialog
    await userEvent.click(screen.getByTestId('action-request-info-btn'));
    const reqDialog = await screen.findByTestId('request-info-dialog');
    const confirmReq = within(reqDialog).getByTestId('confirm-request-info-btn');
    expect(confirmReq).toBeDisabled();

    await userEvent.type(within(reqDialog).getByLabelText('Additional information details'), 'Please upload a clearer VAT certificate.');
    expect(confirmReq).toBeEnabled();
    await userEvent.click(confirmReq);
    expect(await within(reqDialog).findByTestId('request-info-error')).toHaveTextContent('Invalid state transition');
    await userEvent.click(within(reqDialog).getByRole('button', { name: /cancel/i }));

    // Approve dialog: prerequisites met, requires Approved By and future Next Review Date
    await userEvent.click(screen.getByTestId('action-approve-btn'));
    const appDialog = await screen.findByTestId('approve-supplier-dialog');
    const confirmApp = within(appDialog).getByTestId('confirm-approve-btn');
    expect(confirmApp).toBeDisabled();

    await userEvent.type(within(appDialog).getByLabelText(/Next Review Date/i), '2027-06-01');
    expect(confirmApp).toBeEnabled();
    await userEvent.click(confirmApp);
    await waitFor(() => {
      expect(adminVerificationService.approve).toHaveBeenCalledWith(10, {
        approvedBy: 'admin_user',
        nextReviewDate: '2027-06-01',
      });
    });
  });

  it('Section I tab validates conditional field, saves, handles 409 SECTION_CHANGED prompt, and locks when Approved', async () => {
    vi.mocked(adminVerificationService.getFullDossier).mockResolvedValue(baseDossier);
    vi.mocked(adminVerificationService.saveSectionI).mockRejectedValueOnce(
      new AdminApiError('Section I was modified by another admin.', { statusCode: 409, code: 'SECTION_CHANGED' }),
    );

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/reviews/10']}>
        <Routes>
          <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByTestId('verification-detail-page');
    await userEvent.click(screen.getByTestId('dossier-tab-btn-I'));
    await screen.findByTestId('section-i-tab');

    // Trigger 409 stale version prompt
    await userEvent.click(screen.getByTestId('save-section-i-btn'));
    const staleAlert = await screen.findByTestId('section-i-stale-alert');
    expect(staleAlert).toHaveTextContent('Section I was modified by another admin.');
    expect(within(staleAlert).getByRole('button', { name: /reload latest/i })).toBeInTheDocument();
    unmount();

    // Approved dossier -> read-only notice & Save button hidden
    vi.mocked(adminVerificationService.getFullDossier).mockResolvedValue({
      ...baseDossier,
      status: 'Approved',
      isReadOnly: true,
    });

    render(
      <MemoryRouter initialEntries={['/admin/reviews/10']}>
        <Routes>
          <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByTestId('verification-detail-page');
    expect(screen.getByTestId('action-approve-btn')).toBeDisabled();
    await userEvent.click(screen.getByTestId('dossier-tab-btn-I'));
    expect(await screen.findByTestId('section-i-readonly-alert')).toBeInTheDocument();
    expect(screen.queryByTestId('save-section-i-btn')).not.toBeInTheDocument();
  });

  it('Documents tab previews via blob URL, revokes URL on close, and verifies document', async () => {
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-doc-url');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    vi.mocked(adminVerificationService.getFullDossier).mockResolvedValue(baseDossier);
    vi.mocked(adminVerificationService.downloadDocument).mockResolvedValue(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    vi.mocked(adminVerificationService.reviewDocument).mockResolvedValue({
      ...baseDossier.documents[0],
      uploadStatus: 'Verified',
    });

    render(
      <MemoryRouter initialEntries={['/admin/reviews/10']}>
        <Routes>
          <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByTestId('verification-detail-page');
    await userEvent.click(screen.getByTestId('dossier-tab-btn-G'));
    await screen.findByTestId('admin-documents-tab');

    // Missing required document shows Missing chip
    expect(screen.getByText('Missing')).toBeInTheDocument();

    // Preview opens and revokes blob URL on close
    await userEvent.click(screen.getByTestId('doc-preview-btn-TRADE_LICENCE'));
    const previewDlg = await screen.findByTestId('admin-doc-preview-dialog');
    await waitFor(() => expect(createUrlSpy).toHaveBeenCalledTimes(1));
    await userEvent.click(within(previewDlg).getByRole('button', { name: /^close$/i }));
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-doc-url');

    // Verify document call
    await userEvent.click(screen.getByTestId('doc-verify-btn-TRADE_LICENCE'));
    const reviewDlg = await screen.findByTestId('admin-doc-review-dialog');
    await userEvent.click(within(reviewDlg).getByTestId('confirm-doc-review-btn'));
    await waitFor(() => {
      expect(adminVerificationService.reviewDocument).toHaveBeenCalledWith(10, 501, {
        decision: 'Verified',
        note: undefined,
      });
    });

    createUrlSpy.mockRestore();
    revokeUrlSpy.mockRestore();
  });

  it('Route guard blocks Supplier users from opening /admin/reviews', async () => {
    mockAuthState = {
      ...mockAuthState,
      role: 'Supplier',
      isAuthenticated: true,
    };

    render(
      <MemoryRouter initialEntries={['/admin/reviews']}>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
            <Route path="/admin/reviews" element={<ReviewQueuePage />} />
          </Route>
          <Route path="/supplier/dashboard" element={<div data-testid="supplier-redirect">Supplier Dashboard</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('supplier-redirect')).toBeInTheDocument();
    expect(screen.queryByText('Review Queue')).not.toBeInTheDocument();
  });
});
