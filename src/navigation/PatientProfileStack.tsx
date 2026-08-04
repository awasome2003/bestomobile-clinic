import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PatientProfileStackParamList } from '../types/navigation';
import { ProfileHomeScreen } from '../screens/patient/ProfileHomeScreen';
import { EditProfileScreen } from '../screens/patient/EditProfileScreen';
import { PaymentHistoryScreen } from '../screens/patient/PaymentHistoryScreen';
import { FinancialSummaryScreen } from '../screens/patient/FinancialSummaryScreen';
import { ShareRecordsScreen } from '../screens/patient/ShareRecordsScreen';
import { ConsentListScreen } from '../screens/patient/ConsentListScreen';
import { AccessLogScreen } from '../screens/patient/AccessLogScreen';
import { AccessLogDetailScreen } from '../screens/patient/AccessLogDetailScreen';
import { ReviewScreen } from '../screens/patient/ReviewScreen';
import { SettingsScreen } from '../screens/shared/SettingsScreen';
import { PolicyScreen } from '../screens/shared/PolicyScreen';
import { BecomeGuardianScreen } from '../screens/patient/BecomeGuardianScreen';
import { DependentsScreen } from '../screens/patient/DependentsScreen';
import { AddDependentScreen } from '../screens/patient/AddDependentScreen';
import { EditDependentScreen } from '../screens/patient/EditDependentScreen';
import { DependentComplianceScreen } from '../screens/patient/DependentComplianceScreen';

const Stack = createNativeStackNavigator<PatientProfileStackParamList>();

export function PatientProfileStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={ProfileHomeScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} />
      <Stack.Screen name="FinancialSummary" component={FinancialSummaryScreen} />
      <Stack.Screen name="ShareRecords" component={ShareRecordsScreen} />
      <Stack.Screen name="ConsentList" component={ConsentListScreen} />
      <Stack.Screen name="AccessLog" component={AccessLogScreen} />
      <Stack.Screen name="AccessLogDetail" component={AccessLogDetailScreen} />
      <Stack.Screen name="Review" component={ReviewScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Policy" component={PolicyScreen} />
      <Stack.Screen name="BecomeGuardian" component={BecomeGuardianScreen} />
      <Stack.Screen name="Dependents" component={DependentsScreen} />
      <Stack.Screen name="AddDependent" component={AddDependentScreen} />
      <Stack.Screen name="EditDependent" component={EditDependentScreen} />
      <Stack.Screen name="DependentCompliance" component={DependentComplianceScreen} />
    </Stack.Navigator>
  );
}
