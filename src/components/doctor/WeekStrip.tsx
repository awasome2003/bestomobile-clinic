import React, { useRef, useEffect } from 'react';
import { View, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { format, addDays, isSameDay, isToday } from 'date-fns';
import { Text } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { withOpacity } from '../../utils/color';

interface MarkedDate {
  dots?: number;
  color?: string;
}

interface Props {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  markedDates?: Record<string, MarkedDate>;
  daysForward?: number;
}

export function WeekStrip({ selectedDate, onSelectDate, markedDates, daysForward = 14 }: Props) {
  const { colors, radius: r } = useTheme();
  const listRef = useRef<FlatList>(null);

  const dates = Array.from({ length: daysForward }, (_, i) => addDays(new Date(), i));

  // Auto-scroll to selected date on mount
  useEffect(() => {
    const idx = dates.findIndex((d) => isSameDay(d, selectedDate));
    if (idx > 0 && listRef.current) {
      setTimeout(() => {
        listRef.current?.scrollToIndex({ index: Math.max(0, idx - 1), animated: true });
      }, 100);
    }
  }, []);

  const renderDay = ({ item }: { item: Date }) => {
    const selected = isSameDay(item, selectedDate);
    const today = isToday(item);
    const dateKey = format(item, 'yyyy-MM-dd');
    const mark = markedDates?.[dateKey];

    return (
      <TouchableOpacity
        onPress={() => onSelectDate(item)}
        activeOpacity={0.7}
        style={[
          styles.dayCell,
          {
            backgroundColor: selected ? colors.primary : colors.surface,
            borderColor: selected ? colors.primary : colors.border,
            borderRadius: r.lg,
          },
        ]}
      >
        <Text
          variant="caption"
          color={selected ? withOpacity(colors.textInverse, 0.8) : colors.textTertiary}
          style={{ fontWeight: '600', fontSize: 10 }}
        >
          {format(item, 'EEE')}
        </Text>
        <Text variant="h3" color={selected ? colors.textInverse : colors.textPrimary}>
          {format(item, 'd')}
        </Text>
        <Text
          variant="caption"
          color={selected ? withOpacity(colors.textInverse, 0.7) : colors.textTertiary}
          style={{ fontSize: 9 }}
        >
          {format(item, 'MMM')}
        </Text>

        {/* Today dot */}
        {today && !selected && (
          <View style={[styles.todayDot, { backgroundColor: colors.primary }]} />
        )}

        {/* Appointment dots */}
        {mark && mark.dots && mark.dots > 0 && (
          <View style={styles.dotRow}>
            {Array.from({ length: Math.min(mark.dots, 3) }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.markDot,
                  { backgroundColor: selected ? withOpacity(colors.textInverse, 0.7) : (mark.color || colors.primary) },
                ]}
              />
            ))}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      ref={listRef}
      horizontal
      data={dates}
      keyExtractor={(item) => item.toISOString()}
      renderItem={renderDay}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.list}
      getItemLayout={(_, index) => ({ length: 64, offset: 64 * index, index })}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
  },
  dayCell: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    paddingVertical: 10,
    borderWidth: 1,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 3,
  },
  markDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
