import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, TouchableOpacity,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Button, IconContainer } from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { usePatientStore } from '../../store/patient.store';
import { portalApi } from '../../api/portal.api';
import type { PatientHealthStackParamList } from '../../types/navigation';

type RouteType = RouteProp<PatientHealthStackParamList, 'EodChecklist'>;

/* ── Constants ── */

const TASK_ICON: Record<string, string> = {
  medication: 'pill',
  hygiene: 'toothbrush',
  post_care: 'heart-pulse',
  follow_up: 'calendar-check',
  dietary: 'food-apple',
  custom: 'clipboard-text',
};

interface EodTask {
  taskId: string;
  title: string;
  taskType: string;
  reminderIds: string[];
}

export function EodChecklistScreen() {
  const route = useRoute<RouteType>();
  const navigation = useNavigation();
  const { colors, r, spacing } = useTheme();
  const { activePatientId } = usePatientStore();

  const { date, tasks: tasksParam } = route.params;

  const [items, setItems] = useState<EodTask[]>([]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Try to parse pre-serialized tasks from notification data
      if (tasksParam) {
        const parsed: EodTask[] = JSON.parse(tasksParam);
        setItems(parsed);
        setLoading(false);
        return;
      }

      // Fallback: fetch daily schedule and filter to EOD-mode reminders
      if (!activePatientId) {
        setError('No active patient');
        setLoading(false);
        return;
      }
      const res = await portalApi.getDailyCareSchedule(activePatientId);
      const reminders = res?.data?.reminders || [];

      // Group by task, pick pending/sent reminders
      const taskMap = new Map<string, EodTask>();
      for (const rem of reminders) {
        if (!['pending', 'sent'].includes(rem.status)) continue;
        const tid = rem.task?._id || rem.task;
        if (!tid) continue;
        if (!taskMap.has(tid)) {
          taskMap.set(tid, {
            taskId: tid,
            title: rem.task?.title || 'Care Task',
            taskType: rem.task?.taskType || 'custom',
            reminderIds: [],
          });
        }
        taskMap.get(tid)!.reminderIds.push(rem._id);
      }
      setItems(Array.from(taskMap.values()));
    } catch (err: any) {
      setError(err.message || 'Failed to load checklist');
    } finally {
      setLoading(false);
    }
  }, [tasksParam, activePatientId]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  const toggleItem = (taskId: string) => {
    setChecked(prev => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleSubmit = async () => {
    if (!activePatientId) return;
    setSubmitting(true);
    try {
      // Build responses: checked → 'done', unchecked → 'skipped'
      const responses: Array<{ reminderId: string; taskId: string; status: 'done' | 'skipped' }> = [];
      for (const item of items) {
        const status = checked[item.taskId] ? 'done' : 'skipped';
        for (const reminderId of item.reminderIds) {
          responses.push({ reminderId, taskId: item.taskId, status });
        }
      }

      if (responses.length === 0) {
        Alert.alert('Nothing to submit', 'No care tasks found for today.');
        setSubmitting(false);
        return;
      }

      await portalApi.batchRespondToReminders(activePatientId, { responses });
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit checklist');
    } finally {
      setSubmitting(false);
    }
  };

  const checkedCount = items.filter(i => checked[i.taskId]).length;
  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  return (
    <SafeScreen>
      <GradientHeader
        title="End-of-Day Checklist"
        subtitle={formattedDate}
        leftAction={{ icon: 'arrow-left', onPress: () => navigation.goBack() }}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ListSkeleton count={4} />
        ) : error ? (
          <Card style={[styles.card, { padding: spacing.lg }]}>
            <Text variant="body" color={colors.error}>{error}</Text>
            <Button title="Retry" onPress={loadTasks} style={{ marginTop: spacing.md }} />
          </Card>
        ) : submitted ? (
          /* ── Success State ── */
          <View style={[styles.successContainer, { padding: spacing.xl }]}>
            <View style={[styles.successIcon, { backgroundColor: colors.successLight }]}>
              <MaterialCommunityIcons name="check-circle" size={48} color={colors.success} />
            </View>
            <Text variant="h3" style={{ textAlign: 'center', marginTop: spacing.md }}>
              Checklist Submitted
            </Text>
            <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center', marginTop: spacing.sm }}>
              {checkedCount} of {items.length} task{items.length !== 1 ? 's' : ''} completed
            </Text>
            <Button
              title="Back to Health"
              onPress={() => navigation.goBack()}
              style={{ marginTop: spacing.lg, borderRadius: r.full }}
            />
          </View>
        ) : items.length === 0 ? (
          <Card style={[styles.card, { padding: spacing.xl }]}>
            <View style={{ alignItems: 'center' }}>
              <MaterialCommunityIcons name="clipboard-check-outline" size={48} color={colors.textTertiary} />
              <Text variant="label" color={colors.textSecondary} style={{ marginTop: spacing.md }}>
                No pending tasks for today
              </Text>
            </View>
          </Card>
        ) : (
          <>
            {/* ── Instructions ── */}
            <Card style={[styles.card, { padding: spacing.md, backgroundColor: colors.primaryLight }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialCommunityIcons name="information-outline" size={18} color={colors.primary} />
                <Text variant="caption" color={colors.primary} style={{ marginLeft: 8, flex: 1 }}>
                  Check off the tasks you completed today, then submit.
                </Text>
              </View>
            </Card>

            {/* ── Task Checklist ── */}
            {items.map((item) => {
              const isChecked = !!checked[item.taskId];
              const iconName = TASK_ICON[item.taskType] || TASK_ICON.custom;

              return (
                <TouchableOpacity
                  key={item.taskId}
                  activeOpacity={0.7}
                  onPress={() => toggleItem(item.taskId)}
                >
                  <Card style={[
                    styles.card,
                    { padding: spacing.md },
                    isChecked && { borderColor: colors.success, borderWidth: 1.5 },
                  ]}>
                    <View style={styles.taskRow}>
                      {/* Checkbox */}
                      <View style={[
                        styles.checkbox,
                        {
                          borderColor: isChecked ? colors.success : colors.border,
                          backgroundColor: isChecked ? colors.success : 'transparent',
                          borderRadius: r.sm,
                        },
                      ]}>
                        {isChecked && (
                          <MaterialCommunityIcons name="check" size={16} color="#fff" />
                        )}
                      </View>

                      {/* Task icon */}
                      <IconContainer
                        icon={iconName}
                        color={isChecked ? colors.success : colors.primary}
                        bgColor={isChecked ? colors.successLight : colors.primaryLight}
                        size="md"
                      />

                      {/* Task info */}
                      <View style={{ flex: 1, marginLeft: spacing.sm }}>
                        <Text
                          variant="label"
                          style={isChecked ? { textDecorationLine: 'line-through', color: colors.textTertiary } : undefined}
                        >
                          {item.title}
                        </Text>
                        <Text variant="caption" color={colors.textTertiary}>
                          {item.reminderIds.length} reminder{item.reminderIds.length !== 1 ? 's' : ''} today
                        </Text>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            })}

            {/* ── Summary + Submit ── */}
            <Card style={[styles.card, { padding: spacing.md }]}>
              <View style={[styles.summaryRow, { marginBottom: spacing.md }]}>
                <Text variant="body" color={colors.textSecondary}>
                  {checkedCount} of {items.length} marked as done
                </Text>
                <Text variant="caption" color={colors.textTertiary}>
                  {items.length - checkedCount} will be marked skipped
                </Text>
              </View>
              <Button
                title={submitting ? 'Submitting...' : 'Submit Checklist'}
                onPress={handleSubmit}
                loading={submitting}
                disabled={submitting}
                style={{ borderRadius: r.full }}
              />
            </Card>
          </>
        )}
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 12 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: { alignItems: 'center' },
  successContainer: { alignItems: 'center', paddingTop: 40 },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
