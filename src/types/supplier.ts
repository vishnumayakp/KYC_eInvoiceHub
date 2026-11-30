export type OverallStatus =
  | 'Draft'
  | 'FormCompleted'
  | 'FormSubmitted'
  | 'UnderAdminReview'
  | 'AdditionalInformationRequired'
  | 'Approved'
  | 'Rejected';

export type CredentialsEmailStatus = 'NotProvided' | 'Sent' | 'Failed';

export interface SupplierListItem {
  supplierId: number;
  supplierCode: string;
  username: string;
  email: string | null;
  overallStatus: OverallStatus | string;
  credentialsEmailStatus: CredentialsEmailStatus | string;
  isActive: boolean;
  isDefaultPassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface SupplierDetail {
  supplierId: number;
  supplierCode: string;
  username: string;
  email: string | null;
  overallStatus: OverallStatus | string;
  credentialsEmailStatus: CredentialsEmailStatus | string;
  isActive: boolean;
  isDefaultPassword: boolean;
  lastLoginAt: string | null;
  tempPasswordExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdByAdminId: number | null;
  createdByAdminUsername: string | null;
}

export interface CreateSupplierRequest {
  supplierCode: string;
  username: string;
  email?: string | null;
}

export interface CreatedCredentials {
  supplierCode: string;
  username: string;
  email: string | null;
  temporaryPassword: string;
  emailStatus: CredentialsEmailStatus | string;
}

export interface UpdateSupplierRequest {
  username: string;
  email?: string | null;
}

export interface SupplierPagedResult {
  items: SupplierListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ImportFailedRow {
  rowNumber: number;
  supplierCode: string;
  reason: string;
}

export interface ImportSummary {
  totalRows: number;
  createdCount: number;
  failedCount: number;
  created: CreatedCredentials[];
  failed: ImportFailedRow[];
}

export interface ExportCredentialItem {
  supplierCode: string;
  username: string;
  email: string | null;
  temporaryPassword: string;
  emailStatus: string;
}
