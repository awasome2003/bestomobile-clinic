import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { FilterSheet } from '../../../components/ui/FilterSheet';
import { FilterChipBar } from '../../../components/ui/FilterChipBar';
import { Text, Card, SearchBar, StatusBadge, Spinner, EmptyState, ErrorState, Avatar } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';
import { formatDate, formatTime } from '../../../utils/date';

type Nav = NativeStackNavigationProp<DoctorMoreStackParamList>;

const STATUS_OPTIONS = ['all', 'in_progress', 'completed', 'cancelled'] as const;
const STATUS_LABELS: Record<string, string> = {
  all: 'All',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
const STATUS_COLORS: Record<string, string> = {
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'error',
};

export function ConsultationListScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  const [consultations, setConsultations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [tempStatus, setTempStatus] = useState('all');
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetch = useCallback(async (p: number, s: string, status: string, append = false) => {
    try {
      if (!append) setError('');
      const params: any = { page: p, limit: 20 };
      if (s.trim()) params.search = s.trim();
      if (status !== 'all') params.status = status;
      const res = await doctorApi.listConsultations(params);
      if (append) setConsultations((prev) => [...prev, ...res.data]);
      else setConsultations(res.data);
      setHasMore(res.meta?.hasNextPage ?? res.data.length === 20);
      setPage(p);
    } catch (err: any) {
      if (!append) setError(err.message || 'Failed to load');
    }
  }, []);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setLoading(true);
      fetch(1, search, statusFilter).finally(() => setLoading(false));
    }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, statusFilter, fetch]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetch(1, search, statusFilter);
    setRefreshing(false);
  }, [search, statusFilter, fetch]);

  const onEndReached = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    const next = page + 1;
    setLoadingMore(true);
    await fetch(next, search, statusFilter, true);
    setLoadingMore(false);
  }, [hasMore, loadingMore, loading, page, search, statusFilter, fetch]);

  const activeFilters = statusFilter !== 'all'
    ? [{ key: 'status', label: `Status: ${STATUS_LABELS[statusFilter] || statusFilter}` }]
    : [];

  const renderItem = ({ item }: { item: any }) => {
    const patientName = item.patient?.name || 'Unknown Patient';
    const status = item.status || 'in_progress';
    return (
      <Card
        style={{ marginBottom: 8, marginHorizontal: 16 }}
        onPress={() => {
          if (item.appointment && item.patient?._id) {
            const parent = (navigation as any).getParent?.();
            if (parent) {
              parent.navigate('ScheduleTab', {
                screen: 'Consultation',
                params: { appointmentId: item.appointment?._id || item.appointment, patientId: item.patient._id },
              });
            }
          }
        }}
      >
        <View style={styles.row}>
          <Avatar name={patientName} size={40} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="body" numberOfLines={1} style={{ fontWeight: '600' }}>{patientName}</Text>
            <Text variant="caption" color={colors.textTertiary} numberOfLines={1}>
              {item.diagnosis || 'No diagnosis recorded'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <MaterialCommunityIcons name="calendar-clock" size={13} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                {formatDate(item.createdAt)} {formatTime(item.createdAt)}
              </Text>
            </View>
          </View>
          <StatusBadge status={status.replace('_', ' ')} colorKey={STATUS_COLORS[status] || 'info'} />
        </View>
      </Card>
    );
  };

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Consultations" showBack rightActions={
        <TouchableOpacity onPress={() => { setTempStatus(statusFilter); setFilterOpen(true); }} style={styles.filterBtn}>
          <MaterialCommunityIcons name="filter-variant" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      } />
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search by patient name..." />
      </View>
      <FilterChipBar filters={activeFilters} onRemove={() => setStatusFilter('all')} />
      {loading ? <Spinner fullScreen /> : error ? <ErrorState error={error} onRetry={() => fetch(1, search, statusFilter)} /> : (
        <Animated.FlatList style={{ flex: 1 }} data={consultations} keyExtractor={(i) => i._id} renderItem={renderItem}
          onScroll={scrollHandler} scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          onEndReached={onEndReached} onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <View style={{ padding: 16 }}><Spinner size="small" /></View> : null}
          contentContainerStyle={consultations.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState title="No Consultations" description={search ? `No results for "${search}"` : 'No consultation records found'} />}
        />
      )}
      <FilterSheet isOpen={filterOpen} onClose={() => setFilterOpen(false)} title="Filter Consultations" onApply={() => setStatusFilter(tempStatus)} onReset={() => { setTempStatus('all'); setStatusFilter('all'); }}>
        <Text variant="label" style={{ marginBottom: 8 }}>Status</Text>
        <View style={styles.chipRow}>
          {STATUS_OPTIONS.map((s) => (
            <TouchableOpacity key={s} onPress={() => setTempStatus(s)} style={[styles.optionChip, { backgroundColor: tempStatus === s ? colors.primary : colors.surface, borderColor: tempStatus === s ? colors.primary : colors.border }]}>
              <Text variant="caption" color={tempStatus === s ? '#fff' : colors.textPrimary}>{STATUS_LABELS[s]}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </FilterSheet>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  filterBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
});
