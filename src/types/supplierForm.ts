import type { CrossSectionIssueItem, MissingDocument, SubmissionReport } from './submission';

export const SECTION_CODES = ['HEADER', 'A1', 'A2', 'A3', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export type SectionCode = (typeof SECTION_CODES)[number];

export type SectionStatus = 'NotStarted' | 'Saved' | 'Completed';

/** Display-only states used by badges (Incomplete / Unsaved are client-side). */
export type SectionDisplayStatus = SectionStatus | 'Incomplete' | 'Unsaved';

export type OverallStatus =
  | 'Draft'
  | 'FormCompleted'
  | 'FormSubmitted'
  | 'UnderAdminReview'
  | 'AdditionalInformationRequired'
  | 'Approved'
  | 'Rejected';

export interface SectionInfo {
  sectionCode: SectionCode;
  title: string;
  status: SectionStatus;
  lastSavedAt: string | null;
}

export interface MissingSection {
  sectionCode: SectionCode;
  title: string;
}

export interface FormStatusResponse {
  overallStatus: OverallStatus;
  completionPercent: number;
  completedCount: number;
  totalSections: number;
  canSubmit: boolean;
  missingSections: MissingSection[];
  sections: SectionInfo[];
  adminRemarks: string | null;
  submissionReference?: string | null;
  submittedAt?: string | null;
  missingDocuments?: MissingDocument[];
  crossSectionErrors?: CrossSectionIssueItem[];
  warnings?: CrossSectionIssueItem[];
  report?: SubmissionReport | null;
}

export interface FormSkeletonResponse {
  supplierCode: string;
  supplierName: string;
  username: string;
  lastLoginAt: string | null;
  recipientCustomer: string;
  overallStatus: OverallStatus;
  isLocked: boolean;
  submissionReference?: string | null;
  submittedAt?: string | null;
  adminRemarks?: string | null;
  sections: SectionInfo[];
  data?: {
    declaration?: {
      hasSignature?: boolean;
      hasCompanyStamp?: boolean;
    } | null;
  } | null;
}

export const isSectionCode = (value: string): value is SectionCode =>
  (SECTION_CODES as readonly string[]).includes(value);
