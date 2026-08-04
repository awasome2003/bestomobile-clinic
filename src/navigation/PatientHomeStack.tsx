import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PatientHomeStackParamList } from '../types/navigation';
import { DashboardScreen } from '../screens/patient/DashboardScreen';
import { NotificationListScreen } from '../screens/shared/NotificationListScreen';

const Stack = createNativeStackNavigator<PatientHomeStackParamList>();

export function PatientHomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="NotificationList" component={NotificationListScreen} />
    </Stack.Navigator>
  );
}
