export interface DocumentMetadata {
  id: number;
  documentTypeCode: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  uploadStatus: string;
  uploadedAt: string | null;
}

export interface DocumentChecklistItem {
  itemNumber: number;
  code: string;
  title: string;
  hint: string;
  requirement: 'Required' | 'Conditional' | 'Optional' | string;
  isRequiredNow: boolean;
  document: DocumentMetadata | null;
}

export interface SectionGResponse {
  totalItems: number;
  requiredCount: number;
  uploadedRequiredCount: number;
  allRequiredUploaded: boolean;
  items: DocumentChecklistItem[];
}
