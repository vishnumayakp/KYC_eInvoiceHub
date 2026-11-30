import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import UnifiedSupplierFormPage from '../../pages/supplier/UnifiedSupplierFormPage';
import { supplierFormService } from '../../services/supplierFormService';
import type { FormSkeletonResponse, FormStatusResponse } from '../../types/supplierForm';

vi.mock('../../services/supplierFormService', () => ({
  supplierFormService: {
    getFormStatus: vi.fn(),
    getForm: vi.fn(),
  },
}));

const mockStatus: FormStatusResponse = {
  overallStatus: 'Draft',
  completionPercent: 9,
  completedCount: 1,
  totalSections: 11,
  canSubmit: false,
  missingSections: [
    { sectionCode: 'A1', title: 'Supplier Legal Information' },
    { sectionCode: 'A2', title: 'Registered and Business Address' },
  ],
  sections: [
    { sectionCode: 'HEADER', title: 'Initial Information', status: 'Completed', lastSavedAt: '2026-11-28T10:00:00Z' },
    { sectionCode: 'A1', title: 'Supplier Legal Information', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'A2', title: 'Registered and Business Address', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'A3', title: 'UAE e-Invoicing Information', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'B', title: 'Authorised Representatives', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'C', title: 'Business Premises & Risk', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'D', title: 'Business & Transaction Profile', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'E', title: 'Bank Information', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'F', title: 'Enhanced Verification', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'G', title: 'Documents', status: 'NotStarted', lastSavedAt: null },
    { sectionCode: 'H', title: 'Declaration & Consent', status: 'NotStarted', lastSavedAt: null },
  ],
  adminRemarks: null,
};

const mockForm: FormSkeletonResponse = {
  supplierCode: 'SUP001',
  supplierName: 'Acme Trading LLC',
  username: 'acme_user',
  lastLoginAt: '2026-11-28T10:00:00Z',
  recipientCustomer: 'Safari Hypermarket LLC',
  overallStatus: 'Draft',
  isLocked: false,
  sections: mockStatus.sections,
};

describe('UnifiedSupplierFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders stepper with 11 sections and switches active section', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(mockStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(mockForm);

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('form-sticky-header')).toBeInTheDocument();
    });

    // 11 steps rendered in stepper
    expect(screen.getByTestId('step-HEADER')).toBeInTheDocument();
    expect(screen.getByTestId('step-A1')).toBeInTheDocument();
    expect(screen.getByTestId('step-H')).toBeInTheDocument();

    // First incomplete is A1
    expect(screen.getByTestId('active-section')).toHaveAttribute('data-section', 'A1');

    // Click on B step
    const stepB = screen.getByTestId('step-B');
    await userEvent.click(stepB);

    await waitFor(() => {
      expect(screen.getByTestId('active-section')).toHaveAttribute('data-section', 'B');
    });
  });

  it('Submit button is disabled and tooltip lists missing sections', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(mockStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(mockForm);

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('form-sticky-header')).toBeInTheDocument();
    });

    const submitBtn = screen.getByRole('button', { name: /submit form/i });
    expect(submitBtn).toBeDisabled();

    const wrapper = screen.getByTestId('submit-wrapper');
    expect(wrapper).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Complete these sections first: Supplier Legal Information, Registered and Business Address')
    );
  });

  it('when isLocked is true: shows locked alert and hides Save buttons in sections', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...mockStatus,
      overallStatus: 'FormSubmitted',
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...mockForm,
      overallStatus: 'FormSubmitted',
      isLocked: true,
    });

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('locked-alert')).toBeInTheDocument();
    });

    expect(
      screen.getByText('Your form has been submitted and is locked while under review.')
    ).toBeInTheDocument();

    // Save Section button must not be present
    expect(screen.queryByRole('button', { name: /save section/i })).not.toBeInTheDocument();
  });

  it('Section I is NEVER rendered anywhere in the supplier UI', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(mockStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(mockForm);

    render(
      <MemoryRouter>
        <UnifiedSupplierFormPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('form-sticky-header')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('step-I')).not.toBeInTheDocument();
    expect(screen.queryByTestId('section-card-I')).not.toBeInTheDocument();
    expect(screen.queryByText(/Section I/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Internal Verification/i)).not.toBeInTheDocument();
  });
});
