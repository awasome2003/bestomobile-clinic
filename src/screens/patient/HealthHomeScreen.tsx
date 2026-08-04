import React, { useCallback, useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Animated } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Card, SectionTitle, EmptyState, GradientHeader } from '../../components/ui';
import { TimelineItem } from '../../components/ui/TimelineItem';
import { CareProgressRing } from '../../components/patient/CareProgressRing';
import { HealthQuickLinks } from '../../components/patient/HealthQuickLinks';
import { HealthHomeSkeleton } from '../../components/skeleton/HealthHomeSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { CareReminder, TreatmentRecord, Prescription } from '../../types/models';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { timeAgo } from '../../utils/date';
import { ErrorState } from '../../components/ui/ErrorState';

type Nav = NativeStackNavigationProp<PatientHealthStackParamList, 'HealthHome'>;

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

interface CareScheduleData {
  reminders: CareReminder[];
  stats: { total: number; completed: number; pending: number; skipped: number; missed: number };
}

export function HealthHomeScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [careSchedule, setCareSchedule] = useState<CareScheduleData | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [recentHistory, setRecentHistory] = useState<TreatmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const [careRes, rxRes, histRes] = await Promise.all([
        portalApi.getDailyCareSchedule(activePatientId).catch(() => ({ data: null })),
        portalApi.listPrescriptions(activePatientId, { status: 'active', limit: 3 }).catch(() => ({ data: [] })),
        portalApi.getMedicalHistory(activePatientId, { page: 1, limit: 5 }).catch(() => ({ data: [] })),
      ]);

      if (careRes.data) setCareSchedule(careRes.data as any);
      setPrescriptions(Array.isArray(rxRes.data) ? rxRes.data : []);
      setRecentHistory(Array.isArray(histRes.data) ? histRes.data : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load health data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useFocusEffect(
    useCallback(() => {
      fetchData(true);
    }, [fetchData]),
  );

  const onRefresh = () => { setRefreshing(true); fetchData(true); };

  const quickLinks = [
    { icon: 'pill', label: 'Prescriptions', color: colors.success, bgColor: colors.successLight, onPress: () => navigation.navigate('PrescriptionList') },
    { icon: 'heart-pulse', label: 'Care Tasks', color: colors.primary, bgColor: colors.primaryLight, onPress: () => navigation.navigate('CareTaskList') },
    { icon: 'clipboard-text-outline', label: 'Records', color: colors.secondary, bgColor: colors.secondaryLight, onPress: () => navigation.navigate('MedicalHistory') },
  ];

  if (loading && !careSchedule) return <SafeScreen noPadding><HealthHomeSkeleton /></SafeScreen>;
  if (error) return <SafeScreen><ErrorState error={error} onRetry={fetchData} /></SafeScreen>;

  const careStats = careSchedule?.stats;

  return (
    <SafeScreen noPadding>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* ── Header ── */}
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <Text variant="h2" color="#fff">Your Health</Text>
            <Text variant="bodySmall" color="rgba(255,255,255,0.7)" style={{ marginTop: 4 }}>
              Track your care, prescriptions, and records
            </Text>
          </View>
        </GradientHeader>

        {/* ── Care Progress Hero ── */}
        <AnimatedSection delay={0}>
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <Card variant="elevated" style={{ ...styles.careCard, borderRadius: r.xl }}>
              {careStats && careStats.total > 0 ? (
                <CareProgressRing
                  completed={careStats.completed}
                  total={careStats.total}
                  size={100}
                  label="care tasks today"
                />
              ) : (
                <View style={styles.noCareRow}>
                  <Text variant="h4" color={colors.textPrimary}>No tasks today</Text>
                  <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 2 }}>
                    You're all caught up. Great job!
                  </Text>
                </View>
              )}
            </Card>
          </View>
        </AnimatedSection>

        {/* ── Quick Links ── */}
        <AnimatedSection delay={100}>
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <HealthQuickLinks links={quickLinks} />
          </View>
        </AnimatedSection>

        {/* ── Active Prescriptions ── */}
        <AnimatedSection delay={200}>
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <SectionTitle
              title="Active Prescriptions"
              actionLabel={prescriptions.length > 0 ? 'See All' : undefined}
              onAction={() => navigation.navigate('PrescriptionList')}
            />
            {prescriptions.length > 0 ? (
              prescriptions.map((rx) => {
                const medCount = rx.medications?.length ?? 0;
                const medName = rx.medications?.[0]?.name || 'Prescription';
                const suffix = medCount > 1 ? ` +${medCount - 1} more` : '';

                return (
                  <Card
                    key={rx._id}
                    variant="elevated"
                    onPress={() => navigation.navigate('PrescriptionDetail', { prescriptionId: rx._id })}
                    style={{ ...styles.rxCard, borderRadius: r.lg, marginBottom: 10 }}
                  >
                    <View style={styles.rxHeader}>
                      <Text variant="label" color={colors.textPrimary} numberOfLines={1} style={{ flex: 1 }}>
                        {medName}{suffix}
                      </Text>
                      <Text variant="caption" color={colors.textTertiary}>
                        {rx.doctor?.name || 'Doctor'}
                      </Text>
                    </View>
                    <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 4 }}>
                      {rx.diagnosis}
                    </Text>
                    {rx.validUntil && (
                      <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>
                        Valid until {new Date(rx.validUntil).toLocaleDateString()}
                      </Text>
                    )}
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={<MaterialCommunityIcons name="pill" size={40} color={colors.textDisabled} />}
                title="No active prescriptions"
                description="Prescriptions from your doctor will appear here"
              />
            )}
          </View>
        </AnimatedSection>

        {/* ── Recent Records ── */}
        <AnimatedSection delay={300}>
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <SectionTitle
              title="Recent Records"
              actionLabel={recentHistory.length > 0 ? 'See All' : undefined}
              onAction={() => navigation.navigate('MedicalHistory')}
            />
            {recentHistory.length > 0 ? (
              recentHistory.map((record, idx) => (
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
                      {record.doctor?.name || 'Doctor'} · {timeAgo(record.createdAt)}
                    </Text>
                  </View>
                </TimelineItem>
              ))
            ) : (
              <EmptyState
                icon={<MaterialCommunityIcons name="clipboard-text-outline" size={40} color={colors.textDisabled} />}
                title="No records yet"
                description="Your medical history will be shown here"
              />
            )}
          </View>
        </AnimatedSection>
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  careCard: {
    padding: 20,
  },
  noCareRow: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  rxCard: {
    padding: 16,
  },
  rxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
