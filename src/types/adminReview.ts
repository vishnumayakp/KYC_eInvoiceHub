import type { OverallStatus } from './supplierForm';

export const ATTENTION_DAYS_THRESHOLD = 3;

export const APPROVAL_PREREQUISITE_KEYS = [
  'StandardVerificationCompleted',
  'TradeLicenceVerified',
  'BankDetailsVerified',
] as const;

export type RiskSeverity = 'High' | 'Medium' | 'Low';
export type TriStateValue = 'Yes' | 'No' | 'NA';

export interface AdminDashboardStats {
  total: number;
  active: number;
  pendingSubmissions: number;
  underReview: number;
  approved: number;
  additionalInfoRequired: number;
  rejected: number;
  neverLoggedIn: number;
  oldestPendingDays: number;
}

export interface ReviewQueueQuery {
  status?: string;
  search?: string;
  submittedFrom?: string;
  submittedTo?: string;
  sortBy?: 'submittedAt' | 'supplierCode' | 'status';
  sortDirection?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface ReviewQueueItem {
  supplierId: number;
  supplierCode: string;
  supplierName: string;
  status: OverallStatus;
  submissionReference: string | null;
  submittedAt: string | null;
  daysWaiting: number;
  riskFlagCount: number;
}

export interface PagedReviewQueueResponse {
  items: ReviewQueueItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface RiskFlag {
  code: string;
  severity: RiskSeverity;
  message: string;
  relatedSection: string;
}

export interface SectionIData {
  supplierCategory: string | null;
  standardVerificationCompleted: boolean;
  enhancedVerificationRequired: boolean;
  tradeLicenceVerified: boolean;
  trnVerified: TriStateValue;
  addressVerified: boolean;
  authorisedRepresentativeVerified: boolean;
  bankDetailsVerified: boolean;
  supportingDocumentsComplete: boolean;
  publicSourceReviewCompleted: TriStateValue;
  supplierApproved: boolean;
  additionalInformationRequired: boolean;
  additionalInformationDetails: string | null;
  referredForTaxComplianceReview: boolean;
  preparedBy: string | null;
  reviewedBy: string | null;
  approvedBy: string | null;
  date: string | null;
  nextReviewDate: string | null;
  version: string;
  lastSavedByAdmin: string | null;
  updatedAt: string | null;
}

export interface AdminDocumentMetadata {
  documentId: number;
  documentTypeCode: string;
  title: string;
  requirementStatus: string;
  isRequiredNow: boolean;
  originalFileName: string | null;
  contentType: string | null;
  fileSizeBytes: number | null;
  uploadStatus: 'Pending' | 'Uploaded' | 'Verified' | 'Rejected' | string;
  uploadedAt: string | null;
  reviewNote: string | null;
}

export interface AdminDeclarationData {
  confirmTrueAccurate: boolean;
  undertakeNotifyChanges: boolean;
  understandComplianceUse: boolean;
  authorisedSignatoryName: string;
  designation: string;
  declarationDate: string | null;
  hasSignature: boolean;
  hasCompanyStamp: boolean;
}

export interface DossierHeaderData {
  supplierName: string;
  dateSubmitted: string | null;
  recipientCustomer: string;
  supplierReferenceCode: string | null;
  updatedAt: string | null;
}

export interface DossierSectionA1 {
  legalName: string;
  tradingNameDiffers: boolean;
  tradingName: string | null;
  legalForm: string;
  countryOfIncorporation: string;
  tradeLicenceNumber: string;
  licenceIssuingAuthority: string;
  licenceIssueDate: string | null;
  licenceExpiryDate: string | null;
  certificateOfIncorporationNumber: string | null;
  corporateTaxNumber: string | null;
  isVatRegistered: boolean;
  vatRegistrationNumber: string | null;
  website: string | null;
  mainTelephoneNumber: string;
  generalEmailAddress: string;
  updatedAt: string | null;
}

export interface DossierSectionA2 {
  isActualSameAsRegistered: boolean;
  registeredAddress: string;
  actualPlaceOfBusiness: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  emirateStateProvince: string;
  country: string;
  postalCode: string | null;
  poBox: string | null;
  updatedAt: string | null;
}

export interface DossierSectionA3 {
  supplierLegalNameForEInvoicing: string;
  sellerTaxIdentifierTrn: string;
  sellerElectronicAddress: string;
  electronicAddressSchemeId: string | null;
  legalRegistrationIdentifier: string;
  legalRegistrationIdentifierType: string;
  countryCode: string;
  emirateSubdivisionCode: string | null;
  preferredEInvoicingContactEmail: string;
  erpAccountingSystemUsed: string;
  eInvoicingServiceProvider: string | null;
  isPeppolIdAvailable: boolean;
  peppolIdEndpointDetails: string | null;
  updatedAt: string | null;
}

export interface DossierRepresentative {
  id: number;
  roleType: string;
  name: string;
  email: string;
  phone: string;
  isMandatory: boolean;
}

export interface DossierSectionB {
  representatives: DossierRepresentative[];
}

export interface DossierSectionC {
  isActualPlaceCompatible: boolean;
  actualPlaceCompatibleDetails: string | null;
  canBeVerified: boolean;
  canBeVerifiedDetails: string | null;
  changedAddressMoreThanTwice: boolean;
  changedAddressDetails: string | null;
  changedKeyEmployeesMoreThanTwice: boolean;
  changedKeyEmployeesDetails: string | null;
  disproportionateTransactions: boolean;
  disproportionateTransactionsDetails: string | null;
  commercialExplanation: string | null;
  updatedAt: string | null;
}

export interface DossierSectionD {
  natureOfBusiness: string;
  mainProductsServices: string;
  mainBusinessActivities: string;
  expectedAnnualTransactionValue: number | null;
  expectedTransactionFrequency: string;
  currencyNormallyUsed: string;
  mainCountriesOfOperation: string;
  actsAsIntermediary: boolean;
  intermediaryCommercialReason: string | null;
  usesThirdPartyPaymentAccounts: boolean;
  thirdPartyPaymentExplanation: string | null;
  updatedAt: string | null;
}

export interface DossierSectionE {
  bankName: string;
  bankCountry: string;
  accountHolderName: string;
  iban: string;
  accountNumber: string | null;
  swiftBic: string | null;
  currency: string;
  belongsToSupplierForBusiness: boolean;
  updatedAt: string | null;
}

export interface DossierSectionF {
  threshold375kMet: string;
  uaeBankConfirmationAttached: string;
  publicWebsiteAvailable: string;
  clientReferencesAvailable: string;
  publicInfoReviewed: string;
  adverseInfoIdentified: string;
  updatedAt: string | null;
}

export interface FullDossierResponse {
  supplierId: number;
  supplierCode: string;
  supplierName: string;
  username: string;
  email: string | null;
  status: OverallStatus;
  statusTransitionedToUnderReview: boolean;
  submissionReference: string | null;
  submittedAt: string | null;
  reviewStartedAt: string | null;
  daysWaiting: number;
  rejectionReason: string | null;
  isReadOnly: boolean;
  header: DossierHeaderData | null;
  sectionA1: DossierSectionA1 | null;
  sectionA2: DossierSectionA2 | null;
  sectionA3: DossierSectionA3 | null;
  sectionB: DossierSectionB | null;
  sectionC: DossierSectionC | null;
  sectionD: DossierSectionD | null;
  sectionE: DossierSectionE | null;
  sectionF: DossierSectionF | null;
  documents: AdminDocumentMetadata[];
  declaration: AdminDeclarationData | null;
  sectionI: SectionIData;
  riskFlags: RiskFlag[];
}

export interface ApproveSupplierPayload {
  approvedBy?: string;
  nextReviewDate?: string;
}

export interface DocumentReviewPayload {
  decision: 'Verified' | 'Rejected';
  note?: string;
}

export interface AuditHistoryItem {
  id: number;
  action: string;
  previousStatus: string;
  newStatus: string;
  performedByRole: string;
  performedByUserId: number;
  performedByUsername: string | null;
  remarks: string | null;
  createdAt: string;
}

export interface SnapshotSummary {
  id: number;
  version: number;
  submissionReference: string;
  submittedAt: string;
  dataHash: string;
}

export interface SnapshotDetail extends SnapshotSummary {
  supplierId: number;
  dataJson: string;
}

export interface AdminActionResult {
  supplierId: number;
  previousStatus: string;
  newStatus: OverallStatus;
  actionedAt: string;
}

export class AdminApiError extends Error {
  readonly statusCode?: number;
  readonly code?: string;
  readonly errors?: Record<string, string[]>;
  readonly unmetPrerequisites?: string[];

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      code?: string;
      errors?: Record<string, string[]>;
      unmetPrerequisites?: string[];
    },
  ) {
    super(message);
    this.name = 'AdminApiError';
    this.statusCode = options?.statusCode;
    this.code = options?.code;
    this.errors = options?.errors;
    this.unmetPrerequisites = options?.unmetPrerequisites;
  }
}

