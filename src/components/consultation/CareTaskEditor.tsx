import React, { useCallback, useState } from 'react';
import { View, TouchableOpacity, Switch, StyleSheet, LayoutAnimation } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { CareTaskEntry } from '../../types/models';
import { Text } from '../ui/Text';
import { TextInput } from '../ui/TextInput';
import { Chip } from '../ui/Chip';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { useTheme } from '../../theme/ThemeContext';

const TASK_TYPES: { key: CareTaskEntry['taskType']; label: string; color: string }[] = [
  { key: 'medication', label: 'Medication', color: '#7c3aed' },
  { key: 'hygiene', label: 'Hygiene', color: '#0284c7' },
  { key: 'post_care', label: 'Post Care', color: '#d97706' },
  { key: 'follow_up', label: 'Follow Up', color: '#059669' },
  { key: 'dietary', label: 'Dietary', color: '#ea580c' },
  { key: 'custom', label: 'Custom', color: '#6b7280' },
];

const FREQUENCY_OPTIONS = [
  { key: 'once', label: 'Once' },
  { key: 'twice_daily', label: 'Twice daily' },
  { key: 'thrice_daily', label: 'Three times daily' },
  { key: 'four_times_daily', label: 'Four times daily' },
  { key: 'after_meals', label: 'After meals' },
  { key: 'before_meals', label: 'Before meals' },
  { key: 'bedtime', label: 'At bedtime' },
  { key: 'custom', label: 'Custom' },
];

const PRESET_TIMES = [
  { label: '9 AM', value: '09:00' },
  { label: '12 PM', value: '12:00' },
  { label: '6 PM', value: '18:00' },
  { label: '9 PM', value: '21:00' },
];

interface Props {
  tasks: CareTaskEntry[];
  onTasksChange: (tasks: CareTaskEntry[]) => void;
}

