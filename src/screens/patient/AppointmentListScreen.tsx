import React, { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Animated, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Chip, Spinner, EmptyState, ErrorState, GradientHeader, IconContainer } from '../../components/ui';
import { AppointmentCard } from '../../components/patient/AppointmentCard';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { Appointment, AppointmentStatus } from '../../types/models';
import type { PatientAppointmentStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';
import { isToday } from 'date-fns';

type Nav = NativeStackNavigationProp<PatientAppointmentStackParamList, 'AppointmentList'>;

const UPCOMING_STATUSES: AppointmentStatus[] = ['requested', 'confirmed', 'checked_in', 'in_progress'];

type FilterValue = 'all' | 'upcoming' | 'completed' | 'cancelled';

export function AppointmentListScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<FilterValue>('all');
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);

  // FAB entrance animation
  const fabScale = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(fabScale, {
      toValue: 1,
      delay: 400,
      tension: 40,
      friction: 7,
      useNativeDriver: true,
    }).start();
  }, [fabScale]);

  const fetchAppointments = useCallback(async (pageNum = 1, silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (pageNum === 1 && !silent) setLoading(true);
    if (pageNum > 1) setLoadingMore(true);
    setError('');
    try {
      const res = await portalApi.listAppointments(activePatientId, { page: pageNum, limit: 50 });
      if (pageNum === 1) {
        setAppointments(res.data);
      } else {
        setAppointments((prev) => [...prev, ...res.data]);
      }
      setPage(pageNum);
      setHasNext(res.meta.hasNextPage);
    } catch (err: any) {
      setError(err.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchAppointments(1); }, [fetchAppointments]);

  const onRefresh = () => { setRefreshing(true); fetchAppointments(1, true); };
  const onEndReached = () => { if (hasNext && !loadingMore) fetchAppointments(page + 1); };

  // Filtered list
  const filteredAppointments = useMemo(() => {
    if (filter === 'all') return appointments;
    if (filter === 'upcoming') return appointments.filter(a => UPCOMING_STATUSES.includes(a.status));
    return appointments.filter(a => a.status === filter);
  }, [appointments, filter]);

  // Counts for filter badges
  const counts = useMemo(() => ({
    all: appointments.length,
    upcoming: appointments.filter(a => UPCOMING_STATUSES.includes(a.status)).length,
    completed: appointments.filter(a => a.status === 'completed').length,
    cancelled: appointments.filter(a => a.status === 'cancelled').length,
  }), [appointments]);

  // Group appointments by date (sort by scheduledAt descending first to avoid duplicate headers)
  const groupedData = useMemo(() => {
    const sorted = [...filteredAppointments].sort(
      (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
    );
    const groups: Array<{ type: 'header'; date: string } | { type: 'item'; appointment: Appointment }> = [];
    let lastDateLabel = '';

    sorted.forEach((appt) => {
      const dateLabel = formatDate(appt.scheduledAt);
      if (dateLabel !== lastDateLabel) {
        groups.push({ type: 'header', date: dateLabel });
        lastDateLabel = dateLabel;
      }
      groups.push({ type: 'item', appointment: appt });
    });

    return groups;
  }, [filteredAppointments]);

  const filters: Array<{ label: string; value: FilterValue }> = [
    { label: `All (${counts.all})`, value: 'all' },
    { label: `Upcoming (${counts.upcoming})`, value: 'upcoming' },
    { label: `Completed (${counts.completed})`, value: 'completed' },
    { label: `Cancelled (${counts.cancelled})`, value: 'cancelled' },
  ];

  const renderGroupedItem = ({ item }: { item: typeof groupedData[number] }) => {
    if (item.type === 'header') {
      return (
        <View style={styles.dateHeader}>
          <MaterialCommunityIcons name="calendar" size={14} color={colors.textTertiary} />
          <Text variant="labelSmall" color={colors.textTertiary} style={{ marginLeft: 6 }}>
            {item.date}
          </Text>
        </View>
      );
    }
    return (
      <AppointmentCard
        appointment={item.appointment}
        variant="full"
        showCountdown={UPCOMING_STATUSES.includes(item.appointment.status)}
        onPress={() => navigation.navigate('AppointmentDetail', { appointmentId: item.appointment._id })}
      />
    );
  };

  return (
    <SafeScreen noPadding>
      {/* ── Gradient Header ── */}
      <GradientHeader height={130}>
        <View style={styles.headerContent}>
          <View>
            <Text variant="h2" color="#ffffff">Appointments</Text>
            <Text variant="bodySmall" color="rgba(255,255,255,0.7)" style={{ marginTop: 4 }}>
              {counts.upcoming} upcoming · {counts.completed} completed
            </Text>
          </View>
          <IconContainer icon="calendar-check" color="#ffffff" bgColor="rgba(255,255,255,0.15)" size="md" />
        </View>
      </GradientHeader>

      {/* ── Filter Chips ── */}
      <View style={styles.filterRow}>
        <FlatList
          horizontal
          data={filters}
          keyExtractor={(f) => f.value}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item: f }) => (
            <Chip label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
          )}
        />
      </View>

      {/* ── Content ── */}
      {loading ? (
        <ListSkeleton showFilters={false} />
      ) : error ? (
        <ErrorState error={error} onRetry={() => fetchAppointments(1)} />
      ) : (
        <FlatList
          data={groupedData}
          keyExtractor={(item, index) => item.type === 'header' ? `h-${item.date}` : `a-${item.appointment._id}`}
          renderItem={renderGroupedItem}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <EmptyState
              icon={<IconContainer icon="calendar-blank-outline" color={colors.textTertiary} bgColor={colors.backgroundTertiary} size="lg" />}
              title="No appointments"
              description="Book your first appointment to get started."
              actionLabel="Book Appointment"
              onAction={() => navigation.navigate('BookAppointment', {})}
            />
          }
          ListFooterComponent={loadingMore ? <Spinner style={{ marginVertical: 16 }} /> : null}
        />
      )}

      {/* ── Gradient FAB ── */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigation.navigate('BookAppointment', {})}
        style={styles.fabContainer}
      >
        <Animated.View style={{ transform: [{ scale: fabScale }] }}>
          <LinearGradient
            colors={[colors.primary, colors.primaryPressed]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fab}
          >
            <MaterialCommunityIcons name="plus" size={28} color="#fff" />
          </LinearGradient>
        </Animated.View>
      </TouchableOpacity>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 36) + 8 : 16,
    flex: 1,
  },
  filterRow: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 4,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 100,
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2E5FA2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
