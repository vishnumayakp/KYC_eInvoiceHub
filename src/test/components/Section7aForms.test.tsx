import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ThemeProvider } from '@mui/material/styles';
import { getTheme } from '../../theme/theme';
import SectionHeader from '../../components/supplier-form/sections/SectionHeader';
import SectionA1 from '../../components/supplier-form/sections/SectionA1';
import SectionA2 from '../../components/supplier-form/sections/SectionA2';
import SectionA3 from '../../components/supplier-form/sections/SectionA3';
import { supplierSectionService } from '../../services/supplierSectionService';
import { SupplierFormProvider } from '../../context/SupplierFormContext';

vi.mock('../../services/supplierSectionService', () => ({
  supplierSectionService: {
    getHeader: vi.fn(),
    saveHeader: vi.fn(),
    getSectionA1: vi.fn(),
    saveSectionA1: vi.fn(),
    getSectionA2: vi.fn(),
    saveSectionA2: vi.fn(),
    getSectionA3: vi.fn(),
    saveSectionA3: vi.fn(),
  },
}));

vi.mock('../../services/supplierFormService', () => ({
  supplierFormService: {
    getFormStatus: vi.fn().mockResolvedValue({
      overallStatus: 'Draft',
      completionPercent: 0,
      completedCount: 0,
      totalSections: 11,
      canSubmit: false,
      missingSections: [],
      sections: [],
    }),
    getForm: vi.fn().mockResolvedValue(null),
  },
}));

const theme = getTheme('light');

