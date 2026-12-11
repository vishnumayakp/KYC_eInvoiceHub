import axiosInstance from '../api/axiosInstance';

export interface AdminLoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  role: 'Admin' | 'User' | 'Supplier';
  username: string;
  fullName: string;
  expiresAt: string;
}

export interface SupplierLoginRequest {
  supplierCode: string;
  password: string;
}

export interface SupplierLoginResponse {
  token: string;
  expiresAt: string;
  isDefaultPassword: boolean;
  supplier: {
    supplierCode: string;
    username: string;
    overallStatus: string;
  };
}

export interface ChangeDefaultPasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface SectionStatusItem {
  sectionCode: string;
  status: string;
}

export interface SupplierMe {
  supplierCode: string;
  username: string;
  email: string | null;
  overallStatus: string;
  lastLoginAt: string | null;
  sectionStatuses: SectionStatusItem[];
}

export interface ApiError {
  code?: string;
  message: string;
  remainingMinutes?: number;
}

export const authService = {
  async adminLogin(payload: AdminLoginRequest): Promise<AuthResponse> {
    const response = await axiosInstance.post<AuthResponse>('/auth/admin/login', payload);
    return response.data;
  },

  async supplierLogin(payload: SupplierLoginRequest): Promise<SupplierLoginResponse> {
    const response = await axiosInstance.post<SupplierLoginResponse>('/auth/supplier/login', payload);
    return response.data;
  },

  async changeDefaultPassword(payload: ChangeDefaultPasswordRequest): Promise<SupplierLoginResponse> {
    const response = await axiosInstance.post<SupplierLoginResponse>('/auth/supplier/change-default-password', payload);
    return response.data;
  },

  async changePassword(payload: ChangePasswordRequest): Promise<{ message: string }> {
    const response = await axiosInstance.post<{ message: string }>('/auth/change-password', payload);
    return response.data;
  },

  async getSupplierMe(): Promise<SupplierMe> {
    const response = await axiosInstance.get<SupplierMe>('/supplier/me');
    return response.data;
  },

  async logout(): Promise<void> {
    try {
      await axiosInstance.post('/auth/logout');
    } catch {
      // Ignored if network fails or already expired
    }
  },
};
