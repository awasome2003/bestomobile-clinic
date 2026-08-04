import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, Switch,
  RefreshControl, Animated, TouchableOpacity,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import {
  Text, Card, Button, ErrorState, IconContainer,
  StatCard, ProgressBar, SectionCard, InfoRow,
} from '../../components/ui';
import { CareProgressRing } from '../../components/patient/CareProgressRing';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { usePatientStore } from '../../store/patient.store';
import { portalApi } from '../../api/portal.api';
import type { CareTask, CareReminder } from '../../types/models';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';

type RouteType = RouteProp<PatientHealthStackParamList, 'CareTaskDetail'>;

/* ── Constants ── */

const STAT_CONFIG = [
  { key: 'completedCount', label: 'Done', icon: 'check-circle', color: 'success' },
  { key: 'skippedCount', label: 'Skipped', icon: 'skip-next-circle', color: 'warning' },
  { key: 'missedCount', label: 'Missed', icon: 'close-circle', color: 'error' },
  { key: 'remainingReminders', label: 'Left', icon: 'clock-outline', color: 'info' },
] as const;

const FREQUENCY_LABELS: Record<string, string> = {
  once: 'Once daily',
  twice_daily: 'Twice daily',
  thrice_daily: '3x daily',
  four_times_daily: '4x daily',
  after_meals: 'After meals',
  before_meals: 'Before meals',
  bedtime: 'At bedtime',
  custom: 'Custom schedule',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending', sent: 'Sent', done: 'Done',
  skipped: 'Skipped', missed: 'Missed', cancelled: 'Cancelled',
};

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function CareTaskDetailScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation();
  const taskId = route.params?.taskId;
  const activePatientId = usePatientStore(st => st.activePatientId);

  // All hooks must be called unconditionally (Rules of Hooks)
  const [task, setTask] = useState<CareTask | null>(null);
  const [reminders, setReminders] = useState<CareReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [responding, setResponding] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  /* ── Data Fetching ── */

  const fetchTask = useCallback(async (silent = false) => {
    if (!activePatientId || !taskId) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const [taskRes, reminderRes] = await Promise.all([
        portalApi.listCareTasks(activePatientId, { limit: 100 }),
        portalApi.listTaskReminders(activePatientId, taskId, { range: 'today' }),
      ]);
      const found = taskRes.data.find((t: CareTask) => t._id === taskId);
      if (found) setTask(found);
      else setError('Task not found');
      setReminders(reminderRes.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load task');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId, taskId]);

  useEffect(() => { fetchTask(); }, [fetchTask]);

  // Refresh when screen regains focus (e.g. returning from background after notification action)
  useFocusEffect(useCallback(() => { fetchTask(true); }, [fetchTask]));

  const onRefresh = () => { setRefreshing(true); fetchTask(true); };

  if (!taskId) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error="Missing task ID. Please navigate from the Care Tasks list." onRetry={() => navigation.goBack()} />
      </SafeScreen>
    );
  }

  /* ── Handlers ── */

  const handleToggle = async () => {
    if (!activePatientId || !task) return;
    setToggling(true);
    try {
      const res = await portalApi.toggleTaskReminder(activePatientId, task._id);
      setTask(prev => prev ? { ...prev, isActive: res.data.isActive } : prev);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to toggle');
    } finally {
      setToggling(false);
    }
  };

  const handleRespond = async (reminderId: string, status: 'done' | 'skipped') => {
    if (!activePatientId || !task) return;
    setResponding(reminderId);
    try {
      await portalApi.respondToReminder(activePatientId, task._id, reminderId, { status });
      setReminders(prev => prev.map(rem =>
        rem._id === reminderId ? { ...rem, status, respondedAt: new Date().toISOString() } : rem,
      ));
      setTask(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          completedCount: status === 'done' ? prev.completedCount + 1 : prev.completedCount,
          skippedCount: status === 'skipped' ? prev.skippedCount + 1 : prev.skippedCount,
          remainingReminders: Math.max(0, (prev.remainingReminders ?? (prev.totalReminders - prev.completedCount - prev.skippedCount - prev.missedCount)) - 1),
          completionRate: Math.round(
            ((status === 'done' ? prev.completedCount + 1 : prev.completedCount) / prev.totalReminders) * 100,
          ),
        };
      });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to respond');
    } finally {
      setResponding(null);
    }
  };

  /* ── Loading / Error ── */

  if (loading) {
    return <SafeScreen noPadding><DetailSkeleton showHeader sections={4} /></SafeScreen>;
  }

  if (error || !task) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error={error || 'Task not found'} onRetry={fetchTask} />
      </SafeScreen>
    );
  }

  /* ── Derived Values ── */

  const freqLabel = FREQUENCY_LABELS[task.frequency] || task.frequency;
  const actionableReminders = reminders.filter(rem => rem.status === 'pending' || rem.status === 'sent');
  const respondedReminders = reminders.filter(rem => rem.status === 'done' || rem.status === 'skipped' || rem.status === 'missed');
  const progress = task.totalReminders > 0
    ? Math.min(((task.completedCount + task.skippedCount + task.missedCount) / task.totalReminders), 1)
    : 0;

  /* ── Render ── */

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Switch
              value={task.isActive}
              onValueChange={handleToggle}
              disabled={toggling}
              trackColor={{ false: 'rgba(255,255,255,0.3)', true: colors.success }}
              thumbColor="#fff"
            />
          </View>
          <Text variant="h2" color="#fff" numberOfLines={1}>{task.title}</Text>
        </View>
      </GradientHeader>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >

        <View style={styles.content}>
          {/* ── Progress Hero ── */}
          <AnimatedSection delay={0}>
            <Card variant="elevated" style={styles.heroCard}>
              <CareProgressRing
                completed={task.completedCount}
                total={task.totalReminders}
                size={100}
                label="overall progress"
              />
              <View style={[styles.complianceRow, { borderTopColor: colors.borderLight }]}>
                <View style={styles.complianceStat}>
                  <Text variant="h3" color={task.completionRate >= 80 ? colors.success : task.completionRate >= 50 ? colors.warning : colors.error}>
                    {task.completionRate}%
                  </Text>
                  <Text variant="caption" color={colors.textTertiary}>Compliance</Text>
                </View>
                <View style={[styles.complianceDivider, { backgroundColor: colors.borderLight }]} />
                <View style={styles.complianceStat}>
                  <Text variant="h3" color={colors.textPrimary}>{task.totalReminders}</Text>
                  <Text variant="caption" color={colors.textTertiary}>Total</Text>
                </View>
                <View style={[styles.complianceDivider, { backgroundColor: colors.borderLight }]} />
                <View style={styles.complianceStat}>
                  <Text variant="h3" color={colors.info}>{task.remainingReminders}</Text>
                  <Text variant="caption" color={colors.textTertiary}>Remaining</Text>
                </View>
              </View>
            </Card>
          </AnimatedSection>

          {/* ── Task Info ── */}
          <AnimatedSection delay={100}>
            <SectionCard
              icon="clipboard-text-outline"
              iconColor={colors.primary}
              iconBg={colors.primaryLight}
              title="Task Info"
              style={{ marginBottom: 20 }}
            >
              {task.instructions && (
                <View style={[styles.instructionsBox, { backgroundColor: colors.primaryLight, borderRadius: r.md }]}>
                  <MaterialCommunityIcons name="information-outline" size={16} color={colors.primary} />
                  <Text variant="bodySmall" color={colors.textSecondary} style={{ marginLeft: 8, flex: 1 }}>
                    {task.instructions}
                  </Text>
                </View>
              )}
              <InfoRow icon="repeat" iconColor={colors.info} label="Frequency" value={freqLabel} variant="highlighted" />
              <InfoRow icon="calendar-range" iconColor={colors.success} label="Period" value={`${formatDate(task.startDate)} — ${formatDate(task.endDate)}`} />
              <InfoRow icon="doctor" iconColor={colors.primary} label="Doctor" value={task.doctor?.name || 'N/A'} variant="highlighted" />
            </SectionCard>
          </AnimatedSection>

          {/* ── Stats Grid ── */}
          <AnimatedSection delay={200}>
            <View style={styles.statsGrid}>
              {STAT_CONFIG.map(cfg => {
                let val = (task as any)[cfg.key];
                // remainingReminders may not be returned by the API — compute it
                if (val === undefined && cfg.key === 'remainingReminders') {
                  val = Math.max(0, (task.totalReminders || 0) - (task.completedCount || 0) - (task.skippedCount || 0) - (task.missedCount || 0));
                }
                return (
                <StatCard
                  key={cfg.key}
                  icon={cfg.icon}
                  value={val ?? 0}
                  label={cfg.label}
                  color={(colors as any)[cfg.color]}
                  bgColor={(colors as any)[cfg.color + 'Light']}
                  style={styles.statItem}
                />
                );
              })}
            </View>
          </AnimatedSection>

          {/* ── Progress Bar ── */}
          <AnimatedSection delay={300}>
            <SectionCard
              icon="chart-arc"
              iconColor={colors.primary}
              iconBg={colors.primaryLight}
              title="Progress"
              style={{ marginBottom: 20 }}
            >
              <View style={styles.progressLabel}>
                <Text variant="label">{Math.round(progress * 100)}% complete</Text>
                <Text variant="caption" color={colors.textTertiary}>
                  {task.completedCount + task.skippedCount + task.missedCount} / {task.totalReminders}
                </Text>
              </View>
              <ProgressBar
                value={task.completedCount + task.skippedCount + task.missedCount}
                max={task.totalReminders}
                color={task.completionRate >= 80 ? colors.success : task.completionRate >= 50 ? colors.warning : colors.error}
                height={10}
                showLabel
                animated
              />
            </SectionCard>
          </AnimatedSection>

          {/* ── Today's Schedule ── */}
          <AnimatedSection delay={400}>
            <SectionCard
              icon="clock-outline"
              iconColor={colors.info}
              iconBg={colors.infoLight}
              title="Today's Schedule"
              style={{ marginBottom: 20 }}
            >
              {reminders.length === 0 && (
                <Text variant="bodySmall" color={colors.textTertiary}>No reminders scheduled for today</Text>
              )}

              {actionableReminders.map(rem => (
                <Card key={rem._id} variant="elevated" style={styles.reminderCard}>
                  <View style={styles.reminderRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <IconContainer icon="bell-outline" color={colors.info} bgColor={colors.infoLight} size="sm" />
                      <View style={{ marginLeft: 10 }}>
                        <Text variant="label">{formatTime(rem.scheduledAt)}</Text>
                        <Text variant="caption" color={colors.textTertiary}>
                          {STATUS_LABELS[rem.status] || rem.status}
                        </Text>
                      </View>
                    </View>
                    {task.isActive && (
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <Button
                          title="Done"
                          size="sm"
                          onPress={() => handleRespond(rem._id, 'done')}
                          loading={responding === rem._id}
                          disabled={responding !== null}
                          style={{ borderRadius: r.full }}
                        />
                        <Button
                          title="Skip"
                          size="sm"
                          variant="outline"
                          onPress={() => handleRespond(rem._id, 'skipped')}
                          disabled={responding !== null}
                          style={{ borderRadius: r.full }}
                        />
                      </View>
                    )}
                  </View>
                </Card>
              ))}
            </SectionCard>
          </AnimatedSection>

          {/* ── Completed Today ── */}
          {respondedReminders.length > 0 && (
            <AnimatedSection delay={500}>
              <SectionCard
                icon="check-all"
                iconColor={colors.textTertiary}
                iconBg={colors.backgroundSecondary}
                title="Completed Today"
                style={{ marginBottom: 20 }}
              >
                {respondedReminders.map(rem => (
                  <View key={rem._id} style={styles.completedRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialCommunityIcons
                        name={rem.status === 'done' ? 'check-circle' : rem.status === 'skipped' ? 'skip-next-circle' : 'close-circle'}
                        size={20}
                        color={rem.status === 'done' ? colors.success : rem.status === 'skipped' ? colors.warning : colors.error}
                      />
                      <Text variant="label" style={{ marginLeft: 10 }}>{formatTime(rem.scheduledAt)}</Text>
                    </View>
                    <View style={[styles.statusBadge, {
                      backgroundColor: rem.status === 'done'
                        ? colors.successLight
                        : rem.status === 'skipped' ? colors.warningLight : colors.errorLight,
                      borderRadius: r.full,
                    }]}>
                      <Text variant="caption" color={
                        rem.status === 'done' ? colors.success
                          : rem.status === 'skipped' ? colors.warning : colors.error
                      }>
                        {STATUS_LABELS[rem.status] || rem.status}
                      </Text>
                    </View>
                  </View>
                ))}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Next Reminder ── */}
          {task.nextReminder && (
            <AnimatedSection delay={500}>
              <Card variant="elevated" style={styles.nextReminderCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <IconContainer icon="bell-ring-outline" color={colors.primary} bgColor={colors.primaryLight} size="md" />
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text variant="caption" color={colors.textTertiary}>Next Reminder</Text>
                    <Text variant="label">{formatDate(task.nextReminder)}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
                </View>
              </Card>
            </AnimatedSection>
          )}
        </View>
      </ScrollView>
    </SafeScreen>
  );
}

/* ── Styles ── */

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
  },
  heroCard: {
    marginBottom: 20,
    borderRadius: 20,
  },
  complianceRow: {
    flexDirection: 'row',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  complianceStat: {
    flex: 1,
    alignItems: 'center',
  },
  complianceDivider: {
    width: 1,
    height: 36,
    alignSelf: 'center',
  },
  instructionsBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statItem: {
    width: '48%',
    marginBottom: 12,
  },
  progressLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  reminderCard: {
    marginBottom: 10,
    borderRadius: 14,
  },
  reminderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  completedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  nextReminderCard: {
    marginBottom: 20,
    borderRadius: 20,
  },
});
