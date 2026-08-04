import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Button } from '../../ui';
import { useTheme } from '../../../theme/ThemeContext';
import { withOpacity } from '../../../utils/color';
import type { EmergencySession } from '../../../types/models';

interface Props {
  emergencies: EmergencySession[];
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}

export function EmergencyBanner({ emergencies, onAccept, onDecline }: Props) {
  const { colors, shadows: sh } = useTheme();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  if (emergencies.length === 0) return null;

  const first = emergencies[0];
  const patientName = first.patient?.name || 'Unknown Patient';
  const moreCount = emergencies.length - 1;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onAccept(first._id)}
      style={[
        styles.banner,
        {
          backgroundColor: colors.surface,
          borderLeftColor: colors.error,
        },
        sh.sm,
      ]}
    >
      <View style={[styles.dotWrap, { backgroundColor: withOpacity(colors.error, 0.1) }]}>
        <Animated.View
          style={[
            styles.dot,
            { backgroundColor: colors.error, opacity: pulseAnim },
          ]}
        />
      </View>

      <View style={styles.content}>
        <Text variant="label" color={colors.error}>
          Emergency Request
        </Text>
        <Text variant="body" color={colors.textPrimary} numberOfLines={1}>
          {patientName}
          {moreCount > 0 && (
            <Text variant="body" color={colors.textTertiary}>
              {` and ${moreCount} more`}
            </Text>
          )}
        </Text>
      </View>

      <Button
        title="View"
        variant="danger"
        size="sm"
        onPress={() => onAccept(first._id)}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderLeftWidth: 3,
  },
  dotWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  content: {
    flex: 1,
    marginRight: 12,
  },
});
