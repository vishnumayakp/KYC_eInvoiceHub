import { useAuth, type UserRole } from '../context/AuthContext';

export type AdminPortalRole = 'Admin' | 'User';

export interface Permissions {
  canAccessAdminPortal: boolean;
  canCreateSuppliers: boolean;
  canManageSuppliers: boolean;
  canManageUsers: boolean;
  canReview: boolean;
}

/**
 * Single frontend permission mapping mirroring backend Authorization/Policies.cs.
 * Note: The server is always the authority; UI checks are for user experience only.
 */
const ROLE_PERMISSIONS: Record<Exclude<UserRole, null>, Permissions> = {
  Admin: {
    canAccessAdminPortal: true,
    canCreateSuppliers: true,
    canManageSuppliers: true,
    canManageUsers: true,
    canReview: true,
  },
  User: {
    canAccessAdminPortal: true,
    canCreateSuppliers: true,
    canManageSuppliers: false,
    canManageUsers: false,
    canReview: true,
  },
  Supplier: {
    canAccessAdminPortal: false,
    canCreateSuppliers: false,
    canManageSuppliers: false,
    canManageUsers: false,
    canReview: false,
  },
};

const EMPTY_PERMISSIONS: Permissions = {
  canAccessAdminPortal: false,
  canCreateSuppliers: false,
  canManageSuppliers: false,
  canManageUsers: false,
  canReview: false,
};

export function isAdminPortalRole(role: UserRole): role is AdminPortalRole {
  return role === 'Admin' || role === 'User';
}

export function getPermissionsForRole(role: UserRole): Permissions {
  if (!role) return EMPTY_PERMISSIONS;
  return ROLE_PERMISSIONS[role] ?? EMPTY_PERMISSIONS;
}

export function usePermissions(): Permissions {
  const { role } = useAuth();
  return getPermissionsForRole(role);
}
