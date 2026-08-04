import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, ScrollView, StyleSheet, RefreshControl, Animated, Dimensions,
} from 'react-native';
import ReAnimated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import type {
  ConsultationRoom, WaitingPatient, ActivityEvent, BranchCapacity, Branch,
} from '../../../types/models';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import {
  Text, Chip, ErrorState, IconContainer, SectionTitle, Skeleton, Spinner,
} from '../../../components/ui';
import { RoomTile } from '../../../components/doctor/RoomTile';
import { RoomDetailSheet } from '../../../components/doctor/RoomDetailSheet';
import { WaitingQueueList } from '../../../components/doctor/WaitingQueueList';
import { ActivityTimeline } from '../../../components/doctor/ActivityTimeline';
import { useTheme } from '../../../theme/ThemeContext';
import { useLivePolling } from '../../../hooks/useLivePolling';
import { branchApi } from '../../../api/branch.api';
import { clinicApi } from '../../../api/clinic.api';

type Props = NativeStackScreenProps<DoctorMoreStackParamList, 'RoomMonitor'>;

const TILE_WIDTH = (Dimensions.get('window').width - 52) / 2;

export function RoomMonitorScreen({ route }: Props) {
  const { colors, shadows: sh, radius: r } = useTheme();
  const initialBranch = route.params?.branchId;
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>(initialBranch);
  const [rooms, setRooms] = useState<ConsultationRoom[]>([]);
  const [waitingPatients, setWaitingPatients] = useState<WaitingPatient[]>([]);
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);
  const [capacities, setCapacities] = useState<BranchCapacity[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ConsultationRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [pollError, setPollError] = useState(false);

  // LIVE pulse animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const capacity = capacities.find((c) => c._id === selectedBranch) || capacities[0] || null;

  useEffect(() => { loadInitialData(); }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError('');
      const [branchRes, capRes] = await Promise.all([
        clinicApi.listBranches(),
        branchApi.getBranchCapacity(),
      ]);
      const branchList = branchRes.data || [];
      setBranches(branchList);
      setCapacities(capRes.data || []);
      const branchId = initialBranch || branchList[0]?._id;
      if (branchId) setSelectedBranch(branchId);
    } catch (err: any) {
      setError(err.message || 'Failed to load branches');
    } finally {
      setLoading(false);
    }
  };

  const fetchMonitorData = useCallback(async () => {
    if (!selectedBranch) return;
    try {
      const [roomsRes, waitingRes, activityRes, capRes] = await Promise.all([
        branchApi.listRooms(selectedBranch),
        branchApi.getWaitingPatients(selectedBranch),
        branchApi.getActivityFeed(selectedBranch, 20),
        branchApi.getBranchCapacity(),
      ]);
      setRooms(roomsRes.data || []);
      setWaitingPatients(waitingRes.data || []);
      setActivityEvents(activityRes.data || []);
      setCapacities(capRes.data || []);
      setError('');
      setLastUpdated(new Date());
      setPollError(false);
    } catch {
      setPollError(true);
    }
  }, [selectedBranch]);

  useLivePolling(fetchMonitorData, 15000);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchMonitorData();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <SafeScreen noPadding>
        <CollapsibleHeader scrollY={scrollY} title="Room Monitor" showBack />
        <View style={{ padding: 20 }}>
          <Skeleton width="100%" height={80} radius={16} style={{ marginBottom: 20 }} />
          <View style={styles.roomGrid}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} width={TILE_WIDTH} height={190} radius={16} />
            ))}
          </View>
        </View>
      </SafeScreen>
    );
  }

  if (error && rooms.length === 0) {
    return (
      <SafeScreen noPadding>
        <CollapsibleHeader scrollY={scrollY} title="Room Monitor" showBack />
        <ErrorState error={error} onRetry={loadInitialData} />
      </SafeScreen>
    );
  }

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Room Monitor" showBack rightActions={
        <View style={styles.liveIndicator}>
          <Animated.View style={[styles.liveDot, { opacity: pulseAnim, backgroundColor: pollError ? '#fbbf24' : '#4ade80' }]} />
          <Text variant="caption" color={colors.textPrimary} style={{ fontWeight: '700', letterSpacing: 1, fontSize: 10 }}>
            {pollError ? 'STALE' : 'LIVE'}
          </Text>
        </View>
      } />
      <ReAnimated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      >
        {/* Branch selector */}
        {branches.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {branches.map((b) => (
                <Chip key={b._id} label={b.name} selected={selectedBranch === b._id} onPress={() => setSelectedBranch(b._id)} />
              ))}
            </View>
          </ScrollView>
        )}

        {/* Summary bar */}
        <View style={[styles.summaryBar, sh.md, { backgroundColor: colors.cardBackground, borderRadius: r.xl }]}>
          <View style={styles.statCell}>
            <IconContainer icon="check-circle-outline" color={colors.success} bgColor={colors.successLight} size="sm" />
            <Text variant="h3" color={colors.success} style={{ marginTop: 6 }}>{capacity?.rooms.available ?? 0}</Text>
            <Text variant="caption" color={colors.textTertiary}>Available</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.borderLight }]} />
          <View style={styles.statCell}>
            <IconContainer icon="account-multiple" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
            <Text variant="h3" color={colors.primary} style={{ marginTop: 6 }}>{capacity?.rooms.occupied ?? 0}</Text>
            <Text variant="caption" color={colors.textTertiary}>Occupied</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.borderLight }]} />
          <View style={styles.statCell}>
            <IconContainer icon="chart-arc" color={colors.warning} bgColor={colors.warningLight} size="sm" />
            <Text variant="h3" color={colors.warning} style={{ marginTop: 6 }}>
              {capacity ? `${Math.round(capacity.utilization)}%` : '—'}
            </Text>
            <Text variant="caption" color={colors.textTertiary}>Utilization</Text>
          </View>
        </View>

        {/* Room Grid */}
        <SectionTitle title="Floor View" />
        {rooms.length > 0 ? (
          <View style={styles.roomGrid}>
            {rooms.map((room) => (
              <RoomTile key={room._id} room={room} onPress={setSelectedRoom} />
            ))}
          </View>
        ) : (
          <View style={[styles.emptySection, { backgroundColor: colors.cardBackground, borderRadius: r.md }]}>
            <Text variant="body" color={colors.textTertiary}>No rooms configured for this branch</Text>
          </View>
        )}

        {/* Waiting Queue */}
        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Waiting Patients" />
          <WaitingQueueList patients={waitingPatients} maxVisible={5} />
        </View>

        {/* Activity Feed */}
        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Live Activity" />
          <ActivityTimeline events={activityEvents} maxVisible={8} />
        </View>
      </ReAnimated.ScrollView>

      <RoomDetailSheet room={selectedRoom} onClose={() => setSelectedRoom(null)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  summaryBar: {
    flexDirection: 'row',
    marginBottom: 24,
    padding: 16,
  },
  statCell: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, alignSelf: 'stretch', marginVertical: 4 },
  roomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  emptySection: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
});
