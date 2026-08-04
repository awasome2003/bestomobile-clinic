import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../types/navigation';
import { WelcomeScreen } from '../screens/auth/WelcomeScreen';
import { OnboardingScreen } from '../screens/auth/OnboardingScreen';
import { JoinClinicScreen } from '../screens/auth/JoinClinicScreen';
import { BrowseScreen } from '../screens/auth/BrowseScreen';
import { ClinicDetailScreen } from '../screens/auth/ClinicDetailScreen';
import { DoctorDetailScreen } from '../screens/auth/DoctorDetailScreen';
import { UnifiedLoginScreen } from '../screens/auth/UnifiedLoginScreen';
import { ClinicCodeScreen } from '../screens/auth/ClinicCodeScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { PolicyScreen } from '../screens/shared/PolicyScreen';
import { DentalScanChatbotScreen } from '../screens/auth/DentalScanChatbotScreen';
import { PrescriptionScannerScreen } from '../screens/auth/PrescriptionScannerScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="JoinClinic" component={JoinClinicScreen} />
      <Stack.Screen name="Browse" component={BrowseScreen} />
      <Stack.Screen name="ClinicDetail" component={ClinicDetailScreen} />
      <Stack.Screen name="DoctorDetail" component={DoctorDetailScreen} />
      <Stack.Screen name="UnifiedLogin" component={UnifiedLoginScreen} />
      <Stack.Screen name="ClinicCode" component={ClinicCodeScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="Policy" component={PolicyScreen} />
      <Stack.Screen name="DentalScanChatbot" component={DentalScanChatbotScreen} />
      <Stack.Screen name="PrescriptionScanner" component={PrescriptionScannerScreen} />
    </Stack.Navigator>
  );
}
