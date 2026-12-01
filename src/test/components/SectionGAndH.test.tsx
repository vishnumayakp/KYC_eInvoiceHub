import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ThemeProvider } from '@mui/material/styles';
import { getTheme } from '../../theme/theme';
import SectionG from '../../components/supplier-form/sections/SectionG';
import SectionH from '../../components/supplier-form/sections/SectionH';
import { supplierSectionService } from '../../services/supplierSectionService';
import type { SectionGResponse } from '../../types/sections/sectionG';
import { SupplierFormProvider } from '../../context/SupplierFormContext';

vi.mock('../../services/supplierSectionService', () => ({
  supplierSectionService: {
    getSectionG: vi.fn(),
    uploadDocument: vi.fn(),
    deleteDocument: vi.fn(),
    downloadDocument: vi.fn(),
    getSectionH: vi.fn(),
    saveSectionH: vi.fn(),
    uploadSignatureFile: vi.fn(),
    uploadSignatureBase64: vi.fn(),
    deleteSignature: vi.fn(),
    downloadSignature: vi.fn(),
    uploadCompanyStamp: vi.fn(),
    deleteCompanyStamp: vi.fn(),
    downloadCompanyStamp: vi.fn(),
  },
}));

const theme = getTheme('light');

const mockSectionGData: SectionGResponse = {
  totalItems: 11,
  requiredCount: 4,
  uploadedRequiredCount: 1,
  allRequiredUploaded: false,
  items: [
    {
      itemNumber: 1,
      code: 'TRADE_LICENCE',
      title: 'Valid Trade / Commercial Licence',
      hint: 'Current trade licence',
      requirement: 'Required',
      isRequiredNow: true,
      document: {
        id: 101,
        documentTypeCode: 'TRADE_LICENCE',
        fileName: 'trade_licence.pdf',
        contentType: 'application/pdf',
        fileSizeBytes: 204800,
        uploadStatus: 'Uploaded',
        uploadedAt: '2026-12-01T10:00:00Z',
      },
    },
    {
      itemNumber: 2,
      code: 'CERT_INCORPORATION',
      title: 'Certificate of Incorporation',
      hint: 'MOA/AOA',
      requirement: 'Conditional',
      isRequiredNow: false,
      document: null,
    },
  ],
};

const baseFormContext = {
  loading: false,
  error: null,
  refresh: vi.fn().mockResolvedValue(undefined),
  status: null,
  form: {
    supplierCode: 'SUP-001',
    supplierName: 'Safari Vendor LLC',
    username: 'vendor1',
    lastLoginAt: null,
    recipientCustomer: 'Safari Hypermarket LLC',
    overallStatus: 'Draft' as const,
    isLocked: false,
    sections: [],
    data: {
      declaration: { hasSignature: false, hasCompanyStamp: false },
    },
  },
  sections: [
    { sectionCode: 'G' as const, title: 'Documents', status: 'Saved' as const, lastSavedAt: null },
    { sectionCode: 'H' as const, title: 'Declaration & Consent', status: 'NotStarted' as const, lastSavedAt: null },
  ],
  overallStatus: 'Draft' as const,
  completionPercent: 50,
  completedCount: 5,
  totalSections: 11,
  isLocked: false,
  canSubmit: false,
  missingSections: [],
  firstIncompleteSection: 'G' as const,
  activeSection: 'G' as const,
  setActiveSection: vi.fn(),
  isDirty: false,
  setDirty: vi.fn(),
};

