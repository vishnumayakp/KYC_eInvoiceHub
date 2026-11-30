import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ThemeProvider } from '@mui/material/styles';
import { getTheme } from '../../theme/theme';
import vectors from '../vectors/validation-vectors.json';
import {
  formatIbanGroups,
  normalizeEmail,
  normalizeIban,
  normalizePhone,
  normalizeSwift,
  validateCountryCode,
  validateCrossSections,
  validateCurrency,
  validateDeclarationDate,
  validateEmail,
  validateIban,
  validateLicenceExpiryDate,
  validateLicenceIssueDate,
  validatePhone,
  validateSwift,
  validateTransactionValue,
  validateTrn,
  validateWebsite,
} from '../../utils/validation';
import {
  sectionA1Schema,
  sectionA3Schema,
  sectionCSchema,
  sectionDSchema,
  sectionESchema,
  sectionHSchema,
} from '../../types/sections/sectionA';
import SectionA3 from '../../components/supplier-form/sections/SectionA3';
import { supplierSectionService } from '../../services/supplierSectionService';
import { SupplierFormProvider } from '../../context/SupplierFormContext';

vi.mock('../../services/supplierSectionService', () => ({
  supplierSectionService: {
    getSectionA1: vi.fn(),
    getSectionA3: vi.fn(),
    saveSectionA3: vi.fn(),
  },
}));

const theme = getTheme('light');

const mockFormContext = {
  loading: false,
  error: null,
  refresh: vi.fn().mockResolvedValue(undefined),
  status: null,
  form: null,
  sections: [
    { sectionCode: 'A1' as const, title: 'Supplier Legal Information', status: 'Completed' as const, lastSavedAt: null },
    { sectionCode: 'A3' as const, title: 'UAE e-Invoicing Information', status: 'NotStarted' as const, lastSavedAt: null },
  ],
  overallStatus: 'Draft' as const,
  completionPercent: 20,
  completedCount: 1,
  totalSections: 11,
  isLocked: false,
  canSubmit: false,
  missingSections: [],
  firstIncompleteSection: 'A3' as const,
  activeSection: 'A3' as const,
  setActiveSection: vi.fn(),
  isDirty: false,
  setDirty: vi.fn(),
};

