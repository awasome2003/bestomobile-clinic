export type Role =
  | 'patient'
  | 'guardian'
  | 'doctor'
  | 'product_owner'
  | 'super_admin'
  | 'admin'
  | 'manager'
  | 'department_manager'
  | 'receptionist'
  | 'support_staff'
  | 'billing_officer'
  | 'accountant'
  | 'hr_payroll_manager'
  | 'it_support';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  avatar?: string;
  tenantSlug?: string;
  branch?: string;
  department?: string | { _id: string; name: string };
  specialization?: string;
  licenseNumber?: string;
  consultationFee?: number;
  isActive: boolean;
  isEmailVerified: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  deviceId?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'patient' | 'guardian';
  /** ISO date. Under-18s cannot self-register — a guardian adds them as a dependent. */
  dateOfBirth: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  permissions?: string[];
  clinic?: {
    clinicId: string;
    slug: string;
    clinicName: string;
    clinicLogo: string | null;
    clinicCode: string;
  };
}

export interface EmailLookupResponse {
  found: boolean;
  clinics?: Array<{
    clinicId: string;
    clinicName: string;
    clinicLogo: string | null;
    clinicCode: string;
    role: string;
  }>;
  hasPlatformIdentity?: boolean;
}

export interface ClinicCodeResponse {
  found: boolean;
  clinicId?: string;
  clinicName?: string;
  clinicLogo?: string | null;
  clinicCode?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}