describe('Phase 8: Section G (Documents) & Section H (Signature & Company Stamp)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('Section G renders checklist rows, Required/Conditional chips, upload, preview, and delete confirmation', async () => {
    vi.mocked(supplierSectionService.getSectionG).mockResolvedValue(mockSectionGData);
    vi.mocked(supplierSectionService.uploadDocument).mockResolvedValue({
      id: 102,
      documentTypeCode: 'CERT_INCORPORATION',
      fileName: 'cert.pdf',
      contentType: 'application/pdf',
      fileSizeBytes: 1024,
      uploadStatus: 'Uploaded',
      uploadedAt: '2026-12-01T10:05:00Z',
    });
    vi.mocked(supplierSectionService.downloadDocument).mockResolvedValue(
      new Blob(['%PDF-1.4'], { type: 'application/pdf' })
    );
    vi.mocked(supplierSectionService.deleteDocument).mockResolvedValue(undefined);

    render(
      <ThemeProvider theme={theme}>
        <SupplierFormProvider value={baseFormContext}>
          <SectionG />
        </SupplierFormProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Required Documents Progress: 1 of 4 uploaded/i)).toBeInTheDocument();
    });

    expect(screen.getByTestId('doc-row-TRADE_LICENCE')).toBeInTheDocument();
    expect(screen.getByTestId('doc-row-CERT_INCORPORATION')).toBeInTheDocument();
    expect(screen.getByText(/trade_licence.pdf/i)).toBeInTheDocument();

    // Upload a file to CERT_INCORPORATION
    const fileInput = screen.getByTestId('file-input-CERT_INCORPORATION') as HTMLInputElement;
    const pdfFile = new File(['%PDF-1.4 test'], 'cert.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });

    await waitFor(() => {
      expect(supplierSectionService.uploadDocument).toHaveBeenCalledWith(
        'CERT_INCORPORATION',
        pdfFile,
        expect.any(Function)
      );
    });

    // Preview TRADE_LICENCE and close (revokes blob URL)
    fireEvent.click(screen.getByLabelText(/Preview Valid Trade \/ Commercial Licence/i));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    await waitFor(() => {
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    // Delete TRADE_LICENCE requires confirmation dialog
    fireEvent.click(screen.getByLabelText(/Delete Valid Trade \/ Commercial Licence/i));
    await waitFor(() => {
      expect(screen.getByText(/Remove Document\?/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete/i }));
    await waitFor(() => {
      expect(supplierSectionService.deleteDocument).toHaveBeenCalledWith(101);
    });
  });

  it('Section G hides upload and delete controls when form is locked', async () => {
    vi.mocked(supplierSectionService.getSectionG).mockResolvedValue(mockSectionGData);

    render(
      <ThemeProvider theme={theme}>
        <SupplierFormProvider value={{ ...baseFormContext, isLocked: true }}>
          <SectionG />
        </SupplierFormProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('doc-row-TRADE_LICENCE')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('file-input-TRADE_LICENCE')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Delete Valid Trade/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Preview Valid Trade/i)).toBeInTheDocument();
  });

  it('Section H renders Draw Signature canvas tab, Upload File tab, and Company Stamp upload', async () => {
    vi.mocked(supplierSectionService.getSectionH).mockResolvedValue({
      confirmTrueAccurate: true,
      undertakeNotifyChanges: true,
      understandComplianceUse: true,
      authorisedSignatoryName: 'Ali Hassan',
      designation: 'Director',
      declarationDate: '2026-12-01',
    });
    vi.mocked(supplierSectionService.uploadSignatureFile).mockResolvedValue(undefined);
    vi.mocked(supplierSectionService.uploadCompanyStamp).mockResolvedValue(undefined);
    vi.mocked(supplierSectionService.downloadSignature).mockResolvedValue(new Blob(['png'], { type: 'image/png' }));
    vi.mocked(supplierSectionService.downloadCompanyStamp).mockResolvedValue(new Blob(['png'], { type: 'image/png' }));

    render(
      <ThemeProvider theme={theme}>
        <SupplierFormProvider value={baseFormContext}>
          <SectionH />
        </SupplierFormProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('signature-canvas')).toBeInTheDocument();
    });

    // Switch to Upload File tab for signature
    fireEvent.click(screen.getByRole('tab', { name: /Upload File/i }));
    const sigInput = screen.getByTestId('signature-file-input');
    const sigFile = new File(['png-bytes'], 'sig.png', { type: 'image/png' });
    fireEvent.change(sigInput, { target: { files: [sigFile] } });

    await waitFor(() => {
      expect(supplierSectionService.uploadSignatureFile).toHaveBeenCalledWith(sigFile, expect.any(Function));
    });

    // Upload company stamp
    const stampInput = screen.getByTestId('stamp-file-input');
    const stampFile = new File(['png-bytes'], 'stamp.png', { type: 'image/png' });
    fireEvent.change(stampInput, { target: { files: [stampFile] } });

    await waitFor(() => {
      expect(supplierSectionService.uploadCompanyStamp).toHaveBeenCalledWith(stampFile, expect.any(Function));
    });
  });
});
