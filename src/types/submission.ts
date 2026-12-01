import type { OverallStatus, SectionCode } from './supplierForm';

export interface SectionValidationError {
  field: string;
  message: string;
}

export interface SectionReport {
  sectionCode: SectionCode;
  title: string;
  isComplete: boolean;
  errors: SectionValidationError[];
}

export interface MissingDocument {
  code: string;
  title: string;
}

export interface CrossSectionIssueItem {
  section?: string;
  field: string;
  message: string;
  severity?: string;
}

export interface SubmissionReport {
  canSubmit: boolean;
  sections: SectionReport[];
  missingDocuments: MissingDocument[];
  crossSectionErrors: CrossSectionIssueItem[];
  warnings: CrossSectionIssueItem[];
}

export interface SubmitResponse {
  submissionReference: string;
  submittedAt: string;
  status: OverallStatus | string;
}

export type SubmitFormErrorKind = 'validation' | 'conflict' | 'network';

export class SubmitFormError extends Error {
  readonly kind: SubmitFormErrorKind;
  readonly statusCode?: number;
  readonly code?: string;
  readonly report?: SubmissionReport;

  constructor(
    kind: SubmitFormErrorKind,
    message: string,
    options?: {
      statusCode?: number;
      code?: string;
      report?: SubmissionReport;
    },
  ) {
    super(message);
    this.name = 'SubmitFormError';
    this.kind = kind;
    this.statusCode = options?.statusCode;
    this.code = options?.code;
    this.report = options?.report;
  }
}

export const DECLARATION_STATEMENTS = [
  '1. We confirm that the information and documents provided in this form are true, accurate, complete, and current to the best of our knowledge.',
  '2. We undertake to notify the recipient of any material change to our legal status, tax registration, business address, authorised representatives, banking details, or other information provided in this form.',
  '3. We understand that the information may be used for supplier onboarding, VAT compliance, supplier verification, e-Invoicing readiness, internal controls, and regulatory compliance.',
] as const;
