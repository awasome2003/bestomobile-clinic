import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { DoctorHomeStackParamList } from '../types/navigation';
import { DashboardScreen } from '../screens/doctor/v2/DashboardScreen';
import { NotificationListScreen } from '../screens/shared/v2/NotificationListScreen';
import { RoomMonitorScreen } from '../screens/doctor/v2/RoomMonitorScreen';
import { AnalyticsDashboardScreen } from '../screens/doctor/v2/AnalyticsDashboardScreen';
import { QueueManagementScreen } from '../screens/doctor/v2/QueueManagementScreen';

const Stack = createNativeStackNavigator<DoctorHomeStackParamList>();

export function DoctorHomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="NotificationList" component={NotificationListScreen} />
      <Stack.Screen name="RoomMonitor" component={RoomMonitorScreen} />
      <Stack.Screen name="AnalyticsDashboard" component={AnalyticsDashboardScreen} />
      <Stack.Screen name="QueueManagement" component={QueueManagementScreen} />
    </Stack.Navigator>
  );
}
