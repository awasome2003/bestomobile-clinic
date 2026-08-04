import React from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format } from 'date-fns';
import { Text, Avatar, StatusBadge } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { Appointment } from '../../types/models';

interface Props {
  appointments: Appointment[];
  onPress: (appointment: Appointment) => void;
  startHour?: number;
  endHour?: number;
}

const STATUS_COLORS: Record<string, string> = {
  confirmed: 'primary',
  checked_in: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'error',
  no_show: 'textTertiary',
};

const TYPE_ICONS: Record<string, string> = {
  'follow_up': 'calendar-refresh',
  'new_patient': 'account-plus',
  'consultation': 'stethoscope',
  'emergency': 'ambulance',
  'telemedicine': 'video',
  'procedure': 'medical-bag',
};

export function DayTimeline({ appointments, onPress, startHour = 8, endHour = 20 }: Props) {
  const { colors, radius: r, shadows } = useTheme();

  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);

  // Sort appointments by time
  const sorted = [...appointments].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );

  if (sorted.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <MaterialCommunityIcons name="calendar-blank-outline" size={48} color={colors.textDisabled} />
        <Text variant="body" color={colors.textTertiary} style={{ marginTop: 12 }}>
          No appointments scheduled
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      {sorted.map((apt, idx) => {
        const time = new Date(apt.scheduledAt);
        const statusKey = apt.status || 'confirmed';
        const colorKey = STATUS_COLORS[statusKey] || 'primary';
        const accentColor = (colors as any)[colorKey] || colors.primary;
        const typeIcon = TYPE_ICONS[apt.type || ''] || 'calendar';
        const patientName = typeof apt.patient === 'object' ? apt.patient?.name : 'Patient';
        const duration = apt.duration || 30;

        return (
          <TouchableOpacity
            key={apt._id || idx}
            onPress={() => onPress(apt)}
            activeOpacity={0.7}
            style={styles.itemContainer}
          >
            {/* Time column */}
            <View style={styles.timeColumn}>
              <Text variant="label" color={accentColor} style={{ fontSize: 13 }}>
                {format(time, 'h:mm')}
              </Text>
              <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10 }}>
                {format(time, 'a')}
              </Text>
              <Text variant="caption" color={colors.textDisabled} style={{ marginTop: 2, fontSize: 10 }}>
                {duration}m
              </Text>
            </View>

            {/* Timeline connector */}
            <View style={styles.connector}>
              <View style={[styles.dot, { backgroundColor: accentColor }]} />
              {idx < sorted.length - 1 && (
                <View style={[styles.line, { backgroundColor: colors.border }]} />
              )}
            </View>

            {/* Appointment card */}
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderRadius: r.lg,
                  borderLeftWidth: 3,
                  borderLeftColor: accentColor,
                  ...shadows.sm,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <Avatar name={patientName || 'Patient'} source={(apt.patient as any)?.avatar} size="sm" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text variant="label" numberOfLines={1}>{patientName}</Text>
                  <View style={styles.metaRow}>
                    <MaterialCommunityIcons name={typeIcon} size={12} color={colors.textTertiary} />
                    <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                      {(apt.type || 'General').replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>
                <StatusBadge status={statusKey} />
              </View>

              {apt.reason ? (
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 6 }}>
                  {apt.reason}
                </Text>
              ) : null}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  itemContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  timeColumn: {
    width: 50,
    alignItems: 'flex-end',
    paddingTop: 12,
    paddingRight: 8,
  },
  connector: {
    width: 24,
    alignItems: 'center',
    paddingTop: 16,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    zIndex: 1,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 2,
  },
  card: {
    flex: 1,
    padding: 14,
    marginLeft: 8,
    marginBottom: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
});
