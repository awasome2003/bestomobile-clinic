import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Alert, TouchableOpacity, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorScheduleStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Button, Spinner } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { templateApi, ConsultationTemplate, CreateTemplatePayload } from '../../api/template.api';

type Props = NativeStackScreenProps<DoctorScheduleStackParamList, 'TemplateForm'>;

const CATEGORIES = [
  'surgery', 'orthodontic', 'prosthetic', 'endodontic',
  'periodontal', 'cosmetic', 'diagnostic', 'other',
];

interface DefaultPrescription {
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes: string;
}

const emptyPrescription = (): DefaultPrescription => ({
  medication: '', dosage: '', frequency: '', duration: '', notes: '',
});

export function TemplateFormScreen({ navigation, route }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const templateId = route.params?.templateId;
  const isEdit = !!templateId;

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('other');
  const [description, setDescription] = useState('');
  const [chiefComplaint, setCc] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [notes, setNotes] = useState('');
  const [followUpInstructions, setFollowUp] = useState('');
  const [prescriptions, setPrescriptions] = useState<DefaultPrescription[]>([]);

  useEffect(() => {
    if (!templateId) return;
    templateApi.get(templateId)
      .then((res) => {
        const t = res.data;
        setName(t.name || '');
        setCode(t.code || '');
        setCategory(t.category || 'other');
        setDescription(t.description || '');
        setCc(t.chiefComplaint || '');
        setDiagnosis(t.diagnosis || '');
        setTreatment(t.treatment || '');
        setTreatmentPlan(t.treatmentPlan || '');
        setNotes(t.notes || '');
        setFollowUp(t.followUpInstructions || '');
        if (t.defaultPrescriptions?.length) {
          setPrescriptions(
            t.defaultPrescriptions.map((p) => ({
              medication: p.medication || '',
              dosage: p.dosage || '',
              frequency: p.frequency || '',
              duration: p.duration || '',
              notes: p.notes || '',
            })),
          );
        }
      })
      .catch((err: any) => setError(err.message || 'Failed to load template'))
      .finally(() => setLoading(false));
  }, [templateId]);

  const addPrescription = () => setPrescriptions((prev) => [...prev, emptyPrescription()]);

  const updatePrescription = (index: number, field: keyof DefaultPrescription, value: string) => {
    setPrescriptions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removePrescription = (index: number) => {
    setPrescriptions((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    if (!name.trim()) { setError('Template name is required'); return false; }
    if (!code.trim()) { setError('Template code is required'); return false; }
    if (!category) { setError('Category is required'); return false; }
    return true;
  };

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setError('');
    setSubmitting(true);
    try {
      const validPrescriptions = prescriptions
        .filter((p) => p.medication.trim())
        .map((p) => ({
          medication: p.medication.trim(),
          dosage: p.dosage.trim() || undefined,
          frequency: p.frequency.trim() || undefined,
          duration: p.duration.trim() || undefined,
          notes: p.notes.trim() || undefined,
        }));

      const payload: CreateTemplatePayload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        category,
        description: description.trim() || undefined,
        chiefComplaint: chiefComplaint.trim() || undefined,
        diagnosis: diagnosis.trim() || undefined,
        treatment: treatment.trim() || undefined,
        treatmentPlan: treatmentPlan.trim() || undefined,
        notes: notes.trim() || undefined,
        followUpInstructions: followUpInstructions.trim() || undefined,
        defaultPrescriptions: validPrescriptions.length > 0 ? validPrescriptions : undefined,
      };

      if (isEdit && templateId) {
        await templateApi.update(templateId, payload);
      } else {
        await templateApi.create(payload);
      }

      Alert.alert('Success', `Template ${isEdit ? 'updated' : 'created'} successfully.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      setError(err.message || 'Failed to save template');
    } finally {
      setSubmitting(false);
    }
  }, [name, code, category, description, chiefComplaint, diagnosis, treatment, treatmentPlan, notes, followUpInstructions, prescriptions, isEdit, templateId, navigation]);

  if (loading) {
    return <SafeScreen><Spinner fullScreen /></SafeScreen>;
  }

  return (
    <SafeScreen>
      <Header title={isEdit ? 'Edit Template' : 'New Template'} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: s.md, paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
      >
        {error ? (
          <Text variant="bodySmall" color={colors.error} style={{ marginBottom: s.sm }}>
            {error}
          </Text>
        ) : null}

        {/* Basic Info */}
        <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 4 }}>
          Template Name *
        </Text>
        <View style={[styles.input, { borderColor: colors.borderLight, backgroundColor: colors.surface }]}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g., Root Canal Treatment"
            placeholderTextColor={colors.textTertiary}
            style={[styles.inputText, { color: colors.textPrimary }]}
          />
        </View>

        <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 4, marginTop: s.md }}>
          Code *
        </Text>
        <View style={[styles.input, { borderColor: colors.borderLight, backgroundColor: colors.surface }]}>
          <TextInput
            value={code}
            onChangeText={setCode}
            placeholder="e.g., RCT"
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="characters"
            style={[styles.inputText, { color: colors.textPrimary }]}
          />
        </View>

        {/* Category Selector */}
        <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 8, marginTop: s.md }}>
          Category *
        </Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: category === cat ? colors.primary : colors.surface,
                  borderColor: category === cat ? colors.primary : colors.borderLight,
                },
              ]}
              onPress={() => setCategory(cat)}
              activeOpacity={0.7}
            >
              <Text
                variant="caption"
                color={category === cat ? colors.textInverse : colors.textSecondary}
                style={{ textTransform: 'capitalize' }}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 4, marginTop: s.md }}>
          Description
        </Text>
        <View style={[styles.input, { borderColor: colors.borderLight, backgroundColor: colors.surface }]}>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Brief description..."
            placeholderTextColor={colors.textTertiary}
            multiline
            style={[styles.inputText, { color: colors.textPrimary, minHeight: 60 }]}
          />
        </View>

        {/* Clinical Fields */}
        <View style={[styles.sectionDivider, { borderBottomColor: colors.borderLight }]} />
        <Text variant="h4" color={colors.textPrimary} style={{ marginBottom: s.sm }}>
          Clinical Defaults
        </Text>

        {[
          { label: 'Chief Complaint', value: chiefComplaint, setter: setCc },
          { label: 'Diagnosis', value: diagnosis, setter: setDiagnosis },
          { label: 'Treatment', value: treatment, setter: setTreatment },
          { label: 'Treatment Plan', value: treatmentPlan, setter: setTreatmentPlan },
          { label: 'Notes', value: notes, setter: setNotes },
          { label: 'Follow-up Instructions', value: followUpInstructions, setter: setFollowUp },
        ].map((field) => (
          <View key={field.label} style={{ marginBottom: s.sm }}>
            <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 4 }}>
              {field.label}
            </Text>
            <View style={[styles.input, { borderColor: colors.borderLight, backgroundColor: colors.surface }]}>
              <TextInput
                value={field.value}
                onChangeText={field.setter}
                placeholder={`Enter ${field.label.toLowerCase()}...`}
                placeholderTextColor={colors.textTertiary}
                multiline
                style={[styles.inputText, { color: colors.textPrimary }]}
              />
            </View>
          </View>
        ))}

        {/* Default Prescriptions */}
        <View style={[styles.sectionDivider, { borderBottomColor: colors.borderLight }]} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: s.sm }}>
          <Text variant="h4" color={colors.textPrimary}>
            Default Prescriptions
          </Text>
          <TouchableOpacity onPress={addPrescription} activeOpacity={0.7}>
            <MaterialCommunityIcons name="plus-circle" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {prescriptions.map((rx, index) => (
          <View
            key={index}
            style={[styles.rxCard, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text variant="label" color={colors.primary}>#{index + 1}</Text>
              <TouchableOpacity onPress={() => removePrescription(index)}>
                <MaterialCommunityIcons name="close-circle-outline" size={18} color={colors.error} />
              </TouchableOpacity>
            </View>

            {[
              { label: 'Medication', field: 'medication' as keyof DefaultPrescription },
              { label: 'Dosage', field: 'dosage' as keyof DefaultPrescription },
              { label: 'Frequency', field: 'frequency' as keyof DefaultPrescription },
              { label: 'Duration', field: 'duration' as keyof DefaultPrescription },
              { label: 'Notes', field: 'notes' as keyof DefaultPrescription },
            ].map((item) => (
              <View key={item.field} style={{ marginBottom: 6 }}>
                <Text variant="caption" color={colors.textTertiary}>{item.label}</Text>
                <View style={[styles.input, { borderColor: colors.borderLight, backgroundColor: colors.surface }]}>
                  <TextInput
                    value={rx[item.field]}
                    onChangeText={(val) => updatePrescription(index, item.field, val)}
                    placeholder={item.label}
                    placeholderTextColor={colors.textTertiary}
                    style={[styles.inputText, { color: colors.textPrimary, fontSize: 13 }]}
                  />
                </View>
              </View>
            ))}
          </View>
        ))}

        <Button
          title={isEdit ? 'Update Template' : 'Create Template'}
          onPress={handleSubmit}
          loading={submitting}
          fullWidth
          style={{ marginTop: s.lg, borderRadius: r.full }}
          leftIcon={
            <MaterialCommunityIcons
              name={isEdit ? 'content-save-outline' : 'plus-circle-outline'}
              size={18}
              color={colors.textInverse}
            />
          }
        />
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inputText: {
    fontSize: 14,
    lineHeight: 20,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  sectionDivider: {
    borderBottomWidth: 1,
    marginVertical: 20,
  },
  rxCard: {
    padding: 12,
    marginBottom: 12,
  },
});
