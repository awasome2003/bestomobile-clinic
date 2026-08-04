import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Card, ProgressBar, CircularProgress } from '../../ui';
import { useTheme } from '../../../theme/ThemeContext';
import { formatTime } from '../../../utils/date';
import { formatStatus } from '../../../utils/status-colors';
import type { DoctorStats } from '../../../types/models';

interface Props {
  stats: DoctorStats;
  onAppointmentPress: (appointmentId: string) => void;
  onProgressPress: () => void;
}

export function DayProgressCard({ stats, onAppointmentPress, onProgressPress }: Props) {
  const { colors, shadows: sh } = useTheme();

  const { todayTotal, todayCompleted, nextAppointment } = stats;
  const remaining = Math.max(todayTotal - todayCompleted, 0);

  return (
    <Card variant="elevated" style={[styles.card, sh.lg]}>
      {/* Top: Day Progress */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onProgressPress}
        style={styles.progressSection}
      >
        <CircularProgress
          value={todayCompleted}
          max={Math.max(todayTotal, 1)}
          size={72}
          strokeWidth={7}
          color={colors.primary}
        >
          <Text variant="h3" color={colors.primary}>{todayCompleted}</Text>
          <Text variant="caption" color={colors.textTertiary}>/{todayTotal}</Text>
        </CircularProgress>

        <View style={styles.progressInfo}>
          <Text variant="label" color={colors.textPrimary}>Today's Progress</Text>
          <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 2 }}>
            {remaining > 0 ? `${remaining} remaining` : 'All completed'}
          </Text>
          {todayTotal > 0 && (
            <ProgressBar
              value={todayCompleted}
              max={todayTotal}
              color={colors.primary}
              height={6}
              style={{ marginTop: 10 }}
            />
          )}
        </View>
      </TouchableOpacity>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

      {/* Bottom: Next Appointment */}
      {nextAppointment ? (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onAppointmentPress(nextAppointment._id)}
          style={styles.nextSection}
        >
          <View style={styles.nextInfo}>
            <Text variant="caption" color={colors.textTertiary} style={styles.nextLabel}>
              NEXT UP
            </Text>
            <Text variant="h4" color={colors.textPrimary} numberOfLines={1}>
              {nextAppointment.patient?.name || 'Patient'}
            </Text>
            <Text variant="bodySmall" color={colors.textSecondary}>
              {formatStatus(nextAppointment.type)}
            </Text>
          </View>
          <View style={styles.nextTime}>
            <Text variant="h3" color={colors.primary}>
              {formatTime(nextAppointment.scheduledAt)}
            </Text>
            {nextAppointment.duration > 0 && (
              <Text variant="caption" color={colors.textTertiary}>
                {nextAppointment.duration} min
              </Text>
            )}
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.emptyNext}>
          <MaterialCommunityIcons name="check-circle" size={28} color={colors.success} />
          <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8 }}>
            All done for today!
          </Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressInfo: {
    flex: 1,
    marginLeft: 20,
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  nextSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nextInfo: {
    flex: 1,
  },
  nextLabel: {
    letterSpacing: 1,
    marginBottom: 4,
  },
  nextTime: {
    alignItems: 'flex-end',
  },
  emptyNext: {
    alignItems: 'center',
    paddingVertical: 8,
  },
});
