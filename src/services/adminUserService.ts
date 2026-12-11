import axios from 'axios';
import axiosInstance from '../api/axiosInstance';
import {
  AdminUserApiError,
  type AdminUserErrorCode,
  type AdminUserItem,
  type AdminUserQuery,
  type CreateAdminUserRequest,
  type PagedAdminUsersResponse,
  type ResetAdminPasswordRequest,
  type UpdateAdminUserRequest,
} from '../types/adminUser';

interface RawErrorBody {
  code?: string;
  message?: string;
  errors?: Record<string, string[]>;
}

function toAdminUserError(err: unknown, fallbackMessage: string): AdminUserApiError {
  if (err instanceof AdminUserApiError) return err;

  if (axios.isAxiosError<RawErrorBody>(err) && err.response) {
    const { status, data } = err.response;
    const rawCode = data?.code as AdminUserErrorCode | undefined;

    if (data?.errors && Object.keys(data.errors).length > 0) {
      const firstMsg = Object.values(data.errors)[0]?.[0];
      return new AdminUserApiError(firstMsg || fallbackMessage, {
        statusCode: status,
        code: 'VALIDATION_ERROR',
        fieldErrors: data.errors,
      });
    }

    if (rawCode === 'USERNAME_EXISTS') {
      return new AdminUserApiError(
        data?.message || 'An admin account with this user name already exists.',
        { statusCode: status, code: 'USERNAME_EXISTS' },
      );
    }

    if (rawCode === 'CANNOT_DEACTIVATE_SELF') {
      return new AdminUserApiError(
        data?.message || 'You cannot deactivate your own admin account.',
        { statusCode: status, code: 'CANNOT_DEACTIVATE_SELF' },
      );
    }

    if (rawCode === 'CANNOT_CHANGE_OWN_ROLE') {
      return new AdminUserApiError(
        data?.message || 'You cannot change your own role.',
        { statusCode: status, code: 'CANNOT_CHANGE_OWN_ROLE' },
      );
    }

    if (rawCode === 'LAST_ADMIN') {
      return new AdminUserApiError(
        data?.message || 'Cannot deactivate the last active admin account.',
        { statusCode: status, code: 'LAST_ADMIN' },
      );
    }

    if (rawCode === 'USE_CHANGE_PASSWORD') {
      return new AdminUserApiError(
        data?.message || 'To change your own password, use the Change Password option.',
        { statusCode: status, code: 'USE_CHANGE_PASSWORD' },
      );
    }

    if (rawCode === 'PASSWORD_EQUALS_USERNAME') {
      return new AdminUserApiError(
        data?.message || 'Password must not be the same as the user name.',
        { statusCode: status, code: 'PASSWORD_EQUALS_USERNAME' },
      );
    }

    return new AdminUserApiError(data?.message || fallbackMessage, {
      statusCode: status,
      code: rawCode ?? (status === 404 ? 'NOT_FOUND' : 'UNKNOWN_ERROR'),
    });
  }

  return new AdminUserApiError(fallbackMessage);
}

export const adminUserService = {
  async getList(query: AdminUserQuery = {}): Promise<PagedAdminUsersResponse> {
    try {
      const params: Record<string, string | number | boolean> = {};
      if (query.page) params.page = query.page;
      if (query.pageSize) params.pageSize = query.pageSize;
      if (query.search) params.search = query.search;
      if (query.isActive !== undefined) params.isActive = query.isActive;

      const res = await axiosInstance.get<PagedAdminUsersResponse>('/admin/users', { params });
      return res.data;
    } catch (err: unknown) {
      throw toAdminUserError(err, 'Failed to load admin users.');
    }
  },

  async getById(id: number): Promise<AdminUserItem> {
    try {
      const res = await axiosInstance.get<AdminUserItem>(`/admin/users/${id}`);
      return res.data;
    } catch (err: unknown) {
      throw toAdminUserError(err, 'Failed to load admin user.');
    }
  },

  async create(payload: CreateAdminUserRequest): Promise<AdminUserItem> {
    try {
      const res = await axiosInstance.post<AdminUserItem>('/admin/users', payload);
      return res.data;
    } catch (err: unknown) {
      throw toAdminUserError(err, 'Failed to create admin user.');
    }
  },

  async update(id: number, payload: UpdateAdminUserRequest): Promise<AdminUserItem> {
    try {
      const res = await axiosInstance.put<AdminUserItem>(`/admin/users/${id}`, payload);
      return res.data;
    } catch (err: unknown) {
      throw toAdminUserError(err, 'Failed to update admin user.');
    }
  },

  async resetPassword(id: number, payload: ResetAdminPasswordRequest): Promise<void> {
    try {
      await axiosInstance.post(`/admin/users/${id}/reset-password`, payload);
    } catch (err: unknown) {
      throw toAdminUserError(err, 'Failed to reset password.');
    }
  },

  async updateStatus(id: number, isActive: boolean): Promise<AdminUserItem> {
    try {
      const res = await axiosInstance.patch<AdminUserItem>(`/admin/users/${id}/status`, {
        isActive,
      });
      return res.data;
    } catch (err: unknown) {
      throw toAdminUserError(err, 'Failed to update admin user status.');
    }
  },

  async generatePassword(): Promise<string> {
    try {
      const res = await axiosInstance.get<{ value: string }>('/admin/users/generate-password');
      return res.data.value;
    } catch (err: unknown) {
      throw toAdminUserError(err, 'Failed to generate password.');
    }
  },
};

export default adminUserService;
