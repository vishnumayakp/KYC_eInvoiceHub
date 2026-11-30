export interface CrossSectionIssue {
  sectionCode: string;
  fieldName: string;
  message: string;
}

export interface CrossSectionResult {
  errors: CrossSectionIssue[];
  warnings: CrossSectionIssue[];
  isValid: boolean;
}

export interface CrossSectionInput {
  a1?: {
    legalName?: string | null;
    isVatRegistered?: boolean;
    vatRegistrationNumber?: string | null;
  } | null;
  a3?: {
    supplierLegalNameForEInvoicing?: string | null;
    sellerTaxIdentifierTrn?: string | null;
  } | null;
  d?: {
    usesThirdPartyPaymentAccounts?: boolean;
  } | null;
  e?: {
    bankCountry?: string | null;
    iban?: string | null;
  } | null;
  f?: {
    uaeBankConfirmationAttached?: string | null;
  } | null;
  uploadedDocumentTypeCodes?: string[];
  isSubmission?: boolean;
}

export function validateCrossSections({
  a1,
  a3,
  d,
  e,
  f,
  uploadedDocumentTypeCodes = [],
  isSubmission = false,
}: CrossSectionInput): CrossSectionResult {
  const errors: CrossSectionIssue[] = [];
  const warnings: CrossSectionIssue[] = [];
  const uploadedUpper = new Set(uploadedDocumentTypeCodes.map((c) => c.toUpperCase()));

  // 1. A1 TRN equals A3 Seller Tax Identifier when both are filled
  if (a1 && a3) {
    const trn1 = a1.vatRegistrationNumber?.trim() || '';
    const trn3 = a3.sellerTaxIdentifierTrn?.trim() || '';
    if (trn1 && trn3 && trn1.toUpperCase() !== trn3.toUpperCase()) {
      const issue: CrossSectionIssue = {
        sectionCode: 'A3',
        fieldName: 'sellerTaxIdentifierTrn',
        message: 'Seller Tax Identifier (A3) must match the VAT/TRN number in Section A1.',
      };
      if (isSubmission) {
        errors.push(issue);
      } else {
        warnings.push(issue);
      }
    }
  }

  // 2. A1 VAT registered = Yes requires TRN in A1 and A3
  if (a1?.isVatRegistered) {
    if (!a1.vatRegistrationNumber?.trim()) {
      errors.push({
        sectionCode: 'A1',
        fieldName: 'vatRegistrationNumber',
        message: 'UAE TRN is required in Section A1 when VAT registered.',
      });
    }
    if (a3 && !a3.sellerTaxIdentifierTrn?.trim()) {
      errors.push({
        sectionCode: 'A3',
        fieldName: 'sellerTaxIdentifierTrn',
        message: 'Seller Tax Identifier (TRN) is required in Section A3 when VAT registered.',
      });
    }
  }

  // 3. A3 Legal Name for e-Invoicing should match A1 Legal Name (warning only)
  if (a1 && a3) {
    const name1 = a1.legalName?.trim() || '';
    const name3 = a3.supplierLegalNameForEInvoicing?.trim() || '';
    if (name1 && name3 && name1.toLowerCase() !== name3.toLowerCase()) {
      warnings.push({
        sectionCode: 'A3',
        fieldName: 'supplierLegalNameForEInvoicing',
        message: 'Legal Name for e-Invoicing (A3) does not match Legal Name in Section A1. Please verify.',
      });
    }
  }

  // 4. Section F bank confirmation = Yes requires Section G item 9 uploaded
  if (f?.uaeBankConfirmationAttached?.toLowerCase() === 'yes') {
    if (!uploadedUpper.has('UAE_BANK_CONFIRMATION')) {
      errors.push({
        sectionCode: 'G',
        fieldName: 'UAE_BANK_CONFIRMATION',
        message:
          'UAE Bank Account Confirmation Letter (Section G, item 9) must be uploaded when bank confirmation is marked Yes in Section F.',
      });
    }
  }

  // 5. Section D third-party payment = Yes requires Section G item 11 uploaded
  if (d?.usesThirdPartyPaymentAccounts) {
    if (!uploadedUpper.has('OTHER_SUPPORTING')) {
      errors.push({
        sectionCode: 'G',
        fieldName: 'OTHER_SUPPORTING',
        message:
          'Supporting documentation (Section G, item 11) must be uploaded when third-party payment accounts are used (Section D).',
      });
    }
  }

  // 6. Section E Bank Country UAE with a non-AE IBAN is an error
  if (e?.bankCountry?.trim().toUpperCase() === 'AE') {
    const iban = e.iban?.replace(/\s+/g, '').toUpperCase() || '';
    if (iban && iban !== 'N/A' && !iban.startsWith('AE')) {
      errors.push({
        sectionCode: 'E',
        fieldName: 'iban',
        message: "When Bank Country is UAE, the IBAN must be a UAE IBAN starting with 'AE'.",
      });
    }
  }

  return {
    errors,
    warnings,
    isValid: errors.length === 0,
  };
}
