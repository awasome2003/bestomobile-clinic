import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ModalParamList } from '../types/navigation';
import { EmergencyChatScreen } from '../screens/shared/EmergencyChatScreen';
import { VideoCallScreen } from '../screens/shared/VideoCallScreen';
import { IncomingCallScreen } from '../screens/shared/IncomingCallScreen';
import { SessionChatScreen } from '../screens/shared/SessionChatScreen';
import { EmergencyTriageScreen } from '../screens/patient/EmergencyTriageScreen';
import { DentalScanCameraScreen } from '../screens/patient/DentalScanCameraScreen';
import { DentalScanResultScreen } from '../screens/patient/DentalScanResultScreen';

const Stack = createNativeStackNavigator<ModalParamList>();

export function ModalStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Full-screen takeover for incoming calls (cannot be swiped away) */}
      <Stack.Screen
        name="IncomingCall"
        component={IncomingCallScreen}
        options={{
          presentation: 'fullScreenModal',
          animation: 'fade',
          gestureEnabled: false,
        }}
      />

      {/* Active video call surface */}
      <Stack.Screen
        name="VideoCall"
        component={VideoCallScreen}
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
          gestureEnabled: false,
        }}
      />

      {/* Persisted session chat thread */}
      <Stack.Screen
        name="SessionChat"
        component={SessionChatScreen}
        options={{
          presentation: 'modal',
          animation: 'slide_from_right',
        }}
      />

      {/* Patient triage flow */}
      <Stack.Screen
        name="EmergencyTriage"
        component={EmergencyTriageScreen}
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />

      {/* Legacy emergency chat — keep around until we fully cut it over */}
      <Stack.Screen name="EmergencyChat" component={EmergencyChatScreen} />

      {/* Dental Scan — platform feature, accessible from auth flow chatbot */}
      <Stack.Screen
        name="DentalScanCamera"
        component={DentalScanCameraScreen}
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="DentalScanResult"
        component={DentalScanResultScreen}
        options={{
          presentation: 'modal',
          animation: 'slide_from_right',
        }}
      />

    </Stack.Navigator>
  );
}
