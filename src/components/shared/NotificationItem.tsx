import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { timeAgo } from '../../utils/date';
import type { Notification, NotificationType } from '../../types/models';

// ── Icon mapping by notification type ──
const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  appointment: '\uD83D\uDCC5',  // calendar
  payment:     '\uD83D\uDCB0',  // money bag
  system:      '\u2139\uFE0F',   // info
  alert:       '\u26A0\uFE0F',   // warning
  reminder:    '\uD83D\uDD14',  // bell
};

interface Props {
  notification: Notification;
  onPress?: (notification: Notification) => void;
}

export function NotificationItem({ notification, onPress }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

  const icon = NOTIFICATION_ICONS[notification.type] ?? '\uD83D\uDD14';
  const isUnread = !notification.isRead;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(notification)}
      style={[
        styles.container,
        {
          backgroundColor: isUnread ? colors.primaryLight : colors.surface,
          borderRadius: r.md,
          padding: s.md,
          marginBottom: s.sm,
          borderWidth: 1,
          borderColor: isUnread ? colors.borderFocus : colors.cardBorder,
        },
      ]}
    >
      {/* Icon */}
      <View
        style={[
          styles.iconContainer,
          {
            backgroundColor: colors.backgroundSecondary,
            borderRadius: r.full,
            width: 40,
            height: 40,
            marginRight: s.md,
          },
        ]}
      >
        <Text style={styles.iconText}>{icon}</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            variant="label"
            style={{ flex: 1 }}
            numberOfLines={1}
          >
            {notification.title}
          </Text>

          {/* Unread indicator */}
          {isUnread && (
            <View
              style={[
                styles.unreadDot,
                { backgroundColor: colors.info, marginLeft: s.sm },
              ]}
            />
          )}
        </View>

        <Text
          variant="bodySmall"
          color={colors.textSecondary}
          numberOfLines={2}
          style={{ marginTop: s.xxs }}
        >
          {notification.message}
        </Text>

        <Text
          variant="caption"
          color={colors.textTertiary}
          style={{ marginTop: s.xs }}
        >
          {timeAgo(notification.createdAt)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 18,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
