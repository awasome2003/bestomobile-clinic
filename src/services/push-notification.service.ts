import { Platform } from 'react-native';
import { mmkv } from '../utils/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';

// ── Graceful Firebase import ──
let messaging: any = null;
try {
  messaging = require('@react-native-firebase/messaging').default;
} catch {
  console.warn('[PushNotification] Firebase messaging not available');
}

/**
 * Request notification permission and retrieve the FCM token.
 * On iOS, prompts the user for permission.
 * Returns the FCM token string or null if unavailable / denied.
 */
export async function requestPermission(): Promise<string | null> {
  if (!messaging) {
    console.warn('[PushNotification] Firebase messaging not installed');
    return null;
  }

  try {
    // Check / request authorization (iOS primarily; Android 13+ via the native module)
    const authStatus = await messaging().requestPermission();
    // AuthorizationStatus: -1=NOT_DETERMINED, 0=DENIED, 1=AUTHORIZED, 2=PROVISIONAL
    const isAuthorized = authStatus === 1 || authStatus === 2;

    if (!isAuthorized) {
      console.warn('[PushNotification] Permission denied, status:', authStatus);
      return null;
    }

    // On Android, ensure the APNs token has been registered (no-op on Android)
    if (Platform.OS === 'ios') {
      await messaging().registerDeviceForRemoteMessages();
    }

    const fcmToken = await messaging().getToken();
    if (fcmToken) {
      mmkv.setString(STORAGE_KEYS.FCM_TOKEN, fcmToken);
    }

    return fcmToken ?? null;
  } catch (error) {
    console.error('[PushNotification] requestPermission error:', error);
    return null;
  }
}

/**
 * Listen for notifications received while the app is in the foreground.
 * Returns an unsubscribe function.
 */
export function onNotificationReceived(
  callback: (remoteMessage: any) => void,
): () => void {
  if (!messaging) {
    return () => {};
  }

  try {
    const unsubscribe = messaging().onMessage(callback);
    return unsubscribe;
  } catch (error) {
    console.error('[PushNotification] onNotificationReceived error:', error);
    return () => {};
  }
}

/**
 * Listen for notification taps when the app is in background or quit state
 * and the user taps the notification (bringing the app to foreground).
 * Returns an unsubscribe function.
 */
export function onNotificationOpened(
  callback: (remoteMessage: any) => void,
): () => void {
  if (!messaging) {
    return () => {};
  }

  try {
    const unsubscribe = messaging().onNotificationOpenedApp(callback);
    return unsubscribe;
  } catch (error) {
    console.error('[PushNotification] onNotificationOpened error:', error);
    return () => {};
  }
}

/**
 * Check if the app was launched by tapping a notification (from quit state).
 * Should be called once at app startup.
 * Returns the notification data or null.
 */
export async function getInitialNotification(): Promise<any> {
  if (!messaging) {
    return null;
  }

  try {
    const remoteMessage = await messaging().getInitialNotification();
    return remoteMessage ?? null;
  } catch (error) {
    console.error('[PushNotification] getInitialNotification error:', error);
    return null;
  }
}

/**
 * Subscribe the device to a topic for targeted push notifications.
 * Useful for branch-specific or role-specific broadcasts.
 */
export async function subscribeTopic(topic: string): Promise<void> {
  if (!messaging) {
    return;
  }

  try {
    await messaging().subscribeToTopic(topic);
    if (__DEV__) console.log('[PushNotification] Subscribed to topic:', topic);
  } catch (error) {
    console.error('[PushNotification] subscribeTopic error:', error);
  }
}

/**
 * Unsubscribe the device from a topic.
 */
export async function unsubscribeTopic(topic: string): Promise<void> {
  if (!messaging) {
    return;
  }

  try {
    await messaging().unsubscribeFromTopic(topic);
    if (__DEV__) console.log('[PushNotification] Unsubscribed from topic:', topic);
  } catch (error) {
    console.error('[PushNotification] unsubscribeTopic error:', error);
  }
}

/**
 * Retrieve the cached FCM token from local storage.
 * Returns null if never fetched.
 */
export function getCachedFCMToken(): string | null {
  return mmkv.getString(STORAGE_KEYS.FCM_TOKEN) ?? null;
}

/**
 * Listen for FCM token refresh events.
 * When the token refreshes, update local storage and invoke the callback.
 * Returns an unsubscribe function.
 */
export function onTokenRefresh(
  callback: (newToken: string) => void,
): () => void {
  if (!messaging) {
    return () => {};
  }

  try {
    const unsubscribe = messaging().onTokenRefresh((token: string) => {
      mmkv.setString(STORAGE_KEYS.FCM_TOKEN, token);
      callback(token);
    });
    return unsubscribe;
  } catch (error) {
    console.error('[PushNotification] onTokenRefresh error:', error);
    return () => {};
  }
}
