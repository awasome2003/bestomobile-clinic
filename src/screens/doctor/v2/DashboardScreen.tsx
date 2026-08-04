import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format } from 'date-fns';
import type { DoctorStats, Appointment, EmergencySession } from '../../../types/models';
import type { DoctorHomeStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Spinner, ErrorState, SectionTitle } from '../../../components/ui';
import { HuddleView } from '../../../components/doctor/HuddleView';
import { PresenceToggle } from '../../../components/doctor/PresenceToggle';
import { GlobalSearchOverlay } from '../../../components/doctor/GlobalSearchOverlay';
import { EmergencyBanner } from '../../../components/doctor/dashboard/EmergencyBanner';
import { DayProgressCard } from '../../../components/doctor/dashboard/DayProgressCard';
import { MonthlyStatsRow } from '../../../components/doctor/dashboard/MonthlyStatsRow';
import { SchedulePreview } from '../../../components/doctor/dashboard/SchedulePreview';
import { FollowUpStrip } from '../../../components/doctor/dashboard/FollowUpStrip';
import { QuickActionsGrid } from '../../../components/doctor/dashboard/QuickActionsGrid';
import { NotificationBanner } from '../../../components/doctor/dashboard/NotificationBanner';
import { useTheme } from '../../../theme/ThemeContext';
import { useAuthStore } from '../../../store/auth.store';
import { useDoctorStore } from '../../../store/doctor.store';
import { doctorApi } from '../../../api/doctor.api';
import { emergencyApi } from '../../../api/emergency.api';
import { notificationApi } from '../../../api/notification.api';
import { getSocket } from '../../../api/socket';

type Nav = NativeStackNavigationProp<DoctorHomeStackParamList>;

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

