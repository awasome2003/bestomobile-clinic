import { useCallback } from 'react';
import { useAuthStore } from '../store/auth.store';
import { usePatientStore } from '../store/patient.store';
import { useNotificationStore } from '../store/notification.store';
import { useEmergencyStore } from '../store/emergency.store';
import { useChatStore } from '../store/chat.store';
import { useVideoCallStore } from '../store/videoCall.store';
import { usePresenceStore } from '../store/presence.store';
import { useIncomingCallStore } from '../store/incomingCall.store';
import { authApi } from '../api/auth.api';
import { portalApi } from '../api/portal.api';

export function useAuth() {
  const { setAuth, setClinicContext, setPlatformPatientEmail, logout: storeLogout, tenantSlug, clinicId, deviceId } = useAuthStore();
  const clearPatients = usePatientStore((s) => s.clear);

  const login = useCallback(async (email: string, password: string) => {
    // Prefer clinicId-based login (slug-free, via public endpoint)
    if (clinicId) {
      const res = await authApi.loginByClinicId({ clinicId, email, password, deviceId });
      const clinicData = res.data.clinic;
      const slug = clinicData?.slug || '';
      if (clinicData) {
        setClinicContext({
          slug,
          clinicName: clinicData.clinicName,
          clinicLogo: clinicData.clinicLogo || undefined,
          clinicCode: clinicData.clinicCode,
          clinicId: clinicData.clinicId,
        });
      }
      await setAuth({
        user: res.data.user,
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
        tenantSlug: slug,
        permissions: res.data.permissions,
      });
      return res.data.user;
    }

    // Fallback: legacy tenant-header login (requires tenantSlug pre-set)
    if (!tenantSlug) throw new Error('Please enter your clinic code or select a clinic to sign in');
    const res = await authApi.login({ email, password, deviceId });
    setAuth({
      user: res.data.user,
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      tenantSlug,
      permissions: res.data.permissions,
    });
    return res.data.user;
  }, [tenantSlug, clinicId, deviceId, setAuth, setClinicContext]);

  const register = useCallback(async (name: string, email: string, phone: string, password: string, role: 'patient' | 'guardian', dateOfBirth: string) => {
    // Use platform-register when clinicId is available (clinic code / discovery path)
    if (clinicId) {
      const res = await authApi.platformRegister({ clinicId, name, email, phone, password, role, dateOfBirth });
      const clinicData = res.data.clinic;
      const slug = clinicData?.slug || '';
      if (clinicData) {
        setClinicContext({
          slug,
          clinicName: clinicData.clinicName,
          clinicLogo: clinicData.clinicLogo || undefined,
          clinicCode: clinicData.clinicCode,
          clinicId: clinicData.clinicId,
        });
      }
      await setAuth({
        user: res.data.user,
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
        tenantSlug: slug,
        permissions: res.data.permissions,
      });
      setPlatformPatientEmail(email);
      return res.data.user;
    }

    if (!tenantSlug) throw new Error('Please select a clinic first');
    const res = await authApi.register({ name, email, phone, password, role, dateOfBirth });
    await setAuth({
      user: res.data.user,
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      tenantSlug,
      permissions: res.data.permissions,
    });
    setPlatformPatientEmail(email);
    return res.data.user;
  }, [tenantSlug, clinicId, setAuth, setClinicContext, setPlatformPatientEmail]);

  const connectToClinic = useCallback(async (email: string, password: string, targetClinicId: string) => {
    const res = await authApi.connectToClinic({ email, password, clinicId: targetClinicId });
    const clinicData = res.data.clinic;
    const slug = clinicData?.slug || '';
    if (clinicData) {
      setClinicContext({
        slug,
        clinicName: clinicData.clinicName,
        clinicLogo: clinicData.clinicLogo || undefined,
        clinicCode: clinicData.clinicCode,
        clinicId: clinicData.clinicId,
      });
    }
    await setAuth({
      user: res.data.user,
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      tenantSlug: slug,
      permissions: res.data.permissions,
    });
    setPlatformPatientEmail(email);
    return res.data.user;
  }, [setAuth, setClinicContext, setPlatformPatientEmail]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout(deviceId);
    } catch {
      // Ignore logout API errors — clear local state regardless
    }
    // Clear ALL stores to prevent data leakage between users
    clearPatients();
    useNotificationStore.getState().reset();
    useEmergencyStore.getState().clearSession();
    useChatStore.getState().reset();
    useVideoCallStore.getState().reset();
    usePresenceStore.getState().reset();
    useIncomingCallStore.getState().dismiss();
    storeLogout();
  }, [deviceId, storeLogout, clearPatients]);

  const forgotPassword = useCallback(async (email: string) => {
    // Prefer public endpoint (clinicId-based, no auth needed)
    if (clinicId) {
      await authApi.publicForgotPassword({ clinicId, email });
      return;
    }
    // Fallback: legacy tenant-header endpoint
    if (!tenantSlug) throw new Error('Please select a clinic first');
    await authApi.forgotPassword({ email });
  }, [clinicId, tenantSlug]);

  /**
   * Upgrade this patient account to a guardian so it can manage dependents.
   *
   * The role is encoded in the access token, so the server's response is not
   * enough on its own — without refreshing, every /portal/dependents call would
   * still fail `requireRole('guardian')` and the feature would look broken.
   * Order matters: upgrade → refresh tokens → re-read the profile.
   */
  const becomeGuardian = useCallback(async () => {
    const res = await portalApi.becomeGuardian();

    if (res.data?.requiresTokenRefresh) {
      const { refreshToken } = useAuthStore.getState();
      if (!refreshToken) throw new Error('Session expired — please sign in again');
      const refreshed = await authApi.refresh(refreshToken);
      await useAuthStore.getState().setTokens({
        accessToken: refreshed.data.accessToken,
        refreshToken: refreshed.data.refreshToken,
      });
    }

    // Pull the authoritative role + permissions rather than assuming them.
    const me = await authApi.me();
    const { permissions, ...user } = me.data as any;
    await useAuthStore.getState().setUserProfile(user, permissions || []);

    return res.data;
  }, []);

  return { login, register, connectToClinic, logout, forgotPassword, becomeGuardian };
}
