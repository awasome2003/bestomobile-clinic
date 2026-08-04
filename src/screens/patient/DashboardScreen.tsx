import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, RefreshControl, ScrollView, Animated, Platform, StatusBar, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Card, GradientHeader, IconContainer, SectionTitle } from '../../components/ui';
import { VitalCard } from '../../components/ui/VitalCard';
import { TimelineItem } from '../../components/ui/TimelineItem';
import { AppointmentCard } from '../../components/patient/AppointmentCard';
import { CareProgressRing } from '../../components/patient/CareProgressRing';
import { PendingPaymentBanner } from '../../components/patient/PendingPaymentBanner';
import { DashboardSkeleton } from '../../components/skeleton/DashboardSkeleton';
import { ProfileSwitcher } from '../../components/patient/ProfileSwitcher';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { useClinicInfo } from '../../hooks/useClinicInfo';
import { portalApi } from '../../api/portal.api';
import { notificationApi } from '../../api/notification.api';
import { getSocket } from '../../api/socket';
import { usePatientStore, selectActivePatient, selectIsGuardian } from '../../store/patient.store';
import type { PortalDashboard, CareReminder, TreatmentRecord } from '../../types/models';
import type { PatientHomeStackParamList } from '../../types/navigation';
import { formatTime, timeAgo } from '../../utils/date';
import { ErrorState } from '../../components/ui/ErrorState';

type Nav = NativeStackNavigationProp<PatientHomeStackParamList, 'Dashboard'>;

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

interface CareScheduleData {
  reminders: CareReminder[];
  stats: { total: number; completed: number; pending: number; skipped: number; missed: number };
}

