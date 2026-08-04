import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format, addDays } from 'date-fns';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, Spinner, EmptyState, ErrorState, Avatar } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';

const STATUS_CONFIG: Record<string, { icon: string; color: string; bgKey: string; label: string }> = {
  available: { icon: 'check-circle', color: 'success', bgKey: 'successLight', label: 'Available' },
  few_left: { icon: 'clock-alert-outline', color: 'warning', bgKey: 'warningLight', label: 'Few Left' },
  fully_booked: { icon: 'close-circle', color: 'error', bgKey: 'errorLight', label: 'Fully Booked' },
  leave: { icon: 'beach', color: 'info', bgKey: 'infoLight', label: 'On Leave' },
  off: { icon: 'minus-circle', color: 'textTertiary', bgKey: 'backgroundTertiary', label: 'Off Day' },
  unavailable: { icon: 'cancel', color: 'textTertiary', bgKey: 'backgroundTertiary', label: 'Unavailable' },
};

export function AvailabilityOverviewScreen() {
  const { colors, radius: r } = useTheme();
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const dates = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchAvailability = useCallback(async () => {
    try {
      setError('');
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const res = await doctorApi.getAvailabilityOverview(dateStr);
      setDoctors(res.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load availability');
    }
  }, [selectedDate]);

  useEffect(() => { setLoading(true); fetchAvailability().finally(() => setLoading(false)); }, [fetchAvailability]);
  const onRefresh = useCallback(async () => { setRefreshing(true); await fetchAvailability(); setRefreshing(false); }, [fetchAvailability]);

  const renderDoctor = ({ item }: { item: any }) => {
    const doc = item.doctor || {};
    const status = item.status || 'unavailable';
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.unavailable;
    const statusColor = (colors as any)[cfg.color] || colors.textTertiary;
    const statusBg = (colors as any)[cfg.bgKey] || colors.backgroundTertiary;

    return (
      <Card style={{ marginBottom: 8, marginHorizontal: 16 }}>
        <View style={styles.row}>
          <Avatar name={doc.name || 'Doctor'} source={doc.avatar} size={40} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="body" numberOfLines={1} style={{ fontWeight: '600' }}>{doc.name || 'Unknown Doctor'}</Text>
            <Text variant="caption" color={colors.textTertiary}>{doc.specialization || 'General'}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusBg, borderRadius: r.sm }]}>
            <MaterialCommunityIcons name={cfg.icon} size={14} color={statusColor} />
            <Text variant="caption" color={statusColor} style={{ marginLeft: 4, fontWeight: '600' }}>{cfg.label}</Text>
          </View>
        </View>
        {status !== 'leave' && status !== 'off' && (
          <View style={[styles.slotRow, { marginTop: 10 }]}>
            <View style={styles.slotItem}>
              <Text variant="caption" color={colors.textTertiary}>Total</Text>
              <Text variant="label">{item.totalSlots ?? '-'}</Text>
            </View>
            <View style={styles.slotItem}>
              <Text variant="caption" color={colors.textTertiary}>Available</Text>
              <Text variant="label" color={colors.success}>{item.availableSlots ?? '-'}</Text>
            </View>
            {item.nextAvailableSlot && (
              <View style={styles.slotItem}>
                <Text variant="caption" color={colors.textTertiary}>Next Slot</Text>
                <Text variant="label" color={colors.primary}>{format(new Date(item.nextAvailableSlot), 'HH:mm')}</Text>
              </View>
            )}
          </View>
        )}
        {item.isOnLeave && item.leaveReason ? (
          <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>Reason: {item.leaveReason}</Text>
        ) : null}
      </Card>
    );
  };

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Team Availability" showBack />
      {/* Date selector */}
      <FlatList horizontal data={dates} showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.toISOString()}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8 }}
        renderItem={({ item }) => {
          const isSelected = format(item, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
          const isToday = format(item, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
          return (
            <TouchableOpacity onPress={() => setSelectedDate(item)}
              style={[styles.dateChip, { backgroundColor: isSelected ? colors.primary : colors.surface, borderColor: isSelected ? colors.primary : colors.border, borderRadius: r.md }]}>
              <Text variant="caption" color={isSelected ? '#ffffff' : colors.textTertiary} style={{ fontWeight: '600' }}>{format(item, 'EEE')}</Text>
              <Text variant="h4" color={isSelected ? '#ffffff' : colors.textPrimary}>{format(item, 'd')}</Text>
              <Text variant="caption" color={isSelected ? 'rgba(255,255,255,0.8)' : colors.textTertiary} style={{ fontSize: 10 }}>{format(item, 'MMM')}</Text>
              {isToday && !isSelected && <View style={[styles.todayDot, { backgroundColor: colors.primary }]} />}
            </TouchableOpacity>
          );
        }}
      />
      {loading ? <Spinner fullScreen /> : error ? <ErrorState error={error} onRetry={fetchAvailability} /> : (
        <Animated.FlatList style={{ flex: 1 }} data={doctors} keyExtractor={(item, i) => item.doctor?._id || String(i)} renderItem={renderDoctor}
          onScroll={scrollHandler} scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={doctors.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState title="No Data" description="No availability data for this date" />}
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5 },
  slotRow: { flexDirection: 'row', gap: 20 },
  slotItem: { alignItems: 'center' },
  dateChip: { alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, marginRight: 8, borderWidth: 1, minWidth: 56 },
  todayDot: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
});
