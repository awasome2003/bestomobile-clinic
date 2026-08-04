import React, { useRef, useEffect } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../types/navigation';
import { DentalScanWidget, DentalScanWidgetHandle } from '../../components/chatbot/DentalScanWidget';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'DentalScanChatbot'>;

/**
 * Thin wrapper — opens the chatbot widget immediately as a full-screen modal.
 * The primary UX is the floating widget on WelcomeScreen; this screen exists
 * for backward compatibility if navigated to directly.
 */
export function DentalScanChatbotScreen() {
  const navigation = useNavigation<Nav>();
  const widgetRef = useRef<DentalScanWidgetHandle>(null);

  useEffect(() => {
    // Auto-open the widget when this screen mounts
    const timer = setTimeout(() => widgetRef.current?.open(), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <DentalScanWidget
        ref={widgetRef}
        onNavigateToClinic={() => navigation.navigate('JoinClinic')}
        onClose={() => navigation.goBack()}
      />
    </View>
  );
}
