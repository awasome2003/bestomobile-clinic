import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Text, Card, StatusBadge } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { formatTime } from '../../utils/date';
import { getAppointmentStatusColor, formatStatus } from '../../utils/status-colors';
import type { Appointment, AppointmentStatus } from '../../types/models';

interface Props {
  appointments: Appointment[];
  onPressItem?: (appointment: Appointment) => void;
}

function TimelineItem({
  appointment,
  isLast,
  onPress,
}: {
  appointment: Appointment;
  isLast: boolean;
  onPress?: (appointment: Appointment) => void;
}) {
  const { colors, spacing: s } = useTheme();
  const colorKey = getAppointmentStatusColor(appointment.status);

  return (
    <View style={styles.itemRow}>
      {/* Time column */}
      <View style={styles.timeColumn}>
        <Text variant="labelSmall" color={colors.textSecondary}>
          {formatTime(appointment.scheduledAt)}
        </Text>
      </View>

      {/* Timeline line + dot */}
      <View style={styles.lineColumn}>
        <View style={[styles.dot, { backgroundColor: colors.primary }]} />
        {!isLast && (
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        )}
      </View>

      {/* Card column */}
      <View style={[styles.cardColumn, { marginBottom: isLast ? 0 : s.sm }]}>
        <Card
          variant="outlined"
          onPress={onPress ? () => onPress(appointment) : undefined}
          style={styles.cardContent}
        >
          <Text variant="label" numberOfLines={1}>
            {appointment.patient?.name || 'Unknown Patient'}
          </Text>
          <View style={styles.cardMeta}>
            <Text variant="caption" color={colors.textTertiary}>
              {formatStatus(appointment.type)} - {appointment.duration}min
            </Text>
            <StatusBadge status={appointment.status} colorKey={colorKey} />
          </View>
        </Card>
      </View>
    </View>
  );
}

export function ScheduleTimeline({ appointments, onPressItem }: Props) {
  const { colors, spacing: s } = useTheme();

  if (appointments.length === 0) {
    return (
      <View style={styles.empty}>
        <Text variant="body" color={colors.textTertiary} align="center">
          No appointments scheduled
        </Text>
      </View>
    );
  }

  return (
    <View>
      {appointments.map((apt, index) => (
        <TimelineItem
          key={apt._id}
          appointment={apt}
          isLast={index === appointments.length - 1}
          onPress={onPressItem}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  itemRow: {
    flexDirection: 'row',
  },
  timeColumn: {
    width: 60,
    paddingTop: 4,
    alignItems: 'flex-end',
    paddingRight: 8,
  },
  lineColumn: {
    width: 24,
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  cardColumn: {
    flex: 1,
    paddingLeft: 8,
  },
  cardContent: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  empty: {
    paddingVertical: 32,
  },
});
