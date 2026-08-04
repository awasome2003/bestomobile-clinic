import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameDay, isSameMonth, isToday,
  isBefore, format, addMonths, subMonths, startOfDay,
} from 'date-fns';
import { Text, Card, Skeleton } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { AvailabilitySummary, AvailabilityStatus } from '../../types/models';

interface Props {
  fetchSummary: (month: number, year: number) => Promise<{ data: AvailabilitySummary }>;
  selectedDate: string; // YYYY-MM-DD
  onDateSelect: (date: string) => void;
  compact?: boolean;
  style?: ViewStyle;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getStatusDotColor(
  status: AvailabilityStatus | undefined,
  colors: any,
): string | null {
  switch (status) {
    case 'available': return colors.success;
    case 'few_left': return colors.warning;
    case 'fully_booked': return colors.error;
    default: return null;
  }
}

function isDateDisabled(status: AvailabilityStatus | undefined): boolean {
  return status === 'off' || status === 'leave' || status === 'past' || status === 'unavailable';
}

export function AvailabilityCalendar({ fetchSummary, selectedDate, onDateSelect, compact, style }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    if (selectedDate) {
      const parsed = new Date(selectedDate + 'T00:00:00');
      return isNaN(parsed.getTime()) ? startOfMonth(new Date()) : startOfMonth(parsed);
    }
    return startOfMonth(new Date());
  });
  const [summary, setSummary] = useState<Record<string, AvailabilityStatus>>({});
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async (month: Date) => {
    setLoading(true);
    try {
      const m = month.getMonth() + 1;
      const y = month.getFullYear();
      const res = await fetchSummary(m, y);
      setSummary(res.data?.dates || {});
    } catch {
      setSummary({});
    } finally {
      setLoading(false);
    }
  }, [fetchSummary]);

  useEffect(() => {
    loadSummary(currentMonth);
  }, [currentMonth, loadSummary]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentMonth]);

  const rows = useMemo(() => {
    const result: Date[][] = [];
    for (let i = 0; i < calendarDays.length; i += 7) {
      result.push(calendarDays.slice(i, i + 7));
    }
    return result;
  }, [calendarDays]);

  const goToPrev = useCallback(() => setCurrentMonth(prev => subMonths(prev, 1)), []);
  const goToNext = useCallback(() => setCurrentMonth(prev => addMonths(prev, 1)), []);

  const goToToday = useCallback(() => {
    const today = new Date();
    const todayMonth = startOfMonth(today);
    onDateSelect(format(today, 'yyyy-MM-dd'));
    setCurrentMonth(todayMonth);
  }, [onDateSelect]);

  const handleDayPress = useCallback((day: Date) => {
    const key = format(day, 'yyyy-MM-dd');
    const status = summary[key];
    if (isDateDisabled(status)) return;
    if (!isSameMonth(day, currentMonth)) {
      setCurrentMonth(startOfMonth(day));
    }
    onDateSelect(key);
  }, [currentMonth, onDateSelect, summary]);

  const todayDate = startOfDay(new Date());
  const cellH = compact ? 38 : 44;
  const circleSize = compact ? 30 : 34;

  return (
    <Card variant="outlined" style={[{ marginHorizontal: s.md, padding: s.md, borderRadius: r.xl }, style]}>
      {/* Month Header */}
      <View style={styles.monthHeader}>
        <TouchableOpacity onPress={goToPrev} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.monthCenter}>
          <Text variant="h4">{format(currentMonth, 'MMMM yyyy')}</Text>
        </View>
        <TouchableOpacity
          onPress={goToToday}
          style={[styles.todayPill, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}
        >
          <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>Today</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={goToNext} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ marginLeft: 8 }}>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Weekday Labels */}
      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((day) => (
          <View key={day} style={[styles.dayCell, { height: 24 }]}>
            <Text variant="caption" color={colors.textTertiary} align="center">{day}</Text>
          </View>
        ))}
      </View>

      {/* Day Grid */}
      {loading ? (
        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
          <Skeleton width="90%" height={cellH * 5} radius={r.md} />
        </View>
      ) : (
        rows.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.weekRow}>
            {row.map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const isSelected = selectedDate === key;
              const isTodayDate = isToday(day);
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isPast = isBefore(day, todayDate) && !isTodayDate;
              const status = summary[key];
              const disabled = isDateDisabled(status) || isPast;
              const dotColor = getStatusDotColor(status, colors);

              let textColor = colors.textPrimary;
              if (isSelected) textColor = colors.textInverse;
              else if (!isCurrentMonth) textColor = colors.textTertiary;
              else if (disabled) textColor = colors.textDisabled;
              else if (isTodayDate) textColor = colors.primary;

              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => !disabled && handleDayPress(day)}
                  activeOpacity={disabled ? 1 : 0.6}
                  style={[
                    styles.dayCell,
                    { height: cellH },
                    !isCurrentMonth && { opacity: 0.3 },
                    disabled && isCurrentMonth && { opacity: 0.4 },
                  ]}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      { width: circleSize, height: circleSize, borderRadius: circleSize / 2 },
                      isSelected && { backgroundColor: colors.primary },
                      isTodayDate && !isSelected && { borderWidth: 1.5, borderColor: colors.primary },
                    ]}
                  >
                    <Text
                      variant={compact ? 'bodySmall' : 'body'}
                      color={textColor}
                      align="center"
                      style={{ fontWeight: isSelected || isTodayDate ? '600' : '400' }}
                    >
                      {format(day, 'd')}
                    </Text>
                  </View>
                  {dotColor && isCurrentMonth && (
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: isSelected ? colors.textInverse : dotColor },
                      ]}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))
      )}

      {/* Legend */}
      {!compact && !loading && (
        <View style={styles.legend}>
          <LegendItem color={colors.success} label="Available" textColor={colors.textTertiary} />
          <LegendItem color={colors.warning} label="Few Left" textColor={colors.textTertiary} />
          <LegendItem color={colors.error} label="Full" textColor={colors.textTertiary} />
        </View>
      )}
    </Card>
  );
}

function LegendItem({ color, label, textColor }: { color: string; label: string; textColor: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text variant="caption" color={textColor}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  monthCenter: {
    flex: 1,
    alignItems: 'center',
  },
  todayPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 1,
    position: 'absolute',
    bottom: 2,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
