import { create } from 'zustand';
import { mmkv, secureStorage } from '../utils/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';
import type { User, AuthTokens } from '../types/auth';

export interface ClinicContext {
  slug: string;
  clinicName: string;
  clinicLogo?: string | null;
  clinicCode: string;
  clinicId: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  tenantSlug: string | null;
  clinicName: string | null;
  clinicLogo: string | null;
  clinicCode: string | null;
  clinicId: string | null;
  permissions: string[];
  deviceId: string;
  isAuthenticated: boolean;
  isHydrated: boolean;
  platformPatientEmail: string | null;

  setPlatformPatientEmail: (email: string | null) => void;
  setAuth: (payload: { user: User; accessToken: string; refreshToken: string; tenantSlug: string; permissions?: string[] }) => Promise<void>;
  setTokens: (tokens: AuthTokens) => Promise<void>;
  /** Refresh the cached user + permissions without touching tokens (e.g. after a role change). */
  setUserProfile: (user: User, permissions: string[]) => Promise<void>;
  setTenantSlug: (slug: string) => void;
  setClinicContext: (ctx: ClinicContext) => void;
  setLastEmailForClinic: (clinicId: string, email: string) => void;
  getLastEmailForClinic: (clinicId: string) => string | null;
  hasPermission: (perm: string) => boolean;
  hasAnyPermission: (...perms: string[]) => boolean;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

function getOrCreateDeviceId(): string {
  let id = mmkv.getString(STORAGE_KEYS.DEVICE_ID);
  if (!id) {
    id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
    mmkv.setString(STORAGE_KEYS.DEVICE_ID, id);
  }
  return id;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  tenantSlug: null,
  clinicName: null,
  clinicLogo: null,
  clinicCode: null,
  clinicId: null,
  permissions: [],
  deviceId: getOrCreateDeviceId(),
  isAuthenticated: false,
  isHydrated: false,
  platformPatientEmail: null,

  setPlatformPatientEmail: (email) => {
    if (email) mmkv.setString(STORAGE_KEYS.PLATFORM_PATIENT_EMAIL, email);
    else mmkv.delete(STORAGE_KEYS.PLATFORM_PATIENT_EMAIL);
    set({ platformPatientEmail: email });
  },

  setAuth: async ({ user, accessToken, refreshToken, tenantSlug, permissions }) => {
    await secureStorage.setToken(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    await secureStorage.setToken(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    await secureStorage.setToken(STORAGE_KEYS.USER, JSON.stringify(user));
    mmkv.setString(STORAGE_KEYS.TENANT_SLUG, tenantSlug);
    const perms = permissions || [];
    mmkv.setString(STORAGE_KEYS.PERMISSIONS, JSON.stringify(perms));
    set({ user, accessToken, refreshToken, tenantSlug, permissions: perms, isAuthenticated: true });
  },

  setTokens: async ({ accessToken, refreshToken }) => {
    await secureStorage.setToken(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    await secureStorage.setToken(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    set({ accessToken, refreshToken });
  },

  setUserProfile: async (user, permissions) => {
    await secureStorage.setToken(STORAGE_KEYS.USER, JSON.stringify(user));
    mmkv.setString(STORAGE_KEYS.PERMISSIONS, JSON.stringify(permissions));
    set({ user, permissions });
  },

  setTenantSlug: (slug) => {
    mmkv.setString(STORAGE_KEYS.TENANT_SLUG, slug);
    set({ tenantSlug: slug });
  },

  /**
   * Set full clinic context — stores display-friendly fields alongside the
   * internal slug. All UI should read clinicName/clinicCode, never tenantSlug.
   */
  setClinicContext: (ctx) => {
    mmkv.setString(STORAGE_KEYS.TENANT_SLUG, ctx.slug);
    mmkv.setString(STORAGE_KEYS.CLINIC_NAME, ctx.clinicName);
    if (ctx.clinicLogo) mmkv.setString(STORAGE_KEYS.CLINIC_LOGO, ctx.clinicLogo);
    else mmkv.delete(STORAGE_KEYS.CLINIC_LOGO);
    mmkv.setString(STORAGE_KEYS.CLINIC_CODE, ctx.clinicCode);
    mmkv.setString(STORAGE_KEYS.CLINIC_ID, ctx.clinicId);
    set({
      tenantSlug: ctx.slug,
      clinicName: ctx.clinicName,
      clinicLogo: ctx.clinicLogo || null,
      clinicCode: ctx.clinicCode,
      clinicId: ctx.clinicId,
    });
  },

  setLastEmailForClinic: (clinicId, email) => {
    mmkv.setString(`LAST_EMAIL_${clinicId}`, email);
  },

  getLastEmailForClinic: (clinicId) => {
    return mmkv.getString(`LAST_EMAIL_${clinicId}`) || null;
  },

  hasPermission: (perm) => get().permissions.includes(perm),

  hasAnyPermission: (...perms) => {
    const current = get().permissions;
    return perms.some((p) => current.includes(p));
  },

  logout: async () => {
    await secureStorage.deleteToken(STORAGE_KEYS.ACCESS_TOKEN);
    await secureStorage.deleteToken(STORAGE_KEYS.REFRESH_TOKEN);
    await secureStorage.deleteToken(STORAGE_KEYS.USER);
    mmkv.delete(STORAGE_KEYS.ACTIVE_PATIENT_ID);
    mmkv.delete(STORAGE_KEYS.PERMISSIONS);
    // tenantSlug + clinic context preserved so users don't re-enter on next login
    set({ user: null, accessToken: null, refreshToken: null, permissions: [], isAuthenticated: false });
  },

  hydrate: async () => {
    const accessToken = await secureStorage.getToken(STORAGE_KEYS.ACCESS_TOKEN);
    const refreshToken = await secureStorage.getToken(STORAGE_KEYS.REFRESH_TOKEN);
    const userRaw = await secureStorage.getToken(STORAGE_KEYS.USER);
    let user: User | null = null;
    if (userRaw) {
      try {
        user = JSON.parse(userRaw) as User;
      } catch {
        user = null;
      }
    }
    const tenantSlug = mmkv.getString(STORAGE_KEYS.TENANT_SLUG) || null;
    const clinicName = mmkv.getString(STORAGE_KEYS.CLINIC_NAME) || null;
    const clinicLogo = mmkv.getString(STORAGE_KEYS.CLINIC_LOGO) || null;
    const clinicCode = mmkv.getString(STORAGE_KEYS.CLINIC_CODE) || null;
    const clinicId = mmkv.getString(STORAGE_KEYS.CLINIC_ID) || null;
    const platformPatientEmail = mmkv.getString(STORAGE_KEYS.PLATFORM_PATIENT_EMAIL) || null;
    let permissions: string[] = [];
    const permsRaw = mmkv.getString(STORAGE_KEYS.PERMISSIONS);
    if (permsRaw) {
      try { permissions = JSON.parse(permsRaw); } catch { permissions = []; }
    }
    set({
      user,
      accessToken,
      refreshToken,
      tenantSlug,
      clinicName,
      clinicLogo,
      clinicCode,
      clinicId,
      permissions,
      platformPatientEmail,
      isAuthenticated: !!accessToken && !!user,
      isHydrated: true,
    });
  },
}));
