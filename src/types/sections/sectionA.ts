import { z } from 'zod';
import {
  validateCountryCode,
  validateCurrency,
  validateDeclarationDate,
  validateEmail,
  validateFreeText,
  validateIban,
  validateLicenceExpiryDate,
  validateLicenceIssueDate,
  validatePhone,
  validateSwift,
  validateTransactionValue,
  validateTrn,
  validateTrnRequired,
  validateWebsite,
} from '../../utils/validation';

export interface BaseSectionModel {
  updatedAt?: string | null;
  warnings?: Record<string, string[]>;
}

function requiredText(label: string, maxLength: number) {
  return z
    .string()
    .superRefine((val, ctx) => {
      const msg = validateFreeText(val, label, maxLength, true);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    });
}

function optionalText(label: string, maxLength: number) {
  return z
    .string()
    .nullable()
    .optional()
    .superRefine((val, ctx) => {
      const msg = validateFreeText(val, label, maxLength, false);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    });
}

// ─── Header ─────────────────────────────────────────────────────────────────

export const headerSectionSchema = z.object({
  supplierName: requiredText('Supplier name', 200),
  dateSubmitted: z.string().nullable().optional(),
  recipientCustomer: z.string().default('Safari Hypermarket LLC'),
  supplierReferenceCode: optionalText('Supplier reference / vendor code', 100),
  updatedAt: z.string().nullable().optional(),
  warnings: z.record(z.string(), z.array(z.string())).optional(),
});

export type HeaderSectionFormValues = z.infer<typeof headerSectionSchema>;

// ─── Section A1 ─────────────────────────────────────────────────────────────

export const sectionA1Schema = z
  .object({
    legalName: requiredText('Legal Name', 250),
    tradingNameDiffers: z.boolean().default(false),
    tradingName: optionalText('Trading Name', 250),
    legalForm: requiredText('Legal Form', 100),
    countryOfIncorporation: requiredText('Country of Incorporation', 100),
    tradeLicenceNumber: requiredText('Trade / Commercial Licence Number', 100),
    licenceIssuingAuthority: requiredText('Licence Issuing Authority', 200),
    licenceIssueDate: z.string().superRefine((val, ctx) => {
      const msg = validateLicenceIssueDate(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    licenceExpiryDate: z.string().min(1, 'Licence Expiry Date is required.'),
    certificateOfIncorporationNumber: optionalText('Certificate of Incorporation Number', 100),
    corporateTaxNumber: requiredText('Corporate Tax Registration / Tax Identification Number', 100),
    isVatRegistered: z.boolean().default(false),
    vatRegistrationNumber: z.string().nullable().optional(),
    website: z.string().superRefine((val, ctx) => {
      const msg = validateWebsite(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    mainTelephoneNumber: z.string().superRefine((val, ctx) => {
      const msg = validatePhone(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    generalEmailAddress: z.string().superRefine((val, ctx) => {
      const msg = validateEmail(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    updatedAt: z.string().nullable().optional(),
    warnings: z.record(z.string(), z.array(z.string())).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tradingNameDiffers && (!data.tradingName || data.tradingName.trim() === '')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tradingName'],
        message: 'Trading Name is required when it differs from Legal Name.',
      });
    }
    if (data.isVatRegistered) {
      const trnMsg = validateTrnRequired(data.vatRegistrationNumber);
      if (trnMsg) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['vatRegistrationNumber'],
          message: trnMsg,
        });
      }
    } else if (data.vatRegistrationNumber && data.vatRegistrationNumber.trim() !== '') {
      const trnMsg = validateTrn(data.vatRegistrationNumber);
      if (trnMsg) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['vatRegistrationNumber'],
          message: trnMsg,
        });
      }
    }

    const expMsg = validateLicenceExpiryDate(data.licenceIssueDate, data.licenceExpiryDate);
    if (expMsg) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['licenceExpiryDate'],
        message: expMsg,
      });
    }
  });

export type SectionA1FormValues = z.infer<typeof sectionA1Schema>;

// ─── Section A2 ─────────────────────────────────────────────────────────────

