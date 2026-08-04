import client from './client';
import publicClient from './publicClient';
import type {
  LoginPayload,
  RegisterPayload,
  LoginResponse,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  User,
  EmailLookupResponse,
  ClinicCodeResponse,
} from '../types/auth';
import type { ApiResponse } from '../types/api';

export const authApi = {
  login: (data: LoginPayload): Promise<ApiResponse<LoginResponse>> =>
    client.post('/auth/login', data),

  register: (data: RegisterPayload): Promise<ApiResponse<LoginResponse>> =>
    client.post('/auth/register', data),

  refresh: (refreshToken: string): Promise<ApiResponse<{ accessToken: string; refreshToken: string }>> =>
    client.post('/auth/refresh', { refreshToken }),

  logout: (deviceId?: string): Promise<ApiResponse<null>> =>
    client.post('/auth/logout', { deviceId }),

  forgotPassword: (data: ForgotPasswordPayload): Promise<ApiResponse<null>> =>
    client.post('/auth/forgot-password', data),

  resetPassword: (data: ResetPasswordPayload): Promise<ApiResponse<null>> =>
    client.post('/auth/reset-password', data),

  me: (): Promise<ApiResponse<User>> =>
    client.get('/auth/me'),

  // ─── Unified Login (slug-free) ────────────────────

  /** Look up which clinic(s) an email belongs to */
  lookupEmail: (email: string): Promise<ApiResponse<EmailLookupResponse>> =>
    publicClient.post('/public/lookup-email', { email }),

  /** Resolve a human-readable clinic code to clinic info */
  resolveClinicCode: (code: string): Promise<ApiResponse<ClinicCodeResponse>> =>
    publicClient.post('/public/resolve-clinic-code', { code }),

  /** Login via clinicId — slug never leaves the server */
  loginByClinicId: (data: {
    clinicId: string;
    email: string;
    password: string;
    deviceId?: string;
  }): Promise<ApiResponse<LoginResponse>> =>
    publicClient.post('/public/login', data),

  /** Register via clinicId — slug resolved server-side */
  registerByClinicId: (data: {
    clinicId: string;
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'patient' | 'guardian';
    dateOfBirth: string;
  }): Promise<ApiResponse<LoginResponse>> =>
    publicClient.post('/public/register', data),

  /** Platform-scoped patient registration — creates PlatformPatient + tenant records */
  platformRegister: (data: {
    clinicId: string;
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'patient' | 'guardian';
    dateOfBirth: string;
  }): Promise<ApiResponse<LoginResponse>> =>
    publicClient.post('/public/platform-register', data),

  /** Connect existing platform patient to a new clinic */
  connectToClinic: (data: {
    email: string;
    password: string;
    clinicId: string;
  }): Promise<ApiResponse<LoginResponse>> =>
    publicClient.post('/public/connect-to-clinic', data),

  /** Public forgot-password (clinicId-based, no auth required) */
  publicForgotPassword: (data: {
    clinicId: string;
    email: string;
  }): Promise<ApiResponse<null>> =>
    publicClient.post('/public/forgot-password', data),

  /** Register FCM device token for push notifications */
  registerDevice: (data: { fcmToken: string; deviceId: string; platform: string }): Promise<ApiResponse<null>> =>
    client.post('/auth/register-device', data),

  /** Update doctor's default reminder timings */
  updateReminderSettings: (data: { defaultReminderTimings: number[] }): Promise<ApiResponse<{ defaultReminderTimings: number[] }>> =>
    client.put('/auth/reminder-settings', data),
};
