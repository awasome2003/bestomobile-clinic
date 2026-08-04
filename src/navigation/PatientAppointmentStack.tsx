import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PatientAppointmentStackParamList } from '../types/navigation';
import { AppointmentListScreen } from '../screens/patient/AppointmentListScreen';
import { AppointmentDetailScreen } from '../screens/patient/AppointmentDetailScreen';
import { BookAppointmentScreen } from '../screens/patient/BookAppointmentScreen';

const Stack = createNativeStackNavigator<PatientAppointmentStackParamList>();

export function PatientAppointmentStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AppointmentList" component={AppointmentListScreen} />
      <Stack.Screen name="AppointmentDetail" component={AppointmentDetailScreen} />
      <Stack.Screen name="BookAppointment" component={BookAppointmentScreen} />
    </Stack.Navigator>
  );
}