export const sectionA2Schema = z
  .object({
    isActualSameAsRegistered: z.boolean().default(true),
    registeredAddress: requiredText('Registered Address', 500),
    actualPlaceOfBusiness: z.string().default(''),
    addressLine1: requiredText('Address Line 1', 250),
    addressLine2: optionalText('Address Line 2', 250),
    city: requiredText('City', 100),
    emirateStateProvince: requiredText('Emirate / State / Province', 100),
    country: requiredText('Country', 100),
    postalCode: optionalText('Postal Code', 20),
    poBox: optionalText('PO Box', 20),
    updatedAt: z.string().nullable().optional(),
    warnings: z.record(z.string(), z.array(z.string())).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.isActualSameAsRegistered) {
      const msg =
        !data.actualPlaceOfBusiness || data.actualPlaceOfBusiness.trim() === ''
          ? 'Actual Place of Business is required when different from Registered Address.'
          : validateFreeText(data.actualPlaceOfBusiness, 'Actual Place of Business', 500, true);
      if (msg) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['actualPlaceOfBusiness'],
          message: msg,
        });
      }
    }
  });

export type SectionA2FormValues = z.infer<typeof sectionA2Schema>;

// ─── Section A3 ─────────────────────────────────────────────────────────────

export const sectionA3Schema = z
  .object({
    supplierLegalNameForEInvoicing: requiredText('Supplier Legal Name for e-Invoicing', 250),
    sellerTaxIdentifierTrn: z
      .string()
      .nullable()
      .optional()
      .superRefine((val, ctx) => {
        if (val && val.trim() !== '') {
          const msg = validateTrn(val);
          if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
        }
      }),
    sellerElectronicAddress: optionalText('Seller Electronic Address', 200),
    electronicAddressSchemeId: optionalText('Electronic Address Scheme Identifier', 50),
    legalRegistrationIdentifier: requiredText('Legal Registration Identifier', 100),
    legalRegistrationIdentifierType: requiredText('Legal Registration Identifier Type', 100),
    countryCode: z.string().superRefine((val, ctx) => {
      const msg = validateCountryCode(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    emirateSubdivisionCode: optionalText('Emirate Subdivision Code', 20),
    preferredEInvoicingContactEmail: z.string().superRefine((val, ctx) => {
      const msg = validateEmail(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    erpAccountingSystemUsed: optionalText('ERP / Accounting System Used', 150),
    eInvoicingServiceProvider: optionalText('e-Invoicing Service Provider', 200),
    isPeppolIdAvailable: z.boolean().default(false),
    peppolIdEndpointDetails: optionalText('Peppol ID Details', 250),
    updatedAt: z.string().nullable().optional(),
    warnings: z.record(z.string(), z.array(z.string())).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.sellerElectronicAddress && data.sellerElectronicAddress.trim() !== '') {
      if (!data.electronicAddressSchemeId || data.electronicAddressSchemeId.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['electronicAddressSchemeId'],
          message: 'Electronic Address Scheme Identifier is required when Seller Electronic Address is provided.',
        });
      }
    }
    if (data.countryCode?.trim().toUpperCase() === 'AE') {
      if (!data.emirateSubdivisionCode || data.emirateSubdivisionCode.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['emirateSubdivisionCode'],
          message: 'Emirate / Country Subdivision Code is required when Country Code is AE.',
        });
      }
    }
    if (data.isPeppolIdAvailable) {
      if (!data.peppolIdEndpointDetails || data.peppolIdEndpointDetails.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['peppolIdEndpointDetails'],
          message: 'Peppol ID / Endpoint Details are required when Peppol ID is available.',
        });
      }
    }
  });

export type SectionA3FormValues = z.infer<typeof sectionA3Schema>;

// ─── Section B: Authorised Representatives ──────────────────────────────────

const MANDATORY_REP_ROLES = new Set([
  'CompanyHeadCeo',
  'SalesManager',
  'SalesSupervisor',
  'SalesMan',
]);

