import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { formatDate, formatTime } from '../../utils/date';
import type { Appointment } from '../../types/models';

interface Props {
  appointment: Appointment;
  onViewDetails: () => void;
}

export function UpcomingBanner({ appointment, onViewDetails }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.primaryLight,
          borderRadius: r.lg,
          padding: s.md,
          borderWidth: 1,
          borderColor: colors.primary,
        },
      ]}
    >
      <Text variant="caption" color={colors.primaryText} style={styles.label}>
        NEXT APPOINTMENT
      </Text>

      <Text variant="h4" style={{ marginTop: s.xs }}>
        {appointment.doctor?.name || 'Doctor'}
      </Text>

      {appointment.doctor?.specialization && (
        <Text variant="bodySmall" color={colors.textSecondary}>
          {appointment.doctor.specialization}
        </Text>
      )}

      <View style={[styles.dateRow, { marginTop: s.sm }]}>
        <Text variant="labelSmall" color={colors.primaryText}>
          {formatDate(appointment.scheduledAt)} at{' '}
          {formatTime(appointment.scheduledAt)}
        </Text>
      </View>

      <Button
        title="View Details"
        variant="primary"
        size="sm"
        onPress={onViewDetails}
        style={{ marginTop: s.sm, alignSelf: 'flex-start' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  label: {
    fontWeight: '700',
    letterSpacing: 1,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
