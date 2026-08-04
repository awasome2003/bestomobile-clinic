import axios, { AxiosInstance, AxiosError } from 'axios';
import { Config } from '../constants/config';

/**
 * Public API client - no authentication or tenant headers
 * Used for public endpoints like fetching available clinics
 */
const publicClient: AxiosInstance = axios.create({
  baseURL: Config.API_BASE_URL,
  timeout: Config.API_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

// ── Response Unwrap ──
publicClient.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError<{ message?: string; success?: boolean; data?: { code?: string } }>) => {
    const apiError = {
      message: error.response?.data?.message || error.message || 'Network error',
      status: error.response?.status || 0,
      code: (error.response?.data as any)?.data?.code || null,
      success: false as const,
    };
    return Promise.reject(apiError);
  },
);

export default publicClient;