export const representativeItemSchema = z
  .object({
    id: z.number().nullable().optional(),
    roleType: z.string(),
    name: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    isMandatory: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    const mandatory = data.isMandatory || MANDATORY_REP_ROLES.has(data.roleType);
    if (mandatory) {
      const nameMsg = validateFreeText(data.name, 'Representative name', 200, true);
      if (nameMsg) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['name'], message: nameMsg });
      const emailMsg = validateEmail(data.email);
      if (emailMsg) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['email'], message: emailMsg });
      const phoneMsg = validatePhone(data.phone);
      if (phoneMsg) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: phoneMsg });
    } else {
      const nameMsg = validateFreeText(data.name, 'Representative name', 200, false);
      if (nameMsg) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['name'], message: nameMsg });
      if (data.email && data.email.trim() !== '') {
        const emailMsg = validateEmail(data.email);
        if (emailMsg) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['email'], message: emailMsg });
      }
      if (data.phone && data.phone.trim() !== '') {
        const phoneMsg = validatePhone(data.phone);
        if (phoneMsg) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: phoneMsg });
      }
    }
  });

export const sectionBSchema = z.object({
  representatives: z.array(representativeItemSchema),
  updatedAt: z.string().nullable().optional(),
  warnings: z.record(z.string(), z.array(z.string())).optional(),
});

export type SectionBFormValues = z.infer<typeof sectionBSchema>;

// ─── Section C: Risk Information ────────────────────────────────────────────

export const sectionCSchema = z
  .object({
    isActualPlaceCompatible: z.boolean().default(true),
    actualPlaceCompatibleDetails: optionalText('Details', 500),
    canBeVerified: z.boolean().default(true),
    canBeVerifiedDetails: optionalText('Details', 500),
    changedAddressMoreThanTwice: z.boolean().default(false),
    changedAddressDetails: optionalText('Details', 500),
    changedKeyEmployeesMoreThanTwice: z.boolean().default(false),
    changedKeyEmployeesDetails: optionalText('Details', 500),
    disproportionateTransactions: z.boolean().default(false),
    disproportionateTransactionsDetails: optionalText('Details', 500),
    commercialExplanation: optionalText('Commercial Explanation', 1000),
    updatedAt: z.string().nullable().optional(),
    warnings: z.record(z.string(), z.array(z.string())).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.isActualPlaceCompatible && !data.actualPlaceCompatibleDetails?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['actualPlaceCompatibleDetails'],
        message: 'Details are required when the actual place is not compatible.',
      });
    }
    if (!data.canBeVerified && !data.canBeVerifiedDetails?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['canBeVerifiedDetails'],
        message: 'Details are required when business activities cannot be verified.',
      });
    }
    if (data.changedAddressMoreThanTwice && !data.changedAddressDetails?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['changedAddressDetails'],
        message: 'Details are required when address changed more than twice.',
      });
    }
    if (data.changedKeyEmployeesMoreThanTwice && !data.changedKeyEmployeesDetails?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['changedKeyEmployeesDetails'],
        message: 'Details are required when key employees changed more than twice.',
      });
    }
    if (data.disproportionateTransactions && !data.disproportionateTransactionsDetails?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['disproportionateTransactionsDetails'],
        message: 'Details are required when disproportionate transactions are present.',
      });
    }

    const hasTrigger =
      !data.isActualPlaceCompatible ||
      !data.canBeVerified ||
      data.changedAddressMoreThanTwice ||
      data.changedKeyEmployeesMoreThanTwice ||
      data.disproportionateTransactions;

    if (hasTrigger && !data.commercialExplanation?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['commercialExplanation'],
        message: 'Commercial Explanation is required when any risk trigger is present.',
      });
    }
  });

export type SectionCFormValues = z.infer<typeof sectionCSchema>;

// ─── Section D: Business Profile ────────────────────────────────────────────

