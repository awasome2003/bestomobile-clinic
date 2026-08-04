import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Switch, Alert, TouchableOpacity, Animated } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Button, ErrorState, IconContainer, StatusBadge, StatCard, ProgressBar, SectionCard } from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import type { PatientProfileStackParamList } from '../../types/navigation';

type RouteType = RouteProp<PatientProfileStackParamList, 'DependentCompliance'>;

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function DependentComplianceScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteType>();
  const dependentId = route.params?.dependentId;
  const dependentName = route.params?.dependentName ?? 'Dependent';

  // All hooks must be called unconditionally (Rules of Hooks)
  const [compliance, setCompliance] = useState<any>(null);
  const [daily, setDaily] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [responding, setResponding] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!dependentId) return;
    setLoading(true);
    setError('');
    try {
      const [compRes, schedRes] = await Promise.all([
        portalApi.getDependentCompliance(dependentId),
        portalApi.getDependentDailySchedule(dependentId),
      ]);
      setCompliance(compRes.data);
      setDaily(schedRes.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [dependentId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (!dependentId) {
    return (
      <SafeScreen noPadding>
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text variant="h2" color="#fff">Care Compliance</Text>
          </View>
        </GradientHeader>
        <ErrorState error="Missing dependent information. Please navigate here from the Dependents screen." onRetry={() => navigation.goBack()} />
      </SafeScreen>
    );
  }

  const handleRespond = async (taskId: string, reminderId: string, status: 'done' | 'skipped') => {
    setResponding(reminderId);
    try {
      await portalApi.respondToReminderAsGuardian(dependentId, taskId, reminderId, { status });
      setDaily((prev: any) => {
        if (!prev) return prev;
        const updatedReminders = prev.reminders.map((rem: any) =>
          rem._id === reminderId ? { ...rem, status, respondedAt: new Date().toISOString() } : rem,
        );
        const stats = { total: updatedReminders.length, completed: 0, pending: 0, skipped: 0, missed: 0 };
        for (const rem of updatedReminders) {
          if (rem.status === 'done') stats.completed++;
          else if (rem.status === 'skipped') stats.skipped++;
          else if (rem.status === 'missed') stats.missed++;
          else stats.pending++;
        }
        return { ...prev, reminders: updatedReminders, stats };
      });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to respond');
    } finally {
      setResponding(null);
    }
  };

  const handleToggle = async (taskId: string) => {
    setToggling(taskId);
    try {
      const res = await portalApi.toggleDependentTaskReminder(dependentId, taskId);
      const updated = res.data;
      setCompliance((prev: any) => {
        if (!prev) return prev;
        const prescriptions = (prev.prescriptions || []).map((rx: any) => ({
          ...rx,
          tasks: (rx.tasks || []).map((t: any) =>
            t._id === taskId ? { ...t, isActive: updated.isActive } : t,
          ),
        }));
        return { ...prev, prescriptions };
      });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to toggle');
    } finally {
      setToggling(null);
    }
  };

  if (loading) return <SafeScreen noPadding><DetailSkeleton showHeader sections={4} /></SafeScreen>;
  if (error) return <SafeScreen><ErrorState error={error} onRetry={fetchData} /></SafeScreen>;

  const avgCompliance = compliance?.averageCompliance ?? 0;
  const prescriptions = compliance?.prescriptions || [];
  const dailyReminders = daily?.reminders || [];
  const stats = daily?.stats || { total: 0, completed: 0, pending: 0, missed: 0 };

  const complianceColor = avgCompliance >= 80 ? colors.success : avgCompliance >= 50 ? colors.warning : colors.error;

  const sections = [
    { type: 'header' as const },
    ...prescriptions.map((rx: any) => ({ type: 'prescription' as const, data: rx })),
    ...(dailyReminders.length > 0 ? [{ type: 'dailyHeader' as const }] : []),
    ...dailyReminders.map((rem: any) => ({ type: 'reminder' as const, data: rem })),
  ];

  const renderItem = ({ item }: { item: any }) => {
    if (item.type === 'header') {
      return (
        <>
          {/* Overall Compliance */}
          <AnimatedSection delay={0}>
            <SectionCard
              icon="chart-arc"
              iconColor={complianceColor}
              iconBg={complianceColor + '20'}
              title="Overall Compliance"
              style={{ marginBottom: s.md }}
            >
              <View style={styles.complianceRow}>
                <View style={{ flex: 1 }}>
                  <ProgressBar
                    value={avgCompliance}
                    max={100}
                    color={complianceColor}
                    height={10}
                    animated
                  />
                </View>
                <View style={[styles.compBadge, { backgroundColor: complianceColor + '20', borderRadius: r.full }]}>
                  <Text variant="h3" color={complianceColor}>{avgCompliance}%</Text>
                </View>
              </View>
            </SectionCard>
          </AnimatedSection>

          {/* Stats Grid */}
          <AnimatedSection delay={100}>
            <View style={styles.statsGrid}>
              <StatCard
                icon="clipboard-list-outline"
                value={`${stats.total}`}
                label="Total"
                color={colors.primary}
                bgColor={colors.primaryLight}
                style={styles.statItem}
              />
              <StatCard
                icon="check-circle-outline"
                value={`${stats.completed}`}
                label="Done"
                color={colors.success}
                bgColor={colors.successLight}
                style={styles.statItem}
              />
              <StatCard
                icon="clock-outline"
                value={`${stats.pending}`}
                label="Pending"
                color={colors.warning}
                bgColor={colors.warningLight}
                style={styles.statItem}
              />
              <StatCard
                icon="close-circle-outline"
                value={`${stats.missed}`}
                label="Missed"
                color={colors.error}
                bgColor={colors.errorLight}
                style={styles.statItem}
              />
            </View>
          </AnimatedSection>

          {prescriptions.length > 0 && (
            <AnimatedSection delay={200}>
              <View style={styles.sectionTitle}>
                <IconContainer icon="pill" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
                <Text variant="h4" style={{ marginLeft: 12 }}>Per-Prescription</Text>
              </View>
            </AnimatedSection>
          )}
        </>
      );
    }

    if (item.type === 'prescription') {
      const rx = item.data;
      const rxColor = rx.overallComplianceRate >= 80 ? colors.success : rx.overallComplianceRate >= 50 ? colors.warning : colors.error;
      const tasks = rx.tasks || [];
      return (
        <Card style={styles.rxCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="label" numberOfLines={1} style={{ flex: 1 }}>{rx.diagnosis || 'Prescription'}</Text>
            <View style={[styles.compBadge, { backgroundColor: rxColor + '20', borderRadius: r.full }]}>
              <Text variant="caption" color={rxColor}>{rx.overallComplianceRate}%</Text>
            </View>
          </View>
          <ProgressBar
            value={rx.overallComplianceRate}
            max={100}
            color={rxColor}
            height={6}
            style={{ marginTop: 10 }}
          />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
            <Text variant="caption" color={colors.success}>{rx.totalCompleted} done</Text>
            <Text variant="caption" color={colors.warning}>{rx.totalSkipped} skipped</Text>
            <Text variant="caption" color={colors.error}>{rx.totalMissed} missed</Text>
          </View>
          {tasks.length > 0 && (
            <View style={[styles.taskToggleSection, { borderTopColor: colors.backgroundTertiary }]}>
              {tasks.map((task: any) => (
                <View key={task._id} style={styles.taskToggleRow}>
                  <Text variant="caption" numberOfLines={1} style={{ flex: 1 }} color={colors.textSecondary}>
                    {task.title}
                  </Text>
                  <Switch
                    value={task.isActive}
                    onValueChange={() => handleToggle(task._id)}
                    disabled={toggling === task._id}
                    trackColor={{ false: colors.backgroundTertiary, true: colors.success }}
                    thumbColor="#fff"
                  />
                </View>
              ))}
            </View>
          )}
        </Card>
      );
    }

    if (item.type === 'dailyHeader') {
      return (
        <View style={styles.sectionTitle}>
          <IconContainer icon="clock-outline" color={colors.info} bgColor={colors.infoLight} size="sm" />
          <Text variant="h4" style={{ marginLeft: 12 }}>Today's Schedule</Text>
        </View>
      );
    }

    if (item.type === 'reminder') {
      const rem = item.data;
      const isActionable = rem.status === 'pending' || rem.status === 'sent';
      const taskId = rem.task?._id || rem.taskId;

      const statusColors: Record<string, { color: string; bg: string; icon: string }> = {
        done: { color: colors.success, bg: colors.successLight, icon: 'check-circle-outline' },
        skipped: { color: colors.warning, bg: colors.warningLight, icon: 'skip-next-circle-outline' },
        missed: { color: colors.error, bg: colors.errorLight, icon: 'close-circle-outline' },
      };
      const sc = statusColors[rem.status];

      return (
        <Card style={{ ...styles.reminderCard, opacity: isActionable ? 1 : 0.7 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconContainer
              icon={isActionable ? 'bell-outline' : (sc?.icon || 'circle-outline')}
              color={isActionable ? colors.info : (sc?.color || colors.textTertiary)}
              bgColor={isActionable ? colors.infoLight : (sc?.bg || colors.backgroundTertiary)}
              size="sm"
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text variant="label">{rem.task?.title || 'Medication'}</Text>
              <Text variant="caption" color={colors.textTertiary}>{formatTime(rem.scheduledAt)}</Text>
            </View>
            {!isActionable && (
              <StatusBadge
                status={rem.status === 'done' ? 'Done' : rem.status === 'skipped' ? 'Skipped' : 'Missed'}
                colorKey={rem.status === 'done' ? 'success' : rem.status === 'skipped' ? 'warning' : 'error'}
              />
            )}
          </View>
          {isActionable && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Button
                title={responding === rem._id ? '...' : 'Done'}
                size="sm"
                variant="primary"
                onPress={() => handleRespond(taskId, rem._id, 'done')}
                disabled={responding !== null}
                style={{ flex: 1, borderRadius: r.full }}
              />
              <Button
                title="Skip"
                size="sm"
                variant="outline"
                onPress={() => handleRespond(taskId, rem._id, 'skipped')}
                disabled={responding !== null}
                style={{ flex: 1, borderRadius: r.full }}
              />
            </View>
          )}
        </Card>
      );
    }

    return null;
  };

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <View style={{ width: 24 }} />
          </View>
          <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
            <Text variant="h2" color="#fff">{dependentName}'s Care</Text>
            <View style={styles.headerProgressRow}>
              <View style={{ flex: 1 }}>
                <View style={[styles.headerTrack, { borderRadius: r.full }]}>
                  <View style={[styles.headerFill, { width: `${avgCompliance}%`, borderRadius: r.full }]} />
                </View>
              </View>
              <Text variant="labelSmall" color="#fff" style={{ marginLeft: 10 }}>{avgCompliance}%</Text>
            </View>
          </View>
        </View>
      </GradientHeader>

      <FlatList
        data={sections}
        keyExtractor={(_, idx) => String(idx)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  headerProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  headerTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerFill: {
    height: 8,
    backgroundColor: '#fff',
  },
  complianceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  compBadge: { paddingHorizontal: 12, paddingVertical: 4 },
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
  sectionTitle: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  rxCard: { marginBottom: 10, padding: 16, borderRadius: 16 },
  taskToggleSection: { marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  taskToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  reminderCard: { marginBottom: 10, padding: 16, borderRadius: 16 },
});
