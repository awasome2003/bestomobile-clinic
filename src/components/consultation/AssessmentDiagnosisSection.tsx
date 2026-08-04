import React from 'react';
import { View, StyleSheet } from 'react-native';
import { CollapsibleSection } from '../ui/CollapsibleSection';
import { TextInput } from '../ui/TextInput';
import { Chip } from '../ui/Chip';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';

const SEVERITY_OPTIONS = ['mild', 'moderate', 'severe'] as const;

interface Props {
  diagnosis: string;
  severity: 'mild' | 'moderate' | 'severe' | null;
  assessmentNotes: string;
  onChange: (field: string, value: any) => void;
}

export function AssessmentDiagnosisSection({ diagnosis, severity, assessmentNotes, onChange }: Props) {
  const { colors } = useTheme();
  return (
    <CollapsibleSection
      title="Assessment & Diagnosis"
      icon="clipboard-pulse-outline"
      iconColor={colors.info}
      iconBg={colors.infoLight}
      defaultExpanded
    >
      <TextInput
        label="Primary Diagnosis *"
        placeholder="Main diagnosis and differentials..."
        value={diagnosis}
        onChangeText={(v) => onChange('diagnosis', v)}
        multiline
        numberOfLines={3}
        style={{ minHeight: 72, textAlignVertical: 'top', marginBottom: 12 }}
      />
      <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Severity Grade</Text>
      <View style={styles.chipRow}>
        {SEVERITY_OPTIONS.map((s) => (
          <Chip
            key={s}
            label={s.charAt(0).toUpperCase() + s.slice(1)}
            selected={severity === s}
            onPress={() => onChange('severity', severity === s ? null : s)}
          />
        ))}
      </View>
      <TextInput
        label="Assessment Notes"
        placeholder="Additional clinical notes..."
        value={assessmentNotes}
        onChangeText={(v) => onChange('assessmentNotes', v)}
        style={{ marginTop: 12 }}
      />
    </CollapsibleSection>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
