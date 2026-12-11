import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import axiosInstance from '../api/axiosInstance';

export type UserRole = 'Admin' | 'User' | 'Supplier' | null;

const MS_ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const MS_NAME_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';

interface DecodedTokenPayload {
  sub?: string;
  name?: string;
  role?: string;
  [MS_ROLE_CLAIM]?: string;
  [MS_NAME_CLAIM]?: string;
  supplierCode?: string;
  pwdChanged?: string;
  exp?: number;
}

function normalizeRole(value: string | null | undefined): UserRole {
  if (value === 'Admin' || value === 'User' || value === 'Supplier') {
    return value;
  }
  return null;
}

function parseJwt(token: string): DecodedTokenPayload | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload) as DecodedTokenPayload;
  } catch {
    return null;
  }
}

interface LoginPayloadData {
  token: string;
  role: Exclude<UserRole, null>;
  supplierCode?: string;
  username?: string;
  isDefaultPassword?: boolean;
}

export interface AuthContextValue {
  token: string | null;
  role: UserRole;
  isAdmin: boolean;
  isUser: boolean;
  supplierCode: string | null;
  username: string | null;
  isDefaultPassword: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: LoginPayloadData) => void;
  logout: () => void;
  updateToken: (newToken: string, isDefaultPassword?: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('auth_token'));
  const [role, setRole] = useState<UserRole>(() => normalizeRole(localStorage.getItem('auth_role')));
  const [supplierCode, setSupplierCode] = useState<string | null>(() => localStorage.getItem('auth_supplier_code'));
  const [username, setUsername] = useState<string | null>(() => localStorage.getItem('auth_username'));
  const [isDefaultPassword, setIsDefaultPassword] = useState<boolean>(
    () => localStorage.getItem('auth_is_default_password') === 'true'
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSession = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_role');
    localStorage.removeItem('auth_supplier_code');
    localStorage.removeItem('auth_username');
    localStorage.removeItem('auth_is_default_password');
    setToken(null);
    setRole(null);
    setSupplierCode(null);
    setUsername(null);
    setIsDefaultPassword(false);
  };

  // Check token on initial load and sync role from /api/auth/me for admin portal sessions
  useEffect(() => {
    let active = true;
    const currentToken = localStorage.getItem('auth_token');
    if (currentToken) {
      const decoded = parseJwt(currentToken);
      if (!decoded || !decoded.exp || decoded.exp * 1000 <= Date.now()) {
        clearSession();
      } else {
        const claimRole = normalizeRole(decoded.role ?? decoded[MS_ROLE_CLAIM]);
        if (claimRole) {
          setRole(claimRole);
          localStorage.setItem('auth_role', claimRole);
        }
        if (decoded.supplierCode) {
          setSupplierCode(decoded.supplierCode);
        }
        const claimName = decoded.name ?? decoded[MS_NAME_CLAIM];
        if (claimName) {
          setUsername(claimName);
        }
        if (decoded.pwdChanged !== undefined) {
          setIsDefaultPassword(decoded.pwdChanged !== 'true');
        }

        // Sync role/username from /api/auth/me in background for Admin/User sessions
        if (claimRole === 'Admin' || claimRole === 'User') {
          void axiosInstance
            .get<{ role?: string; username?: string }>('/auth/me')
            .then((res) => {
              if (!active) return;
              const serverRole = normalizeRole(res.data?.role);
              if (serverRole) {
                setRole(serverRole);
                localStorage.setItem('auth_role', serverRole);
              }
              if (res.data?.username) {
                setUsername(res.data.username);
                localStorage.setItem('auth_username', res.data.username);
              }
            })
            .catch(() => {
              // 401 SESSION_OUTDATED is handled by axiosInstance response interceptor
            });
        }
      }
    }
    setIsLoading(false);

    return () => {
      active = false;
    };
  }, []);

  const login = (data: LoginPayloadData) => {
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('auth_role', data.role);
    if (data.supplierCode) {
      localStorage.setItem('auth_supplier_code', data.supplierCode);
    } else {
      localStorage.removeItem('auth_supplier_code');
    }
    if (data.username) {
      localStorage.setItem('auth_username', data.username);
    } else {
      localStorage.removeItem('auth_username');
    }
    localStorage.setItem('auth_is_default_password', String(Boolean(data.isDefaultPassword)));

    setToken(data.token);
    setRole(data.role);
    setSupplierCode(data.supplierCode || null);
    setUsername(data.username || null);
    setIsDefaultPassword(Boolean(data.isDefaultPassword));
  };

  const updateToken = (newToken: string, newIsDefaultPassword = false) => {
    localStorage.setItem('auth_token', newToken);
    localStorage.setItem('auth_is_default_password', String(newIsDefaultPassword));
    setToken(newToken);
    setIsDefaultPassword(newIsDefaultPassword);

    const decoded = parseJwt(newToken);
    if (decoded?.supplierCode) {
      localStorage.setItem('auth_supplier_code', decoded.supplierCode);
      setSupplierCode(decoded.supplierCode);
    }
    const claimName = decoded?.name ?? decoded?.[MS_NAME_CLAIM];
    if (claimName) {
      localStorage.setItem('auth_username', claimName);
      setUsername(claimName);
    }
  };

  const logout = () => {
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        role,
        isAdmin: role === 'Admin',
        isUser: role === 'User',
        supplierCode,
        username,
        isDefaultPassword,
        isAuthenticated: Boolean(token && role),
        isLoading,
        login,
        logout,
        updateToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
