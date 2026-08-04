import React, { useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Skeleton } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { TimeSlot } from '../../types/models';

interface Props {
  slots: TimeSlot[];
  selectedSlot: TimeSlot | null;
  onSlotSelect: (slot: TimeSlot) => void;
  loading?: boolean;
  isOnLeave?: boolean;
  isOffDay?: boolean;
  leaveReason?: string;
  compact?: boolean;
  style?: ViewStyle;
}

interface SlotGroup {
  label: string;
  icon: string;
  slots: TimeSlot[];
}

/** Extract HH:mm string from slot, handling ISO timestamps gracefully */
function toHHmm(slot: TimeSlot): string {
  const t = slot.display || slot.time || slot.startTime || '';
  if (!t) return '';
  // Handle ISO timestamps (e.g. "2026-04-29T10:30:00.000Z")
  if (t.includes('T')) {
    const d = new Date(t);
    if (!isNaN(d.getTime())) {
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
  }
  return t;
}

function groupSlots(slots: TimeSlot[]): SlotGroup[] {
  const morning: TimeSlot[] = [];
  const afternoon: TimeSlot[] = [];
  const evening: TimeSlot[] = [];

  for (const slot of slots) {
    const t = toHHmm(slot);
    const hour = parseInt(t.split(':')[0], 10);
    if (isNaN(hour)) continue;
    if (hour < 12) morning.push(slot);
    else if (hour < 17) afternoon.push(slot);
    else evening.push(slot);
  }

  const groups: SlotGroup[] = [];
  if (morning.length > 0) groups.push({ label: 'Morning', icon: 'weather-sunny', slots: morning });
  if (afternoon.length > 0) groups.push({ label: 'Afternoon', icon: 'weather-partly-cloudy', slots: afternoon });
  if (evening.length > 0) groups.push({ label: 'Evening', icon: 'weather-night', slots: evening });
  return groups;
}

function formatTime(slot: TimeSlot): string {
  const t = toHHmm(slot);
  if (!t) return '';
  const [h, m] = t.split(':');
  const hour = parseInt(h, 10);
  if (isNaN(hour)) return t;
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${h12}:${m} ${ampm}`;
}

export function TimeSlotPicker({
  slots, selectedSlot, onSlotSelect, loading, isOnLeave, isOffDay, leaveReason, compact, style,
}: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

  const availableSlots = useMemo(() => slots.filter(sl => sl.available !== false), [slots]);
  const groups = useMemo(() => groupSlots(availableSlots), [availableSlots]);

  // Loading state
  if (loading) {
    return (
      <View style={[styles.container, style]}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ marginBottom: s.md }}>
            <Skeleton width={100} height={16} radius={r.sm} />
            <View style={[styles.slotGrid, { marginTop: 8 }]}>
              {[1, 2, 3, 4].map((j) => (
                <Skeleton key={j} width={72} height={36} radius={r.md} />
              ))}
            </View>
          </View>
        ))}
      </View>
    );
  }

  // Doctor on leave
  if (isOnLeave) {
    return (
      <View style={[styles.emptyContainer, style]}>
        <MaterialCommunityIcons name="calendar-remove-outline" size={40} color={colors.textDisabled} />
        <Text variant="label" color={colors.textTertiary} style={{ marginTop: s.sm }}>
          Doctor is on leave
        </Text>
        {leaveReason ? (
          <Text variant="caption" color={colors.textDisabled} style={{ marginTop: 4 }}>
            {leaveReason}
          </Text>
        ) : null}
      </View>
    );
  }

  // Off day
  if (isOffDay) {
    return (
      <View style={[styles.emptyContainer, style]}>
        <MaterialCommunityIcons name="calendar-blank-outline" size={40} color={colors.textDisabled} />
        <Text variant="label" color={colors.textTertiary} style={{ marginTop: s.sm }}>
          Doctor is not available on this date
        </Text>
      </View>
    );
  }

  // No slots
  if (groups.length === 0) {
    return (
      <View style={[styles.emptyContainer, style]}>
        <MaterialCommunityIcons name="clock-alert-outline" size={40} color={colors.textDisabled} />
        <Text variant="label" color={colors.textTertiary} style={{ marginTop: s.sm }}>
          All slots are booked for this date
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {groups.map((group) => (
        <View key={group.label} style={{ marginBottom: compact ? s.sm : s.md }}>
          {/* Group Header */}
          <View style={styles.groupHeader}>
            <MaterialCommunityIcons name={group.icon} size={16} color={colors.textTertiary} />
            <Text variant="labelSmall" color={colors.textTertiary} style={{ marginLeft: 6 }}>
              {group.label}
            </Text>
            <View style={[styles.countBadge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
              <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
                {group.slots.length}
              </Text>
            </View>
          </View>

          {/* Slot Chips */}
          <View style={styles.slotGrid}>
            {group.slots.map((slot) => {
              const slotKey = slot.startTime || slot.display || '';
              const isSelected = selectedSlot?.startTime === slot.startTime;
              const isAvailable = slot.available !== false;

              return (
                <TouchableOpacity
                  key={slotKey}
                  activeOpacity={isAvailable ? 0.7 : 1}
                  onPress={() => isAvailable && onSlotSelect(slot)}
                  style={[
                    styles.slotChip,
                    {
                      backgroundColor: isSelected
                        ? colors.primary
                        : isAvailable
                          ? colors.cardBackground
                          : colors.backgroundTertiary,
                      borderColor: isSelected
                        ? colors.primary
                        : colors.border,
                      borderRadius: r.md,
                      opacity: isAvailable ? 1 : 0.4,
                    },
                  ]}
                >
                  <Text
                    variant="labelSmall"
                    color={
                      isSelected
                        ? colors.textInverse
                        : isAvailable
                          ? colors.textPrimary
                          : colors.textDisabled
                    }
                  >
                    {formatTime(slot)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 0,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  countBadge: {
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    minWidth: 72,
    alignItems: 'center',
  },
});
