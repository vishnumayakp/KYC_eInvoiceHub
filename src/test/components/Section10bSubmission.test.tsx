import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import UnifiedSupplierFormPage from '../../pages/supplier/UnifiedSupplierFormPage';
import SupplierDashboard from '../../pages/supplier/SupplierDashboard';
import SubmissionSuccessScreen from '../../components/supplier-form/SubmissionSuccessScreen';
import { supplierFormService } from '../../services/supplierFormService';
import { SubmitFormError, type SubmissionReport, type SubmitResponse } from '../../types/submission';
import type { FormSkeletonResponse, FormStatusResponse, SectionInfo } from '../../types/supplierForm';

vi.mock('../../services/supplierFormService', () => ({
  supplierFormService: {
    getFormStatus: vi.fn(),
    getForm: vi.fn(),
    submitForm: vi.fn(),
  },
}));

vi.mock('../../services/supplierSectionService', () => ({
  supplierSectionService: {
    getHeader: vi.fn().mockResolvedValue({ supplierName: 'Acme Trading LLC', recipientCustomer: 'Safari Hypermarket LLC' }),
    saveHeader: vi.fn().mockResolvedValue({}),
    getSectionA1: vi.fn().mockResolvedValue({ legalName: 'Acme Trading LLC' }),
    saveSectionA1: vi.fn().mockResolvedValue({}),
    getSectionA2: vi.fn().mockResolvedValue({}),
    saveSectionA2: vi.fn().mockResolvedValue({}),
    getSectionA3: vi.fn().mockResolvedValue({}),
    saveSectionA3: vi.fn().mockResolvedValue({}),
    getSectionB: vi.fn().mockResolvedValue({ representatives: [] }),
    saveSectionB: vi.fn().mockResolvedValue({}),
    getSectionC: vi.fn().mockResolvedValue({}),
    saveSectionC: vi.fn().mockResolvedValue({}),
    getSectionD: vi.fn().mockResolvedValue({}),
    saveSectionD: vi.fn().mockResolvedValue({}),
    getSectionE: vi.fn().mockResolvedValue({}),
    saveSectionE: vi.fn().mockResolvedValue({}),
    getSectionF: vi.fn().mockResolvedValue({}),
    saveSectionF: vi.fn().mockResolvedValue({}),
    getSectionG: vi.fn().mockResolvedValue({ items: [], totalRequired: 0, uploadedRequired: 0, isComplete: false }),
    getSectionH: vi.fn().mockResolvedValue({}),
    saveSectionH: vi.fn().mockResolvedValue({}),
    downloadSignature: vi.fn().mockRejectedValue(new Error('not found')),
    downloadCompanyStamp: vi.fn().mockRejectedValue(new Error('not found')),
  },
}));

const allCompletedSections: SectionInfo[] = [
  { sectionCode: 'HEADER', title: 'Initial Information', status: 'Completed', lastSavedAt: '2026-12-01T08:00:00Z' },
  { sectionCode: 'A1', title: 'Supplier Legal Information', status: 'Completed', lastSavedAt: '2026-12-01T08:05:00Z' },
  { sectionCode: 'A2', title: 'Registered and Business Address', status: 'Completed', lastSavedAt: '2026-12-01T08:10:00Z' },
  { sectionCode: 'A3', title: 'UAE e-Invoicing Information', status: 'Completed', lastSavedAt: '2026-12-01T08:15:00Z' },
  { sectionCode: 'B', title: 'Authorised Representatives', status: 'Completed', lastSavedAt: '2026-12-01T08:20:00Z' },
  { sectionCode: 'C', title: 'Business Premises & Risk', status: 'Completed', lastSavedAt: '2026-12-01T08:25:00Z' },
  { sectionCode: 'D', title: 'Business & Transaction Profile', status: 'Completed', lastSavedAt: '2026-12-01T08:30:00Z' },
  { sectionCode: 'E', title: 'Bank Information', status: 'Completed', lastSavedAt: '2026-12-01T08:35:00Z' },
  { sectionCode: 'F', title: 'Enhanced Verification', status: 'Completed', lastSavedAt: '2026-12-01T08:40:00Z' },
  { sectionCode: 'G', title: 'Documents', status: 'Completed', lastSavedAt: '2026-12-01T08:45:00Z' },
  { sectionCode: 'H', title: 'Declaration & Consent', status: 'Completed', lastSavedAt: '2026-12-01T08:50:00Z' },
];

