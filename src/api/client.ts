import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosError } from 'axios';
import { Config } from '../constants/config';

const client: AxiosInstance = axios.create({
  baseURL: Config.API_BASE_URL,
  timeout: Config.API_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

// Lazy import to avoid circular dependency
let getAuthState: () => any;
function ensureAuthImport() {
  if (!getAuthState) {
    const { useAuthStore } = require('../store/auth.store');
    getAuthState = useAuthStore.getState;
  }
}

// ── Request Interceptor ──
client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  ensureAuthImport();
  const { accessToken, tenantSlug } = getAuthState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  if (tenantSlug) config.headers['x-tenant-id'] = tenantSlug;
  return config;
});

// ── 401 Refresh Queue ──
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: any) => void;
  reject: (reason: any) => void;
  config: any;
}> = [];

function processQueue(error: any, token: string | null = null) {
  failedQueue.forEach(({ resolve, reject, config }) => {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      resolve(client(config));
    } else {
      reject(error);
    }
  });
  failedQueue = [];
}

function toApiError(error: AxiosError<{ message?: string; success?: boolean }>) {
  return {
    message: error.response?.data?.message || error.message || 'Network error',
    status: error.response?.status || 0,
    success: false as const,
  };
}

// ── Single response interceptor: unwrap + 401 refresh ──
client.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError<{ message?: string; success?: boolean }>) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    // Attempt token refresh on 401
    if (status === 401 && originalRequest && !(originalRequest as any)._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject, config: originalRequest });
        });
      }
      (originalRequest as any)._retry = true;
      isRefreshing = true;

      try {
        ensureAuthImport();
        const { refreshToken, tenantSlug, setTokens, logout } = getAuthState();
        if (!refreshToken || !tenantSlug) {
          await logout();
          return Promise.reject(toApiError(error));
        }

        const response = await axios.post(
          `${Config.API_BASE_URL}/auth/refresh`,
          { refreshToken },
          { headers: { 'x-tenant-id': tenantSlug, 'Content-Type': 'application/json' } },
        );
        const { accessToken: newAccess, refreshToken: newRefresh } = response.data.data;
        await setTokens({ accessToken: newAccess, refreshToken: newRefresh });
        originalRequest.headers!.Authorization = `Bearer ${newAccess}`;
        processQueue(null, newAccess);
        return client(originalRequest);
      } catch (refreshError) {
        processQueue(toApiError(error), null);
        ensureAuthImport();
        await getAuthState().logout();
        return Promise.reject(toApiError(error));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(toApiError(error));
  },
);

export default client;
