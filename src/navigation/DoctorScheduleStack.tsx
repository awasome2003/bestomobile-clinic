import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { DoctorScheduleStackParamList } from '../types/navigation';
import { ScheduleScreen } from '../screens/doctor/v2/ScheduleScreen';
import { AppointmentDetailScreen } from '../screens/doctor/AppointmentDetailScreen';
import { ConsultationScreen } from '../screens/doctor/v2/ConsultationScreen';
import { PrescriptionFormScreen } from '../screens/doctor/PrescriptionFormScreen';
import { PrescriptionListScreen } from '../screens/doctor/v2/PrescriptionListScreen';
import { PrescriptionDetailScreen } from '../screens/doctor/v2/PrescriptionDetailScreen';
import { FollowUpListScreen } from '../screens/doctor/v2/FollowUpListScreen';
import { ProcedureListScreen } from '../screens/doctor/v2/ProcedureListScreen';
import { ProcedureAvailabilityScreen } from '../screens/doctor/ProcedureAvailabilityScreen';
import { ScheduleManagementScreen } from '../screens/doctor/v2/ScheduleManagementScreen';
import { TemplateListScreen } from '../screens/doctor/v2/TemplateListScreen';
import { TemplateFormScreen } from '../screens/doctor/TemplateFormScreen';
import { DoctorAppointmentCreateScreen } from '../screens/doctor/DoctorAppointmentCreateScreen';
import { ConsultationListScreen } from '../screens/doctor/v2/ConsultationListScreen';
import { ProcedureFormScreen } from '../screens/doctor/ProcedureFormScreen';
import { AvailabilityOverviewScreen } from '../screens/doctor/v2/AvailabilityOverviewScreen';
import { DentalScanReviewListScreen } from '../screens/doctor/DentalScanReviewListScreen';
import { DentalScanReviewDetailScreen } from '../screens/doctor/DentalScanReviewDetailScreen';

const Stack = createNativeStackNavigator<DoctorScheduleStackParamList>();

export function DoctorScheduleStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Schedule" component={ScheduleScreen} />
      <Stack.Screen name="ScheduleManagement" component={ScheduleManagementScreen} />
      <Stack.Screen name="AppointmentDetail" component={AppointmentDetailScreen} />
      <Stack.Screen name="Consultation" component={ConsultationScreen} />
      <Stack.Screen name="PrescriptionForm" component={PrescriptionFormScreen} />
      <Stack.Screen name="PrescriptionList" component={PrescriptionListScreen} />
      <Stack.Screen name="PrescriptionDetail" component={PrescriptionDetailScreen} />
      <Stack.Screen name="FollowUpList" component={FollowUpListScreen} />
      <Stack.Screen name="ProcedureList" component={ProcedureListScreen} />
      <Stack.Screen name="ProcedureAvailability" component={ProcedureAvailabilityScreen} />
      <Stack.Screen name="TemplateList" component={TemplateListScreen} />
      <Stack.Screen name="TemplateForm" component={TemplateFormScreen} />
      <Stack.Screen name="CreateAppointment" component={DoctorAppointmentCreateScreen} />
      <Stack.Screen name="ConsultationList" component={ConsultationListScreen} />
      <Stack.Screen name="ProcedureForm" component={ProcedureFormScreen} />
      <Stack.Screen name="AvailabilityOverview" component={AvailabilityOverviewScreen} />
      <Stack.Screen name="DentalScanReviewList" component={DentalScanReviewListScreen} />
      <Stack.Screen name="DentalScanReviewDetail" component={DentalScanReviewDetailScreen} />
    </Stack.Navigator>
  );
}
