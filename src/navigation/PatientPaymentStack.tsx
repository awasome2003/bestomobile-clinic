import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PatientPaymentStackParamList } from '../types/navigation';
import { PaymentListScreen } from '../screens/patient/PaymentListScreen';
import { FinancialSummaryScreen } from '../screens/patient/FinancialSummaryScreen';

const Stack = createNativeStackNavigator<PatientPaymentStackParamList>();

export function PatientPaymentStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PaymentList" component={PaymentListScreen} />
      <Stack.Screen name="FinancialSummary" component={FinancialSummaryScreen} />
    </Stack.Navigator>
  );
}
