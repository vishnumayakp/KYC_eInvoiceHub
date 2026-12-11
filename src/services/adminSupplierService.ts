import axiosInstance from '../api/axiosInstance';
import type {
  CreateSupplierRequest,
  CreatedCredentials,
  ExportCredentialItem,
  ImportSummary,
  SupplierDetail,
  SupplierPagedResult,
  UpdateSupplierRequest,
} from '../types/supplier';

export interface GetSuppliersParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  isActive?: boolean;
  neverLoggedIn?: boolean;
}

export const adminSupplierService = {
  async getSuppliers(params: GetSuppliersParams = {}): Promise<SupplierPagedResult> {
    const response = await axiosInstance.get<SupplierPagedResult>('/admin/suppliers', {
      params,
    });
    return response.data;
  },

  async getSupplierById(id: number): Promise<SupplierDetail> {
    const response = await axiosInstance.get<SupplierDetail>(`/admin/suppliers/${id}`);
    return response.data;
  },

  async createSupplier(data: CreateSupplierRequest): Promise<CreatedCredentials> {
    const response = await axiosInstance.post<CreatedCredentials>('/admin/suppliers', data);
    return response.data;
  },

  async updateSupplier(id: number, data: UpdateSupplierRequest): Promise<SupplierDetail> {
    const response = await axiosInstance.put<SupplierDetail>(`/admin/suppliers/${id}`, data);
    return response.data;
  },

  async updateSupplierStatus(id: number, isActive: boolean): Promise<{ success: boolean; isActive: boolean; supplierId: number }> {
    const response = await axiosInstance.patch<{ success: boolean; isActive: boolean; supplierId: number }>(
      `/admin/suppliers/${id}/status`,
      { isActive }
    );
    return response.data;
  },

  async resetPassword(id: number): Promise<CreatedCredentials> {
    const response = await axiosInstance.post<CreatedCredentials>(`/admin/suppliers/${id}/reset-password`);
    return response.data;
  },

  async resendCredentials(id: number): Promise<CreatedCredentials> {
    const response = await axiosInstance.post<CreatedCredentials>(`/admin/suppliers/${id}/resend-credentials`);
    return response.data;
  },

  async downloadImportTemplate(): Promise<void> {
    const response = await axiosInstance.get('/admin/suppliers/import-template', {
      responseType: 'blob',
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Supplier_Import_Template.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async importExcel(file: File): Promise<ImportSummary> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axiosInstance.post<ImportSummary>('/admin/suppliers/import-excel', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 300000,
    });
    return response.data;
  },

  async exportCredentials(credentials: ExportCredentialItem[]): Promise<void> {
    const response = await axiosInstance.post('/admin/suppliers/export-credentials', credentials, {
      responseType: 'blob',
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Supplier_Credentials.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
