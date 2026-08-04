import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Animated, TouchableOpacity } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { Notification, NotificationType } from '../../types/models';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Button, Spinner, EmptyState, ErrorState, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { notificationApi } from '../../api/notification.api';
import { timeAgo } from '../../utils/date';

const TYPE_CONFIG: Record<NotificationType, { icon: string; colorKey: string; bgKey: string }> = {
  appointment: { icon: 'calendar-clock', colorKey: 'primary', bgKey: 'primaryLight' },
  payment: { icon: 'credit-card-outline', colorKey: 'success', bgKey: 'successLight' },
  system: { icon: 'cog-outline', colorKey: 'textTertiary', bgKey: 'backgroundTertiary' },
  alert: { icon: 'bell-ring-outline', colorKey: 'error', bgKey: 'errorLight' },
  reminder: { icon: 'clock-alert-outline', colorKey: 'warning', bgKey: 'warningLight' },
};

export function NotificationListScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    try {
      setError('');
      const res = await notificationApi.list({ page: 1, limit: 50 });
      setNotifications(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load notifications');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchNotifications().finally(() => setLoading(false));
  }, [fetchNotifications]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  }, [fetchNotifications]);

  const handleMarkAsRead = useCallback(async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      // Silently handle
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Silently handle
    }
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    try {
      await notificationApi.deleteNotification(id);
    } catch {
      fetchNotifications();
    }
  }, [fetchNotifications]);

  const swipeableRefs = useRef<Map<string, Swipeable>>(new Map());

  const renderRightActions = useCallback((progress: Animated.AnimatedInterpolation<number>, id: string) => {
    const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [80, 0] });
    return (
      <Animated.View style={[styles.deleteAction, { transform: [{ translateX }], backgroundColor: colors.error }]}>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => {
            swipeableRefs.current.get(id)?.close();
            handleDelete(id);
          }}
        >
          <MaterialCommunityIcons name="delete-outline" size={22} color="#ffffff" />
          <Text variant="caption" color="#ffffff" style={{ marginTop: 2 }}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }, [colors.error, handleDelete]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const getConfig = (type: NotificationType) => {
    const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.system;
    return {
      icon: cfg.icon,
      color: (colors as any)[cfg.colorKey] || colors.textTertiary,
      bg: (colors as any)[cfg.bgKey] || colors.backgroundTertiary,
    };
  };

  const renderItem = ({ item }: { item: Notification }) => {
    const cfg = getConfig(item.type);

    return (
      <Swipeable
        ref={(ref) => { if (ref) swipeableRefs.current.set(item._id, ref); }}
        renderRightActions={(progress) => renderRightActions(progress, item._id)}
        overshootRight={false}
      >
        <Card
          style={{
            ...styles.card,
            ...(item.isRead ? {} : { borderLeftWidth: 4, borderLeftColor: colors.primary }),
          }}
          onPress={() => {
            if (!item.isRead) handleMarkAsRead(item._id);
            // Teleconsult notification — navigate directly to video call
            if (item.metadata?.teleconsultReady && item.metadata?.appointmentId) {
              (navigation as any).navigate('Modal', {
                screen: 'VideoCall',
                params: { appointmentId: item.metadata.appointmentId },
              });
              return;
            }
            // "Your dependent turned 18" — take the guardian to the list where
            // the Detach action lives (see dependentMajorityScanWorker).
            if (item.metadata?.action === 'detach_dependent') {
              (navigation as any).navigate('ProfileTab', { screen: 'Dependents' });
              return;
            }
            if (item.type === 'appointment' && item.metadata?.appointmentId) {
              (navigation as any).navigate('AppointmentsTab', { screen: 'AppointmentDetail', params: { appointmentId: item.metadata.appointmentId } });
            } else if (item.type === 'payment') {
              (navigation as any).navigate('ProfileTab', { screen: 'PaymentHistory' });
            }
          }}
        >
          <View style={styles.cardRow}>
            <IconContainer icon={cfg.icon} color={cfg.color} bgColor={cfg.bg} size="md" />
            <View style={styles.cardContent}>
              <View style={styles.titleRow}>
                <Text variant={item.isRead ? 'body' : 'label'} numberOfLines={1} style={{ flex: 1 }}>
                  {item.title}
                </Text>
                {!item.isRead && (
                  <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                )}
              </View>
              <Text variant="bodySmall" color={colors.textSecondary} numberOfLines={2} style={{ marginTop: 2 }}>
                {item.message}
              </Text>
              <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>
                {timeAgo(item.createdAt)}
              </Text>
            </View>
          </View>
        </Card>
      </Swipeable>
    );
  };

  const rightAction = unreadCount > 0 ? (
    <Button title="Read All" variant="ghost" size="sm" onPress={handleMarkAllRead} />
  ) : undefined;

  if (loading) return <SafeScreen noPadding><GradientHeader height={140}><View style={styles.headerContent}><Text variant="h2" color="#fff">Notifications</Text></View></GradientHeader><Spinner fullScreen /></SafeScreen>;
  if (error) return <SafeScreen noPadding><GradientHeader height={140}><View style={styles.headerContent}><Text variant="h2" color="#fff">Notifications</Text></View></GradientHeader><ErrorState error={error} onRetry={fetchNotifications} /></SafeScreen>;

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <Text variant="h2" color="#fff">Notifications</Text>
          {rightAction}
        </View>
      </GradientHeader>
      {unreadCount > 0 && (
        <View style={[styles.unreadBanner, { backgroundColor: colors.primaryLight, marginHorizontal: 20, borderRadius: r.md }]}>
          <MaterialCommunityIcons name="bell-badge-outline" size={16} color={colors.primary} />
          <Text variant="labelSmall" color={colors.primary} style={{ marginLeft: 8 }}>
            {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
          </Text>
        </View>
      )}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={
          notifications.length === 0
            ? styles.emptyContainer
            : { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 }
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState title="All Clear" description="You have no notifications" />}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  card: { marginBottom: 12, padding: 16, borderRadius: 20 },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start' },
  cardContent: { flex: 1, marginLeft: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 8 },
  unreadBanner: { flexDirection: 'row', alignItems: 'center', padding: 10, marginBottom: 8 },
  emptyContainer: { flex: 1 },
  deleteAction: {
    width: 80,
    marginBottom: 12,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
});
