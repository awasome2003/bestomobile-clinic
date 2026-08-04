import React, { useCallback, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  isToday,
  isBefore,
  format,
  addMonths,
  subMonths,
  startOfDay,
} from 'date-fns';
import { Text, Card } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { AvailabilityStatus } from '../../types/models';

export interface MarkedDate {
  dots: number;
  status?: AvailabilityStatus;
  isHoliday?: boolean;
  holidayName?: string;
}

interface Props {
  selectedDate: Date;
  currentMonth: Date;
  onSelectDate: (date: Date) => void;
  markedDates: Record<string, MarkedDate>;
  onMonthChange: (monthStart: Date) => void;
  style?: ViewStyle;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarView({ selectedDate, currentMonth, onSelectDate, markedDates, onMonthChange, style }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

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

  const goToPrev = useCallback(() => {
    onMonthChange(subMonths(currentMonth, 1));
  }, [currentMonth, onMonthChange]);

  const goToNext = useCallback(() => {
    onMonthChange(addMonths(currentMonth, 1));
  }, [currentMonth, onMonthChange]);

  const goToToday = useCallback(() => {
    const today = new Date();
    const todayMonth = startOfMonth(today);
    onSelectDate(today);
    if (format(todayMonth, 'yyyy-MM') !== format(currentMonth, 'yyyy-MM')) {
      onMonthChange(todayMonth);
    }
  }, [currentMonth, onSelectDate, onMonthChange]);

  const handleDayPress = useCallback((day: Date) => {
    if (!isSameMonth(day, currentMonth)) {
      onMonthChange(startOfMonth(day));
    }
    onSelectDate(day);
  }, [currentMonth, onSelectDate, onMonthChange]);

  const todayDate = startOfDay(new Date());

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
          <View key={day} style={styles.dayCell}>
            <Text variant="caption" color={colors.textTertiary} align="center">{day}</Text>
          </View>
        ))}
      </View>

      {/* Day Grid */}
      {rows.map((row, rowIdx) => (
        <View key={rowIdx} style={styles.weekRow}>
          {row.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const isSelected = isSameDay(day, selectedDate);
            const isTodayDate = isToday(day);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isPast = isBefore(day, todayDate) && !isTodayDate;
            const marked = markedDates[key];
            const hasDots = marked && marked.dots > 0;
            const status = marked?.status;
            const isHoliday = marked?.isHoliday;

            // Determine dot color based on availability status (if present)
            const getStatusDotColor = () => {
              if (isSelected) return colors.textInverse;
              if (isHoliday) return colors.warning;
              if (!status) return colors.primary;
              switch (status) {
                case 'available': return colors.success;
                case 'few_left': return colors.warning;
                case 'fully_booked': return colors.error;
                case 'off': case 'leave': return colors.textDisabled;
                default: return colors.primary;
              }
            };

            let textColor = colors.textPrimary;
            if (isSelected) textColor = colors.textInverse;
            else if (!isCurrentMonth) textColor = colors.textTertiary;
            else if (isTodayDate) textColor = colors.primary;
            else if (isPast) textColor = colors.textTertiary;
            else if (status === 'off' || status === 'leave') textColor = colors.textDisabled;

            return (
              <TouchableOpacity
                key={key}
                onPress={() => handleDayPress(day)}
                activeOpacity={0.6}
                style={[
                  styles.dayCell,
                  !isCurrentMonth && { opacity: 0.3 },
                ]}
              >
                <View
                  style={[
                    styles.dayCircle,
                    isSelected && { backgroundColor: colors.primary },
                    isTodayDate && !isSelected && { borderWidth: 1.5, borderColor: colors.primary },
                    isHoliday && !isSelected && { backgroundColor: colors.warningLight },
                  ]}
                >
                  <Text
                    variant="body"
                    color={isHoliday && !isSelected && !isTodayDate ? colors.warning : textColor}
                    align="center"
                    style={{ fontWeight: isSelected || isTodayDate || isHoliday ? '600' : '400' }}
                  >
                    {format(day, 'd')}
                  </Text>
                </View>
                {(hasDots || status || isHoliday) && (
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: getStatusDotColor() },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </Card>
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
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
});
