import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, Switch, Alert, Animated, TouchableOpacity } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Button, StatusBadge, EmptyState, ErrorState, IconContainer, Chip, ProgressBar, StatCard } from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { usePatientStore } from '../../store/patient.store';
import { portalApi } from '../../api/portal.api';
import type { CareTask } from '../../types/models';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';

type Nav = NativeStackNavigationProp<PatientHealthStackParamList, 'CareTaskList'>;

const TASK_ICON: Record<string, string> = {
  medication: 'pill',
  hygiene: 'toothbrush',
  post_care: 'heart-pulse',
  follow_up: 'calendar-check',
  dietary: 'food-apple',
};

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

const TIME_GROUPS: Record<string, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  night: 'Night',
};

function getTimeGroup(dateStr: string): string {
  const h = new Date(dateStr).getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  if (h < 21) return 'evening';
  return 'night';
}

const TIME_GROUP_ICONS: Record<string, string> = {
  morning: 'weather-sunny',
  afternoon: 'weather-partly-cloudy',
  evening: 'weather-sunset',
  night: 'weather-night',
};

export function CareTaskListScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();
  const activePatientId = usePatientStore(s => s.activePatientId);

  const [tasks, setTasks] = useState<CareTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('active');
  const [viewMode, setViewMode] = useState<'today' | 'tasks'>('today');
  const [toggling, setToggling] = useState<string | null>(null);
  const [dailySchedule, setDailySchedule] = useState<any>(null);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [responding, setResponding] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchTasks = useCallback(async () => {
    if (!activePatientId) return;
    setLoading(true); setError('');
    try {
      const res = await portalApi.listCareTasks(activePatientId, { status: filter, limit: 50 });
      setTasks(res.data);
    } catch (err: any) { setError(err.message || 'Failed to load tasks'); }
    finally { setLoading(false); }
  }, [activePatientId, filter]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const fetchDailySchedule = useCallback(async () => {
    if (!activePatientId) return;
    setDailyLoading(true);
    try {
      const res = await portalApi.getDailyCareSchedule(activePatientId);
      setDailySchedule(res.data);
    } catch { setDailySchedule(null); }
    finally { setDailyLoading(false); }
  }, [activePatientId]);

  useEffect(() => {
    if (viewMode === 'today') fetchDailySchedule();
  }, [viewMode, fetchDailySchedule]);

  // Refresh data when screen regains focus (e.g. returning from background after notification action)
  useFocusEffect(
    useCallback(() => {
      if (viewMode === 'today') fetchDailySchedule();
      else fetchTasks();
    }, [viewMode, fetchDailySchedule, fetchTasks]),
  );

  useEffect(() => {
    if (!loading && !dailyLoading) {
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }
  }, [loading, dailyLoading, fadeAnim]);

  const handleToggle = async (task: CareTask) => {
    if (!activePatientId) return;
    setToggling(task._id);
    try {
      const res = await portalApi.toggleTaskReminder(activePatientId, task._id);
      setTasks(prev => prev.map(t => t._id === task._id ? { ...t, isActive: res.data.isActive } : t));
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to toggle');
    } finally { setToggling(null); }
  };

  const handleDailyRespond = async (reminder: any, status: 'done' | 'skipped') => {
    if (!activePatientId) return;
    setResponding(reminder._id);
    try {
      await portalApi.respondToReminder(activePatientId, reminder.task?._id || reminder.task, reminder._id, { status });
      setDailySchedule((prev: any) => {
        if (!prev) return prev;
        const updated = prev.reminders.map((rem: any) =>
          rem._id === reminder._id ? { ...rem, status, respondedAt: new Date().toISOString() } : rem,
        );
        const stats = { total: updated.length, completed: 0, pending: 0, skipped: 0, missed: 0 };
        for (const rem of updated) {
          if (rem.status === 'done') stats.completed++;
          else if (rem.status === 'skipped') stats.skipped++;
          else if (rem.status === 'missed') stats.missed++;
          else stats.pending++;
        }
        return { ...prev, reminders: updated, stats };
      });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to respond');
    } finally { setResponding(null); }
  };

  function formatTime(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // Group daily reminders by time of day
  const groupedReminders = React.useMemo(() => {
    if (!dailySchedule?.reminders) return {};
    const groups: Record<string, any[]> = {};
    for (const rem of dailySchedule.reminders) {
      const group = getTimeGroup(rem.scheduledAt);
      if (!groups[group]) groups[group] = [];
      groups[group].push(rem);
    }
    return groups;
  }, [dailySchedule?.reminders]);

  // Daily progress for header
  const dailyProgress = dailySchedule?.stats
    ? { done: dailySchedule.stats.completed || 0, total: dailySchedule.stats.total || 0 }
    : { done: 0, total: 0 };

  const renderTask = ({ item }: { item: CareTask }) => {
    const icon = TASK_ICON[item.taskType] || 'clipboard-text';
    const responded = (item.completedCount || 0) + (item.skippedCount || 0) + (item.missedCount || 0);
    const total = item.totalReminders || 1;
    const progress = Math.min(responded / total, 1);
    const freqLabel = FREQUENCY_LABELS[item.frequency] || item.frequency;

    return (
      <Card
        style={styles.taskCard}
        onPress={() => navigation.navigate('CareTaskDetail', { taskId: item._id })}
      >
        <View style={styles.taskRow}>
          <IconContainer icon={icon} color={colors.primary} bgColor={colors.primaryLight} size="md" />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text variant="label" numberOfLines={1}>{item.title}</Text>
            <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
              {freqLabel}  |  {formatDate(item.startDate)} — {formatDate(item.endDate)}
            </Text>
          </View>
          <Switch
            value={item.isActive}
            onValueChange={() => handleToggle(item)}
            disabled={toggling === item._id}
            trackColor={{ false: colors.backgroundTertiary, true: colors.success }}
            thumbColor="#fff"
          />
        </View>

        <ProgressBar
          value={responded}
          max={total}
          color={item.completionRate >= 80 ? colors.success : item.completionRate >= 50 ? colors.warning : colors.error}
          height={6}
          style={{ marginTop: 14 }}
        />

        <View style={styles.statsRow}>
          <Text variant="caption" color={colors.success}>{item.completedCount} done</Text>
          <Text variant="caption" color={colors.warning}>{item.skippedCount} skipped</Text>
          <Text variant="caption" color={colors.error}>{item.missedCount} missed</Text>
          <Text variant="caption" color={colors.textTertiary}>{item.remainingReminders ?? Math.max(0, (item.totalReminders || 0) - (item.completedCount || 0) - (item.skippedCount || 0) - (item.missedCount || 0))} left</Text>
        </View>
      </Card>
    );
  };

  const renderDailyReminder = (rem: any) => {
    const isActionable = rem.status === 'pending' || rem.status === 'sent';
    return (
      <Card key={rem._id} style={{ ...styles.reminderCard, opacity: isActionable ? 1 : 0.6 }}>
        <View style={styles.taskRow}>
          <IconContainer
            icon={rem.task?.taskType ? (TASK_ICON[rem.task.taskType] || 'pill') : 'pill'}
            color={colors.primary}
            bgColor={colors.primaryLight}
            size="md"
          />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text variant="label" numberOfLines={1}>{rem.task?.title || 'Medication'}</Text>
            <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
              {formatTime(rem.scheduledAt)}
              {rem.task?.prescription?.diagnosis && rem.task.prescription.diagnosis !== 'undefined' ? `  •  ${rem.task.prescription.diagnosis}` : ''}
            </Text>
          </View>
        </View>
        {isActionable ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Button
              title={responding === rem._id ? '...' : 'Done'}
              size="sm"
              variant="primary"
              onPress={() => handleDailyRespond(rem, 'done')}
              disabled={responding !== null}
              style={{ flex: 1, borderRadius: r.full }}
            />
            <Button
              title="Skip"
              size="sm"
              variant="outline"
              onPress={() => handleDailyRespond(rem, 'skipped')}
              disabled={responding !== null}
              style={{ flex: 1, borderRadius: r.full }}
            />
          </View>
        ) : (
          <View style={{ marginTop: 8 }}>
            <StatusBadge
              status={rem.status === 'done' ? 'Done' : rem.status === 'skipped' ? 'Skipped' : 'Missed'}
              colorKey={rem.status === 'done' ? 'success' : rem.status === 'skipped' ? 'warning' : 'error'}
            />
          </View>
        )}
      </Card>
    );
  };

  if (!activePatientId) {
    return <SafeScreen><EmptyState title="No patient selected" /></SafeScreen>;
  }

  return (
    <SafeScreen noPadding>
      {/* Gradient Header with today's progress */}
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Care Tasks</Text>
          {dailyProgress.total > 0 && (
            <View style={{ marginTop: 10 }}>
              <View style={styles.headerProgressLabel}>
                <Text variant="bodySmall" color="rgba(255,255,255,0.8)">Today's Progress</Text>
                <Text variant="label" color="#fff">{dailyProgress.done}/{dailyProgress.total}</Text>
              </View>
              <View style={[styles.headerProgressTrack, { borderRadius: r.full }]}>
                <View style={[styles.headerProgressFill, {
                  width: `${Math.round((dailyProgress.done / dailyProgress.total) * 100)}%`,
                  borderRadius: r.full,
                }]} />
              </View>
            </View>
          )}
        </View>
      </GradientHeader>

      {/* View Mode Chips */}
      <View style={styles.filterRow}>
        <Chip label="Today" selected={viewMode === 'today'} onPress={() => setViewMode('today')} />
        <Chip label="All Tasks" selected={viewMode === 'tasks'} onPress={() => setViewMode('tasks')} />
      </View>

      {viewMode === 'tasks' ? (
        <>
          <View style={styles.filterRow}>
            {['active', 'completed'].map(s => (
              <Chip
                key={s}
                label={s.charAt(0).toUpperCase() + s.slice(1)}
                selected={filter === s}
                onPress={() => setFilter(s)}
              />
            ))}
          </View>

          {loading ? (
            <ListSkeleton count={4} showFilters={false} />
          ) : error ? (
            <ErrorState error={error} onRetry={fetchTasks} />
          ) : (
            <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
              <FlatList
                data={tasks}
                keyExtractor={item => item._id}
                renderItem={renderTask}
                contentContainerStyle={tasks.length === 0 ? { flex: 1 } : { paddingHorizontal: 20, paddingBottom: 100 }}
                ListEmptyComponent={<EmptyState title="No care tasks" description="Enable reminders on a prescription to start tracking" />}
                refreshing={loading}
                onRefresh={fetchTasks}
              />
            </Animated.View>
          )}
        </>
      ) : (
        /* Today View with time-grouped reminders */
        dailyLoading ? (
          <ListSkeleton count={4} showFilters={false} />
        ) : !dailySchedule ? (
          <EmptyState title="No schedule" description="Could not load today's schedule" />
        ) : (
          <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
            <FlatList
              data={[1]}
              keyExtractor={() => 'today'}
              renderItem={() => null}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
              ListHeaderComponent={
                <View>
                  {/* Stats Row */}
                  <View style={styles.statsGrid}>
                    <StatCard icon="clipboard-check" value={dailySchedule.stats?.completed || 0} label="Done" color={colors.success} bgColor={colors.successLight} style={{ flex: 1, marginRight: 6 }} />
                    <StatCard icon="clock-outline" value={dailySchedule.stats?.pending || 0} label="Pending" color={colors.warning} bgColor={colors.warningLight} style={{ flex: 1, marginHorizontal: 3 }} />
                    <StatCard icon="close-circle-outline" value={dailySchedule.stats?.missed || 0} label="Missed" color={colors.error} bgColor={colors.errorLight} style={{ flex: 1, marginLeft: 6 }} />
                  </View>

                  {/* EOD Checklist Banner */}
                  {dailySchedule.reminders?.some((rem: any) => ['pending', 'sent'].includes(rem.status) && rem.task?.reminderMode === 'eod_checklist') && (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => navigation.navigate('EodChecklist', { date: new Date().toISOString().slice(0, 10) })}
                      style={[styles.eodBanner, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <IconContainer icon="clipboard-check-outline" color={colors.primary} bgColor={colors.background} size="md" />
                        <View style={{ flex: 1, marginLeft: 14 }}>
                          <Text variant="label" color={colors.primary}>End-of-Day Checklist</Text>
                          <Text variant="caption" color={colors.textSecondary}>
                            {dailySchedule.reminders.filter((rem: any) => ['pending', 'sent'].includes(rem.status) && rem.task?.reminderMode === 'eod_checklist').length} tasks waiting for your review
                          </Text>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
                      </View>
                    </TouchableOpacity>
                  )}

                  {/* Time-grouped reminders */}
                  {Object.entries(groupedReminders).map(([group, reminders]) => (
                    <View key={group}>
                      <View style={styles.timeGroupHeader}>
                        <MaterialCommunityIcons name={TIME_GROUP_ICONS[group] || 'clock-outline'} size={18} color={colors.primary} />
                        <Text variant="label" style={{ marginLeft: 8 }}>{TIME_GROUPS[group] || group}</Text>
                        <View style={[styles.timeGroupCount, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                          <Text variant="caption" color={colors.primary}>{reminders.length}</Text>
                        </View>
                      </View>
                      {reminders.map(renderDailyReminder)}
                    </View>
                  ))}

                  {dailySchedule.reminders?.length === 0 && (
                    <EmptyState title="No reminders today" description="You have no reminders scheduled for today" />
                  )}
                </View>
              }
              refreshing={dailyLoading}
              onRefresh={fetchDailySchedule}
            />
          </Animated.View>
        )
      )}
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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginBottom: 8,
  },
  headerProgressLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerProgressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerProgressFill: {
    height: 8,
    backgroundColor: '#fff',
  },
  filterRow: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 8, gap: 8 },
  taskCard: { marginBottom: 14, padding: 18, borderRadius: 20 },
  taskRow: { flexDirection: 'row', alignItems: 'center' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  statsGrid: { flexDirection: 'row', marginBottom: 16 },
  reminderCard: { marginBottom: 10, padding: 16, borderRadius: 16 },
  timeGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 10,
  },
  timeGroupCount: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  eodBanner: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
});
