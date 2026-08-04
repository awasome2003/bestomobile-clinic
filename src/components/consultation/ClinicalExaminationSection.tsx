import React from 'react';
import { CollapsibleSection } from '../ui/CollapsibleSection';
import { TextInput } from '../ui/TextInput';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  chiefComplaint: string;
  oralFindings: string;
  examination: string;
  onChange: (field: string, value: string) => void;
}

export function ClinicalExaminationSection({ chiefComplaint, oralFindings, examination, onChange }: Props) {
  const { colors } = useTheme();
  return (
    <CollapsibleSection
      title="Clinical Examination"
      icon="stethoscope"
      iconColor={colors.primary}
      iconBg={colors.primaryLight}
      defaultExpanded
    >
      <TextInput
        label="Chief Complaint *"
        placeholder="Patient's primary concern..."
        value={chiefComplaint}
        onChangeText={(v) => onChange('chiefComplaint', v)}
        multiline
        numberOfLines={3}
        style={{ minHeight: 72, textAlignVertical: 'top', marginBottom: 12 }}
      />
      <TextInput
        label="Intraoral Findings"
        placeholder="Observations inside the mouth..."
        value={oralFindings}
        onChangeText={(v) => onChange('oralFindings', v)}
        multiline
        numberOfLines={2}
        style={{ minHeight: 56, textAlignVertical: 'top', marginBottom: 12 }}
      />
      <TextInput
        label="Extraoral / Exam Notes"
        placeholder="External observations..."
        value={examination}
        onChangeText={(v) => onChange('examination', v)}
        multiline
        numberOfLines={2}
        style={{ minHeight: 56, textAlignVertical: 'top' }}
      />
    </CollapsibleSection>
  );
}