export function DashboardScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();
  const activePatientId = usePatientStore((st) => st.activePatientId);
  const activePatient = usePatientStore(selectActivePatient);
  const isGuardian = usePatientStore(selectIsGuardian);
  const setPatients = usePatientStore((st) => st.setPatients);
  const { clinic } = useClinicInfo();

  const [dashboard, setDashboard] = useState<PortalDashboard | null>(null);
  const [careSchedule, setCareSchedule] = useState<CareScheduleData | null>(null);
  const [recentHistory, setRecentHistory] = useState<TreatmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [switcherVisible, setSwitcherVisible] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const profilesRes = await portalApi.getProfiles();
      setPatients(profilesRes.data);

      const patientId = activePatientId || profilesRes.data[0]?._id;
      if (!patientId) {
        setError('No patient profiles found');
        return;
      }

      const [dashRes, notifRes] = await Promise.all([
        portalApi.getDashboard(patientId),
        notificationApi.unreadCount().catch(() => ({ data: 0 })),
      ]);

      setDashboard(dashRes.data);
      setUnreadCount(typeof notifRes.data === 'number' ? notifRes.data : (notifRes.data as any)?.unreadCount ?? 0);

      portalApi.getDailyCareSchedule(patientId)
        .then((res) => setCareSchedule(res.data))
        .catch(() => {});

      portalApi.getMedicalHistory(patientId, { page: 1, limit: 3 })
        .then((res) => setRecentHistory(res.data))
        .catch(() => {});
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId, setPatients]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useFocusEffect(
    useCallback(() => {
      const interval = setInterval(async () => {
        try {
          const res = await notificationApi.unreadCount();
          setUnreadCount(typeof res.data === 'number' ? res.data : (res.data as any)?.unreadCount ?? 0);
        } catch { /* silent */ }
      }, 30_000);

      const sock = getSocket();
      const handleNewNotification = () => setUnreadCount((prev) => prev + 1);
      sock?.on('notification:new', handleNewNotification);

      return () => {
        clearInterval(interval);
        sock?.off('notification:new', handleNewNotification);
      };
    }, []),
  );

  const onRefresh = () => { setRefreshing(true); fetchData(true); };

  const getGreeting = (): string => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning,';
    if (hour < 17) return 'Good afternoon,';
    return 'Good evening,';
  };

  const handleEmergency = () => {
    if (!activePatientId) {
      Alert.alert('Error', 'No patient profile selected');
      return;
    }
    (navigation as any).navigate('Modal', { screen: 'EmergencyTriage' });
  };

  const handleCareResponse = async (taskId: string, reminderId: string, status: 'done' | 'skipped') => {
    if (!activePatientId) return;
    try {
      await portalApi.respondToReminder(activePatientId, taskId, reminderId, { status });
      const res = await portalApi.getDailyCareSchedule(activePatientId);
      setCareSchedule(res.data);
    } catch { /* silent */ }
  };

  if (loading) return <SafeScreen noPadding><DashboardSkeleton /></SafeScreen>;
  if (error) return <SafeScreen><ErrorState error={error} onRetry={fetchData} /></SafeScreen>;

  const careStats = careSchedule?.stats;
  const pendingReminders = careSchedule?.reminders?.filter((rem) => rem.status === 'pending' || rem.status === 'sent') ?? [];
  const appt = dashboard?.nextAppointment;
  const firstName = activePatient?.name?.split(' ')[0] ?? 'Patient';

  const quickActions = [
    { label: 'Book\nAppointment', icon: 'calendar-plus', color: colors.primary, bgColor: colors.primaryLight, onPress: () => (navigation as any).navigate('AppointmentsTab', { screen: 'BookAppointment', params: {} }) },
    { label: 'Emergency', icon: 'hospital-box', color: colors.error, bgColor: colors.errorLight, onPress: handleEmergency },
    { label: 'Share\nRecords', icon: 'share-variant', color: colors.info, bgColor: colors.infoLight, onPress: () => (navigation as any).navigate('ProfileTab', { screen: 'ShareRecords' }) },
    { label: 'My\nPrescriptions', icon: 'pill', color: colors.success, bgColor: colors.successLight, onPress: () => (navigation as any).navigate('HealthTab', { screen: 'PrescriptionList' }) },
  ];

  return (
    <SafeScreen noPadding>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* ── Gradient Hero Header ── */}
        <GradientHeader height={isGuardian ? 200 : 170}>
          <View style={styles.heroContent}>
            <View style={{ flex: 1 }}>
              <Text variant="bodySmall" color="rgba(255,255,255,0.7)">{getGreeting()}</Text>
              <Text variant="h1" color="#ffffff" style={{ marginTop: 4 }}>{firstName}</Text>
              {clinic && (
                <Text variant="caption" color="rgba(255,255,255,0.6)" style={{ marginTop: 4 }}>
                  {clinic.name}
                </Text>
              )}
              {isGuardian && (
                <TouchableOpacity style={styles.switcherBadge} onPress={() => setSwitcherVisible(true)}>
                  <MaterialCommunityIcons name="account-switch-outline" size={14} color="rgba(255,255,255,0.9)" />
                  <Text variant="caption" color="rgba(255,255,255,0.9)" style={{ marginLeft: 4 }}>
                    Switch Profile
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.bellContainer} activeOpacity={0.7} onPress={() => navigation.navigate('NotificationList')}>
                <MaterialCommunityIcons name="bell-outline" size={22} color="#ffffff" />
                {unreadCount > 0 && (
                  <View style={[styles.notifBadge, { backgroundColor: colors.error }]}>
                    <Text variant="caption" color="#ffffff" style={{ fontSize: 9, lineHeight: 12 }}>
                      {unreadCount > 9 ? '9+' : String(unreadCount)}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </GradientHeader>

        {/* ── Care Progress Hero (overlapping gradient) ── */}
        <AnimatedSection delay={0}>
          <View style={styles.careHeroWrapper}>
            <Card variant="elevated" style={{ ...styles.careHeroCard, borderRadius: r.xl }}>
              {careStats && careStats.total > 0 ? (
                <CareProgressRing
                  completed={careStats.completed}
                  total={careStats.total}
                  size={100}
                  label="care tasks today"
                />
              ) : (
                <View style={styles.noCareRow}>
                  <IconContainer icon="check-circle-outline" color={colors.success} bgColor={colors.successLight} size="md" />
                  <View style={{ marginLeft: 14, flex: 1 }}>
                    <Text variant="h4" color={colors.textPrimary}>All caught up!</Text>
                    <Text variant="bodySmall" color={colors.textSecondary}>No care tasks for today</Text>
                  </View>
                </View>
              )}
            </Card>
          </View>
        </AnimatedSection>

        {/* ── Pending Care Reminders (horizontal scroll) ── */}
        {pendingReminders.length > 0 && (
          <AnimatedSection delay={100}>
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <SectionTitle
                title="Pending Reminders"
                actionLabel="See All"
                onAction={() => (navigation as any).navigate('HealthTab', { screen: 'CareTaskList' })}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
              >
                {pendingReminders.slice(0, 5).map((reminder) => (
                  <Card key={reminder._id} variant="elevated" style={{ ...styles.reminderCard, borderRadius: r.lg }}>
                    <View style={styles.reminderRow}>
                      <IconContainer icon="pill" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Text variant="label" numberOfLines={1}>{reminder.task?.title || 'Medication'}</Text>
                        <Text variant="caption" color={colors.textTertiary}>
                          {formatTime(reminder.scheduledAt)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.reminderActions}>
                      <TouchableOpacity
                        style={[styles.miniBtn, { backgroundColor: colors.successLight, borderRadius: r.sm }]}
                        onPress={() => handleCareResponse(reminder.task?._id || '', reminder._id, 'done')}
                      >
                        <MaterialCommunityIcons name="check" size={14} color={colors.success} />
                        <Text variant="caption" color={colors.success} style={{ marginLeft: 3 }}>Done</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.miniBtn, { backgroundColor: colors.warningLight, borderRadius: r.sm }]}
                        onPress={() => handleCareResponse(reminder.task?._id || '', reminder._id, 'skipped')}
                      >
                        <MaterialCommunityIcons name="skip-next" size={14} color={colors.warning} />
                        <Text variant="caption" color={colors.warning} style={{ marginLeft: 3 }}>Skip</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                ))}
              </ScrollView>
            </View>
          </AnimatedSection>
        )}

        {/* ── Health Vitals (2-col grid) ── */}
        <AnimatedSection delay={200}>
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <SectionTitle title="Health Overview" />
            <View style={styles.vitalsGrid}>
              <VitalCard
                icon="calendar-check"
                label="Upcoming"
                value={dashboard?.upcomingAppointments ?? 0}
                color={colors.primary}
                bgColor={colors.primaryLight}
                onPress={() => (navigation as any).navigate('AppointmentsTab', { screen: 'AppointmentList' })}
              />
              <VitalCard
                icon="pill"
                label="Active Rx"
                value={dashboard?.activePrescriptions ?? 0}
                color={colors.success}
                bgColor={colors.successLight}
                onPress={() => (navigation as any).navigate('HealthTab', { screen: 'PrescriptionList' })}
              />
            </View>
            <View style={[styles.vitalsGrid, { marginTop: 12 }]}>
              <VitalCard
                icon="medical-bag"
                label="Last Visit"
                value={recentHistory[0] ? timeAgo(recentHistory[0].createdAt) : 'None'}
                color={colors.info}
                bgColor={colors.infoLight}
                onPress={() => (navigation as any).navigate('HealthTab', { screen: 'MedicalHistory' })}
              />
              <VitalCard
                icon="heart-pulse"
                label="Care Tasks"
                value={careStats ? `${careStats.completed}/${careStats.total}` : '0'}
                color={colors.secondary}
                bgColor={colors.secondaryLight}
                onPress={() => (navigation as any).navigate('HealthTab', { screen: 'CareTaskList' })}
              />
            </View>
          </View>
        </AnimatedSection>

        {/* ── Pending Payment Banner ── */}
        {(dashboard?.pendingPayments?.total ?? 0) > 0 && (
          <AnimatedSection delay={250}>
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <PendingPaymentBanner
                amount={dashboard?.pendingPayments?.total ?? 0}
                count={dashboard?.pendingPayments?.count ?? 0}
                onPress={() => (navigation as any).navigate('ProfileTab', { screen: 'PaymentHistory' })}
              />
            </View>
          </AnimatedSection>
        )}

        {/* ── Next Appointment (secondary) ── */}
        {appt && (
          <AnimatedSection delay={300}>
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <SectionTitle
                title="Next Appointment"
                actionLabel="View All"
                onAction={() => (navigation as any).navigate('AppointmentsTab', { screen: 'AppointmentList' })}
              />
              <AppointmentCard
                appointment={appt as any}
                variant="full"
                showCountdown
                onPress={() => (navigation as any).navigate('AppointmentsTab', { screen: 'AppointmentDetail', params: { appointmentId: appt._id } })}
              />
            </View>
          </AnimatedSection>
        )}

        {/* ── Quick Actions 2x2 ── */}
        <AnimatedSection delay={400}>
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <SectionTitle title="Quick Actions" />
            <View style={styles.actionsRow}>
              {quickActions.slice(0, 2).map((action) => (
                <Card key={action.label} onPress={action.onPress} variant="elevated" style={{ ...styles.actionCard, flex: 1, borderRadius: r.xl }}>
                  <IconContainer icon={action.icon} color={action.color} bgColor={action.bgColor} size="lg" />
                  <Text variant="label" color={colors.textPrimary} align="center" style={{ marginTop: 10 }}>
                    {action.label}
                  </Text>
                </Card>
              ))}
            </View>
            <View style={styles.actionsRow}>
              {quickActions.slice(2, 4).map((action) => (
                <Card key={action.label} onPress={action.onPress} variant="elevated" style={{ ...styles.actionCard, flex: 1, borderRadius: r.xl }}>
                  <IconContainer icon={action.icon} color={action.color} bgColor={action.bgColor} size="lg" />
                  <Text variant="label" color={colors.textPrimary} align="center" style={{ marginTop: 10 }}>
                    {action.label}
                  </Text>
                </Card>
              ))}
            </View>
          </View>
        </AnimatedSection>

        {/* ── Recent Activity Timeline ── */}
        {recentHistory.length > 0 && (
          <AnimatedSection delay={500}>
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <SectionTitle
                title="Recent Activity"
                actionLabel="See All"
                onAction={() => (navigation as any).navigate('HealthTab', { screen: 'MedicalHistory' })}
              />
              {recentHistory.map((record, idx) => (
                <TimelineItem
                  key={record._id}
                  icon={record.treatment ? 'medical-bag' : 'file-document-outline'}
                  iconColor={colors.primary}
                  iconBg={colors.primaryLight}
                  isLast={idx === recentHistory.length - 1}
                >
                  <View>
                    <Text variant="label" numberOfLines={1}>
                      {record.diagnosis || record.treatment || 'Treatment Record'}
                    </Text>
                    <Text variant="caption" color={colors.textTertiary}>
                      {record.doctor?.name} · {timeAgo(record.createdAt)}
                    </Text>
                    {record.treatment && record.diagnosis && (
                      <Text variant="bodySmall" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
                        {record.treatment}
                      </Text>
                    )}
                  </View>
                </TimelineItem>
              ))}
            </View>
          </AnimatedSection>
        )}
      </ScrollView>
      <ProfileSwitcher visible={switcherVisible} onDismiss={() => setSwitcherVisible(false)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  heroContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 36) + 12 : 16,
    flex: 1,
  },
  headerRight: {
    alignItems: 'center',
    gap: 12,
  },
  switcherBadge: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 8,
  },
  bellContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  careHeroWrapper: {
    paddingHorizontal: 20,
    marginTop: -36,
    marginBottom: 24,
  },
  careHeroCard: {
    padding: 20,
  },
  noCareRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reminderCard: {
    width: 200,
    padding: 14,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reminderActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  miniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  vitalsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  actionCard: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 12,
  },
});