export function CareTaskEditor({ tasks, onTasksChange }: Props) {
  const { colors, radius: r } = useTheme();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  const updateTask = useCallback((index: number, updates: Partial<CareTaskEntry>) => {
    const updated = tasks.map((t, i) => (i === index ? { ...t, ...updates } : t));
    onTasksChange(updated);
  }, [tasks, onTasksChange]);

  const removeTask = useCallback((index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onTasksChange(tasks.filter((_, i) => i !== index));
  }, [tasks, onTasksChange]);

  const addTask = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onTasksChange([...tasks, {
      title: '',
      taskType: 'custom',
      instructions: '',
      frequency: 'once',
      enabled: true,
      reminderEnabled: true,
      customTimes: [],
    }]);
    setExpandedIdx(tasks.length);
  }, [tasks, onTasksChange]);

  const toggleTime = useCallback((index: number, time: string) => {
    const task = tasks[index];
    const times = task.customTimes || [];
    const updated = times.includes(time)
      ? times.filter((t) => t !== time)
      : [...times, time].sort();
    updateTask(index, { customTimes: updated });
  }, [tasks, updateTask]);

  const getTypeConfig = (type?: string) =>
    TASK_TYPES.find((t) => t.key === type) || TASK_TYPES[5]; // default: custom

  if (tasks.length === 0) {
    return (
      <View style={styles.empty}>
        <MaterialCommunityIcons name="clipboard-check-outline" size={32} color={colors.textDisabled} />
        <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 8 }}>No protocols assigned</Text>
        <Button title="Add Task" variant="outline" onPress={addTask} style={{ marginTop: 12 }} size="sm" />
      </View>
    );
  }

  return (
    <View>
      {tasks.map((task, idx) => {
        const cfg = getTypeConfig(task.taskType);
        const isExpanded = expandedIdx === idx;
        return (
          <Card key={idx} variant="outlined" style={{ marginBottom: 8 }}>
            {/* Header */}
            <View style={styles.taskHeader}>
              <Switch
                value={task.enabled !== false}
                onValueChange={(v) => updateTask(idx, { enabled: v })}
                trackColor={{ false: colors.textDisabled, true: colors.primaryLight }}
                thumbColor={task.enabled !== false ? colors.primary : colors.surface}
                style={{ transform: [{ scale: 0.8 }] }}
              />
              <TouchableOpacity
                style={[styles.typeBadge, { backgroundColor: `${cfg.color}15` }]}
                onPress={() => {
                  const nextIdx = (TASK_TYPES.findIndex((t) => t.key === task.taskType) + 1) % TASK_TYPES.length;
                  updateTask(idx, { taskType: TASK_TYPES[nextIdx].key });
                }}
              >
                <Text variant="caption" style={{ color: cfg.color, fontWeight: '600', fontSize: 10 }}>
                  {cfg.label}
                </Text>
              </TouchableOpacity>
              <TextInput
                placeholder="Task title..."
                value={task.title}
                onChangeText={(v) => updateTask(idx, { title: v })}
                style={{ flex: 1, marginHorizontal: 8, minHeight: 36 }}
              />
              <TouchableOpacity
                onPress={() => setExpandedIdx(isExpanded ? null : idx)}
                style={{ padding: 4 }}
              >
                <MaterialCommunityIcons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textTertiary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => removeTask(idx)} style={{ padding: 4 }}>
                <MaterialCommunityIcons name="delete-outline" size={18} color={colors.error} />
              </TouchableOpacity>
            </View>

            {/* Expanded Detail */}
            {isExpanded && (
              <View style={styles.taskDetail}>
                {/* Type selector */}
                <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 4 }}>Type</Text>
                <View style={styles.chipRow}>
                  {TASK_TYPES.map((t) => (
                    <Chip
                      key={t.key}
                      label={t.label}
                      selected={task.taskType === t.key}
                      onPress={() => updateTask(idx, { taskType: t.key })}
                    />
                  ))}
                </View>

                {/* Frequency */}
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 12, marginBottom: 4 }}>Frequency</Text>
                <View style={styles.chipRow}>
                  {FREQUENCY_OPTIONS.map((f) => (
                    <Chip
                      key={f.key}
                      label={f.label}
                      selected={task.frequency === f.key}
                      onPress={() => updateTask(idx, { frequency: f.key })}
                    />
                  ))}
                </View>

                {/* Instructions */}
                <TextInput
                  label="Instructions"
                  placeholder="Detailed instructions..."
                  value={task.instructions || ''}
                  onChangeText={(v) => updateTask(idx, { instructions: v })}
                  multiline
                  numberOfLines={2}
                  style={{ marginTop: 12, minHeight: 60, textAlignVertical: 'top' }}
                />

                {/* Reminder Toggle */}
                <View style={styles.reminderRow}>
                  <Text variant="bodySmall">Reminders</Text>
                  <Switch
                    value={task.reminderEnabled !== false}
                    onValueChange={(v) => updateTask(idx, { reminderEnabled: v })}
                    trackColor={{ false: colors.textDisabled, true: colors.primaryLight }}
                    thumbColor={task.reminderEnabled !== false ? colors.primary : colors.surface}
                    style={{ transform: [{ scale: 0.8 }] }}
                  />
                </View>

                {/* Custom Times */}
                {task.reminderEnabled !== false && (
                  <View style={{ marginTop: 8 }}>
                    <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Scheduled Times</Text>
                    <View style={styles.chipRow}>
                      {PRESET_TIMES.map((pt) => {
                        const isActive = (task.customTimes || []).includes(pt.value);
                        return (
                          <Chip
                            key={pt.value}
                            label={pt.label}
                            selected={isActive}
                            onPress={() => toggleTime(idx, pt.value)}
                          />
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            )}
          </Card>
        );
      })}

      <Button
        title="Add Task"
        variant="outline"
        onPress={addTask}
        fullWidth
        size="sm"
        leftIcon={<MaterialCommunityIcons name="plus" size={16} color={colors.primary} />}
        style={{ marginTop: 4 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingVertical: 20 },
  taskHeader: { flexDirection: 'row', alignItems: 'center' },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  taskDetail: { paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e5e5', marginTop: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reminderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
});
