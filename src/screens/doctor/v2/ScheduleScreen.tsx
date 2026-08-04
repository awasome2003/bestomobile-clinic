import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format, isSameDay, startOfDay, endOfDay } from 'date-fns';
import type { Appointment } from '../../../types/models';
import type { DoctorScheduleStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Spinner, EmptyState, ErrorState, FloatingActionButton } from '../../../components/ui';
import { WeekStrip } from '../../../components/doctor/WeekStrip';
import { DayTimeline } from '../../../components/doctor/DayTimeline';
import { GlobalSearchOverlay } from '../../../components/doctor/GlobalSearchOverlay';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';

type Nav = NativeStackNavigationProp<DoctorScheduleStackParamList>;

export function ScheduleScreen() {
  const { colors, spacing: s } = useTheme();
  const navigation = useNavigation<Nav>();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [markedDates, setMarkedDates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchVisible, setSearchVisible] = useState(false);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  // Fetch appointments for a 14-day window around selected date
  const fetchAppointments = useCallback(async () => {
    try {
      setError('');
      const from = format(new Date(), 'yyyy-MM-dd');
      const toDate = new Date();
      toDate.setDate(toDate.getDate() + 14);
      const to = format(toDate, 'yyyy-MM-dd');

      const res = await doctorApi.listAppointments({ from, to, limit: 200 });
      setAppointments(res.data);

      // Build marked dates (appointment counts per day)
      const marks: Record<string, number> = {};
      res.data.forEach((apt) => {
        const key = format(new Date(apt.scheduledAt), 'yyyy-MM-dd');
        marks[key] = (marks[key] || 0) + 1;
      });
      setMarkedDates(marks);
    } catch (err: any) {
      setError(err.message || 'Failed to load schedule');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchAppointments().finally(() => setLoading(false));
  }, [fetchAppointments]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAppointments();
    setRefreshing(false);
  }, [fetchAppointments]);

  // Filter appointments for selected day
  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((apt) => isSameDay(new Date(apt.scheduledAt), selectedDate))
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
    [appointments, selectedDate],
  );

  const handleAppointmentPress = useCallback(
    (apt: Appointment) => {
      navigation.navigate('AppointmentDetail', { appointmentId: apt._id });
    },
    [navigation],
  );

  // Build markedDates for WeekStrip (convert counts to dot indicators)
  const weekMarks = useMemo(() => {
    const marks: Record<string, { dots: number }> = {};
    Object.entries(markedDates).forEach(([key, count]) => {
      marks[key] = { dots: count };
    });
    return marks;
  }, [markedDates]);

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader
        scrollY={scrollY}
        title="Schedule"
        rightActions={
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => setSearchVisible(true)} style={styles.headerBtn}>
              <MaterialCommunityIcons name="magnify" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const parent = navigation.getParent();
                if (parent) parent.navigate('MoreTab', { screen: 'ScheduleManagement' });
                else navigation.navigate('ScheduleManagement');
              }}
              style={[styles.managePill, { backgroundColor: colors.primaryLight }]}
            >
              <MaterialCommunityIcons name="cog-outline" size={14} color={colors.primary} />
              <Text variant="caption" color={colors.primary} style={{ marginLeft: 4, fontWeight: '600' }}>
                Manage
              </Text>
            </TouchableOpacity>
          </View>
        }
      />

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Week Strip */}
        <WeekStrip
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          markedDates={weekMarks}
        />

        {/* Day Header */}
        <View style={[styles.dayHeader, { marginHorizontal: s.md }]}>
          <Text variant="h3">{format(selectedDate, 'EEEE, MMM d')}</Text>
          <View style={[styles.countBadge, { backgroundColor: colors.primaryLight }]}>
            <Text variant="label" color={colors.primary} style={{ fontSize: 12 }}>
              {dayAppointments.length} {dayAppointments.length === 1 ? 'appt' : 'appts'}
            </Text>
          </View>
        </View>

        {/* Status Legend */}
        <View style={[styles.legendRow, { marginHorizontal: s.md }]}>
          {[
            { label: 'Confirmed', color: colors.primary },
            { label: 'Checked In', color: colors.info },
            { label: 'In Progress', color: colors.warning },
            { label: 'Completed', color: colors.success },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text variant="caption" color={colors.textTertiary}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Day Timeline */}
        {loading ? (
          <View style={{ paddingTop: 40 }}><Spinner /></View>
        ) : error ? (
          <ErrorState error={error} onRetry={fetchAppointments} />
        ) : dayAppointments.length === 0 ? (
          <EmptyState
            title="No Appointments"
            description={`Nothing scheduled for ${format(selectedDate, 'EEEE, MMM d')}`}
          />
        ) : (
          <View style={{ marginTop: 8 }}>
            <DayTimeline
              appointments={dayAppointments}
              onPress={handleAppointmentPress}
            />
          </View>
        )}
      </Animated.ScrollView>

      {/* FAB */}
      <FloatingActionButton
        icon="plus"
        onPress={() => navigation.navigate('CreateAppointment')}
      />

      <GlobalSearchOverlay visible={searchVisible} onClose={() => setSearchVisible(false)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  managePill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12,
  },
  dayHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16, marginBottom: 8,
  },
  countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  legendRow: {
    flexDirection: 'row', alignItems: 'center',
    flexWrap: 'wrap', gap: 12, marginBottom: 8,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
});
