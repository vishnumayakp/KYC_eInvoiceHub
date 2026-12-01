import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axe from 'axe-core';
import { ThemeModeProvider } from '../../context/ThemeModeContext';
import { AuthProvider } from '../../context/AuthContext';
import AdminLogin from '../../pages/auth/AdminLogin';
import SupplierLogin from '../../pages/auth/SupplierLogin';
import AdminDashboard from '../../pages/admin/AdminDashboard';
import ReviewQueuePage from '../../pages/admin/ReviewQueuePage';
import VerificationDetailPage from '../../pages/admin/VerificationDetailPage';
import SupplierDashboard from '../../pages/supplier/SupplierDashboard';
import SectionHeader from '../../components/supplier-form/sections/SectionHeader';
import SubmissionSuccessScreen from '../../components/supplier-form/SubmissionSuccessScreen';
import NotFoundPage from '../../pages/errors/NotFoundPage';
import { adminVerificationService } from '../../services/adminVerificationService';
import { supplierFormService } from '../../services/supplierFormService';
import { supplierSectionService } from '../../services/supplierSectionService';
import axiosInstance from '../../api/axiosInstance';
import { SupplierFormProvider } from '../../context/SupplierFormContext';

vi.mock('../../services/adminVerificationService', () => ({
  adminVerificationService: {
    getDashboardStats: vi.fn(),
    getSubmittedQueue: vi.fn(),
    getFullDossier: vi.fn(),
    getHistory: vi.fn(),
    getSnapshots: vi.fn(),
  },
}));

vi.mock('../../services/supplierFormService', () => ({
  supplierFormService: {
    getForm: vi.fn(),
    getFormStatus: vi.fn(),
  },
}));

vi.mock('../../services/supplierSectionService', () => ({
  supplierSectionService: {
    getHeader: vi.fn(),
  },
}));