export interface AdminActionAvailability {
  canRequestInfo: boolean;
  canApprove: boolean;
  canReject: boolean;
  canEditSectionI: boolean;
  isTerminal: boolean;
  requestInfoReason: string;
  approveReason: string;
  rejectReason: string;
}

/** Mirrors backend VerificationStatusMachine.cs to enable/disable admin action buttons with clear reasons. */
export function getAdminActionAvailability(status: OverallStatus): AdminActionAvailability {
  const isTerminal = status === 'Approved' || status === 'Rejected';
  const isUnderReview = status === 'UnderAdminReview';
  const canEditSectionI = status === 'UnderAdminReview' || status === 'AdditionalInformationRequired';

  const disabledReason = (action: string): string => {
    if (status === 'Approved') return `Cannot ${action}: supplier is already approved (final state).`;
    if (status === 'Rejected') return `Cannot ${action}: supplier is already rejected (final state).`;
    if (status === 'AdditionalInformationRequired') {
      return `Cannot ${action}: waiting for supplier to resubmit updated information.`;
    }
    if (status === 'Draft' || status === 'FormCompleted') {
      return `Cannot ${action}: supplier has not submitted the form yet.`;
    }
    return `Available only when status is Under Admin Review.`;
  };

  return {
    canRequestInfo: isUnderReview,
    canApprove: isUnderReview,
    canReject: isUnderReview,
    canEditSectionI,
    isTerminal,
    requestInfoReason: isUnderReview
      ? 'Request additional information and unlock the supplier form'
      : disabledReason('request information'),
    approveReason: isUnderReview
      ? 'Approve this supplier after completing required checks'
      : disabledReason('approve'),
    rejectReason: isUnderReview
      ? 'Permanently reject this supplier submission'
      : disabledReason('reject'),
  };
}
