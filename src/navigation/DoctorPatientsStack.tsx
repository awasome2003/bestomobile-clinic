import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { DoctorPatientsStackParamList } from '../types/navigation';
import { PatientListScreen } from '../screens/doctor/v2/PatientListScreen';
import { PatientRecordScreen } from '../screens/doctor/v2/PatientRecordScreen';
import { PatientComplianceScreen } from '../screens/doctor/PatientComplianceScreen';
import { ConsentListScreen } from '../screens/doctor/ConsentListScreen';
import { ConsentDetailScreen } from '../screens/doctor/ConsentDetailScreen';
import { InvoiceListScreen } from '../screens/doctor/InvoiceListScreen';
import { InvoiceDetailScreen } from '../screens/doctor/InvoiceDetailScreen';
import { ComplianceSummaryScreen } from '../screens/doctor/v2/ComplianceSummaryScreen';

const Stack = createNativeStackNavigator<DoctorPatientsStackParamList>();

export function DoctorPatientsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PatientList" component={PatientListScreen} />
      <Stack.Screen name="PatientRecord" component={PatientRecordScreen} />
      <Stack.Screen name="PatientCompliance" component={PatientComplianceScreen} />
      <Stack.Screen name="ComplianceSummary" component={ComplianceSummaryScreen} />
      <Stack.Screen name="ConsentList" component={ConsentListScreen} />
      <Stack.Screen name="ConsentDetail" component={ConsentDetailScreen} />
      <Stack.Screen name="InvoiceList" component={InvoiceListScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
    </Stack.Navigator>
  );
}