const mockFormContext = {
  loading: false,
  error: null,
  refresh: vi.fn().mockResolvedValue(undefined),
  status: {
    overallStatus: 'Draft' as const,
    completionPercent: 0,
    completedCount: 0,
    totalSections: 11,
    canSubmit: false,
    missingSections: [],
    sections: [
      { sectionCode: 'HEADER' as const, title: 'Initial Information', status: 'NotStarted' as const, lastSavedAt: null },
      { sectionCode: 'A1' as const, title: 'Supplier Legal Information', status: 'NotStarted' as const, lastSavedAt: null },
      { sectionCode: 'A2' as const, title: 'Registered and Business Address', status: 'NotStarted' as const, lastSavedAt: null },
      { sectionCode: 'A3' as const, title: 'UAE e-Invoicing Information', status: 'NotStarted' as const, lastSavedAt: null },
    ],
    adminRemarks: null,
  },
  form: null,
  sections: [
    { sectionCode: 'HEADER' as const, title: 'Initial Information', status: 'NotStarted' as const, lastSavedAt: null },
    { sectionCode: 'A1' as const, title: 'Supplier Legal Information', status: 'NotStarted' as const, lastSavedAt: null },
    { sectionCode: 'A2' as const, title: 'Registered and Business Address', status: 'NotStarted' as const, lastSavedAt: null },
    { sectionCode: 'A3' as const, title: 'UAE e-Invoicing Information', status: 'NotStarted' as const, lastSavedAt: null },
  ],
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

const renderWithTheme = (ui: React.ReactElement, contextOverride = {}) => {
  return render(
    <ThemeProvider theme={theme}>
      <SupplierFormProvider value={{ ...mockFormContext, ...contextOverride }}>
        {ui}
      </SupplierFormProvider>
    </ThemeProvider>
  );
};

describe('Phase 7a: Section Form Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('SectionHeader', () => {
    it('renders header fields and loads initial data', async () => {
      vi.mocked(supplierSectionService.getHeader).mockResolvedValue({
        supplierName: 'Acme LLC',
        recipientCustomer: 'Safari Hypermarket LLC',
        supplierReferenceCode: 'VEND-001',
        dateSubmitted: null,
        updatedAt: '2026-11-30T10:00:00Z',
      });

      renderWithTheme(<SectionHeader />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Supplier Name/i)).toHaveValue('Acme LLC');
      });

      expect(screen.getAllByRole('button', { name: /Save Section/i }).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /Save & Next/i })).toBeInTheDocument();
    });

    it('submits valid data when clicking Save Section', async () => {
      vi.mocked(supplierSectionService.getHeader).mockResolvedValue({
        supplierName: 'Acme LLC',
        recipientCustomer: 'Safari Hypermarket LLC',
        supplierReferenceCode: 'VEND-001',
        dateSubmitted: null,
        updatedAt: '2026-11-30T10:00:00Z',
      });

      vi.mocked(supplierSectionService.saveHeader).mockResolvedValue({
        supplierName: 'Acme Updated LLC',
        recipientCustomer: 'Safari Hypermarket LLC',
        supplierReferenceCode: 'VEND-001',
        dateSubmitted: null,
        updatedAt: '2026-11-30T10:05:00Z',
      });

      renderWithTheme(<SectionHeader />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Supplier Name/i)).toHaveValue('Acme LLC');
      });

      fireEvent.change(screen.getByLabelText(/Supplier Name/i), {
        target: { value: 'Acme Updated LLC' },
      });

      const saveButtons = screen.getAllByRole('button', { name: /Save Section/i });
      fireEvent.click(saveButtons[0]);

      await waitFor(() => {
        expect(supplierSectionService.saveHeader).toHaveBeenCalledWith(
          expect.objectContaining({
            supplierName: 'Acme Updated LLC',
          })
        );
      });
    });

    it('disables save buttons when locked', async () => {
      vi.mocked(supplierSectionService.getHeader).mockResolvedValue({
        supplierName: 'Acme LLC',
        recipientCustomer: 'Safari Hypermarket LLC',
        supplierReferenceCode: 'VEND-001',
        dateSubmitted: null,
        updatedAt: '2026-11-30T10:00:00Z',
      });

      renderWithTheme(<SectionHeader />, { isLocked: true });

      await waitFor(() => {
        expect(screen.getByLabelText(/Supplier Name/i)).toBeInTheDocument();
      });

      expect(screen.queryByRole('button', { name: /Save Section/i })).not.toBeInTheDocument();
    });
  });

  describe('SectionA1 - Legal Information', () => {
    it('reveals trading name only when tradingNameDiffers is true', async () => {
      vi.mocked(supplierSectionService.getSectionA1).mockResolvedValue({
        legalName: 'Acme Trading LLC',
        tradingNameDiffers: false,
        tradingName: '',
        legalForm: 'Limited Liability Company (LLC)',
        countryOfIncorporation: 'AE',
        tradeLicenceNumber: 'TL-12345',
        licenceIssuingAuthority: 'DED',
        licenceIssueDate: '2020-01-01',
        licenceExpiryDate: '2027-01-01',
        certificateOfIncorporationNumber: '',
        corporateTaxNumber: 'CT-12345',
        isVatRegistered: false,
        vatRegistrationNumber: '',
        website: 'https://acme.ae',
        mainTelephoneNumber: '+97141234567',
        generalEmailAddress: 'info@acme.ae',
        updatedAt: '2026-11-30T10:00:00Z',
      });

      renderWithTheme(<SectionA1 />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Legal Name/i)).toHaveValue('Acme Trading LLC');
      });

      expect(screen.queryByLabelText(/Trading Name /i)).not.toBeInTheDocument();

      // Find tradingNameDiffers "Yes" radio
      const radioGroups = screen.getAllByRole('radiogroup');
      const diffTradingRadios = radioGroups[0].querySelectorAll('input[type="radio"]');
      // Yes radio
      fireEvent.click(diffTradingRadios[0]);

      await waitFor(() => {
        expect(screen.getByLabelText(/Trading Name /i)).toBeInTheDocument();
      });
    });

    it('reveals tax registration number only when VAT registered is true', async () => {
      vi.mocked(supplierSectionService.getSectionA1).mockResolvedValue({
        legalName: 'Acme Trading LLC',
        tradingNameDiffers: false,
        tradingName: '',
        legalForm: 'Limited Liability Company (LLC)',
        countryOfIncorporation: 'AE',
        tradeLicenceNumber: 'TL-12345',
        licenceIssuingAuthority: 'DED',
        licenceIssueDate: '2020-01-01',
        licenceExpiryDate: '2027-01-01',
        certificateOfIncorporationNumber: '',
        corporateTaxNumber: 'CT-12345',
        isVatRegistered: false,
        vatRegistrationNumber: '',
        website: 'https://acme.ae',
        mainTelephoneNumber: '+97141234567',
        generalEmailAddress: 'info@acme.ae',
        updatedAt: '2026-11-30T10:00:00Z',
      });

      renderWithTheme(<SectionA1 />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Legal Name/i)).toHaveValue('Acme Trading LLC');
      });

      expect(screen.queryByLabelText(/VAT Registration Number \/ TRN/i)).not.toBeInTheDocument();

      const radioGroups = screen.getAllByRole('radiogroup');
      // 2nd radio group is VAT registered
      const vatRadios = radioGroups[1].querySelectorAll('input[type="radio"]');
      fireEvent.click(vatRadios[0]); // Yes

      await waitFor(() => {
        expect(screen.getByLabelText(/VAT Registration Number \/ TRN/i)).toBeInTheDocument();
      });
    });
  });

  describe('SectionA2 - Address Information', () => {
    it('mirrors registered address into business address when toggle checked', async () => {
      vi.mocked(supplierSectionService.getSectionA2).mockResolvedValue({
        isActualSameAsRegistered: true,
        registeredAddress: 'Building 10, Business Bay, Dubai',
        actualPlaceOfBusiness: 'Building 10, Business Bay, Dubai',
        addressLine1: 'Building 10',
        addressLine2: '',
        city: 'Dubai',
        emirateStateProvince: 'Dubai',
        country: 'United Arab Emirates',
        postalCode: '',
        poBox: '',
        updatedAt: '2026-11-30T10:00:00Z',
      });

      renderWithTheme(<SectionA2 />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Registered Address/i)).toHaveValue('Building 10, Business Bay, Dubai');
      });

      // Business address field should be read-only when isActualSameAsRegistered is true
      const actualInput = screen.getByLabelText(/Actual Place of Business/i);
      expect(actualInput).toHaveAttribute('readonly');
    });
  });

  describe('SectionA3 - UAE e-Invoicing Information', () => {
    it('reveals Peppol and Electronic Address fields conditionally', async () => {
      vi.mocked(supplierSectionService.getSectionA3).mockResolvedValue({
        supplierLegalNameForEInvoicing: 'Acme LLC',
        sellerTaxIdentifierTrn: '',
        sellerElectronicAddress: '',
        electronicAddressSchemeId: '',
        legalRegistrationIdentifier: 'CRN-12345',
        legalRegistrationIdentifierType: 'CRN',
        countryCode: 'AE',
        emirateSubdivisionCode: 'DU',
        preferredEInvoicingContactEmail: 'invoice@acme.ae',
        erpAccountingSystemUsed: '',
        eInvoicingServiceProvider: '',
        isPeppolIdAvailable: false,
        peppolIdEndpointDetails: '',
        updatedAt: '2026-11-30T10:00:00Z',
      });

      renderWithTheme(<SectionA3 />);

      await waitFor(() => {
        expect(screen.getByLabelText(/Supplier Legal Name for e-Invoicing/i)).toHaveValue('Acme LLC');
      });

      expect(screen.queryByLabelText(/Peppol ID \/ Endpoint Details/i)).not.toBeInTheDocument();

      const radioGroups = screen.getAllByRole('radiogroup');
      // Peppol radio group
      const peppolRadios = radioGroups[0].querySelectorAll('input[type="radio"]');
      fireEvent.click(peppolRadios[0]); // Yes

      await waitFor(() => {
        expect(screen.getByLabelText(/Peppol ID \/ Endpoint Details/i)).toBeInTheDocument();
      });
    });
  });
});
