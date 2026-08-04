import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PatientHealthStackParamList } from '../types/navigation';
import { HealthHomeScreen } from '../screens/patient/HealthHomeScreen';
import { MedicalHistoryScreen } from '../screens/patient/MedicalHistoryScreen';
import { ConsultationDetailScreen } from '../screens/patient/ConsultationDetailScreen';
import { PrescriptionListScreen } from '../screens/patient/PrescriptionListScreen';
import { PrescriptionDetailScreen } from '../screens/patient/PrescriptionDetailScreen';
import { CareTaskListScreen } from '../screens/patient/CareTaskListScreen';
import { CareTaskDetailScreen } from '../screens/patient/CareTaskDetailScreen';
import { DentalScanListScreen } from '../screens/patient/DentalScanListScreen';
import { EodChecklistScreen } from '../screens/patient/EodChecklistScreen';

const Stack = createNativeStackNavigator<PatientHealthStackParamList>();

export function PatientHealthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HealthHome" component={HealthHomeScreen} />
      <Stack.Screen name="MedicalHistory" component={MedicalHistoryScreen} />
      <Stack.Screen name="ConsultationDetail" component={ConsultationDetailScreen} />
      <Stack.Screen name="PrescriptionList" component={PrescriptionListScreen} />
      <Stack.Screen name="PrescriptionDetail" component={PrescriptionDetailScreen} />
      <Stack.Screen name="CareTaskList" component={CareTaskListScreen} />
      <Stack.Screen name="CareTaskDetail" component={CareTaskDetailScreen} />
      <Stack.Screen name="DentalScanList" component={DentalScanListScreen} />
      <Stack.Screen name="EodChecklist" component={EodChecklistScreen} />
    </Stack.Navigator>
  );
}