export const sectionDSchema = z
  .object({
    natureOfBusiness: requiredText('Nature of Business', 500),
    mainProductsServices: requiredText('Main Products / Services', 500),
    mainBusinessActivities: requiredText('Main Business Activities', 500),
    expectedAnnualTransactionValue: z.number().superRefine((val, ctx) => {
      const msg = validateTransactionValue(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    expectedTransactionFrequency: requiredText('Expected Transaction Frequency', 100),
    currencyNormallyUsed: z.string().superRefine((val, ctx) => {
      const msg = validateCurrency(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    mainCountriesOfOperation: requiredText('Main Countries of Operation', 300),
    actsAsIntermediary: z.boolean().default(false),
    intermediaryCommercialReason: optionalText('Intermediary Commercial Reason', 1000),
    usesThirdPartyPaymentAccounts: z.boolean().default(false),
    thirdPartyPaymentExplanation: optionalText('Third-Party Payment Explanation', 1000),
    updatedAt: z.string().nullable().optional(),
    warnings: z.record(z.string(), z.array(z.string())).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.actsAsIntermediary && !data.intermediaryCommercialReason?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['intermediaryCommercialReason'],
        message: 'Intermediary Commercial Reason is required when acting as intermediary.',
      });
    }
    if (data.usesThirdPartyPaymentAccounts && !data.thirdPartyPaymentExplanation?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['thirdPartyPaymentExplanation'],
        message: 'Third-Party Payment Explanation is required when using third-party payment accounts.',
      });
    }
  });

export type SectionDFormValues = z.infer<typeof sectionDSchema>;

// ─── Section E: Bank Information ────────────────────────────────────────────

export const sectionESchema = z
  .object({
    bankName: requiredText('Bank Name', 200),
    bankCountry: z.string().superRefine((val, ctx) => {
      const msg = validateCountryCode(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    accountHolderName: requiredText('Account Holder Name', 250),
    iban: z.string().min(1, 'IBAN is required.'),
    accountNumber: optionalText('Account Number', 50),
    swiftBic: z.string().superRefine((val, ctx) => {
      const msg = validateSwift(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    currency: z.string().superRefine((val, ctx) => {
      const msg = validateCurrency(val);
      if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }),
    belongsToSupplierForBusiness: z.boolean().default(true),
    updatedAt: z.string().nullable().optional(),
    warnings: z.record(z.string(), z.array(z.string())).optional(),
  })
  .superRefine((data, ctx) => {
    const ibanMsg = validateIban(data.iban, data.bankCountry, data.accountNumber);
    if (ibanMsg) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['iban'],
        message: ibanMsg,
      });
    }
  });

export type SectionEFormValues = z.infer<typeof sectionESchema>;

// ─── Section F: Enhanced Verification ───────────────────────────────────────

const yesNoNaEnum = z.enum(['Yes', 'No', 'NotApplicable', 'ToBeAssessedByRecipient']);

export const sectionFSchema = z.object({
  threshold375kMet: yesNoNaEnum,
  uaeBankConfirmationAttached: yesNoNaEnum,
  publicWebsiteAvailable: yesNoNaEnum,
  clientReferencesAvailable: yesNoNaEnum,
  publicInfoReviewed: yesNoNaEnum,
  adverseInfoIdentified: yesNoNaEnum,
  updatedAt: z.string().nullable().optional(),
  warnings: z.record(z.string(), z.array(z.string())).optional(),
});

export type SectionFFormValues = z.infer<typeof sectionFSchema>;

// ─── Section H: Declaration ─────────────────────────────────────────────────

export const sectionHSchema = z.object({
  confirmTrueAccurate: z.boolean().refine((v) => v === true, {
    message: 'You must confirm that the information is true and accurate.',
  }),
  undertakeNotifyChanges: z.boolean().refine((v) => v === true, {
    message: 'You must undertake to notify changes.',
  }),
  understandComplianceUse: z.boolean().refine((v) => v === true, {
    message: 'You must confirm that you understand the compliance use.',
  }),
  authorisedSignatoryName: requiredText('Authorised Signatory Name', 200),
  designation: requiredText('Designation', 150),
  declarationDate: z.string().superRefine((val, ctx) => {
    const msg = validateDeclarationDate(val);
    if (msg) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
  }),
  updatedAt: z.string().nullable().optional(),
  warnings: z.record(z.string(), z.array(z.string())).optional(),
});

export type SectionHFormValues = z.infer<typeof sectionHSchema>;
