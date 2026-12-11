import axiosInstance from '../api/axiosInstance';
import type { OverallStatus } from '../types/supplierForm';

/** Statuses for which Admin single-supplier Excel export is enabled. */
export const ADMIN_EXPORTABLE_STATUSES: readonly OverallStatus[] = [
  'FormSubmitted',
  'UnderAdminReview',
  'AdditionalInformationRequired',
  'Approved',
  'Rejected',
] as const;

export function canAdminExportStatus(status: OverallStatus | string | undefined | null): boolean {
  if (!status) return false;
  return (ADMIN_EXPORTABLE_STATUSES as readonly string[]).includes(status);
}

export class ExportError extends Error {
  status?: number;
  code?: string;
  retryable: boolean;

  constructor(message: string, options?: { status?: number; code?: string; retryable?: boolean }) {
    super(message);
    this.name = 'ExportError';
    this.status = options?.status;
    this.code = options?.code;
    this.retryable = options?.retryable ?? true;
  }
}

/**
 * Extracts a safe filename from Content-Disposition supporting RFC 5987 (filename*=UTF-8''),
 * quoted (filename="..."), and unquoted (filename=...) forms.
 */
export function parseContentDispositionFileName(
  headerValue: string | undefined | null,
  fallback = 'SupplierKYC.xlsx',
): string {
  if (!headerValue) return fallback;

  // 1. RFC 5987 filename*=UTF-8''encoded-name.xlsx
  const starMatch = /filename\*\s*=\s*(?:UTF-8''|utf-8'')?([^;\r\n]+)/i.exec(headerValue);
  if (starMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(starMatch[1].trim().replace(/^"|"$/g, ''));
      const sanitized = decoded.replace(/[/\\:*?"<>|]/g, '_').trim();
      if (sanitized) return sanitized;
    } catch {
      // fall through to standard filename=
    }
  }

  // 2. Quoted filename="..." or unquoted filename=...
  const plainMatch = /filename\s*=\s*(?:"([^"]+)"|([^;\r\n]+))/i.exec(headerValue);
  const raw = (plainMatch?.[1] ?? plainMatch?.[2] ?? '').trim();
  if (!raw) return fallback;

  const sanitized = raw.replace(/[/\\:*?"<>|]/g, '_').trim();
  return sanitized || fallback;
}

/**
 * Triggers a browser file download using a temporary object URL and anchor element,
 * removing the anchor and revoking the object URL immediately after the click.
 */
export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(objectUrl);
  }
}

async function extractErrorPayload(data: unknown): Promise<{ code?: string; message?: string }> {
  if (!data) return {};
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      const text = await data.text();
      if (!text) return {};
      const parsed = JSON.parse(text) as { code?: string; errorCode?: string; message?: string };
      return { code: parsed.code ?? parsed.errorCode, message: parsed.message };
    } catch {
      return {};
    }
  }
  if (typeof data === 'object') {
    const obj = data as { code?: string; errorCode?: string; message?: string };
    return { code: obj.code ?? obj.errorCode, message: obj.message };
  }
  return {};
}

export async function mapExportError(err: unknown): Promise<ExportError> {
  if (err instanceof ExportError) return err;

  const axiosErr = err as {
    response?: { status?: number; data?: unknown };
    code?: string;
  };

  const status = axiosErr?.response?.status;
  const payload = await extractErrorPayload(axiosErr?.response?.data);
  const apiCode = payload.code;

  if (status === 401) {
    return new ExportError('Your session has expired. Please sign in again.', {
      status: 401,
      code: apiCode,
      retryable: false,
    });
  }

  if (status === 403) {
    return new ExportError('You do not have access to this download.', {
      status: 403,
      code: apiCode,
      retryable: false,
    });
  }

  if (status === 409 || apiCode === 'EXPORT_NOT_AVAILABLE') {
    return new ExportError('This form can be downloaded after the supplier submits it.', {
      status: 409,
      code: apiCode ?? 'EXPORT_NOT_AVAILABLE',
      retryable: false,
    });
  }

  if (status === 429) {
    return new ExportError('Too many downloads. Please wait a minute and try again.', {
      status: 429,
      code: apiCode ?? 'RATE_LIMITED',
      retryable: true,
    });
  }

  if (!status) {
    return new ExportError('Network error while downloading the file. Please try again.', {
      code: 'NETWORK_ERROR',
      retryable: true,
    });
  }

  return new ExportError('Unable to download the file right now. Please try again.', {
    status,
    code: apiCode,
    retryable: true,
  });
}

const FALLBACK_FILE_NAME = 'SupplierKYC.xlsx';

export const exportService = {
  /** Supplier downloads their own KYC form as a single-sheet Excel workbook (draft or submitted). */
  async downloadSupplierExcel(): Promise<string> {
    try {
      const response = await axiosInstance.get<Blob>('/supplier/export/excel', {
        responseType: 'blob',
      });
      const disposition = response.headers?.['content-disposition'] as string | undefined;
      const fileName = parseContentDispositionFileName(disposition, FALLBACK_FILE_NAME);
      triggerBlobDownload(response.data, fileName);
      return fileName;
    } catch (err: unknown) {
      throw await mapExportError(err);
    }
  },

  /** Admin downloads a submitted supplier's KYC dossier as Excel (KYC Form + Section I (Admin)). */
  async downloadAdminSupplierExcel(supplierId: number): Promise<string> {
    try {
      const response = await axiosInstance.get<Blob>(
        `/admin/verifications/${supplierId}/export/excel`,
        { responseType: 'blob' },
      );
      const disposition = response.headers?.['content-disposition'] as string | undefined;
      const fileName = parseContentDispositionFileName(disposition, FALLBACK_FILE_NAME);
      triggerBlobDownload(response.data, fileName);
      return fileName;
    } catch (err: unknown) {
      throw await mapExportError(err);
    }
  },
};

export default exportService;
