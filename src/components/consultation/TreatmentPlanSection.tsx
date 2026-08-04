import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { CollapsibleSection } from '../ui/CollapsibleSection';
import { TextInput } from '../ui/TextInput';
import { Chip } from '../ui/Chip';
import { Text } from '../ui/Text';
import { Button } from '../ui/Button';
import { useTheme } from '../../theme/ThemeContext';

const VISIT_TYPES = ['Consultation', 'Follow-up', 'Review Visit', 'Check-up', 'Emergency'] as const;
const PRIORITY_OPTIONS = ['immediate', 'urgent', 'routine'] as const;

interface Props {
  treatmentPlan: string;
  procedure: string;
  estimatedCost: string;
  followUpInstructions: string;
  followUpDate: string;
  visitType: string;
  priority: 'immediate' | 'urgent' | 'routine' | null;
  onChange: (field: string, value: any) => void;
  onScheduleFollowUp: () => void;
}

export function TreatmentPlanSection({
  treatmentPlan, procedure, estimatedCost, followUpInstructions,
  followUpDate, visitType, priority, onChange, onScheduleFollowUp,
}: Props) {
  const { colors } = useTheme();
  return (
    <CollapsibleSection
      title="Treatment Plan"
      icon="file-document-edit-outline"
      iconColor={colors.success}
      iconBg={colors.successLight}
    >
      <TextInput
        label="Proposed Intervention"
        placeholder="Treatment phases, timeline, expected outcomes..."
        value={treatmentPlan}
        onChangeText={(v) => onChange('treatmentPlan', v)}
        multiline
        numberOfLines={3}
        style={{ minHeight: 72, textAlignVertical: 'top', marginBottom: 12 }}
      />

      {/* Procedure + Cost Row */}
      <View style={styles.row}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <TextInput
            label="Primary Procedure"
            placeholder="e.g. RCT, Cleaning"
            value={procedure}
            onChangeText={(v) => onChange('procedure', v)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <TextInput
            label="Cost Estimate"
            placeholder="0"
            value={estimatedCost}
            onChangeText={(v) => onChange('estimatedCost', v)}
            keyboardType="numeric"
            leftIcon={<Text variant="body" color={colors.textTertiary}>₹</Text>}
          />
        </View>
      </View>

      <TextInput
        label="Follow-up Instructions"
        placeholder="Post-treatment care, diet restrictions, warning signs..."
        value={followUpInstructions}
        onChangeText={(v) => onChange('followUpInstructions', v)}
        multiline
        numberOfLines={2}
        style={{ minHeight: 56, textAlignVertical: 'top', marginTop: 12, marginBottom: 12 }}
      />

      {/* Schedule Follow-up */}
      <Button
        title={followUpDate ? `Follow-up: ${followUpDate}` : 'Schedule Follow-up'}
        variant="outline"
        size="sm"
        onPress={onScheduleFollowUp}
        fullWidth
        leftIcon={<MaterialCommunityIcons name="calendar-plus" size={16} color={colors.primary} />}
        style={{ marginBottom: 12 }}
      />

      {/* Visit Type */}
      <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Visit Type</Text>
      <View style={styles.chipRow}>
        {VISIT_TYPES.map((vt) => (
          <Chip
            key={vt}
            label={vt}
            selected={visitType === vt}
            onPress={() => onChange('visitType', visitType === vt ? '' : vt)}
          />
        ))}
      </View>

      {/* Priority */}
      <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 12, marginBottom: 6 }}>Priority</Text>
      <View style={styles.chipRow}>
        {PRIORITY_OPTIONS.map((p) => (
          <Chip
            key={p}
            label={p.charAt(0).toUpperCase() + p.slice(1)}
            selected={priority === p}
            onPress={() => onChange('priority', priority === p ? null : p)}
          />
        ))}
      </View>
    </CollapsibleSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
