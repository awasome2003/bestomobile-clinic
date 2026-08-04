import React, { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import notifee from '@notifee/react-native';
import { useAuthStore } from '../store/auth.store';
import { isPatientRole, isStaffRole } from '../constants/roles';
import { AuthStack } from './AuthStack';
import { PatientTabNavigator } from './PatientTabNavigator';
import { DoctorTabNavigator } from './DoctorTabNavigator';
import { ModalStack } from './ModalStack';
import { IncomingCallPresenter } from './IncomingCallPresenter';
import { SharedRecordViewScreen } from '../screens/shared/SharedRecordViewScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { initSocket, disconnectSocket } from '../api/socket';
import { setupNotificationChannels } from '../services/notification-channels';
import {
  displayLocalNotification,
  handleNotificationAction,
} from '../services/notification-handler';
import {
  requestPermission,
  onNotificationReceived,
  onTokenRefresh,
  getInitialNotification,
} from '../services/push-notification.service';
import { authApi } from '../api/auth.api';
import { mmkv } from '../utils/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { isAuthenticated, isHydrated, user, hydrate, logout } = useAuthStore();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Connect/disconnect WebSocket based on auth state
  useEffect(() => {
    if (isAuthenticated) {
      initSocket();
    } else {
      disconnectSocket();
    }
    return () => disconnectSocket();
  }, [isAuthenticated]);

  // Initialize push notifications when authenticated
  const pushInitialized = useRef(false);
  useEffect(() => {
    if (!isAuthenticated || pushInitialized.current) return;
    pushInitialized.current = true;

    let unsubMessage: (() => void) | undefined;
    let unsubTokenRefresh: (() => void) | undefined;
    let unsubForegroundEvent: (() => void) | undefined;

    const initPush = async () => {
      // 1. Create Android notification channels
      await setupNotificationChannels();

      // 2. Request permission + get FCM token
      const fcmToken = await requestPermission();
      if (__DEV__) console.log('[Push] FCM token:', fcmToken ? fcmToken.slice(0, 20) + '...' : 'NULL');
      if (fcmToken) {
        const deviceId = mmkv.getString(STORAGE_KEYS.DEVICE_ID) || 'default';
        const platform = Platform.OS as 'android' | 'ios';
        authApi.registerDevice({ fcmToken, deviceId, platform }).catch((e: any) => {
          if (__DEV__) console.warn('[Push] register-device failed:', e?.message);
        });
      }

      // 3. Foreground message handler — display local notification with action buttons
      unsubMessage = onNotificationReceived(async (remoteMessage: any) => {
        await displayLocalNotification(remoteMessage);
      });

      // 4. Foreground notifee event handler — action button presses
      unsubForegroundEvent = notifee.onForegroundEvent((event) => {
        handleNotificationAction(event);
      });

      // 5. Token refresh handler
      unsubTokenRefresh = onTokenRefresh((newToken: string) => {
        const deviceId = mmkv.getString(STORAGE_KEYS.DEVICE_ID) || 'default';
        const platform = Platform.OS as 'android' | 'ios';
        authApi.registerDevice({ fcmToken: newToken, deviceId, platform }).catch(() => {});
      });

      // 6. Handle cold-start from notification tap
      const initialNotification = await getInitialNotification();
      if (initialNotification?.data) {
        // Small delay to let navigation mount
        setTimeout(() => {
          handleNotificationAction({
            type: 1, // EventType.PRESS
            detail: {
              notification: { data: initialNotification.data },
              pressAction: { id: 'default' },
            },
          } as any);
        }, 1000);
      }
    };

    initPush().catch((e) => {
      if (__DEV__) console.error('[Push] initPush failed:', e);
    });

    return () => {
      unsubMessage?.();
      unsubTokenRefresh?.();
      unsubForegroundEvent?.();
      pushInitialized.current = false;
    };
  }, [isAuthenticated]);

  // Force re-login if authenticated but role is missing or unknown
  // (must be in useEffect, not during render — calling logout() during render violates React rules)
  useEffect(() => {
    if (isAuthenticated && isHydrated && splashDone && user) {
      if (!user.role || (!isStaffRole(user.role) && !isPatientRole(user.role))) {
        logout();
      }
    }
    if (isAuthenticated && isHydrated && splashDone && !user) {
      logout();
    }
  }, [isAuthenticated, isHydrated, splashDone, user, logout]);

  // Show animated splash while hydrating or animation still playing
  if (!isHydrated || !splashDone) {
    return <SplashScreen onFinish={() => setSplashDone(true)} />;
  }

  // Resolve which screen group to show for authenticated users
  const getAuthenticatedScreens = () => {
    if (!user?.role || (!isStaffRole(user.role) && !isPatientRole(user.role))) {
      // Invalid role — useEffect above will trigger logout, show Auth meanwhile
      return <Stack.Screen name="Auth" component={AuthStack} />;
    }
    if (isStaffRole(user.role)) {
      return (
        <>
          <Stack.Screen name="DoctorApp" component={DoctorTabNavigator} />
          <Stack.Screen
            name="Modal"
            component={ModalStack}
            options={{ presentation: 'transparentModal', headerShown: false, animation: 'none' }}
          />
        </>
      );
    }
    return (
      <>
        <Stack.Screen name="PatientApp" component={PatientTabNavigator} />
        <Stack.Screen
          name="Modal"
          component={ModalStack}
          options={{ presentation: 'transparentModal', headerShown: false, animation: 'none' }}
        />
      </>
    );
  };

  return (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthStack} />
        ) : (
          getAuthenticatedScreens()
        )}
        {/*
         * Declared last on purpose: React Navigation treats the first-declared
         * screen as the initial route, so keeping SharedRecordView here means a
         * normal cold start lands on Auth/PatientApp/DoctorApp. It stays
         * reachable via the `shared/:token` deep link.
         */}
        <Stack.Screen name="SharedRecordView" component={SharedRecordViewScreen} />
      </Stack.Navigator>
      {/*
       * Global incoming-call presenter — listens to useIncomingCallStore
       * and pops the full-screen modal whenever a call rings. Renders
       * nothing visible. Only mounted while authenticated so logged-out
       * users can't be navigated into protected routes.
       */}
      {isAuthenticated && <IncomingCallPresenter />}
    </>
  );
}
