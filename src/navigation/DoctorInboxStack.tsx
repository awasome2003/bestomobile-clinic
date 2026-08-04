import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { DoctorInboxStackParamList } from '../types/navigation';
import { InboxFeedScreen } from '../screens/doctor/v2/InboxFeedScreen';

const Stack = createNativeStackNavigator<DoctorInboxStackParamList>();

export function DoctorInboxStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="InboxFeed" component={InboxFeedScreen} />
    </Stack.Navigator>
  );
}
