import React, { useEffect } from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { Text, Avatar } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { useDoctorStore } from '../../store/doctor.store';

export function ActiveConsultationBar() {
  const { colors, radius: r, shadows } = useTheme();
  const navigation = useNavigation<any>();
  const activeConsultation = useDoctorStore((s) => s.activeConsultation);

  const translateY = useSharedValue(80);

  useEffect(() => {
    translateY.value = withSpring(activeConsultation ? 0 : 80, {
      damping: 20,
      stiffness: 200,
    });
  }, [activeConsultation, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const handlePress = () => {
    if (!activeConsultation) return;
    const parent = navigation.getParent?.() || navigation;
    parent.navigate('ScheduleTab', {
      screen: 'Consultation',
      params: {
        appointmentId: activeConsultation.appointmentId || activeConsultation._id,
        patientId: activeConsultation.patient?._id || activeConsultation.patient,
      },
    });
  };

  if (!activeConsultation) return null;

  const patientName = typeof activeConsultation.patient === 'object'
    ? activeConsultation.patient?.name
    : 'Patient';

  return (
    <Animated.View style={[styles.container, animStyle]}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[
          styles.bar,
          {
            backgroundColor: colors.primary,
            borderRadius: r.xl,
            ...shadows.lg,
          },
        ]}
      >
        <Avatar name={patientName || 'Patient'} size="xs" />
        <View style={styles.textArea}>
          <Text variant="caption" color="rgba(255,255,255,0.7)">
            In consultation with
          </Text>
          <Text variant="label" color="#ffffff" numberOfLines={1}>
            {patientName || 'Patient'}
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color="rgba(255,255,255,0.7)" />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 90, // above floating tab bar
    left: 20,
    right: 20,
    zIndex: 50,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  textArea: {
    flex: 1,
  },
});
