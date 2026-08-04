import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { Appointment } from '../../../types/models';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, Avatar, Spinner, EmptyState, ErrorState, StatusBadge } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';
import { formatDate, formatTime } from '../../../utils/date';
import { getAppointmentStatusColor } from '../../../utils/status-colors';

type Nav = NativeStackNavigationProp<DoctorMoreStackParamList>;

export function FollowUpListScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetch = useCallback(async (p: number, append = false) => {
    try {
      setError('');
      const res = await doctorApi.listAppointments({ type: 'follow_up', page: p, limit: 20 });
      if (append) setAppointments((prev) => [...prev, ...res.data]);
      else setAppointments(res.data);
      setHasMore(res.meta?.hasNextPage ?? res.data.length === 20);
    } catch (err: any) { setError(err.message || 'Failed to load'); }
  }, []);

  useEffect(() => { setLoading(true); fetch(1).finally(() => setLoading(false)); }, [fetch]);

  const onRefresh = useCallback(async () => { setRefreshing(true); setPage(1); await fetch(1); setRefreshing(false); }, [fetch]);
  const onEndReached = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    const next = page + 1; setLoadingMore(true); setPage(next);
    await fetch(next, true); setLoadingMore(false);
  }, [hasMore, loadingMore, loading, page, fetch]);

  const handlePress = (apt: Appointment) => {
    const parent = navigation.getParent();
    if (parent) parent.navigate('ScheduleTab', { screen: 'AppointmentDetail', params: { appointmentId: apt._id } });
  };

  const renderItem = ({ item }: { item: Appointment }) => (
    <Card onPress={() => handlePress(item)} style={{ marginBottom: 8, marginHorizontal: 16 }}>
      <View style={styles.row}>
        <Avatar name={item.patient?.name || 'P'} size={40} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="body" numberOfLines={1} style={{ fontWeight: '600' }}>{item.patient?.name || 'Patient'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <MaterialCommunityIcons name="calendar-clock" size={14} color={colors.info} />
            <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
              {formatDate(item.scheduledAt)} at {formatTime(item.scheduledAt)}
            </Text>
          </View>
        </View>
        <StatusBadge status={item.status} colorKey={getAppointmentStatusColor(item.status)} />
      </View>
    </Card>
  );

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Follow-ups" showBack />
      {loading ? <Spinner fullScreen /> : error ? <ErrorState error={error} onRetry={() => fetch(1)} /> : (
        <Animated.FlatList style={{ flex: 1 }} data={appointments} keyExtractor={(i) => i._id} renderItem={renderItem}
          onScroll={scrollHandler} scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          onEndReached={onEndReached} onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <View style={{ padding: 16 }}><Spinner size="small" /></View> : null}
          contentContainerStyle={appointments.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState title="No Follow-ups" description="No follow-up appointments found" />}
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });
