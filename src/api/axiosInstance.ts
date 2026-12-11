import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'https://portalapi.safarihypermarket.ae/api';

const axiosInstance = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const configUrl = error.config?.url || '';
    const isLoginRequest = configUrl.includes('/auth/supplier/login') || configUrl.includes('/auth/admin/login');

    if (error.response?.status === 401 && !isLoginRequest) {
      const currentPath = window.location.pathname;
      const errorCode = error.response?.data?.code as string | undefined;
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_role');
      localStorage.removeItem('auth_supplier_code');
      localStorage.removeItem('auth_username');
      localStorage.removeItem('auth_is_default_password');

      if (!currentPath.includes('/login')) {
        const targetLogin = currentPath.startsWith('/admin') ? '/admin/login' : '/supplier/login';
        const query = errorCode === 'SESSION_OUTDATED' ? 'reason=session_outdated' : 'expired=true';
        window.location.href = `${targetLogin}?${query}`;
      }
    }

    if (error.response?.status === 403 && error.response?.data?.code === 'PASSWORD_CHANGE_REQUIRED') {
      if (window.location.pathname !== '/supplier/change-password') {
        window.location.href = '/supplier/change-password';
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
