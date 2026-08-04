import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Alert } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { formatDistanceToNow } from 'date-fns';
import { Text, Chip, EmptyState, Spinner } from '../../../components/ui';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { useTheme } from '../../../theme/ThemeContext';
import { useInboxStore, type InboxItem, type InboxItemType } from '../../../store/inbox.store';
import { emergencyApi } from '../../../api/emergency.api';
import { withOpacity } from '../../../utils/color';

const TYPE_META: Record<InboxItemType, { icon: string; colorKey: string; label: string }> = {
  emergency: { icon: 'alert-circle', colorKey: 'error', label: 'Emergency' },
  scan_review: { icon: 'tooth-outline', colorKey: 'warning', label: 'Scan Review' },
  chat: { icon: 'message-text', colorKey: 'info', label: 'Message' },
  follow_up: { icon: 'calendar-check', colorKey: 'primary', label: 'Follow-up' },
  consent: { icon: 'file-sign', colorKey: 'success', label: 'Consent' },
  prescription: { icon: 'pill', colorKey: 'warning', label: 'Prescription' },
  notification: { icon: 'bell', colorKey: 'textSecondary', label: 'Notification' },
};

const FILTER_CHIPS: { key: InboxItemType | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'emergency', label: 'Emergencies' },
  { key: 'chat', label: 'Messages' },
  { key: 'scan_review', label: 'Scans' },
  { key: 'follow_up', label: 'Follow-ups' },
  { key: 'consent', label: 'Approvals' },
];