describe('Phase 9: Frontend Validation Rules, Shared Test Vectors & Cross-Section UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes all shared IBAN test vectors and normalizes/formats groups of 4', () => {
    for (const v of vectors.iban.valid) {
      expect(validateIban(v.raw, v.bankCountry, v.accountNumber)).toBeNull();
    }
    for (const v of vectors.iban.invalid) {
      expect(validateIban(v.raw, v.bankCountry, v.accountNumber)).not.toBeNull();
    }
    for (const v of vectors.iban.normalization) {
      expect(normalizeIban(v.raw)).toBe(v.expected);
    }

    expect(formatIbanGroups('ae070331234567890123456')).toBe('AE07 0331 2345 6789 0123 456');
  });

  it('passes all shared SWIFT, TRN, Email, Phone, Website, Currency, Country and TransactionValue vectors', () => {
    for (const v of vectors.swift.valid) {
      expect(validateSwift(v.value)).toBeNull();
    }
    for (const v of vectors.swift.invalid) {
      expect(validateSwift(v.value)).not.toBeNull();
    }
    expect(normalizeSwift(' ebil aead xxx ')).toBe('EBILAEADXXX');

    for (const v of vectors.trn.valid) {
      expect(validateTrn(v.value)).toBeNull();
    }
    for (const v of vectors.trn.invalid) {
      const err = validateTrn(v.value);
      expect(err).not.toBeNull();
      expect(err).toContain('UAE TRN must be 15 digits');
    }

    for (const v of vectors.email.valid) {
      expect(validateEmail(v.value)).toBeNull();
    }
    for (const v of vectors.email.invalid) {
      expect(validateEmail(v.value)).not.toBeNull();
    }
    expect(normalizeEmail('  INFO@SAFARI.AE ')).toBe('info@safari.ae');

    for (const v of vectors.phone.valid) {
      expect(validatePhone(v.value)).toBeNull();
    }
    for (const v of vectors.phone.invalid) {
      expect(validatePhone(v.value)).not.toBeNull();
    }
    expect(normalizePhone(' +971   4   123 4567 ')).toBe('+971 4 123 4567');

    for (const v of vectors.website.valid) {
      expect(validateWebsite(v.value)).toBeNull();
    }
    for (const v of vectors.website.invalid) {
      expect(validateWebsite(v.value)).not.toBeNull();
    }

    for (const c of vectors.currency.valid) {
      expect(validateCurrency(c)).toBeNull();
    }
    for (const c of vectors.currency.invalid) {
      expect(validateCurrency(c)).not.toBeNull();
    }

    for (const c of vectors.countryCode.valid) {
      expect(validateCountryCode(c)).toBeNull();
    }
    for (const c of vectors.countryCode.invalid) {
      expect(validateCountryCode(c)).not.toBeNull();
    }

    for (const n of vectors.transactionValue.valid) {
      expect(validateTransactionValue(n)).toBeNull();
    }
    for (const n of vectors.transactionValue.invalid) {
      expect(validateTransactionValue(n)).not.toBeNull();
    }
  });

  it('enforces date rules and Zod schema conditional rules identically to the backend', () => {
    expect(validateLicenceIssueDate('2099-01-01')).not.toBeNull();
    expect(validateLicenceExpiryDate('2025-05-01', '2025-05-01')).not.toBeNull();
    expect(validateLicenceExpiryDate('2020-01-01', '2021-01-01')).not.toBeNull(); // expired
    expect(validateDeclarationDate('2099-01-01')).not.toBeNull();

    // Zod Section E schema against shared IBAN & SWIFT rules
    const validE = sectionESchema.safeParse({
      bankName: 'Emirates NBD',
      bankCountry: 'AE',
      accountHolderName: 'Safari Supplier LLC',
      iban: 'AE070331234567890123456',
      accountNumber: '',
      swiftBic: 'EBILAEADXXX',
      currency: 'AED',
      belongsToSupplierForBusiness: true,
    });
    expect(validE.success).toBe(true);

    const invalidE = sectionESchema.safeParse({
      bankName: 'Emirates NBD',
      bankCountry: 'AE',
      accountHolderName: 'Safari Supplier LLC',
      iban: 'AE070331234567890123457', // bad checksum
      accountNumber: '',
      swiftBic: 'INVALID',
      currency: 'XXX',
      belongsToSupplierForBusiness: true,
    });
    expect(invalidE.success).toBe(false);

    // Zod Section A1, C, D, H conditional checks
    expect(
      sectionA1Schema.safeParse({
        legalName: 'Test LLC',
        tradingNameDiffers: false,
        legalForm: 'LLC',
        countryOfIncorporation: 'AE',
        tradeLicenceNumber: 'TL-1',
        licenceIssuingAuthority: 'DET',
        licenceIssueDate: '2024-01-01',
        licenceExpiryDate: '2028-01-01',
        corporateTaxNumber: 'CT-1',
        isVatRegistered: true,
        vatRegistrationNumber: '123', // invalid TRN
        website: 'https://test.ae',
        mainTelephoneNumber: '+97141234567',
        generalEmailAddress: 'info@test.ae',
      }).success
    ).toBe(false);

    expect(
      sectionCSchema.safeParse({
        isActualPlaceCompatible: false,
        canBeVerified: true,
        changedAddressMoreThanTwice: false,
        changedKeyEmployeesMoreThanTwice: false,
        disproportionateTransactions: false,
      }).success
    ).toBe(false);

    expect(
      sectionDSchema.safeParse({
        natureOfBusiness: 'Retail',
        mainProductsServices: 'Goods',
        mainBusinessActivities: 'Sales',
        expectedAnnualTransactionValue: 1000,
        expectedTransactionFrequency: 'Monthly',
        currencyNormallyUsed: 'AED',
        mainCountriesOfOperation: 'UAE',
        actsAsIntermediary: true,
        intermediaryCommercialReason: '',
        usesThirdPartyPaymentAccounts: false,
      }).success
    ).toBe(false);

    expect(
      sectionHSchema.safeParse({
        confirmTrueAccurate: true,
        undertakeNotifyChanges: true,
        understandComplianceUse: false,
        authorisedSignatoryName: 'John Doe',
        designation: 'CEO',
        declarationDate: '2026-01-01',
      }).success
    ).toBe(false);

    expect(
      sectionA3Schema.safeParse({
        supplierLegalNameForEInvoicing: 'Test LLC',
        sellerTaxIdentifierTrn: '100012345600003',
        legalRegistrationIdentifier: 'CRN-1',
        legalRegistrationIdentifierType: 'CRN',
        countryCode: 'AE',
        emirateSubdivisionCode: 'DU',
        preferredEInvoicingContactEmail: 'inv@test.ae',
        isPeppolIdAvailable: false,
      }).success
    ).toBe(true);
  });

  it('validates cross-section rules for warnings on save and errors on submission', () => {
    const saveRes = validateCrossSections({
      a1: { legalName: 'Alpha LLC', isVatRegistered: true, vatRegistrationNumber: '100012345600003' },
      a3: { supplierLegalNameForEInvoicing: 'Beta LLC', sellerTaxIdentifierTrn: '100099999900003' },
      isSubmission: false,
    });
    expect(saveRes.warnings).toHaveLength(2);
    expect(saveRes.errors).toHaveLength(0);

    const submitRes = validateCrossSections({
      a1: { legalName: 'Alpha LLC', isVatRegistered: true, vatRegistrationNumber: '100012345600003' },
      a3: { supplierLegalNameForEInvoicing: 'Beta LLC', sellerTaxIdentifierTrn: '100099999900003' },
      isSubmission: true,
    });
    expect(submitRes.errors).toHaveLength(1);
    expect(submitRes.errors[0].fieldName).toBe('sellerTaxIdentifierTrn');
  });

  it('displays non-blocking warning chip on A1 vs A3 TRN mismatch and info Alert on server warnings after save', async () => {
    vi.mocked(supplierSectionService.getSectionA1).mockResolvedValue({
      legalName: 'Alpha Trading LLC',
      tradingNameDiffers: false,
      legalForm: 'LLC',
      countryOfIncorporation: 'AE',
      tradeLicenceNumber: 'TL-1',
      licenceIssuingAuthority: 'DET',
      licenceIssueDate: '2024-01-01',
      licenceExpiryDate: '2028-01-01',
      corporateTaxNumber: 'CT-1',
      isVatRegistered: true,
      vatRegistrationNumber: '100012345600003',
      website: 'https://alpha.ae',
      mainTelephoneNumber: '+97141234567',
      generalEmailAddress: 'info@alpha.ae',
    });

    vi.mocked(supplierSectionService.getSectionA3).mockResolvedValue({
      supplierLegalNameForEInvoicing: 'Alpha Trading LLC',
      sellerTaxIdentifierTrn: '100099999900003',
      sellerElectronicAddress: '',
      electronicAddressSchemeId: '',
      legalRegistrationIdentifier: 'CRN-100',
      legalRegistrationIdentifierType: 'CRN',
      countryCode: 'AE',
      emirateSubdivisionCode: 'DU',
      preferredEInvoicingContactEmail: 'einv@alpha.ae',
      erpAccountingSystemUsed: '',
      eInvoicingServiceProvider: '',
      isPeppolIdAvailable: false,
      peppolIdEndpointDetails: '',
    });

    vi.mocked(supplierSectionService.saveSectionA3).mockResolvedValue({
      supplierLegalNameForEInvoicing: 'Alpha Trading LLC',
      sellerTaxIdentifierTrn: '100088888800003',
      legalRegistrationIdentifier: 'CRN-100',
      legalRegistrationIdentifierType: 'CRN',
      countryCode: 'AE',
      emirateSubdivisionCode: 'DU',
      preferredEInvoicingContactEmail: 'einv@alpha.ae',
      isPeppolIdAvailable: false,
      warnings: {
        sellerTaxIdentifierTrn: ['Seller Tax Identifier (A3) must match the VAT/TRN number in Section A1.'],
      },
    });

    render(
      <ThemeProvider theme={theme}>
        <SupplierFormProvider value={mockFormContext}>
          <SectionA3 />
        </SupplierFormProvider>
      </ThemeProvider>
    );

    // Wait for A1 and A3 to load and show the live TRN mismatch warning chip
    await waitFor(() => {
      expect(screen.getByTestId('trn-mismatch-warning-chip')).toBeInTheDocument();
    });

    // Change A3 TRN and save -> server returns warnings -> info Alert appears
    const trnInput = screen.getByLabelText(/Seller Tax Identifier \/ TRN/i);
    fireEvent.change(trnInput, { target: { value: '100088888800003' } });

    const saveButtons = screen.getAllByRole('button', { name: /^Save Section$/i });
    fireEvent.click(saveButtons[0]);

    await waitFor(() => {
      expect(screen.getByTestId('server-warnings-alert')).toBeInTheDocument();
      expect(
        screen.getByText(/Seller Tax Identifier \(A3\) must match the VAT\/TRN number in Section A1/i)
      ).toBeInTheDocument();
    });
  });
});
