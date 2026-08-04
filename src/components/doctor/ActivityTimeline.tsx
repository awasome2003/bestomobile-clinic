import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { ActivityEvent } from '../../types/models';

interface Props {
  events: ActivityEvent[];
  maxVisible?: number;
}

function getEventColor(type: string, colors: any): string {
  switch (type) {
    case 'consultation_start': return colors.primary;
    case 'consultation_end': return colors.success;
    case 'queue_add': return colors.info;
    case 'patient_checkin': return colors.warning;
    case 'appointment_confirmed': return colors.primary;
    case 'no_show':
    case 'queue_cancel':
    case 'appointment_cancelled': return colors.error;
    default: return colors.textTertiary;
  }
}

function relativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function ActivityTimeline({ events, maxVisible = 8 }: Props) {
  const { colors, radius: r, shadows: sh } = useTheme();
  const visible = events.slice(0, maxVisible);

  if (events.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.cardBackground, borderRadius: r.md }]}>
        <Text variant="bodySmall" color={colors.textTertiary}>No recent activity</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, sh.sm, { backgroundColor: colors.cardBackground, borderRadius: r.lg }]}>
      {visible.map((event, index) => {
        const nodeColor = getEventColor(event.type, colors);
        const isLast = index === visible.length - 1;

        return (
          <View key={`${event.type}-${event.timestamp}-${index}`} style={styles.row}>
            {/* Timeline column */}
            <View style={styles.timelineCol}>
              {/* Top line segment */}
              <View style={[styles.lineSegment, { backgroundColor: index === 0 ? 'transparent' : colors.borderLight }]} />
              {/* Node circle */}
              <View style={[styles.node, { backgroundColor: nodeColor }]} />
              {/* Bottom line segment */}
              <View style={[styles.lineSegment, { backgroundColor: isLast ? 'transparent' : colors.borderLight }]} />
            </View>

            {/* Content */}
            <View style={styles.content}>
              <Text variant="bodySmall" color={colors.textPrimary} numberOfLines={2}>
                {event.message}
              </Text>
              <Text variant="caption" color={colors.textTertiary}>
                {relativeTime(event.timestamp)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    paddingVertical: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  row: {
    flexDirection: 'row',
    minHeight: 48,
  },
  timelineCol: {
    width: 32,
    alignItems: 'center',
  },
  lineSegment: {
    width: 1,
    flex: 1,
  },
  node: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  content: {
    flex: 1,
    paddingRight: 14,
    paddingVertical: 6,
    gap: 2,
  },
});
