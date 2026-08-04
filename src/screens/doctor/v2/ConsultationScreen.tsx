import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Alert, TouchableOpacity, FlatList } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format, addDays } from 'date-fns';
import { launchImageLibrary } from 'react-native-image-picker';
import type { DoctorScheduleStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { StickyPatientBanner } from '../../../components/doctor/StickyPatientBanner';
import { CollapsibleSection } from '../../../components/ui/CollapsibleSection';
import {
  Text, Button, Spinner, ErrorState, Modal, Chip, IconContainer,
} from '../../../components/ui';
import { FloatingActionButton } from '../../../components/ui/FloatingActionButton';
import { useTheme } from '../../../theme/ThemeContext';
import { useDoctorStore } from '../../../store/doctor.store';
import { doctorApi } from '../../../api/doctor.api';
import { useConsultationForm } from '../../../hooks/useConsultationForm';

// Section Components
import { ClinicalExaminationSection } from '../../../components/consultation/ClinicalExaminationSection';
import { AssessmentDiagnosisSection } from '../../../components/consultation/AssessmentDiagnosisSection';
import { TreatmentPlanSection } from '../../../components/consultation/TreatmentPlanSection';
import { FDIDentalChart } from '../../../components/consultation/FDIDentalChart';
import { RxPadSection } from '../../../components/consultation/RxPadSection';
import { AttachmentsSection } from '../../../components/consultation/AttachmentsSection';
import { CareTaskEditor } from '../../../components/consultation/CareTaskEditor';
import { SignaturePad } from '../../../components/consultation/SignaturePad';
import { TemplateSelectorSheet } from '../../../components/consultation/TemplateSelectorSheet';

type Props = NativeStackScreenProps<DoctorScheduleStackParamList, 'Consultation'>;

export function ConsultationScreen({ navigation, route }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const { appointmentId, patientId } = route.params;
  const { activeConsultation, setActiveConsultation } = useDoctorStore();

  // ── Core State ──
  const [patient, setPatient] = useState<any>(null);
  const [doctor, setDoctor] = useState<any>(null);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState('');

  // ── Attachments ──
  const [attachments, setAttachments] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  // ── Template Selector ──
  const [templateOpen, setTemplateOpen] = useState(false);

  // ── Follow-up Modal ──
  const [followUpVisible, setFollowUpVisible] = useState(false);
  const [followUpDate, setFollowUpDate] = useState<Date | null>(null);
  const [followUpTime, setFollowUpTime] = useState<string | null>(null);
  const [followUpReason, setFollowUpReason] = useState('');
  const [schedulingFollowUp, setSchedulingFollowUp] = useState(false);

  // ── Form Hook ──
  const { state, dispatch, isSaving, lastSavedAt, saveNow, loadExisting } = useConsultationForm(consultationId);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  // ── Follow-up date/time data ──
  const followUpDates = useMemo(() => {
    const arr: Date[] = [];
    for (let i = 1; i <= 30; i++) arr.push(addDays(new Date(), i));
    return arr;
  }, []);

  const timeSlots = useMemo(() => {
    const slots: string[] = [];
    for (let h = 9; h < 18; h++) {
      slots.push(`${h.toString().padStart(2, '0')}:00`);
      slots.push(`${h.toString().padStart(2, '0')}:30`);
    }
    return slots;
  }, []);

  // ── Fetch patient & doctor info ──
  useEffect(() => {
    doctorApi.getPatient(patientId).then((res) => setPatient(res.data)).catch(() => {});
    doctorApi.getProfile().then((res) => setDoctor(res.data)).catch(() => {});
  }, [patientId]);

  // ── Hydrate from activeConsultation ──
  useEffect(() => {
    if (activeConsultation) {
      setConsultationId(activeConsultation._id);
      setStarted(true);
      loadExisting(activeConsultation);
    }
  }, [activeConsultation, loadExisting]);

  // ── Fetch attachments ──
  useEffect(() => {
    if (consultationId) {
      doctorApi.listAttachments(consultationId).then((res) => setAttachments(res.data || [])).catch(() => {});
    }
  }, [consultationId]);

  // ── Start Consultation ──
  const handleStart = useCallback(async () => {
    setStarting(true);
    setError('');
    try {
      const res = await doctorApi.startConsultation({ patient: patientId, appointmentId, notes: '' });
      setConsultationId(res.data._id);
      setActiveConsultation(res.data);
      setStarted(true);
    } catch (err: any) {
      setError(err.message || 'Failed to start consultation');
    } finally {
      setStarting(false);
    }
  }, [patientId, appointmentId, setActiveConsultation]);

  // ── Save Draft ──
  const handleSave = useCallback(async () => {
    if (!consultationId) return;
    try {
      await saveNow();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save');
    }
  }, [consultationId, saveNow]);

  // ── Complete Consultation ──
  const handleComplete = useCallback(async () => {
    if (!consultationId) return;

    const hasChiefComplaint = state.chiefComplaint.trim().length > 0;
    const hasTeeth = state.teeth.length > 0;
    if (!hasChiefComplaint && !hasTeeth) {
      Alert.alert('Incomplete', 'Please fill in the Chief Complaint or mark teeth in the dental chart.');
      return;
    }
    if (!state.diagnosis.trim()) {
      Alert.alert('Incomplete', 'Please enter a diagnosis before completing.');
      return;
    }
    if (!state.doctorSignature) {
      Alert.alert('Signature Required', 'Please provide your digital signature to complete the consultation.');
      return;
    }

    Alert.alert('Complete Consultation', 'This will finalize the consultation and generate prescriptions. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete', style: 'destructive',
        onPress: async () => {
          setCompleting(true);
          try {
            await saveNow();
            await doctorApi.completeConsultation(consultationId, {
              doctorSignature: { dataUrl: state.doctorSignature },
              reminderConfig: state.reminderConfig,
            });
            setActiveConsultation(null);
            navigation.goBack();
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to complete');
          } finally {
            setCompleting(false);
          }
        },
      },
    ]);
  }, [consultationId, state, saveNow, setActiveConsultation, navigation]);

  // ── Upload Attachment ──
  const handleUploadAttachment = useCallback(async () => {
    if (!consultationId) return;
    try {
      const result = await launchImageLibrary({ mediaType: 'mixed', includeBase64: true, quality: 0.8 });
      if (result.didCancel || !result.assets?.length) return;
      const asset = result.assets[0];
      if (!asset.base64 || !asset.type) return;
      setUploading(true);
      await doctorApi.uploadAttachment({ treatmentId: consultationId, file: asset.base64, type: asset.type });
      const res = await doctorApi.listAttachments(consultationId);
      setAttachments(res.data || []);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to upload');
    } finally {
      setUploading(false);
    }
  }, [consultationId]);

  // ── Schedule Follow-up ──
  const handleScheduleFollowUp = useCallback(async () => {
    if (!followUpDate || !followUpTime || !consultationId) return;
    setSchedulingFollowUp(true);
    try {
      const dateStr = format(followUpDate, 'yyyy-MM-dd');
      await doctorApi.createFollowUp({
        treatmentId: consultationId,
        followUpDate: new Date(`${dateStr}T${followUpTime}:00`).toISOString(),
        message: followUpReason.trim() || 'Follow-up consultation',
      });
      setFollowUpVisible(false);
      setFollowUpDate(null);
      setFollowUpTime(null);
      setFollowUpReason('');
      dispatch({ type: 'SET_FIELD', field: 'followUpDate', value: format(followUpDate, 'dd/MM/yyyy') });
      Alert.alert('Success', 'Follow-up scheduled.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to schedule follow-up');
    } finally {
      setSchedulingFollowUp(false);
    }
  }, [consultationId, followUpDate, followUpTime, followUpReason, dispatch]);

  // ── Form field change handler ──
  const handleFieldChange = useCallback((field: string, value: any) => {
    dispatch({ type: 'SET_FIELD', field: field as any, value });
  }, [dispatch]);

  // ── Not started ──
  if (!started) {
    return (
      <SafeScreen noPadding>
        <CollapsibleHeader scrollY={scrollY} title="Consultation" showBack />
        <View style={styles.center}>
          {error ? (
            <ErrorState error={error} onRetry={handleStart} />
          ) : (
            <>
              <IconContainer icon="stethoscope" color={colors.primary} bgColor={colors.primaryLight} size="lg" />
              <Text variant="h3" align="center" style={{ marginTop: 16 }}>Ready to begin?</Text>
              <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 8, paddingHorizontal: 32 }}>
                Start the consultation to record diagnosis, treatment, prescriptions, and more.
              </Text>
              <Button title="Start Consultation" onPress={handleStart} loading={starting} style={{ marginTop: 24 }} />
            </>
          )}
        </View>
      </SafeScreen>
    );
  }

  // ── Main Consultation Form ──
  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Consultation" showBack />

      {/* Sticky Patient Banner */}
      {patient && (
        <StickyPatientBanner
          patient={{
            name: patient.name,
            age: patient.dateOfBirth ? Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / 31557600000) : undefined,
            gender: patient.gender,
            allergies: patient.medicalHistory?.allergies,
            avatar: patient.avatar,
          }}
          onViewRecord={() => {
            const parent = navigation.getParent();
            if (parent) parent.navigate('PatientsTab', { screen: 'PatientRecord', params: { patientId } });
          }}
        />
      )}

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        {error ? <Text variant="bodySmall" color={colors.error} style={{ marginBottom: 12 }}>{error}</Text> : null}

        {/* 1. Clinical Examination */}
        <ClinicalExaminationSection
          chiefComplaint={state.chiefComplaint}
          oralFindings={state.oralFindings}
          examination={state.examination}
          onChange={handleFieldChange}
        />

        {/* 2. Assessment & Diagnosis */}
        <AssessmentDiagnosisSection
          diagnosis={state.diagnosis}
          severity={state.severity}
          assessmentNotes={state.assessmentNotes}
          onChange={handleFieldChange}
        />

        {/* 3. Treatment Plan */}
        <TreatmentPlanSection
          treatmentPlan={state.treatmentPlan}
          procedure={state.procedure}
          estimatedCost={state.estimatedCost}
          followUpInstructions={state.followUpInstructions}
          followUpDate={state.followUpDate}
          visitType={state.visitType}
          priority={state.priority}
          onChange={handleFieldChange}
          onScheduleFollowUp={() => setFollowUpVisible(true)}
        />

        {/* 4. FDI Dental Chart */}
        <CollapsibleSection
          title="FDI Dental Chart"
          icon="tooth-outline"
          iconColor={colors.primary}
          iconBg={colors.primaryLight}
          badge={state.teeth.length || undefined}
        >
          <FDIDentalChart
            teeth={state.teeth}
            onToothPress={(num) => dispatch({ type: 'TOGGLE_TOOTH', toothNum: num })}
          />
        </CollapsibleSection>

        {/* 5. Rx Pad */}
        <RxPadSection
          prescriptions={state.prescription}
          reminderConfig={state.reminderConfig}
          onPrescriptionsChange={(meds) => dispatch({ type: 'SET_PRESCRIPTIONS', prescription: meds })}
          onReminderToggle={(idx, enabled) => {
            const existing = state.reminderConfig.medications?.[idx];
            dispatch({ type: 'SET_REMINDER', index: idx, enabled, customTimes: existing?.customTimes || [] });
          }}
          onTimeChange={(idx, times) => {
            const existing = state.reminderConfig.medications?.[idx];
            dispatch({ type: 'SET_REMINDER', index: idx, enabled: existing?.enabled !== false, customTimes: times });
          }}
        />

        {/* 6. Attachments */}
        <AttachmentsSection
          attachments={attachments}
          uploading={uploading}
          onUpload={handleUploadAttachment}
        />

        {/* 7. Post-Care Protocols */}
        <CollapsibleSection
          title="Post-Care Protocols"
          icon="clipboard-check-outline"
          iconColor={colors.success}
          iconBg={colors.successLight}
          badge={state.careTasks.length || undefined}
        >
          <CareTaskEditor
            tasks={state.careTasks}
            onTasksChange={(tasks) => dispatch({ type: 'SET_CARE_TASKS', careTasks: tasks })}
          />
        </CollapsibleSection>

        {/* 8. Authorization */}
        <CollapsibleSection
          title="Authorization"
          icon="shield-check-outline"
          iconColor={colors.primary}
          iconBg={colors.primaryLight}
        >
          <SignaturePad
            value={state.doctorSignature}
            onChange={(v) => dispatch({ type: 'SET_SIGNATURE', dataUrl: v })}
            doctorName={doctor?.name}
            doctorSpecialization={doctor?.specialization}
          />
          <View style={{ marginTop: 16 }}>
            <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Patient Consent</Text>
            <View style={styles.chipRow}>
              {['Verbal consent given', 'Written consent obtained', 'Consent declined'].map((opt) => (
                <Chip
                  key={opt}
                  label={opt}
                  selected={state.patientConsent === opt}
                  onPress={() => handleFieldChange('patientConsent', state.patientConsent === opt ? '' : opt)}
                />
              ))}
            </View>
          </View>
        </CollapsibleSection>

        {/* Auto-save indicator */}
        <View style={styles.autoSaveBar}>
          {isSaving ? (
            <View style={styles.autoSaveRow}>
              <Spinner size="small" />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 6 }}>Saving...</Text>
            </View>
          ) : lastSavedAt ? (
            <View style={styles.autoSaveRow}>
              <MaterialCommunityIcons name="check-circle-outline" size={14} color={colors.success} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                Saved at {format(lastSavedAt, 'h:mm a')}
              </Text>
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>

      {/* Sticky Bottom Action Bar */}
      <View style={[styles.bottomBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <Button
          title="Save Draft"
          variant="outline"
          onPress={handleSave}
          loading={isSaving}
          style={{ flex: 1, marginRight: 8, borderRadius: r.full }}
          leftIcon={<MaterialCommunityIcons name="content-save-outline" size={18} color={colors.primary} />}
        />
        <Button
          title="Complete"
          variant="primary"
          onPress={handleComplete}
          loading={completing}
          style={{ flex: 1, borderRadius: r.full }}
          leftIcon={<MaterialCommunityIcons name="check-circle-outline" size={18} color={colors.textInverse} />}
        />
      </View>

      {/* Template FAB */}
      <FloatingActionButton
        icon="file-document-multiple-outline"
        onPress={() => setTemplateOpen(true)}
        style={{ bottom: 80 }}
      />

      {/* Template Selector */}
      <TemplateSelectorSheet
        isOpen={templateOpen}
        onClose={() => setTemplateOpen(false)}
        onApply={(template) => dispatch({ type: 'APPLY_TEMPLATE', template })}
      />

      {/* Follow-up Modal */}
      <Modal visible={followUpVisible} onDismiss={() => setFollowUpVisible(false)} title="Schedule Follow-up">
        <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: 12 }}>Select a date and time for the follow-up visit.</Text>
        <Text variant="label" style={{ marginBottom: 8 }}>Date</Text>
        <FlatList
          horizontal
          data={followUpDates}
          keyExtractor={(_, i) => i.toString()}
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16, maxHeight: 56 }}
          renderItem={({ item: d }) => (
            <Chip
              label={format(d, 'EEE d MMM')}
              selected={followUpDate !== null && format(followUpDate, 'yyyy-MM-dd') === format(d, 'yyyy-MM-dd')}
              onPress={() => setFollowUpDate(d)}
            />
          )}
        />
        <Text variant="label" style={{ marginBottom: 8 }}>Time</Text>
        <View style={styles.timeGrid}>
          {timeSlots.map((slot) => (
            <TouchableOpacity
              key={slot}
              onPress={() => setFollowUpTime(slot)}
              style={[styles.timeSlot, {
                backgroundColor: followUpTime === slot ? colors.primary : colors.backgroundSecondary,
                borderRadius: 8,
              }]}
            >
              <Text variant="caption" color={followUpTime === slot ? '#fff' : colors.textPrimary}>{slot}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.modalActions}>
          <Button title="Cancel" variant="ghost" onPress={() => setFollowUpVisible(false)} style={{ flex: 1, marginRight: 8 }} />
          <Button title="Schedule" onPress={handleScheduleFollowUp} loading={schedulingFollowUp} disabled={!followUpDate || !followUpTime} style={{ flex: 1 }} />
        </View>
      </Modal>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  autoSaveBar: { alignItems: 'center', paddingVertical: 8, marginTop: 4 },
  autoSaveRow: { flexDirection: 'row', alignItems: 'center' },
  bottomBar: {
    flexDirection: 'row',
    padding: 12,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeSlot: { paddingHorizontal: 12, paddingVertical: 8 },
  modalActions: { flexDirection: 'row', marginTop: 16 },
});
