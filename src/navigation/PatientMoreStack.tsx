import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PatientMoreStackParamList } from '../types/navigation';
import { ProfileScreen } from '../screens/patient/ProfileScreen';
import { EditProfileScreen } from '../screens/patient/EditProfileScreen';
import { ConsentListScreen } from '../screens/patient/ConsentListScreen';
import { AccessLogScreen } from '../screens/patient/AccessLogScreen';
import { AccessLogDetailScreen } from '../screens/patient/AccessLogDetailScreen';
import { ReviewScreen } from '../screens/patient/ReviewScreen';
import { SettingsScreen } from '../screens/shared/SettingsScreen';
import { PolicyScreen } from '../screens/shared/PolicyScreen';
import { DependentsScreen } from '../screens/patient/DependentsScreen';
import { AddDependentScreen } from '../screens/patient/AddDependentScreen';
import { EditDependentScreen } from '../screens/patient/EditDependentScreen';
import { DependentComplianceScreen } from '../screens/patient/DependentComplianceScreen';

const Stack = createNativeStackNavigator<PatientMoreStackParamList>();

export function PatientMoreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ConsentList" component={ConsentListScreen} />
      <Stack.Screen name="AccessLog" component={AccessLogScreen} />
      <Stack.Screen name="AccessLogDetail" component={AccessLogDetailScreen} />
      <Stack.Screen name="Review" component={ReviewScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Policy" component={PolicyScreen} />
      <Stack.Screen name="Dependents" component={DependentsScreen} />
      <Stack.Screen name="AddDependent" component={AddDependentScreen} />
      <Stack.Screen name="EditDependent" component={EditDependentScreen} />
      <Stack.Screen name="DependentCompliance" component={DependentComplianceScreen} />
    </Stack.Navigator>
  );
}
