import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, RefreshControl } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format, subDays } from 'date-fns';
import type { DoctorStats, Appointment } from '../../../types/models';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, Spinner, ErrorState, IconContainer, ProgressBar, Avatar, StatusBadge } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';
import { formatINR } from '../../../utils/currency';
import { formatDate, formatTime } from '../../../utils/date';
import { getAppointmentStatusColor } from '../../../utils/status-colors';

export function AnalyticsDashboardScreen() {
  const { colors, shadows: sh } = useTheme();
  const navigation = useNavigation();

  const [stats, setStats] = useState<DoctorStats | null>(null);
  const [recentAppts, setRecentAppts] = useState<Appointment[]>([]);
  const [weeklyData, setWeeklyData] = useState<{ day: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetch = useCallback(async () => {
    try {
      setError('');
      const from7 = format(subDays(new Date(), 6), 'yyyy-MM-dd');
      const today = format(new Date(), 'yyyy-MM-dd');
      const [statsRes, recentRes, weekRes] = await Promise.all([
        doctorApi.getStats(),
        doctorApi.listAppointments({ limit: 5 }),
        doctorApi.listAppointments({ from: from7, to: today, limit: 100 }),
      ]);
      setStats(statsRes.data);
      setRecentAppts(recentRes.data);
      // Aggregate weekly
      const counts: Record<string, number> = {};
      for (let i = 6; i >= 0; i--) {
        counts[format(subDays(new Date(), i), 'EEE')] = 0;
      }
      weekRes.data.forEach((a) => {
        const day = format(new Date(a.scheduledAt), 'EEE');
        if (counts[day] !== undefined) counts[day]++;
      });
      setWeeklyData(Object.entries(counts).map(([day, count]) => ({ day, count })));
    } catch (err: any) { setError(err.message || 'Failed to load'); }
  }, []);

  useEffect(() => { setLoading(true); fetch().finally(() => setLoading(false)); }, [fetch]);
  const onRefresh = useCallback(async () => { setRefreshing(true); await fetch(); setRefreshing(false); }, [fetch]);

  if (loading) return <SafeScreen><Spinner fullScreen /></SafeScreen>;
  if (error && !stats) return <SafeScreen><ErrorState error={error} onRetry={fetch} /></SafeScreen>;

  const completionRate = stats && stats.todayTotal > 0 ? Math.round((stats.todayCompleted / stats.todayTotal) * 100) : 0;
  const maxWeekly = Math.max(...weeklyData.map((d) => d.count), 1);

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Analytics" showBack />
      <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {/* Stats Grid */}
        {stats && (
          <View style={styles.statsGrid}>
            {(() => {
              const items = [
                { label: "Today's Appts", value: stats.todayTotal, icon: 'calendar-clock', color: colors.primary, bg: colors.primaryLight },
                { label: 'Completed', value: stats.todayCompleted, icon: 'check-circle', color: colors.success, bg: colors.successLight },
                { label: 'Patients', value: stats.patientsThisMonth, icon: 'account-group', color: colors.info, bg: colors.infoLight },
                { label: 'Revenue', value: formatINR(stats.revenueThisMonth), icon: 'cash', color: colors.warning, bg: colors.warningLight },
              ];
              return (
                <>
                  <View style={styles.statsRow}>
                    {items.slice(0, 2).map((s) => (
                      <Card key={s.label} style={[styles.statCard, sh.md]}>
                        <IconContainer icon={s.icon} color={s.color} bgColor={s.bg} size="md" />
                        <Text variant="h3" color={s.color} style={{ marginTop: 8 }}>{s.value}</Text>
                        <Text variant="caption" color={colors.textSecondary}>{s.label}</Text>
                      </Card>
                    ))}
                  </View>
                  <View style={styles.statsRow}>
                    {items.slice(2, 4).map((s) => (
                      <Card key={s.label} style={[styles.statCard, sh.md]}>
                        <IconContainer icon={s.icon} color={s.color} bgColor={s.bg} size="md" />
                        <Text variant="h3" color={s.color} style={{ marginTop: 8 }}>{s.value}</Text>
                        <Text variant="caption" color={colors.textSecondary}>{s.label}</Text>
                      </Card>
                    ))}
                  </View>
                </>
              );
            })()}
          </View>
        )}

        {/* Weekly Chart */}
        <Card style={{ marginBottom: 16, padding: 16 }}>
          <Text variant="h4" style={{ marginBottom: 12 }}>This Week</Text>
          <View style={styles.chartRow}>
            {weeklyData.map((d) => (
              <View key={d.day} style={styles.barCol}>
                <View style={[styles.bar, { height: Math.max((d.count / maxWeekly) * 80, 4), backgroundColor: colors.primary }]} />
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4, fontSize: 11 }}>{d.day}</Text>
                <Text variant="caption" color={colors.primary} style={{ fontSize: 11, fontWeight: '600' }}>{d.count}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Completion Rate */}
        <Card style={{ marginBottom: 16, padding: 16 }}>
          <Text variant="h4" style={{ marginBottom: 8 }}>Completion Rate</Text>
          <ProgressBar progress={completionRate / 100} color={completionRate >= 80 ? colors.success : completionRate >= 50 ? colors.warning : colors.error} />
          <Text variant="label" color={completionRate >= 80 ? colors.success : colors.warning} style={{ marginTop: 8 }}>{completionRate}%</Text>
        </Card>

        {/* Recent Appointments */}
        <Text variant="h4" style={{ marginBottom: 8 }}>Recent Appointments</Text>
        {recentAppts.map((apt) => (
          <Card key={apt._id} style={{ marginBottom: 8 }} onPress={() => {
            const parent = (navigation as any).getParent?.();
            if (parent) parent.navigate('ScheduleTab', { screen: 'AppointmentDetail', params: { appointmentId: apt._id } });
          }}>
            <View style={styles.row}>
              <Avatar name={apt.patient?.name || 'P'} size={36} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text variant="body" style={{ fontWeight: '600' }}>{apt.patient?.name || 'Patient'}</Text>
                <Text variant="caption" color={colors.textTertiary}>{formatDate(apt.scheduledAt)} at {formatTime(apt.scheduledAt)}</Text>
              </View>
              <StatusBadge status={apt.status} colorKey={getAppointmentStatusColor(apt.status)} />
            </View>
          </Card>
        ))}
      </Animated.ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  statsGrid: { gap: 12, marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 20 },
  chartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 100 },
  barCol: { alignItems: 'center', flex: 1 },
  bar: { width: 24, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
