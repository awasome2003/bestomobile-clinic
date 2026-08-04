import { Platform, PermissionsAndroid } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export interface UserLocation {
  lat: number;
  lon: number;
}

export type LocationErrorCode = 'PERMISSION_DENIED' | 'TIMEOUT' | 'UNAVAILABLE';

export class LocationError extends Error {
  code: LocationErrorCode;

  constructor(code: LocationErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'LocationError';
    Object.setPrototypeOf(this, LocationError.prototype);
  }
}

/** Extract the location error code from an error (duck-typed for Hermes safety) */
export function getLocationErrorCode(err: unknown): LocationErrorCode | null {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as any).code;
    if (code === 'PERMISSION_DENIED' || code === 'TIMEOUT' || code === 'UNAVAILABLE') {
      return code;
    }
  }
  return null;
}

/**
 * Get the user's current location.
 * Requests permission on Android; on iOS the Info.plist key handles it.
 * Resolves with { lat, lon } or throws LocationError.
 */
export async function getUserLocation(timeoutMs = 25000): Promise<UserLocation> {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );
      if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        throw new LocationError(
          'PERMISSION_DENIED',
          'Location permission permanently denied. Please enable it in Settings.',
        );
      }
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        throw new LocationError(
          'PERMISSION_DENIED',
          'Location permission denied',
        );
      }
    } catch (permErr) {
      if (permErr instanceof LocationError || getLocationErrorCode(permErr)) {
        throw permErr;
      }
      throw new LocationError('PERMISSION_DENIED', 'Could not request location permission');
    }
  }
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (pos) => {
        resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      (err) => {
        // Geolocation error codes: 1=PERMISSION_DENIED, 2=POSITION_UNAVAILABLE, 3=TIMEOUT
        if (err.code === 1) {
          reject(new LocationError('PERMISSION_DENIED', 'Location permission denied'));
        } else if (err.code === 3) {
          reject(new LocationError('TIMEOUT', 'Location request timed out'));
        } else {
          reject(new LocationError('UNAVAILABLE', err.message || 'Location unavailable'));
        }
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}
