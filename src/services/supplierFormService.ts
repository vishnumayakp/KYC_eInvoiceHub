import axiosInstance from '../api/axiosInstance';
import type { FormSkeletonResponse, FormStatusResponse } from '../types/supplierForm';

export const supplierFormService = {
  async getFormStatus(): Promise<FormStatusResponse> {
    const response = await axiosInstance.get<FormStatusResponse>('/supplier/form/status');
    return response.data;
  },

  async getForm(): Promise<FormSkeletonResponse> {
    const response = await axiosInstance.get<FormSkeletonResponse>('/supplier/form');
    return response.data;
  },
};

export default supplierFormService;
