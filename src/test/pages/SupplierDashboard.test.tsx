import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import SupplierDashboard from '../../pages/supplier/SupplierDashboard';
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
  completionPercent: 0,
  completedCount: 0,
  totalSections: 11,
  canSubmit: false,
  missingSections: [
    { sectionCode: 'HEADER', title: 'Initial Information' },
    { sectionCode: 'A1', title: 'Supplier Legal Information' },
  ],
  sections: [
    { sectionCode: 'HEADER', title: 'Initial Information', status: 'NotStarted', lastSavedAt: null },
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
  supplierName: 'Acme LLC',
  username: 'acme_user',
  lastLoginAt: '2026-11-28T10:00:00Z',
  recipientCustomer: 'Safari Hypermarket LLC',
  overallStatus: 'Draft',
  isLocked: false,
  sections: mockStatus.sections,
};

describe('SupplierDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state, then resolves data and renders 11 sections grid', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(mockStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(mockForm);

    render(
      <MemoryRouter>
        <SupplierDashboard />
      </MemoryRouter>
    );

    expect(screen.getByTestId('dashboard-loading')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Welcome, acme_user')).toBeInTheDocument();
    });

    const grid = screen.getByTestId('section-grid');
    expect(grid).toBeInTheDocument();
    // 11 section cards
    expect(screen.getAllByTestId(/^section-tile-/)).toHaveLength(11);
  });

  it('renders error state with retry button', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockRejectedValue(new Error('Network error'));
    vi.mocked(supplierFormService.getForm).mockRejectedValue(new Error('Network error'));

    render(
      <MemoryRouter>
        <SupplierDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Unable to load your form/i)).toBeInTheDocument();
    });

    const retryBtn = screen.getByRole('button', { name: /retry/i });
    expect(retryBtn).toBeInTheDocument();

    // Now make it succeed
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(mockStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(mockForm);

    await userEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText('Welcome, acme_user')).toBeInTheDocument();
    });
  });

  it('shows admin remarks banner only when status is AdditionalInformationRequired', async () => {
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...mockStatus,
      overallStatus: 'AdditionalInformationRequired',
      adminRemarks: 'Please upload valid trade licence with stamp',
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...mockForm,
      overallStatus: 'AdditionalInformationRequired',
    });

    render(
      <MemoryRouter>
        <SupplierDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-remarks')).toBeInTheDocument();
    });

    expect(screen.getByText('Please upload valid trade licence with stamp')).toBeInTheDocument();
  });

  it('renders correct CTA text per state: Start Filling Form vs Continue Filling Form vs View Submitted Form', async () => {
    // 1. 0% complete -> "Start Filling Form"
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue(mockStatus);
    vi.mocked(supplierFormService.getForm).mockResolvedValue(mockForm);

    const { unmount } = render(
      <MemoryRouter>
        <SupplierDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('primary-cta')).toHaveTextContent('Start Filling Form');
    });
    unmount();

    // 2. Partial complete -> "Continue Filling Form"
    const partialSections = [...mockStatus.sections];
    partialSections[0] = { ...partialSections[0], status: 'Completed' };
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...mockStatus,
      completedCount: 1,
      completionPercent: 9,
      sections: partialSections,
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...mockForm,
      sections: partialSections,
    });

    const { unmount: unmount2 } = render(
      <MemoryRouter>
        <SupplierDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('primary-cta')).toHaveTextContent('Continue Filling Form');
    });
    unmount2();

    // 3. Locked -> "View Submitted Form"
    vi.mocked(supplierFormService.getFormStatus).mockResolvedValue({
      ...mockStatus,
      overallStatus: 'UnderAdminReview',
    });
    vi.mocked(supplierFormService.getForm).mockResolvedValue({
      ...mockForm,
      overallStatus: 'UnderAdminReview',
      isLocked: true,
    });

    render(
      <MemoryRouter>
        <SupplierDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('primary-cta')).toHaveTextContent('View Submitted Form');
    });
  });
});
