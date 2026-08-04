import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Card, Avatar, StatusBadge } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { formatDate, formatTime } from '../../utils/date';
import { getAppointmentStatusColor, formatStatus } from '../../utils/status-colors';
import type { Appointment, AppointmentType } from '../../types/models';

const TYPE_ICONS: Record<AppointmentType, string> = {
  consultation: 'stethoscope',
  follow_up: 'calendar-refresh',
  procedure: 'medical-bag',
  emergency: 'ambulance',
  teleconsult: 'video-outline',
};

function getCountdown(scheduledAt: string): string | null {
  const diff = new Date(scheduledAt).getTime() - Date.now();
  if (diff <= 0 || diff > 24 * 60 * 60 * 1000) return null;
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  if (hours > 0) return `in ${hours}h ${mins}m`;
  return `in ${mins}m`;
}

interface Props {
  appointment: Appointment;
  variant?: 'compact' | 'full';
  onPress?: () => void;
  showCountdown?: boolean;
}

export function AppointmentCard({ appointment, variant = 'full', onPress, showCountdown = false }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const colorKey = getAppointmentStatusColor(appointment.status);
  const statusColor = (colors as any)[colorKey] || colors.textTertiary;
  const typeIcon = TYPE_ICONS[appointment.type] || 'calendar';

  const [countdown, setCountdown] = useState<string | null>(null);

  useEffect(() => {
    if (!showCountdown) return;
    const update = () => setCountdown(getCountdown(appointment.scheduledAt));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [showCountdown, appointment.scheduledAt]);

  const isCompact = variant === 'compact';

  return (
    <Card onPress={onPress} style={{ ...styles.card, borderLeftWidth: 3, borderLeftColor: statusColor }}>
      {/* Top row: Doctor + Status */}
      <View style={styles.topRow}>
        <View style={styles.doctorInfo}>
          <Avatar name={appointment.doctor?.name || 'Doctor'} size={isCompact ? 'sm' : 'md'} />
          <View style={{ marginLeft: s.sm, flex: 1 }}>
            <Text variant={isCompact ? 'label' : 'h4'} numberOfLines={1}>
              {appointment.doctor?.name || 'Doctor'}
            </Text>
            {appointment.doctor?.specialization && (
              <Text variant="caption" color={colors.textTertiary} numberOfLines={1}>
                {appointment.doctor.specialization}
              </Text>
            )}
          </View>
        </View>
        <StatusBadge status={appointment.status} colorKey={colorKey} />
      </View>

      {/* Date/Time strip */}
      <View style={[styles.dateStrip, { backgroundColor: colors.primaryLight, borderRadius: r.sm, marginTop: s.sm }]}>
        <MaterialCommunityIcons name="calendar-clock" size={16} color={colors.primaryText} />
        <Text variant="labelSmall" color={colors.primaryText} style={{ marginLeft: 6, flex: 1 }}>
          {formatDate(appointment.scheduledAt)} at {formatTime(appointment.scheduledAt)}
        </Text>
        {countdown && (
          <View style={[styles.countdownBadge, { backgroundColor: colors.primary, borderRadius: r.full }]}>
            <Text variant="caption" color="#ffffff">{countdown}</Text>
          </View>
        )}
      </View>

      {/* Bottom details row */}
      {!isCompact && (
        <View style={[styles.detailsRow, { marginTop: s.sm }]}>
          {/* Type */}
          <View style={styles.detailChip}>
            <MaterialCommunityIcons name={typeIcon} size={14} color={colors.textSecondary} />
            <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 4 }}>
              {formatStatus(appointment.type)}
            </Text>
          </View>

          {/* Duration */}
          {appointment.duration > 0 && (
            <View style={styles.detailChip}>
              <MaterialCommunityIcons name="clock-outline" size={14} color={colors.textSecondary} />
              <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 4 }}>
                {appointment.duration} min
              </Text>
            </View>
          )}

          {/* Patient Confirmation Badge */}
          {appointment.patientConfirmation?.status && appointment.patientConfirmation.status !== 'pending' && (
            <View style={styles.detailChip}>
              <MaterialCommunityIcons
                name={appointment.patientConfirmation.status === 'confirmed' ? 'check-circle-outline' : 'close-circle-outline'}
                size={14}
                color={appointment.patientConfirmation.status === 'confirmed' ? colors.success : colors.error}
              />
              <Text
                variant="caption"
                color={appointment.patientConfirmation.status === 'confirmed' ? colors.success : colors.error}
                style={{ marginLeft: 4 }}
              >
                {appointment.patientConfirmation.status === 'confirmed' ? 'Confirmed' : 'Declined'}
              </Text>
            </View>
          )}

          {/* Branch */}
          {appointment.branch?.name && (
            <View style={[styles.detailChip, { flex: 1 }]}>
              <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textSecondary} />
              <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginLeft: 4 }}>
                {appointment.branch.name}
              </Text>
            </View>
          )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  dateStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  countdownBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
