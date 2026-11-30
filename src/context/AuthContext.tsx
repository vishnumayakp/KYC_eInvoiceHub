import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type UserRole = 'Admin' | 'Supplier' | null;

interface DecodedTokenPayload {
  sub?: string;
  name?: string;
  role?: string;
  supplierCode?: string;
  pwdChanged?: string;
  exp?: number;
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

interface AuthContextValue {
  token: string | null;
  role: UserRole;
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
  const [role, setRole] = useState<UserRole>(() => {
    const stored = localStorage.getItem('auth_role');
    return stored === 'Admin' || stored === 'Supplier' ? stored : null;
  });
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

  // Check token on initial load
  useEffect(() => {
    const currentToken = localStorage.getItem('auth_token');
    if (currentToken) {
      const decoded = parseJwt(currentToken);
      if (!decoded || !decoded.exp || decoded.exp * 1000 <= Date.now()) {
        clearSession();
      } else {
        // Token is still valid
        if (decoded.role === 'Supplier' || decoded.role === 'Admin') {
          setRole(decoded.role as UserRole);
        }
        if (decoded.supplierCode) {
          setSupplierCode(decoded.supplierCode);
        }
        if (decoded.name) {
          setUsername(decoded.name);
        }
        if (decoded.pwdChanged !== undefined) {
          setIsDefaultPassword(decoded.pwdChanged !== 'true');
        }
      }
    }
    setIsLoading(false);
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
    if (decoded?.name) {
      localStorage.setItem('auth_username', decoded.name);
      setUsername(decoded.name);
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
