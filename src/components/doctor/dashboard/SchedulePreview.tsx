import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Card, SectionTitle, StatusBadge } from '../../ui';
import { useTheme } from '../../../theme/ThemeContext';
import { formatTime } from '../../../utils/date';
import { formatStatus } from '../../../utils/status-colors';
import { getAppointmentStatusColor } from '../../../utils/status-colors';
import type { Appointment } from '../../../types/models';

interface Props {
  appointments: Appointment[];
  onAppointmentPress: (appointmentId: string) => void;
  onViewAll: () => void;
}

function getStatusDotColor(status: string, colors: any): string {
  const key = getAppointmentStatusColor(status as import('../../../types/models').AppointmentStatus);
  return colors[key] || colors.textTertiary;
}

export function SchedulePreview({ appointments, onAppointmentPress, onViewAll }: Props) {
  const { colors } = useTheme();

  const upcoming = appointments
    .filter((a) => a.status !== 'completed' && a.status !== 'cancelled' && a.status !== 'no_show')
    .slice(0, 3);

  return (
    <View>
      <SectionTitle title="Today's Schedule" actionLabel="View All" onAction={onViewAll} />

      {upcoming.length === 0 ? (
        <View style={styles.emptyWrap}>
          <MaterialCommunityIcons name="calendar-check" size={36} color={colors.success} />
          <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8 }}>
            All caught up!
          </Text>
        </View>
      ) : (
        <Card style={styles.card}>
          {upcoming.map((apt, idx) => {
            const isLast = idx === upcoming.length - 1;
            const dotColor = getStatusDotColor(apt.status, colors);
            const timeParts = formatTime(apt.scheduledAt).split(' ');
            const timeStr = timeParts[0];
            const ampm = timeParts[1] || '';

            return (
              <TouchableOpacity
                key={apt._id}
                activeOpacity={0.7}
                onPress={() => onAppointmentPress(apt._id)}
                style={[
                  styles.row,
                  !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
              >
                {/* Time column */}
                <View style={styles.timeCol}>
                  <Text variant="label" color={colors.primary}>{timeStr}</Text>
                  <Text variant="caption" color={colors.textTertiary}>{ampm}</Text>
                </View>

                {/* Timeline connector */}
                <View style={styles.timelineCol}>
                  <View style={[styles.dot, { backgroundColor: dotColor }]} />
                  {!isLast && (
                    <View style={[styles.connector, { backgroundColor: colors.borderLight }]} />
                  )}
                </View>

                {/* Content */}
                <View style={styles.contentCol}>
                  <Text variant="h4" color={colors.textPrimary} numberOfLines={1}>
                    {apt.patient?.name || 'Patient'}
                  </Text>
                  <Text variant="bodySmall" color={colors.textSecondary}>
                    {formatStatus(apt.type)}
                  </Text>
                </View>

                {/* Right: status + duration */}
                <View style={styles.rightCol}>
                  <StatusBadge
                    status={apt.status}
                    colorKey={getAppointmentStatusColor(apt.status)}
                  />
                  {apt.duration > 0 && (
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4 }}>
                      {apt.duration} min
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 0,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  timeCol: {
    width: 56,
    alignItems: 'flex-start',
  },
  timelineCol: {
    width: 20,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
  },
  connector: {
    width: 1,
    flex: 1,
    marginTop: 4,
  },
  contentCol: {
    flex: 1,
    marginLeft: 8,
  },
  rightCol: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 24,
  },
});
