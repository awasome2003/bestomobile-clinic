import { mmkv } from '../utils/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';

// ── Graceful native module import ──
let ReactNativeBiometrics: any = null;
try {
  ReactNativeBiometrics = require('react-native-biometrics').default;
} catch {
  console.warn('[Biometric] react-native-biometrics not available');
}

/** Shared instance (lazy-initialized) */
let biometricsInstance: any = null;

function getInstance(): any {
  if (!ReactNativeBiometrics) return null;
  if (!biometricsInstance) {
    biometricsInstance = new ReactNativeBiometrics({
      allowDeviceCredentials: true,
    });
  }
  return biometricsInstance;
}

export interface BiometricAvailability {
  available: boolean;
  biometryType: string | null;
}

/**
 * Check whether biometric authentication is available on this device.
 * Returns the type of biometrics (e.g., "TouchID", "FaceID", "Biometrics")
 * or null if unavailable.
 */
export async function isBiometricAvailable(): Promise<BiometricAvailability> {
  const instance = getInstance();
  if (!instance) {
    return { available: false, biometryType: null };
  }

  try {
    const { available, biometryType } = await instance.isSensorAvailable();
    return {
      available: !!available,
      biometryType: biometryType ?? null,
    };
  } catch (error) {
    console.error('[Biometric] isBiometricAvailable error:', error);
    return { available: false, biometryType: null };
  }
}

/**
 * Prompt the user for biometric authentication.
 * Returns true if authentication succeeded, false otherwise.
 */
export async function authenticate(
  promptMessage: string = 'Verify your identity',
): Promise<boolean> {
  const instance = getInstance();
  if (!instance) {
    console.warn('[Biometric] Cannot authenticate: module not available');
    return false;
  }

  try {
    const { success } = await instance.simplePrompt({
      promptMessage,
      cancelButtonText: 'Cancel',
    });
    return !!success;
  } catch (error) {
    console.error('[Biometric] authenticate error:', error);
    return false;
  }
}

/**
 * Enable biometric login for the current user.
 * Creates biometric keys on the device and persists the preference.
 */
export async function enableBiometric(): Promise<void> {
  const instance = getInstance();
  if (!instance) {
    throw new Error('Biometrics not available on this device');
  }

  try {
    const { available } = await instance.isSensorAvailable();
    if (!available) {
      throw new Error('No biometric sensor available');
    }

    const { publicKey } = await instance.createKeys();
    if (__DEV__) console.log('[Biometric] Keys created. Public key:', publicKey?.substring(0, 20) + '...');

    mmkv.setBoolean(STORAGE_KEYS.BIOMETRIC_ENABLED, true);
  } catch (error) {
    console.error('[Biometric] enableBiometric error:', error);
    throw error;
  }
}

/**
 * Disable biometric login.
 * Deletes biometric keys from the device and clears the preference.
 */
export async function disableBiometric(): Promise<void> {
  const instance = getInstance();

  try {
    if (instance) {
      const { keysExist } = await instance.biometricKeysExist();
      if (keysExist) {
        await instance.deleteKeys();
        if (__DEV__) console.log('[Biometric] Keys deleted');
      }
    }
  } catch (error) {
    console.error('[Biometric] disableBiometric error:', error);
    // Continue to clear storage even if key deletion fails
  }

  mmkv.setBoolean(STORAGE_KEYS.BIOMETRIC_ENABLED, false);
}

/**
 * Check if biometric login is enabled in app settings (user preference).
 */
export function isBiometricEnabled(): boolean {
  return mmkv.getBoolean(STORAGE_KEYS.BIOMETRIC_ENABLED);
}
