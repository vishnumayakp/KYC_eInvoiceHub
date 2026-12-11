export type AdminUserRole = 'Admin' | 'User';

export interface AdminUserItem {
  id: number;
  userName: string;
  fullName: string;
  role: AdminUserRole;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PagedAdminUsersResponse {
  items: AdminUserItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface AdminUserQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

export interface CreateAdminUserRequest {
  userName: string;
  password: string;
  fullName?: string;
  role?: AdminUserRole;
}

export interface UpdateAdminUserRequest {
  fullName?: string;
  isActive: boolean;
  role?: AdminUserRole;
}

export interface ResetAdminPasswordRequest {
  newPassword: string;
}

export type AdminUserErrorCode =
  | 'USERNAME_EXISTS'
  | 'CANNOT_DEACTIVATE_SELF'
  | 'CANNOT_CHANGE_OWN_ROLE'
  | 'LAST_ADMIN'
  | 'USE_CHANGE_PASSWORD'
  | 'PASSWORD_EQUALS_USERNAME'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN_ERROR';

export class AdminUserApiError extends Error {
  statusCode?: number;
  code: AdminUserErrorCode;
  fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      code?: AdminUserErrorCode;
      fieldErrors?: Record<string, string[]>;
    },
  ) {
    super(message);
    this.name = 'AdminUserApiError';
    this.statusCode = options?.statusCode;
    this.code = options?.code ?? 'UNKNOWN_ERROR';
    this.fieldErrors = options?.fieldErrors;
  }
}

export const ADMIN_USERNAME_REGEX = /^[A-Za-z0-9._-]+$/;

export interface PasswordRuleResult {
  minLength: boolean;
  maxLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  notUserName: boolean;
  score: number; // 0..5
  strengthLabel: 'Weak' | 'Fair' | 'Good' | 'Strong';
}

export function evaluateAdminPasswordRules(password: string, userName = ''): PasswordRuleResult {
  const minLength = password.length >= 8;
  const maxLength = password.length <= 64;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const trimmedUser = userName.trim().toLowerCase();
  const notUserName = !trimmedUser || password.toLowerCase() !== trimmedUser;

  const passedClasses = [minLength, hasUpper, hasLower, hasDigit, hasSymbol].filter(Boolean).length;
  const score = password.length === 0 ? 0 : passedClasses;
  const strengthLabel: PasswordRuleResult['strengthLabel'] =
    score >= 5 && password.length >= 12
      ? 'Strong'
      : score >= 4
        ? 'Good'
        : score >= 2
          ? 'Fair'
          : 'Weak';

  return {
    minLength,
    maxLength,
    hasUpper,
    hasLower,
    hasDigit,
    hasSymbol,
    notUserName,
    score,
    strengthLabel,
  };
}
