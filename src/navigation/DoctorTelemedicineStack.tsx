import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { DoctorTelemedicineStackParamList } from '../types/navigation';
import { DoctorTelemedicineScreen } from '../screens/doctor/DoctorTelemedicineScreen';
import { DoctorEmergencyScreen } from '../screens/doctor/DoctorEmergencyScreen';
import { DoctorChatInboxScreen } from '../screens/doctor/DoctorChatInboxScreen';

const Stack = createNativeStackNavigator<DoctorTelemedicineStackParamList>();

export function DoctorTelemedicineStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TelemedicineList" component={DoctorTelemedicineScreen} />
      <Stack.Screen name="EmergencyQueue" component={DoctorEmergencyScreen} />
      <Stack.Screen name="ChatInbox" component={DoctorChatInboxScreen} />
    </Stack.Navigator>
  );
}
