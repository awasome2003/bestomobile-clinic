import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { DoctorMoreStackParamList } from '../types/navigation';

// More home screen (CategorizedGrid)
import { MoreScreen } from '../screens/doctor/v2/MoreScreen';

// Profile & Account
import { ProfileScreen } from '../screens/doctor/v2/ProfileScreen';
import { EditProfileScreen } from '../screens/doctor/EditProfileScreen';
import { SettingsScreen } from '../screens/shared/v2/SettingsScreen';
import { PolicyScreen } from '../screens/shared/PolicyScreen';

// Clinic Operations
import { InventoryListScreen } from '../screens/doctor/v2/InventoryListScreen';
import { InventoryDetailScreen } from '../screens/doctor/InventoryDetailScreen';
import { InventoryRestockScreen } from '../screens/doctor/InventoryRestockScreen';
import { RoomMonitorScreen } from '../screens/doctor/v2/RoomMonitorScreen';
import { QueueManagementScreen } from '../screens/doctor/v2/QueueManagementScreen';

// Clinical
import { TemplateListScreen } from '../screens/doctor/v2/TemplateListScreen';
import { TemplateFormScreen } from '../screens/doctor/TemplateFormScreen';
import { ProcedureListScreen } from '../screens/doctor/v2/ProcedureListScreen';
import { ProcedureFormScreen } from '../screens/doctor/ProcedureFormScreen';
import { ProcedureAvailabilityScreen } from '../screens/doctor/ProcedureAvailabilityScreen';
import { AvailabilityOverviewScreen } from '../screens/doctor/v2/AvailabilityOverviewScreen';
import { ScheduleManagementScreen } from '../screens/doctor/v2/ScheduleManagementScreen';
import { PrescriptionListScreen } from '../screens/doctor/v2/PrescriptionListScreen';
import { PrescriptionDetailScreen } from '../screens/doctor/v2/PrescriptionDetailScreen';
import { FollowUpListScreen } from '../screens/doctor/v2/FollowUpListScreen';

// Insights
import { AnalyticsDashboardScreen } from '../screens/doctor/v2/AnalyticsDashboardScreen';
import { ComplianceSummaryScreen } from '../screens/doctor/v2/ComplianceSummaryScreen';
import { ConsultationListScreen } from '../screens/doctor/v2/ConsultationListScreen';

// Telemedicine
import { DoctorTelemedicineScreen } from '../screens/doctor/DoctorTelemedicineScreen';

const Stack = createNativeStackNavigator<DoctorMoreStackParamList>();

export function DoctorMoreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Root */}
      <Stack.Screen name="MoreHome" component={MoreScreen} />

      {/* Profile & Account */}
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Policy" component={PolicyScreen} />

      {/* Clinic Operations */}
      <Stack.Screen name="InventoryList" component={InventoryListScreen} />
      <Stack.Screen name="InventoryDetail" component={InventoryDetailScreen} />
      <Stack.Screen name="InventoryRestock" component={InventoryRestockScreen} />
      <Stack.Screen name="RoomMonitor" component={RoomMonitorScreen} />
      <Stack.Screen name="QueueManagement" component={QueueManagementScreen} />

      {/* Clinical */}
      <Stack.Screen name="TemplateList" component={TemplateListScreen} />
      <Stack.Screen name="TemplateForm" component={TemplateFormScreen} />
      <Stack.Screen name="ProcedureList" component={ProcedureListScreen} />
      <Stack.Screen name="ProcedureForm" component={ProcedureFormScreen} />
      <Stack.Screen name="ProcedureAvailability" component={ProcedureAvailabilityScreen} />
      <Stack.Screen name="AvailabilityOverview" component={AvailabilityOverviewScreen} />
      <Stack.Screen name="ScheduleManagement" component={ScheduleManagementScreen} />
      <Stack.Screen name="PrescriptionList" component={PrescriptionListScreen} />
      <Stack.Screen name="PrescriptionDetail" component={PrescriptionDetailScreen} />
      <Stack.Screen name="FollowUpList" component={FollowUpListScreen} />

      {/* Insights */}
      <Stack.Screen name="AnalyticsDashboard" component={AnalyticsDashboardScreen} />
      <Stack.Screen name="ComplianceSummary" component={ComplianceSummaryScreen} />
      <Stack.Screen name="ConsultationList" component={ConsultationListScreen} />

      {/* Telemedicine */}
      <Stack.Screen name="TelemedicineList" component={DoctorTelemedicineScreen} />
    </Stack.Navigator>
  );
}