async function expectZeroAxeViolations(container: HTMLElement, pageName: string) {
  const results = await axe.run(container);
  if (results.violations.length > 0) {
    const summary = results.violations
      .map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.map((n) => n.html).join(' | ')}]`)
      .join('\n');
    throw new Error(`axe violations on ${pageName}:\n${summary}`);
  }
  expect(results.violations).toHaveLength(0);
}

const wrap = (ui: React.ReactElement, initialEntries: string[] = ['/']) =>
  render(
    <ThemeModeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </AuthProvider>
    </ThemeModeProvider>,
  );

describe('Phase 12c: Automated WCAG 2.1 AA Accessibility (axe-core)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(axiosInstance, 'get').mockResolvedValue({ data: { status: 'Healthy' } });

    vi.mocked(adminVerificationService.getDashboardStats).mockResolvedValue({
      total: 12,
      active: 10,
      pendingSubmissions: 3,
      underReview: 2,
      approved: 3,
      additionalInfoRequired: 1,
      rejected: 0,
      neverLoggedIn: 2,
      oldestPendingDays: 5,
    });

    vi.mocked(adminVerificationService.getSubmittedQueue).mockResolvedValue({
      totalCount: 1,
      page: 1,
      pageSize: 20,
      items: [
        {
          supplierId: 1,
          supplierCode: 'SUP001',
          supplierName: 'Al Noor Trading LLC',
          status: 'FormSubmitted',
          submissionReference: 'KYC-2026-0001',
          submittedAt: '2026-11-25T10:00:00Z',
          daysWaiting: 5,
          riskFlagCount: 1,
        },
      ],
    });

    vi.mocked(adminVerificationService.getFullDossier).mockResolvedValue({
      supplierId: 1,
      supplierCode: 'SUP001',
      supplierName: 'Al Noor Trading LLC',
      username: 'sup001',
      email: 'sup001@example.com',
      status: 'UnderAdminReview',
      statusTransitionedToUnderReview: false,
      submissionReference: 'KYC-2026-0001',
      submittedAt: '2026-11-25T10:00:00Z',
      reviewStartedAt: '2026-11-26T10:00:00Z',
      daysWaiting: 5,
      rejectionReason: null,
      isReadOnly: false,
      header: {
        supplierName: 'Al Noor Trading LLC',
        dateSubmitted: '2026-11-25',
        recipientCustomer: 'Safari Hypermarket LLC',
        supplierReferenceCode: 'SUP001',
        updatedAt: '2026-11-25T10:00:00Z',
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
        version: 'v1',
        lastSavedByAdmin: null,
        updatedAt: null,
      },
      riskFlags: [],
    });

    vi.mocked(adminVerificationService.getHistory).mockResolvedValue([]);
    vi.mocked(adminVerificationService.getSnapshots).mockResolvedValue([]);

    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      overallStatus: 'Draft',
      completedCount: 3,
      totalSections: 11,
      completionPercent: 27,
      canSubmit: false,
      missingSections: [{ sectionCode: 'A1', title: 'Legal Information' }],
      sections: [
        { sectionCode: 'HEADER', title: 'Header Information', status: 'Completed', lastSavedAt: '2026-11-25T10:00:00Z' },
        { sectionCode: 'A1', title: 'Legal Information', status: 'NotStarted', lastSavedAt: null },
      ],
      submittedAt: null,
      submissionReference: null,
      adminRemarks: null,
    });

    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      supplierCode: 'SUP001',
      supplierName: 'Al Noor Trading LLC',
      username: 'sup001',
      lastLoginAt: '2026-11-25T10:00:00Z',
      recipientCustomer: 'Safari Hypermarket LLC',
      overallStatus: 'Draft',
      isLocked: false,
      sections: [
        { sectionCode: 'HEADER', title: 'Header Information', status: 'NotStarted', lastSavedAt: null },
      ],
      submittedAt: null,
      submissionReference: null,
      adminRemarks: null,
      data: {},
    });

    vi.mocked(supplierSectionService.getHeader).mockResolvedValue({
      supplierName: 'Al Noor Trading LLC',
      dateSubmitted: '2026-11-25',
      recipientCustomer: 'Safari Hypermarket LLC',
      supplierReferenceCode: 'SUP001',
      updatedAt: '2026-11-25T10:00:00Z',
    });
  });

  it('AdminLogin has 0 axe violations', async () => {
    const { container } = wrap(<AdminLogin />);
    await expectZeroAxeViolations(container, 'AdminLogin');
  });

  it('SupplierLogin has 0 axe violations', async () => {
    const { container } = wrap(<SupplierLogin />);
    await expectZeroAxeViolations(container, 'SupplierLogin');
  });

  it('AdminDashboard has 0 axe violations', async () => {
    const { container } = wrap(<AdminDashboard />);
    await waitFor(() => expect(adminVerificationService.getDashboardStats).toHaveBeenCalled());
    await expectZeroAxeViolations(container, 'AdminDashboard');
  });

  it('ReviewQueuePage has 0 axe violations', async () => {
    const { container } = wrap(<ReviewQueuePage />);
    await waitFor(() => expect(adminVerificationService.getSubmittedQueue).toHaveBeenCalled());
    await expectZeroAxeViolations(container, 'ReviewQueuePage');
  });

  it('VerificationDetailPage (dossier detail) has 0 axe violations', async () => {
    const { container } = wrap(
      <Routes>
        <Route path="/admin/reviews/:supplierId" element={<VerificationDetailPage />} />
      </Routes>,
      ['/admin/reviews/1'],
    );
    await waitFor(() => expect(adminVerificationService.getFullDossier).toHaveBeenCalled());
    await expectZeroAxeViolations(container, 'VerificationDetailPage');
  });

  it('SupplierDashboard has 0 axe violations', async () => {
    const { container } = wrap(<SupplierDashboard />);
    await waitFor(() => expect(supplierFormService.getFormStatus).toHaveBeenCalled());
    await expectZeroAxeViolations(container, 'SupplierDashboard');
  });

  it('SectionHeader (form section) has 0 axe violations', async () => {
    const { container } = wrap(
      <SupplierFormProvider
        value={{
          form: null,
          status: null,
          report: null,
          loading: false,
          error: null,
          sections: [
            { sectionCode: 'HEADER', title: 'Header Information', status: 'NotStarted', lastSavedAt: null },
          ],
          missingSections: [],
          missingCount: 0,
          completedCount: 0,
          totalSections: 11,
          firstIncompleteSection: 'HEADER',
          completionPercent: 0,
          isLocked: false,
          canSubmit: false,
          overallStatus: 'Draft',
          adminRemarks: null,
          submittedAt: null,
          submissionReference: null,
          activeSection: 'HEADER',
          setActiveSection: vi.fn(),
          refresh: vi.fn().mockResolvedValue(undefined),
          isDirty: false,
          setDirty: vi.fn(),
        }}
      >
        <SectionHeader />
      </SupplierFormProvider>,
    );
    await waitFor(() => expect(supplierSectionService.getHeader).toHaveBeenCalled());
    await expectZeroAxeViolations(container, 'SectionHeader');
  });

  it('SubmissionSuccessScreen has 0 axe violations', async () => {
    const { container } = wrap(
      <SubmissionSuccessScreen
        submissionReference="KYC-2026-0001"
        submittedAt="2026-11-25T10:00:00Z"
        supplierName="Al Noor Trading LLC"
        supplierCode="SUP001"
        wasResubmission={false}
        sections={[
          { sectionCode: 'HEADER', title: 'Header Information', status: 'Completed', lastSavedAt: '2026-11-25T10:00:00Z' },
        ]}
      />,
    );
    await expectZeroAxeViolations(container, 'SubmissionSuccessScreen');
  });

  it('NotFoundPage (404) has 0 axe violations', async () => {
    const { container } = wrap(<NotFoundPage />);
    await expectZeroAxeViolations(container, 'NotFoundPage');
  });
});
