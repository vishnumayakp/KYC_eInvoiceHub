import axiosInstance from '../api/axiosInstance';
import type {
  HeaderSectionFormValues,
  SectionA1FormValues,
  SectionA2FormValues,
  SectionA3FormValues,
  SectionBFormValues,
  SectionCFormValues,
  SectionDFormValues,
  SectionEFormValues,
  SectionFFormValues,
  SectionHFormValues,
} from '../types/sections/sectionA';
import type { DocumentMetadata, SectionGResponse } from '../types/sections/sectionG';

export type { DocumentMetadata, DocumentChecklistItem, SectionGResponse } from '../types/sections/sectionG';

export const supplierSectionService = {
  // Header
  async getHeader(): Promise<HeaderSectionFormValues> {
    const res = await axiosInstance.get<HeaderSectionFormValues>('/supplier/form/header');
    return res.data;
  },
  async saveHeader(data: HeaderSectionFormValues): Promise<HeaderSectionFormValues> {
    const res = await axiosInstance.put<HeaderSectionFormValues>('/supplier/form/header', data);
    return res.data;
  },

  // Section A1
  async getSectionA1(): Promise<SectionA1FormValues> {
    const res = await axiosInstance.get<SectionA1FormValues>('/supplier/form/section-a1');
    return res.data;
  },
  async saveSectionA1(data: SectionA1FormValues): Promise<SectionA1FormValues> {
    const res = await axiosInstance.put<SectionA1FormValues>('/supplier/form/section-a1', data);
    return res.data;
  },

  // Section A2
  async getSectionA2(): Promise<SectionA2FormValues> {
    const res = await axiosInstance.get<SectionA2FormValues>('/supplier/form/section-a2');
    return res.data;
  },
  async saveSectionA2(data: SectionA2FormValues): Promise<SectionA2FormValues> {
    const res = await axiosInstance.put<SectionA2FormValues>('/supplier/form/section-a2', data);
    return res.data;
  },

  // Section A3
  async getSectionA3(): Promise<SectionA3FormValues> {
    const res = await axiosInstance.get<SectionA3FormValues>('/supplier/form/section-a3');
    return res.data;
  },
  async saveSectionA3(data: SectionA3FormValues): Promise<SectionA3FormValues> {
    const res = await axiosInstance.put<SectionA3FormValues>('/supplier/form/section-a3', data);
    return res.data;
  },

  // Section B
  async getSectionB(): Promise<SectionBFormValues> {
    const res = await axiosInstance.get<SectionBFormValues>('/supplier/form/section-b');
    return res.data;
  },
  async saveSectionB(data: SectionBFormValues): Promise<SectionBFormValues> {
    const res = await axiosInstance.put<SectionBFormValues>('/supplier/form/section-b', data);
    return res.data;
  },

  // Section C
  async getSectionC(): Promise<SectionCFormValues> {
    const res = await axiosInstance.get<SectionCFormValues>('/supplier/form/section-c');
    return res.data;
  },
  async saveSectionC(data: SectionCFormValues): Promise<SectionCFormValues> {
    const res = await axiosInstance.put<SectionCFormValues>('/supplier/form/section-c', data);
    return res.data;
  },

  // Section D
  async getSectionD(): Promise<SectionDFormValues> {
    const res = await axiosInstance.get<SectionDFormValues>('/supplier/form/section-d');
    return res.data;
  },
  async saveSectionD(data: SectionDFormValues): Promise<SectionDFormValues> {
    const res = await axiosInstance.put<SectionDFormValues>('/supplier/form/section-d', data);
    return res.data;
  },

  // Section E
  async getSectionE(): Promise<SectionEFormValues> {
    const res = await axiosInstance.get<SectionEFormValues>('/supplier/form/section-e');
    return res.data;
  },
  async saveSectionE(data: SectionEFormValues): Promise<SectionEFormValues> {
    const res = await axiosInstance.put<SectionEFormValues>('/supplier/form/section-e', data);
    return res.data;
  },

  // Section F
  async getSectionF(): Promise<SectionFFormValues> {
    const res = await axiosInstance.get<SectionFFormValues>('/supplier/form/section-f');
    return res.data;
  },
  async saveSectionF(data: SectionFFormValues): Promise<SectionFFormValues> {
    const res = await axiosInstance.put<SectionFFormValues>('/supplier/form/section-f', data);
    return res.data;
  },

  // Section H
  async getSectionH(): Promise<SectionHFormValues> {
    const res = await axiosInstance.get<SectionHFormValues>('/supplier/form/section-h');
    return res.data;
  },
  async saveSectionH(data: SectionHFormValues): Promise<SectionHFormValues> {
    const res = await axiosInstance.put<SectionHFormValues>('/supplier/form/section-h', data);
    return res.data;
  },

  // Section G: Documents
  async getSectionG(): Promise<SectionGResponse> {
    const res = await axiosInstance.get<SectionGResponse>('/supplier/form/section-g');
    return res.data;
  },
  async uploadDocument(
    documentTypeCode: string,
    file: File,
    onUploadProgress?: (percent: number) => void
  ): Promise<DocumentMetadata> {
    const formData = new FormData();
    formData.append('documentTypeCode', documentTypeCode);
    formData.append('file', file);
    const res = await axiosInstance.post<DocumentMetadata>('/supplier/form/section-g/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onUploadProgress && evt.total) {
          onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return res.data;
  },
  async deleteDocument(documentId: number): Promise<void> {
    await axiosInstance.delete(`/supplier/form/section-g/${documentId}`);
  },
  async downloadDocument(documentId: number): Promise<Blob> {
    const res = await axiosInstance.get<Blob>(`/supplier/form/section-g/${documentId}/download`, {
      responseType: 'blob',
    });
    return res.data;
  },

  // Section H: Signature & Company Stamp
  async uploadSignatureFile(file: File, onUploadProgress?: (percent: number) => void): Promise<void> {
    const formData = new FormData();
    formData.append('file', file);
    await axiosInstance.post('/supplier/form/signature', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onUploadProgress && evt.total) {
          onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
  },
  async uploadSignatureBase64(base64Png: string): Promise<void> {
    const formData = new FormData();
    formData.append('base64Png', base64Png);
    await axiosInstance.post('/supplier/form/signature', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  async deleteSignature(): Promise<void> {
    await axiosInstance.delete('/supplier/form/signature');
  },
  async downloadSignature(): Promise<Blob> {
    const res = await axiosInstance.get<Blob>('/supplier/form/signature', {
      responseType: 'blob',
    });
    return res.data;
  },
  async uploadCompanyStamp(file: File, onUploadProgress?: (percent: number) => void): Promise<void> {
    const formData = new FormData();
    formData.append('file', file);
    await axiosInstance.post('/supplier/form/company-stamp', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onUploadProgress && evt.total) {
          onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
  },
  async deleteCompanyStamp(): Promise<void> {
    await axiosInstance.delete('/supplier/form/company-stamp');
  },
  async downloadCompanyStamp(): Promise<Blob> {
    const res = await axiosInstance.get<Blob>('/supplier/form/company-stamp', {
      responseType: 'blob',
    });
    return res.data;
  },
};