export function InboxFeedScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation();
  const { items, loading, fetchAll, markRead, removeItem } = useInboxStore();
  const [activeFilter, setActiveFilter] = useState<InboxItemType | 'all'>('all');

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filteredItems = useMemo(
    () => activeFilter === 'all' ? items : items.filter((i) => i.type === activeFilter),
    [items, activeFilter],
  );

  // Get the root navigator (for Modal navigation) and the tab navigator (for cross-tab)
  const getRootNav = useCallback(() => {
    let nav: any = navigation;
    // Walk up until we find the root that has 'Modal'
    while (nav?.getParent?.()) nav = nav.getParent();
    return nav;
  }, [navigation]);

  const getTabNav = useCallback(() => {
    // The tab navigator is the parent of the inbox stack
    return navigation.getParent?.();
  }, [navigation]);

  const handleEmergencyPress = useCallback(
    (item: InboxItem) => {
      const emergency = item.meta;
      if (!emergency?._id) return;

      const patientName = emergency.patientName || emergency.patient?.name || 'Patient';
      const reason = emergency.chiefComplaint || emergency.reason || emergency.notes || 'Needs immediate attention';
      const severity = emergency.severity || emergency.painLevel ? `Pain: ${emergency.painLevel}/10` : '';
      const detail = [reason, severity].filter(Boolean).join('\n');

      Alert.alert(
        `Emergency — ${patientName}`,
        detail,
        [
          { text: 'Dismiss', style: 'cancel' },
          {
            text: 'Decline',
            style: 'destructive',
            onPress: async () => {
              try {
                await emergencyApi.decline(emergency._id, { reason: 'Declined from inbox' });
                removeItem(item.id);
              } catch (err: any) {
                Alert.alert('Error', err.message || 'Could not decline.');
              }
            },
          },
          {
            text: 'Accept',
            onPress: async () => {
              try {
                const res = await emergencyApi.accept(emergency._id);
                const sessionId = res.data?.videoSession || res.data?._id || emergency._id;
                markRead(item.id);
                getRootNav()?.navigate?.('Modal', {
                  screen: 'EmergencyChat',
                  params: { sessionId, type: 'chat' },
                });
              } catch (err: any) {
                Alert.alert('Error', err.message || 'Could not accept emergency.');
              }
            },
          },
        ],
      );
    },
    [markRead, removeItem, getRootNav],
  );

  const handlePress = useCallback(
    (item: InboxItem) => {
      if (!item.isRead) markRead(item.id);

      const tabNav = getTabNav();
      const rootNav = getRootNav();

      switch (item.type) {
        case 'emergency':
          handleEmergencyPress(item);
          return; // don't mark read here — handleEmergencyPress handles it
        case 'chat':
          rootNav?.navigate?.('Modal', {
            screen: 'SessionChat',
            params: { sessionId: item.meta?._id, title: item.title },
          });
          break;
        case 'follow_up':
          if (tabNav && item.meta?._id) {
            tabNav.navigate('ScheduleTab', {
              screen: 'AppointmentDetail',
              params: { appointmentId: item.meta._id },
            });
          }
          break;
        case 'consent': {
          const consentId = item.meta?.data?.consentId || item.meta?.referenceId || item.meta?._id;
          if (tabNav && consentId) {
            tabNav.navigate('PatientsTab', {
              screen: 'ConsentDetail',
              params: { consentId },
            });
          }
          break;
        }
        case 'prescription': {
          const prescriptionId = item.meta?.data?.prescriptionId || item.meta?.referenceId || item.meta?._id;
          if (tabNav && prescriptionId) {
            tabNav.navigate('MoreTab', {
              screen: 'PrescriptionDetail',
              params: { prescriptionId },
            });
          }
          break;
        }
        case 'scan_review':
          // Scan review detail — navigate to notification list for now
          if (tabNav) {
            tabNav.navigate('HomeTab', { screen: 'NotificationList' });
          }
          break;
        case 'notification':
          if (tabNav) {
            tabNav.navigate('HomeTab', { screen: 'NotificationList' });
          }
          break;
        default:
          break;
      }
    },
    [markRead, getTabNav, getRootNav, handleEmergencyPress],
  );

  const renderItem = useCallback(
    ({ item }: { item: InboxItem }) => {
      const meta = TYPE_META[item.type] || TYPE_META.notification;
      const iconColor = (colors as any)[meta.colorKey] || colors.textSecondary;

      return (
        <TouchableOpacity
          style={[
            styles.itemRow,
            {
              backgroundColor: item.isRead
                ? colors.surface
                : withOpacity(colors.primary, isDark ? 0.08 : 0.04),
              borderBottomColor: colors.border,
            },
          ]}
          activeOpacity={0.7}
          onPress={() => handlePress(item)}
        >
          {/* Type indicator stripe */}
          <View style={[styles.typeStripe, { backgroundColor: iconColor }]} />

          <View style={[styles.iconWrap, { backgroundColor: withOpacity(iconColor, 0.1) }]}>
            <MaterialCommunityIcons name={meta.icon} size={20} color={iconColor} />
          </View>
          <View style={styles.itemContent}>
            <View style={styles.titleRow}>
              <Text
                variant="body"
                numberOfLines={1}
                style={{ flex: 1, fontWeight: item.isRead ? '400' : '600' }}
              >
                {item.title}
              </Text>
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8, fontSize: 11 }}>
                {formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
              </Text>
            </View>
            {item.subtitle ? (
              <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>
                {item.subtitle}
              </Text>
            ) : null}
            <View style={[styles.typeBadge, { backgroundColor: withOpacity(iconColor, 0.08) }]}>
              <Text variant="caption" color={iconColor} style={{ fontSize: 10, fontWeight: '600' }}>
                {meta.label}
              </Text>
            </View>
          </View>
          {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
        </TouchableOpacity>
      );
    },
    [colors, isDark, handlePress],
  );

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Inbox" />

      {/* Filter Chips */}
      <View style={styles.chipBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipBar}
        >
          {FILTER_CHIPS.map((chip) => (
            <Chip
              key={chip.key}
              label={chip.label}
              selected={activeFilter === chip.key}
              onPress={() => setActiveFilter(chip.key)}
              style={{ marginRight: 0 }}
            />
          ))}
        </ScrollView>
      </View>

      {/* Feed */}
      {loading && items.length === 0 ? (
        <Spinner fullScreen />
      ) : (
        <Animated.FlatList
          style={styles.feedList}
          data={filteredItems}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          contentContainerStyle={filteredItems.length === 0 ? styles.emptyContainer : styles.feedContent}
          ListEmptyComponent={
            <EmptyState
              icon={<MaterialCommunityIcons name="inbox" size={48} color={colors.success} />}
              title="All caught up"
              description={
                activeFilter === 'all'
                  ? 'No pending items in your inbox'
                  : `No ${FILTER_CHIPS.find((c) => c.key === activeFilter)?.label?.toLowerCase() || 'items'} pending`
              }
            />
          }
          refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchAll} tintColor={colors.primary} />}
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  chipBarWrap: { flexShrink: 0 },
  chipBar: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', gap: 8 },
  feedList: { flex: 1 },
  feedContent: { paddingBottom: 100 },
  itemRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingLeft: 12, paddingRight: 16, paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  typeStripe: { width: 3, alignSelf: 'stretch', borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  iconWrap: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginLeft: 12, marginRight: 12,
  },
  itemContent: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  typeBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 8 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
});
