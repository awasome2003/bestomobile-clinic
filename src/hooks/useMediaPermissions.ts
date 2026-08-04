import { useState, useCallback } from 'react';
import { Platform, PermissionsAndroid, Alert, Linking } from 'react-native';

/**
 * Hook to request camera & microphone permissions for video calls.
 * Android: uses PermissionsAndroid API.
 * iOS: react-native-webrtc auto-requests via Info.plist descriptions.
 */
export function useMediaPermissions() {
  const [granted, setGranted] = useState(false);
  const [checking, setChecking] = useState(false);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    setChecking(true);
    try {
      if (Platform.OS === 'android') {
        const results = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        ]);

        const allGranted = Object.values(results).every(
          (r) => r === PermissionsAndroid.RESULTS.GRANTED,
        );

        if (!allGranted) {
          Alert.alert(
            'Permissions Required',
            'Camera and microphone access are required for video calls. Please enable them in Settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ],
          );
        }

        setGranted(allGranted);
        return allGranted;
      }

      // iOS: permissions auto-requested by react-native-webrtc getUserMedia
      setGranted(true);
      return true;
    } catch {
      setGranted(false);
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  return { granted, checking, requestPermissions };
}
