import axios from 'axios';
import axiosInstance from '../api/axiosInstance';
import {
  AdminApiError,
  type AdminActionResult,
  type AdminDashboardStats,
  type AdminDocumentMetadata,
  type ApproveSupplierPayload,
  type AuditHistoryItem,
  type DocumentReviewPayload,
  type FullDossierResponse,
  type PagedReviewQueueResponse,
  type ReviewQueueQuery,
  type SectionIData,
  type SnapshotDetail,
  type SnapshotSummary,
} from '../types/adminReview';

interface RawAdminError {
  code?: string;
  message?: string;
  errors?: Record<string, string[]>;
  unmetPrerequisites?: string[];
  prerequisites?: string[];
}

function toAdminApiError(err: unknown, fallbackMessage: string): AdminApiError {
  if (err instanceof AdminApiError) return err;
  if (axios.isAxiosError<RawAdminError>(err) && err.response) {
    const { status, data } = err.response;
    return new AdminApiError(data?.message ?? fallbackMessage, {
      statusCode: status,
      code: data?.code,
      errors: data?.errors,
      unmetPrerequisites: data?.unmetPrerequisites ?? data?.prerequisites,
    });
  }
  return new AdminApiError(fallbackMessage);
}

export const adminVerificationService = {
  async getDashboardStats(): Promise<AdminDashboardStats> {
    try {
      const res = await axiosInstance.get<AdminDashboardStats>('/admin/verifications/dashboard-stats');
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to load dashboard statistics.');
    }
  },

  async getSubmittedQueue(query: ReviewQueueQuery = {}): Promise<PagedReviewQueueResponse> {
    try {
      const params: Record<string, string | number> = {};
      if (query.status) params.status = query.status;
      if (query.search) params.search = query.search;
      if (query.submittedFrom) params.submittedFrom = query.submittedFrom;
      if (query.submittedTo) params.submittedTo = query.submittedTo;
      if (query.sortBy) params.sortBy = query.sortBy;
      if (query.sortDirection) params.sortDirection = query.sortDirection;
      if (query.page) params.page = query.page;
      if (query.pageSize) params.pageSize = query.pageSize;

      const res = await axiosInstance.get<PagedReviewQueueResponse>('/admin/verifications/submitted', {
        params,
      });
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to load review queue.');
    }
  },

  async getFullDossier(supplierId: number): Promise<FullDossierResponse> {
    try {
      const res = await axiosInstance.get<FullDossierResponse>(
        `/admin/verifications/${supplierId}/full-dossier`,
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to load supplier dossier.');
    }
  },

  async saveSectionI(supplierId: number, dto: SectionIData): Promise<SectionIData> {
    try {
      const res = await axiosInstance.put<SectionIData>(
        `/admin/verifications/${supplierId}/section-i`,
        dto,
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to save Section I.');
    }
  },

  async requestInfo(supplierId: number, details: string): Promise<AdminActionResult> {
    try {
      const res = await axiosInstance.post<AdminActionResult>(
        `/admin/verifications/${supplierId}/request-info`,
        { details },
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to request additional information.');
    }
  },

  async approve(supplierId: number, payload: ApproveSupplierPayload = {}): Promise<AdminActionResult> {
    try {
      const res = await axiosInstance.post<AdminActionResult>(
        `/admin/verifications/${supplierId}/approve`,
        payload,
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to approve supplier.');
    }
  },

  async reject(supplierId: number, reason: string): Promise<AdminActionResult> {
    try {
      const res = await axiosInstance.post<AdminActionResult>(
        `/admin/verifications/${supplierId}/reject`,
        { reason },
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to reject supplier.');
    }
  },

  async reviewDocument(
    supplierId: number,
    documentId: number,
    payload: DocumentReviewPayload,
  ): Promise<AdminDocumentMetadata> {
    try {
      const res = await axiosInstance.post<AdminDocumentMetadata>(
        `/admin/verifications/${supplierId}/documents/${documentId}/review`,
        payload,
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to update document review status.');
    }
  },

  async getHistory(supplierId: number): Promise<AuditHistoryItem[]> {
    try {
      const res = await axiosInstance.get<AuditHistoryItem[]>(
        `/admin/verifications/${supplierId}/history`,
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to load audit history.');
    }
  },

  async getSnapshots(supplierId: number): Promise<SnapshotSummary[]> {
    try {
      const res = await axiosInstance.get<SnapshotSummary[]>(
        `/admin/verifications/${supplierId}/snapshots`,
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to load submission snapshots.');
    }
  },

  async getSnapshotByVersion(supplierId: number, version: number): Promise<SnapshotDetail> {
    try {
      const res = await axiosInstance.get<SnapshotDetail>(
        `/admin/verifications/${supplierId}/snapshots/${version}`,
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to load snapshot details.');
    }
  },

  async downloadDocument(supplierId: number, documentId: number): Promise<Blob> {
    try {
      const res = await axiosInstance.get<Blob>(
        `/admin/suppliers/${supplierId}/documents/${documentId}/download`,
        { responseType: 'blob' },
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to download document.');
    }
  },

  async downloadSignature(supplierId: number): Promise<Blob> {
    try {
      const res = await axiosInstance.get<Blob>(
        `/admin/suppliers/${supplierId}/signature/download`,
        { responseType: 'blob' },
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to download signature.');
    }
  },

  async downloadCompanyStamp(supplierId: number): Promise<Blob> {
    try {
      const res = await axiosInstance.get<Blob>(
        `/admin/suppliers/${supplierId}/company-stamp/download`,
        { responseType: 'blob' },
      );
      return res.data;
    } catch (err: unknown) {
      throw toAdminApiError(err, 'Failed to download company stamp.');
    }
  },
};

export default adminVerificationService;