export function DashboardScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((s) => s.user);
  const { setStats, setTodayAppointments } = useDoctorStore();

  const [stats, setLocalStats] = useState<DoctorStats | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencySession[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'dashboard' | 'huddle'>('dashboard');
  const [searchVisible, setSearchVisible] = useState(false);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  const today = format(new Date(), 'yyyy-MM-dd');

  const fetchData = useCallback(async () => {
    try {
      setError('');
      const [statsRes, aptsRes, emergRes, notifRes] = await Promise.all([
        doctorApi.getStats(),
        doctorApi.listAppointments({ from: today, to: today }),
        emergencyApi.list({ search: '', page: 1, limit: 10 }),
        notificationApi.unreadCount().catch(() => ({ data: 0 })),
      ]);
      setLocalStats(statsRes.data);
      setStats(statsRes.data);
      setAppointments(aptsRes.data);
      setTodayAppointments(aptsRes.data);
      setEmergencies(emergRes.data.filter((e) => e.status === 'requested'));
      setUnreadCount(typeof notifRes.data === 'number' ? notifRes.data : (notifRes.data as any)?.unreadCount ?? 0);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard');
    }
  }, [today, setStats, setTodayAppointments]);

  useEffect(() => {
    setLoading(true);
    fetchData().finally(() => setLoading(false));
  }, [fetchData]);

  useFocusEffect(
    useCallback(() => {
      const interval = setInterval(async () => {
        try {
          const res = await notificationApi.unreadCount();
          setUnreadCount(typeof res.data === 'number' ? res.data : (res.data as any)?.unreadCount ?? 0);
        } catch { /* silent */ }
      }, 30_000);
      const sock = getSocket();
      const handleNew = () => setUnreadCount((p) => p + 1);
      sock?.on('notification:new', handleNew);
      return () => { clearInterval(interval); sock?.off('notification:new', handleNew); };
    }, []),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleAcceptEmergency = async (id: string) => {
    try {
      await emergencyApi.accept(id);
      setEmergencies((prev) => prev.filter((e) => e._id !== id));
    } catch { /* silent */ }
  };

  const handleDeclineEmergency = (id: string) => {
    setEmergencies((prev) => prev.filter((e) => e._id !== id));
  };

  const navigateTab = useCallback((tab: string, screen?: string, params?: any) => {
    const parent = navigation.getParent();
    if (!parent) return;
    if (screen) {
      parent.navigate(tab, { screen, params });
    } else {
      parent.navigate(tab);
    }
  }, [navigation]);

  const handleAppointmentPress = useCallback((appointmentId: string) => {
    navigateTab('ScheduleTab', 'AppointmentDetail', { appointmentId });
  }, [navigateTab]);

  const handleStartConsultation = useCallback(() => {
    const next = appointments.find((a) => a.status === 'confirmed' || a.status === 'checked_in');
    if (next) {
      navigateTab('ScheduleTab', 'AppointmentDetail', { appointmentId: next._id });
    }
  }, [appointments, navigateTab]);

  const rawName = (user?.name || '').replace(/^Dr\.?\s*/i, '');
  const firstName = rawName.split(' ')[0] || 'Doctor';

  if (loading) return <SafeScreen><Spinner fullScreen /></SafeScreen>;
  if (error && !stats) return <SafeScreen><ErrorState error={error} onRetry={fetchData} /></SafeScreen>;

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader
        scrollY={scrollY}
        gradient
        title={`Dr. ${firstName}`}
        subtitle={`Good ${getGreeting()}`}
        rightActions={
          <View style={styles.headerActions}>
            <PresenceToggle compact style={{ marginRight: 8 }} />
            <TouchableOpacity
              onPress={() => setSearchVisible(true)}
              style={styles.headerBtn}
            >
              <MaterialCommunityIcons name="magnify" size={20} color={colors.textInverse} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('NotificationList')}
              style={[styles.headerBtn, { marginLeft: 6 }]}
            >
              <MaterialCommunityIcons name="bell-outline" size={20} color={colors.textInverse} />
              {unreadCount > 0 && (
                <View style={[styles.notifBadge, { backgroundColor: colors.error }]}>
                  <Text variant="caption" color={colors.textInverse} style={{ fontSize: 9, fontWeight: '700' }}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        }
      >
        <Text variant="caption" color="rgba(255,255,255,0.6)" style={{ marginTop: 4 }}>
          {format(new Date(), 'EEEE, MMMM d')}
        </Text>
      </CollapsibleHeader>

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Mode Toggle */}
        <View style={[styles.toggleRow, { backgroundColor: colors.backgroundSecondary }]}>
          {(['dashboard', 'huddle'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMode(m)}
              style={[
                styles.toggleBtn,
                mode === m && { backgroundColor: colors.primary },
              ]}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name={m === 'dashboard' ? 'view-dashboard' : 'clipboard-list'}
                size={16}
                color={mode === m ? colors.textInverse : colors.textSecondary}
              />
              <Text
                variant="label"
                color={mode === m ? colors.textInverse : colors.textSecondary}
                style={{ marginLeft: 6, fontSize: 13 }}
              >
                {m === 'dashboard' ? 'Dashboard' : 'Huddle'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {mode === 'huddle' ? (
          <View style={styles.body}>
            <SectionTitle title="Today's Huddle" />
            <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 12 }}>
              {format(new Date(), 'EEEE, MMMM d')} — {appointments.length} patients
            </Text>
            <HuddleView appointments={appointments} />
          </View>
        ) : (
          <>
            {/* Section 2: Emergency Banner */}
            {emergencies.length > 0 && (
              <View style={styles.section}>
                <EmergencyBanner
                  emergencies={emergencies}
                  onAccept={handleAcceptEmergency}
                  onDecline={handleDeclineEmergency}
                />
              </View>
            )}

            {/* Section 3: Day Progress Card */}
            {stats && (
              <View style={styles.section}>
                <DayProgressCard
                  stats={stats}
                  onAppointmentPress={handleAppointmentPress}
                  onProgressPress={() => navigateTab('ScheduleTab')}
                />
              </View>
            )}

            {/* Section 4: Monthly Stats */}
            {stats && (
              <View style={styles.section}>
                <MonthlyStatsRow
                  patientsThisMonth={stats.patientsThisMonth}
                  revenueThisMonth={stats.revenueThisMonth}
                  onPress={() => navigation.navigate('AnalyticsDashboard')}
                />
              </View>
            )}

            {/* Section 5: Today's Schedule */}
            <View style={styles.section}>
              <SchedulePreview
                appointments={appointments}
                onAppointmentPress={handleAppointmentPress}
                onViewAll={() => navigateTab('ScheduleTab')}
              />
            </View>

            {/* Section 6: Follow-ups Due */}
            {stats && stats.upcomingFollowUps.length > 0 && (
              <View style={{ marginTop: 24 }}>
                <FollowUpStrip
                  followUps={stats.upcomingFollowUps}
                  onPress={handleAppointmentPress}
                  onSeeAll={() => navigateTab('MoreTab', 'FollowUpList')}
                />
              </View>
            )}

            {/* Section 7: Quick Actions */}
            <View style={styles.section}>
              <QuickActionsGrid
                navigateTab={navigateTab}
                onStartConsultation={handleStartConsultation}
              />
            </View>

            {/* Section 8: Notification Banner */}
            {unreadCount > 0 && (
              <View style={styles.section}>
                <NotificationBanner
                  count={unreadCount}
                  onPress={() => navigation.navigate('NotificationList')}
                />
              </View>
            )}
          </>
        )}
      </Animated.ScrollView>

      <GlobalSearchOverlay visible={searchVisible} onClose={() => setSearchVisible(false)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 4,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 24,
  },
});
