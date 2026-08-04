import { MMKV } from 'react-native-mmkv';

// Try to import Keychain, but use MMKV fallback for Expo Go
let Keychain: any = null;
try {
  Keychain = require('react-native-keychain');
} catch (e) {
  console.warn('Keychain not available (Expo Go), using MMKV for secure storage');
}

// ─── MMKV: Non-sensitive preferences & cached data ──────────
export const storage = new MMKV({ id: 'bestoclinic-prefs' });
const secureStorageFallback = new MMKV({ id: 'bestoclinic-secure' });

export const mmkv = {
  getString: (key: string): string | undefined => storage.getString(key),
  setString: (key: string, value: string): void => storage.set(key, value),
  getBoolean: (key: string): boolean => storage.getBoolean(key) ?? false,
  setBoolean: (key: string, value: boolean): void => storage.set(key, value),
  delete: (key: string): void => storage.delete(key),
  clearAll: (): void => storage.clearAll(),

  getObject: <T>(key: string): T | null => {
    const raw = storage.getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setObject: <T>(key: string, value: T): void => {
    storage.set(key, JSON.stringify(value));
  },
};

// ─── Secure Storage: Tokens & sensitive credentials ─────────
// Uses iOS Keychain / Android Keystore for hardware-backed encryption
const SECURE_SERVICE = 'com.bestoclinic.secure';

export const secureStorage = {
  async setToken(key: string, value: string): Promise<void> {
    if (Keychain) {
      try {
        await Keychain.setGenericPassword(key, value, {
          service: `${SECURE_SERVICE}.${key}`,
          accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        });
        return;
      } catch (e) {
        console.warn('Keychain failed, falling back to MMKV:', e);
      }
    }
    // Fallback to MMKV for Expo Go
    secureStorageFallback.set(key, value);
  },

  async getToken(key: string): Promise<string | null> {
    if (Keychain) {
      try {
        const result = await Keychain.getGenericPassword({
          service: `${SECURE_SERVICE}.${key}`,
        });
        if (result && result.password) {
          return result.password;
        }
      } catch (e) {
        console.warn('Keychain failed, falling back to MMKV:', e);
      }
    }
    // Fallback to MMKV for Expo Go
    return secureStorageFallback.getString(key) || null;
  },

  async deleteToken(key: string): Promise<void> {
    if (Keychain) {
      try {
        await Keychain.resetGenericPassword({
          service: `${SECURE_SERVICE}.${key}`,
        });
        return;
      } catch {
        // Ignore errors on deletion
      }
    }
    // Fallback to MMKV for Expo Go
    secureStorageFallback.delete(key);
  },

  async clearAll(): Promise<void> {
    const keys = ['access_token', 'refresh_token', 'user_data'];
    await Promise.all(keys.map((k) => this.deleteToken(k)));
  },
};
