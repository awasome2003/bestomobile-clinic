import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl, Switch, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { DoctorPatientsStackParamList } from '../../types/navigation';
import type { PatientCompliance, PrescriptionCompliance, CareReminder } from '../../types/models';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Spinner, ErrorState, IconContainer, SectionTitle } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { doctorApi } from '../../api/doctor.api';
import { formatDate, formatTime } from '../../utils/date';

type Props = NativeStackScreenProps<DoctorPatientsStackParamList, 'PatientCompliance'>;

const STATUS_COLOR: Record<string, string> = {
  done: 'success', skipped: 'warning', missed: 'error',
  sent: 'info', pending: 'textTertiary', cancelled: 'textTertiary',
};

const FREQUENCY_LABELS: Record<string, string> = {
  once: 'Once daily', twice_daily: 'Twice daily', thrice_daily: '3x daily',
  four_times_daily: '4x daily', after_meals: 'After meals', before_meals: 'Before meals',
  bedtime: 'At bedtime', custom: 'Custom',
};

export function PatientComplianceScreen({ route }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const { patientId } = route.params;

  const [compliance, setCompliance] = useState<PatientCompliance | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      setError('');
      const res = await doctorApi.getPatientCompliance(patientId);
      setCompliance(res.data);
    } catch (err: any) { setError(err.message || 'Failed to load compliance'); }
  }, [patientId]);

  useEffect(() => {
    setLoading(true);
    fetch().finally(() => setLoading(false));
  }, [fetch]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetch();
    setRefreshing(false);
  }, [fetch]);

  const handleToggle = async (taskId: string) => {
    setToggling(taskId);
    try {
      const res = await doctorApi.togglePatientTaskReminder(patientId, taskId);
      const updated = res.data;
      setCompliance(prev => {
        if (!prev) return prev;
        const prescriptions = prev.prescriptions.map(rx => ({
          ...rx,
          tasks: rx.tasks.map((t: any) =>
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

  if (loading) return <SafeScreen><Header title="Care Compliance" /><Spinner fullScreen /></SafeScreen>;
  if (error || !compliance) return <SafeScreen><Header title="Care Compliance" /><ErrorState error={error || 'Data not found'} onRetry={fetch} /></SafeScreen>;

  const complianceColor = compliance.averageCompliance >= 80 ? colors.success
    : compliance.averageCompliance >= 50 ? colors.warning : colors.error;

  return (
    <SafeScreen>
      <Header title="Care Compliance" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Patient + Overall Rate */}
        <Card style={{ margin: s.md, borderRadius: 20, alignItems: 'center', paddingVertical: 28 }}>
          <Text variant="h4" color={colors.textSecondary}>{compliance.patient.name}</Text>
          <Text style={[styles.bigRate, { color: complianceColor }]}>{compliance.averageCompliance}%</Text>
          <Text variant="bodySmall" color={colors.textTertiary}>Overall Compliance Rate</Text>
        </Card>

        {/* Per-Prescription Breakdown */}
        <View style={{ paddingHorizontal: s.md }}>
          <SectionTitle title={`Prescriptions (${compliance.prescriptions.length})`} />

          {compliance.prescriptions.map((rx: PrescriptionCompliance) => (
            <Card key={rx._id} style={styles.rxCard}>
              {/* Prescription header */}
              <View style={styles.rxHeader}>
                <IconContainer icon="pill" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text variant="label" numberOfLines={1}>{rx.diagnosis || 'Prescription'}</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    {formatDate(rx.createdAt)}
                  </Text>
                </View>
                <View style={[styles.rateBadge, {
                  backgroundColor: rx.overallComplianceRate >= 80 ? colors.successLight
                    : rx.overallComplianceRate >= 50 ? colors.warningLight : colors.errorLight,
                  borderRadius: r.full,
                }]}>
                  <Text
                    variant="labelSmall"
                    color={rx.overallComplianceRate >= 80 ? colors.success
                      : rx.overallComplianceRate >= 50 ? colors.warning : colors.error}
                  >
                    {rx.overallComplianceRate}%
                  </Text>
                </View>
              </View>

              {/* Tasks within this prescription */}
              {rx.tasks.map((task, idx) => {
                const responded = (task.completedCount || 0) + (task.skippedCount || 0) + (task.missedCount || 0);
                const total = task.totalReminders || 1;
                const progress = Math.min(responded / total, 1);
                const freqLabel = FREQUENCY_LABELS[task.frequency] || task.frequency;

                return (
                  <View key={idx} style={[styles.taskItem, { borderTopWidth: 1, borderTopColor: colors.backgroundTertiary }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1 }}>
                        <Text variant="bodySmall" numberOfLines={1}>{task.title}</Text>
                        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                          {freqLabel} | {task.taskType}
                        </Text>
                      </View>
                      <Switch
                        value={task.isActive !== false}
                        onValueChange={() => handleToggle(task._id)}
                        disabled={toggling === task._id}
                        trackColor={{ false: colors.backgroundTertiary, true: colors.success }}
                        thumbColor="#fff"
                      />
                    </View>
                    <View style={[styles.progressBg, { backgroundColor: colors.backgroundTertiary, borderRadius: r.full, marginTop: 6 }]}>
                      <View style={[styles.progressFill, {
                        width: `${Math.round(progress * 100)}%`,
                        backgroundColor: task.completionRate >= 80 ? colors.success : task.completionRate >= 50 ? colors.warning : colors.error,
                        borderRadius: r.full,
                      }]} />
                    </View>
                    <View style={styles.taskStats}>
                      <Text variant="caption" color={colors.success}>{task.completedCount} done</Text>
                      <Text variant="caption" color={colors.warning}>{task.skippedCount} skip</Text>
                      <Text variant="caption" color={colors.error}>{task.missedCount} miss</Text>
                      <Text variant="caption" color={colors.primary}>{task.completionRate}%</Text>
                    </View>
                  </View>
                );
              })}
            </Card>
          ))}

          {compliance.prescriptions.length === 0 && (
            <Text variant="body" color={colors.textTertiary}>No prescriptions with care tasks</Text>
          )}
        </View>

        {/* Recent Activity */}
        <View style={{ paddingHorizontal: s.md, marginTop: 8 }}>
          <SectionTitle title="Recent Activity" />
          {compliance.recentReminders.map((rem: CareReminder) => (
            <Card key={rem._id} variant="outlined" style={{ marginBottom: 8 }}>
              <View style={styles.reminderRow}>
                <IconContainer
                  icon={rem.status === 'done' ? 'check-circle' : rem.status === 'skipped' ? 'skip-next-circle' : rem.status === 'missed' ? 'close-circle' : 'clock-outline'}
                  color={(colors as any)[STATUS_COLOR[rem.status] || 'textTertiary']}
                  bgColor={(colors as any)[(STATUS_COLOR[rem.status] || 'textTertiary') + 'Light'] || colors.backgroundTertiary}
                  size="sm"
                />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text variant="label" numberOfLines={1}>{rem.task?.title || 'Reminder'}</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    {formatDate(rem.scheduledAt)} {formatTime(rem.scheduledAt)}
                  </Text>
                </View>
                <Text variant="labelSmall" color={(colors as any)[STATUS_COLOR[rem.status] || 'textTertiary']}>
                  {rem.status}
                </Text>
              </View>
            </Card>
          ))}
          {compliance.recentReminders.length === 0 && (
            <Text variant="body" color={colors.textTertiary}>No reminder activity yet</Text>
          )}
        </View>
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  bigRate: { fontSize: 56, fontWeight: '700', marginVertical: 8 },
  rxCard: { marginBottom: 14, padding: 18, borderRadius: 20 },
  rxHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  rateBadge: { paddingHorizontal: 10, paddingVertical: 4 },
  taskItem: { paddingTop: 10, marginTop: 8 },
  progressBg: { height: 5 },
  progressFill: { height: 5 },
  taskStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  reminderRow: { flexDirection: 'row', alignItems: 'center' },
});
