import React, { useCallback, useState } from 'react';
import { View, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { PrescriptionEntry } from '../../types/models';
import type { ReminderConfig } from '../../hooks/useConsultationForm';
import { CollapsibleSection } from '../ui/CollapsibleSection';
import { RxUnderlineInput } from '../ui/RxUnderlineInput';
import { Text } from '../ui/Text';
import { Chip } from '../ui/Chip';
import { Button } from '../ui/Button';
import { useTheme } from '../../theme/ThemeContext';

const FREQUENCY_OPTIONS = [
  { key: 'once', label: 'Once' },
  { key: 'once_daily', label: 'Once daily' },
  { key: 'twice_daily', label: 'Twice daily' },
  { key: 'thrice_daily', label: 'Three times daily' },
  { key: 'four_times_daily', label: 'Four times daily' },
  { key: 'as_needed', label: 'As needed' },
  { key: 'before_meals', label: 'Before meals' },
  { key: 'after_meals', label: 'After meals' },
  { key: 'bedtime', label: 'At bedtime' },
];

const PRESET_TIMES = [
  { label: '9 AM', value: '09:00' },
  { label: '12 PM', value: '12:00' },
  { label: '6 PM', value: '18:00' },
  { label: '9 PM', value: '21:00' },
];

interface Props {
  prescriptions: PrescriptionEntry[];
  reminderConfig: ReminderConfig;
  onPrescriptionsChange: (meds: PrescriptionEntry[]) => void;
  onReminderToggle: (idx: number, enabled: boolean) => void;
  onTimeChange: (idx: number, times: string[]) => void;
}

export function RxPadSection({
  prescriptions, reminderConfig, onPrescriptionsChange, onReminderToggle, onTimeChange,
}: Props) {
  const { colors, radius: r } = useTheme();
  const [expandedFreq, setExpandedFreq] = useState<number | null>(null);

  const updateMed = useCallback((index: number, field: keyof PrescriptionEntry, value: string) => {
    const updated = prescriptions.map((m, i) =>
      i === index ? { ...m, [field]: value } : m,
    );
    onPrescriptionsChange(updated);
  }, [prescriptions, onPrescriptionsChange]);

  const removeMed = useCallback((index: number) => {
    if (prescriptions.length <= 1) return;
    onPrescriptionsChange(prescriptions.filter((_, i) => i !== index));
  }, [prescriptions, onPrescriptionsChange]);

  const addMed = useCallback(() => {
    onPrescriptionsChange([...prescriptions, {
      medication: '', dosage: '', frequency: '', duration: '', notes: '',
    }]);
  }, [prescriptions, onPrescriptionsChange]);

  const toggleTime = useCallback((idx: number, time: string) => {
    const cfg = reminderConfig.medications?.[idx];
    const times = cfg?.customTimes || [];
    const updated = times.includes(time)
      ? times.filter((t) => t !== time)
      : [...times, time].sort();
    onTimeChange(idx, updated);
  }, [reminderConfig, onTimeChange]);

  const getFreqLabel = (key?: string) =>
    FREQUENCY_OPTIONS.find((f) => f.key === key)?.label || key || 'Select';

  return (
    <CollapsibleSection
      title="Rx Pad"
      icon="pill"
      iconColor={colors.warning}
      iconBg={colors.warningLight}
      badge={prescriptions.length || undefined}
    >
      {/* Rx Symbol */}
      <Text variant="h2" color={colors.textTertiary} style={{ fontFamily: 'serif', marginBottom: 8 }}>℞</Text>

      {prescriptions.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="pill" size={28} color={colors.textDisabled} />
          <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 6 }}>No medications ordered</Text>
        </View>
      ) : (
        prescriptions.map((med, idx) => {
          const medReminder = reminderConfig.medications?.[idx];
          const isReminderEnabled = medReminder?.enabled !== false;
          return (
            <View key={idx}>
              {idx > 0 && <View style={[styles.separator, { borderColor: colors.border }]} />}

              {/* Header: Number + Name + Delete */}
              <View style={styles.medHeader}>
                <View style={[styles.medNumber, { backgroundColor: colors.primary }]}>
                  <Text variant="caption" color="#fff" style={{ fontWeight: '700' }}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <RxUnderlineInput
                    placeholder="Medication name"
                    value={med.medication}
                    onChangeText={(v) => updateMed(idx, 'medication', v)}
                    fontWeight="semibold"
                    fontSize={15}
                  />
                </View>
                {prescriptions.length > 1 && (
                  <TouchableOpacity onPress={() => removeMed(idx)} style={{ padding: 4 }}>
                    <MaterialCommunityIcons name="delete-outline" size={18} color={colors.error} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Detail Fields */}
              <View style={styles.detailGrid}>
                <View style={{ flex: 1 }}>
                  <RxUnderlineInput label="Dosage" placeholder="500mg" value={med.dosage || ''} onChangeText={(v) => updateMed(idx, 'dosage', v)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 2 }}>Frequency</Text>
                  <TouchableOpacity
                    onPress={() => setExpandedFreq(expandedFreq === idx ? null : idx)}
                    style={[styles.freqBtn, { borderBottomColor: colors.borderLight }]}
                  >
                    <Text variant="body" color={med.frequency ? colors.textPrimary : colors.textDisabled} style={{ fontSize: 14 }}>
                      {getFreqLabel(med.frequency)}
                    </Text>
                    <MaterialCommunityIcons name="chevron-down" size={16} color={colors.textTertiary} />
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1 }}>
                  <RxUnderlineInput label="Duration" placeholder="5 days" value={med.duration || ''} onChangeText={(v) => updateMed(idx, 'duration', v)} />
                </View>
              </View>

              {/* Frequency selector (expanded) */}
              {expandedFreq === idx && (
                <View style={styles.freqChips}>
                  {FREQUENCY_OPTIONS.map((f) => (
                    <Chip
                      key={f.key}
                      label={f.label}
                      selected={med.frequency === f.key}
                      onPress={() => { updateMed(idx, 'frequency', f.key); setExpandedFreq(null); }}
                    />
                  ))}
                </View>
              )}

              {/* Instructions */}
              <RxUnderlineInput
                label="Instructions"
                placeholder="After meals, with water..."
                value={med.notes || ''}
                onChangeText={(v) => updateMed(idx, 'notes', v)}
              />

              {/* Reminder Toggle */}
              <View style={styles.reminderRow}>
                <Text variant="bodySmall" color={colors.textSecondary}>Patient Reminders</Text>
                <Switch
                  value={isReminderEnabled}
                  onValueChange={(v) => onReminderToggle(idx, v)}
                  trackColor={{ false: colors.textDisabled, true: colors.primaryLight }}
                  thumbColor={isReminderEnabled ? colors.primary : colors.surface}
                  style={{ transform: [{ scale: 0.8 }] }}
                />
              </View>

              {/* Custom Times */}
              {isReminderEnabled && (
                <View style={{ marginTop: 4 }}>
                  <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 4 }}>Scheduled Times</Text>
                  <View style={styles.freqChips}>
                    {PRESET_TIMES.map((pt) => {
                      const active = (medReminder?.customTimes || []).includes(pt.value);
                      return (
                        <Chip
                          key={pt.value}
                          label={pt.label}
                          selected={active}
                          onPress={() => toggleTime(idx, pt.value)}
                        />
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          );
        })
      )}

      <TouchableOpacity
        onPress={addMed}
        style={[styles.addBtn, { borderColor: colors.primary, borderRadius: r.md }]}
      >
        <MaterialCommunityIcons name="plus" size={16} color={colors.primary} />
        <Text variant="bodySmall" color={colors.primary} style={{ marginLeft: 6 }}>Add Medication</Text>
      </TouchableOpacity>
    </CollapsibleSection>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingVertical: 16 },
  separator: { borderTopWidth: 1, borderStyle: 'dashed', marginVertical: 16 },
  medHeader: { flexDirection: 'row', alignItems: 'center' },
  medNumber: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  detailGrid: { flexDirection: 'row', gap: 10, marginTop: 8 },
  freqBtn: { borderBottomWidth: 1, paddingVertical: 4, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  freqChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 },
  reminderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});