const validReport: SubmissionReport = {
  canSubmit: true,
  sections: allCompletedSections.map((s) => ({
    sectionCode: s.sectionCode,
    title: s.title,
    isComplete: true,
    errors: [],
  })),
  missingDocuments: [],
  crossSectionErrors: [],
  warnings: [
    { section: 'A3', field: 'supplierLegalNameForEInvoicing', message: 'A3 legal name differs from A1 legal name.' },
  ],
};

const readyStatus: FormStatusResponse = {
  overallStatus: 'FormCompleted',
  completionPercent: 100,
  completedCount: 11,
  totalSections: 11,
  canSubmit: true,
  missingSections: [],
  sections: allCompletedSections,
  adminRemarks: null,
  report: validReport,
  warnings: validReport.warnings,
};

const readyForm: FormSkeletonResponse = {
  supplierCode: 'SUP100',
  supplierName: 'Acme Trading LLC',
  username: 'acme_user',
  lastLoginAt: '2026-12-01T07:00:00Z',
  recipientCustomer: 'Safari Hypermarket LLC',
  overallStatus: 'FormCompleted',
  isLocked: false,
  sections: allCompletedSections,
};

describe('Phase 10b: Final Submission Frontend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('disables Submit with missing items popover and jump links switch to the target section', async () => {
    const incompleteReport: SubmissionReport = {
      canSubmit: false,
      sections: allCompletedSections.map((s) => ({
        sectionCode: s.sectionCode,
        title: s.title,
        isComplete: s.sectionCode !== 'A2' && s.sectionCode !== 'G',
        errors:
          s.sectionCode === 'A2'
            ? [{ field: 'city', message: 'City is required.' }]
            : [],
      })),
      missingDocuments: [{ code: 'TRADE_LICENCE', title: 'Valid Trade Licence' }],
      crossSectionErrors: [
        { section: 'A3', field: 'sellerTaxIdentifierTrn', message: 'TRN in Section A3 must match Section A1.' },
      ],
      warnings: [],
    };

    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...readyStatus,
      overallStatus: 'Draft',
      canSubmit: false,
      completionPercent: 82,
      completedCount: 9,
      missingSections: [{ sectionCode: 'A2', title: 'Registered and Business Address' }],
      report: incompleteReport,
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...readyForm,
      overallStatus: 'Draft',
    });

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('header-submit-btn')).toBeDisabled();
    });

    const missingBtn = screen.getByTestId('what-is-missing-btn');
    await userEvent.click(missingBtn);

    expect(await screen.findByTestId('missing-items-list')).toBeInTheDocument();
    expect(screen.getByText('Valid Trade Licence')).toBeInTheDocument();
    expect(screen.getByText('TRN in Section A3 must match Section A1.')).toBeInTheDocument();

    // Jump to missing document -> switches active section to G
    await userEvent.click(screen.getByTestId('missing-item-doc-TRADE_LICENCE'));
    await waitFor(() => {
      expect(screen.getByTestId('active-section')).toHaveAttribute('data-section', 'G');
    });

    // Open again and jump to cross-section error -> switches to A3
    await userEvent.click(screen.getByTestId('what-is-missing-btn'));
    await userEvent.click(screen.getByTestId('missing-item-cross-0-sellerTaxIdentifierTrn'));
    await waitFor(() => {
      expect(screen.getByTestId('active-section')).toHaveAttribute('data-section', 'A3');
    });
  });

  it('enables Submit when canSubmit is true with Ready chip, and uses Resubmit Form for isResubmission', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(readyStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(readyForm);

    const { unmount } = render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('header-submit-btn')).toBeEnabled();
    });
    expect(screen.getByTestId('ready-to-submit-chip')).toHaveTextContent('Ready to submit');
    expect(screen.getByTestId('header-submit-btn')).toHaveTextContent('Submit Form');
    unmount();

    // Resubmission state
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...readyStatus,
      overallStatus: 'AdditionalInformationRequired',
      adminRemarks: 'Please clarify your bank IBAN.',
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...readyForm,
      overallStatus: 'AdditionalInformationRequired',
      adminRemarks: 'Please clarify your bank IBAN.',
    });

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('resubmission-banner')).toBeInTheDocument();
    });
    expect(screen.getByText('Please clarify your bank IBAN.')).toBeInTheDocument();
    expect(screen.getByTestId('header-submit-btn')).toHaveTextContent('Resubmit Form');
    expect(screen.getByTestId('header-submit-btn')).toBeEnabled();
  });

  it('Review dialog enforces confirmation checkbox, double-click protection, loading state, and shows success screen', async () => {
    let resolveSubmit!: (val: SubmitResponse) => void;
    const submitPromise = new Promise<SubmitResponse>((res) => {
      resolveSubmit = res;
    });

    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(readyStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(readyForm);
    vi.mocked(supplierFormService.submitForm).mockReturnValue(submitPromise);

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('header-submit-btn')).toBeEnabled();
    });

    await userEvent.click(screen.getByTestId('header-submit-btn'));

    const dialog = await screen.findByTestId('review-submit-dialog');
    expect(within(dialog).getByText('Review and Submit')).toBeInTheDocument();
    expect(within(dialog).getByTestId('review-warnings-panel')).toHaveTextContent(
      'A3 legal name differs from A1 legal name.',
    );

    const confirmBtn = within(dialog).getByTestId('dialog-confirm-submit-btn');
    expect(confirmBtn).toBeDisabled();

    // Tick required confirmation checkbox
    const checkbox = within(dialog).getByRole('checkbox');
    await userEvent.click(checkbox);
    expect(confirmBtn).toBeEnabled();

    // Click submit — becomes disabled immediately with loading text (double-click protection)
    await userEvent.click(confirmBtn);
    expect(confirmBtn).toBeDisabled();
    expect(confirmBtn).toHaveTextContent(/Submitting/i);
    expect(supplierFormService.submitForm).toHaveBeenCalledTimes(1);

    // Resolve submission
    resolveSubmit({
      submissionReference: 'KYC-20261201-SUP100-001',
      submittedAt: '2026-12-01T10:00:00Z',
      status: 'FormSubmitted',
    });

    await waitFor(() => {
      expect(screen.getByTestId('submission-success-screen')).toBeInTheDocument();
    });
    expect(screen.getByText('Form submitted successfully')).toBeInTheDocument();
    expect(screen.getByTestId('submission-reference-chip')).toHaveTextContent('KYC-20261201-SUP100-001');
  });

  it('Review dialog handles 400 validation report, 409 conflict refresh, and network error with Retry', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(readyStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(readyForm);

    // 1) 400 validation error
    vi.mocked(supplierFormService.submitForm).mockRejectedValueOnce(
      new SubmitFormError('validation', 'Validation failed', {
        statusCode: 400,
        report: {
          canSubmit: false,
          sections: [
            {
              sectionCode: 'E',
              title: 'Bank Information',
              isComplete: false,
              errors: [{ field: 'iban', message: 'IBAN is invalid.' }],
            },
          ],
          missingDocuments: [],
          crossSectionErrors: [],
          warnings: [],
        },
      }),
    );

    const { unmount } = render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByTestId('header-submit-btn')).toBeEnabled());
    await userEvent.click(screen.getByTestId('header-submit-btn'));
    const dialog1 = await screen.findByTestId('review-submit-dialog');
    await userEvent.click(within(dialog1).getByRole('checkbox'));
    await userEvent.click(within(dialog1).getByTestId('dialog-confirm-submit-btn'));

    expect(await screen.findByTestId('dialog-validation-report')).toBeInTheDocument();
    expect(screen.getByText('IBAN is invalid.')).toBeInTheDocument();
    unmount();

    // 2) 409 conflict closes dialog and refreshes
    vi.clearAllMocks();
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(readyStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(readyForm);
    vi.mocked(supplierFormService.submitForm).mockRejectedValueOnce(
      new SubmitFormError('conflict', 'Your form has already been submitted.', {
        statusCode: 409,
        code: 'ALREADY_SUBMITTED',
      }),
    );

    const { unmount: unmount2 } = render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByTestId('header-submit-btn')).toBeEnabled());
    await userEvent.click(screen.getByTestId('header-submit-btn'));
    const dialog2 = await screen.findByTestId('review-submit-dialog');
    await userEvent.click(within(dialog2).getByRole('checkbox'));
    await userEvent.click(within(dialog2).getByTestId('dialog-confirm-submit-btn'));

    await waitFor(() => {
      expect(screen.queryByTestId('review-submit-dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Your form has already been submitted.')).toBeInTheDocument();
    expect(supplierFormService.getFormStatus).toHaveBeenCalledTimes(2);
    unmount2();

    // 3) Network error shows Retry alert
    vi.clearAllMocks();
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(readyStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(readyForm);
    vi.mocked(supplierFormService.submitForm).mockRejectedValueOnce(
      new SubmitFormError('network', 'Network error while submitting your form.'),
    );

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByTestId('header-submit-btn')).toBeEnabled());
    await userEvent.click(screen.getByTestId('header-submit-btn'));
    const dialog3 = await screen.findByTestId('review-submit-dialog');
    await userEvent.click(within(dialog3).getByRole('checkbox'));
    await userEvent.click(within(dialog3).getByTestId('dialog-confirm-submit-btn'));

    const errAlert = await screen.findByTestId('dialog-network-error');
    expect(errAlert).toHaveTextContent('Network error while submitting your form.');
    expect(within(errAlert).getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('Success screen renders reference, Copy, Print summary, Go to Dashboard, and page title', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/supplier/form']}>
        <Routes>
          <Route
            path="/supplier/form"
            element={
              <SubmissionSuccessScreen
                submissionReference="KYC-20261201-SUP100-001"
                submittedAt="2026-12-01T10:00:00Z"
                wasResubmission={false}
                supplierName="Acme Trading LLC"
                supplierCode="SUP100"
                sections={allCompletedSections}
              />
            }
          />
          <Route path="/supplier/dashboard" element={<div data-testid="dashboard-route">Dashboard</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(document.title).toBe('Submitted | SupplierKYC Connect');
    expect(screen.getByTestId('submission-reference-chip')).toHaveTextContent('KYC-20261201-SUP100-001');

    await userEvent.click(screen.getByTestId('copy-reference-btn'));
    expect(writeText).toHaveBeenCalledWith('KYC-20261201-SUP100-001');
    expect(await screen.findByText('Reference copied to clipboard')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('print-summary-btn'));
    expect(printSpy).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByTestId('go-to-dashboard-btn'));
    expect(await screen.findByTestId('dashboard-route')).toBeInTheDocument();

    printSpy.mockRestore();
  });

  it('Locked state hides Submit and Save buttons, shows lock icons on stepper, and displays reference in banner', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...readyStatus,
      overallStatus: 'FormSubmitted',
      canSubmit: false,
      submissionReference: 'KYC-20261201-SUP100-001',
      submittedAt: '2026-12-01T10:00:00Z',
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...readyForm,
      overallStatus: 'FormSubmitted',
      isLocked: true,
      submissionReference: 'KYC-20261201-SUP100-001',
      submittedAt: '2026-12-01T10:00:00Z',
    });

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>,
    );

    const lockedAlert = await screen.findByTestId('locked-alert');
    expect(lockedAlert).toHaveTextContent('Reference KYC-20261201-SUP100-001');
    expect(lockedAlert).toHaveTextContent('It is locked while under review.');

    // Submit and Save buttons are hidden
    expect(screen.queryByTestId('header-submit-btn')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save section/i })).not.toBeInTheDocument();

    // Lock icons rendered on stepper steps
    expect(screen.getAllByTestId('step-lock-icon').length).toBeGreaterThanOrEqual(11);
  });

  it('Dashboard displays reference, submitted date, and View Submitted Form CTA when locked', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...readyStatus,
      overallStatus: 'FormSubmitted',
      canSubmit: false,
      submissionReference: 'KYC-20261201-SUP100-001',
      submittedAt: '2026-12-01T10:00:00Z',
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...readyForm,
      overallStatus: 'FormSubmitted',
      isLocked: true,
      submissionReference: 'KYC-20261201-SUP100-001',
      submittedAt: '2026-12-01T10:00:00Z',
    });

    render(
      <MemoryRouter>
        <SupplierDashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('dashboard-submission-reference')).toHaveTextContent(
      'KYC-20261201-SUP100-001',
    );
    expect(screen.getByTestId('dashboard-submitted-at')).toBeInTheDocument();
    expect(screen.getByTestId('primary-cta')).toHaveTextContent('View Submitted Form');
  });
});
