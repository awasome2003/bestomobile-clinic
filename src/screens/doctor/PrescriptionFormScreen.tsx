import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, TouchableOpacity, Image,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorScheduleStackParamList } from '../../types/navigation';
import type { Medication, PatientProfile } from '../../types/models';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Button, RxUnderlineInput, Skeleton } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { shadows } from '../../theme/shadows';
import { useAuthStore } from '../../store/auth.store';
import { useDoctorStore } from '../../store/doctor.store';
import { useClinicInfo } from '../../hooks/useClinicInfo';
import { doctorApi } from '../../api/doctor.api';
import { resolveMediaUrl } from '../../utils/media';
import { stripDrPrefix } from '../../utils/doctorName';

type Props = NativeStackScreenProps<DoctorScheduleStackParamList, 'PrescriptionForm'>;

const emptyMedication = (): Medication => ({
  name: '', dosage: '', frequency: '', duration: '', instructions: '',
});

function calculateAge(dob?: string): string {
  if (!dob) return '--';
  const diff = Date.now() - new Date(dob).getTime();
  return `${Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000))} yrs`;
}

function formatToday(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function parseValidUntil(input: string): string | undefined {
  if (!input.trim()) return undefined;
  const match = input.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return undefined;
  const [, dd, mm, yyyy] = match;
  return new Date(`${yyyy}-${mm}-${dd}`).toISOString();
}

export function PrescriptionFormScreen({ navigation, route }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const { patientId, appointmentId, prescriptionId } = route.params;
  const isEditMode = !!prescriptionId;
  const user = useAuthStore((st) => st.user);
  const activeConsultation = useDoctorStore((st) => st.activeConsultation);
  const { clinic, loading: clinicLoading } = useClinicInfo();

  // Patient info fetch
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [patientLoading, setPatientLoading] = useState(true);
  const [prefilling, setPrefilling] = useState(isEditMode);

  useEffect(() => {
    doctorApi.getPatient(patientId)
      .then((res) => setPatient(res.data))
      .catch(() => {})
      .finally(() => setPatientLoading(false));
  }, [patientId]);

  // Form state
  const [diagnosis, setDiagnosis] = useState(activeConsultation?.diagnosis || '');
  const [medications, setMedications] = useState<Medication[]>([emptyMedication()]);
  const [notes, setNotes] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Edit mode: fetch existing prescription and pre-fill
  useEffect(() => {
    if (!prescriptionId) return;
    doctorApi.getPrescription(prescriptionId)
      .then((res) => {
        const rx = res.data;
        setDiagnosis(rx.diagnosis || '');
        if (rx.medications?.length) setMedications(rx.medications);
        setNotes(rx.notes || '');
        if (rx.validUntil) {
          const d = new Date(rx.validUntil);
          const dd = String(d.getDate()).padStart(2, '0');
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          setValidUntil(`${dd}/${mm}/${d.getFullYear()}`);
        }
      })
      .catch(() => {})
      .finally(() => setPrefilling(false));
  }, [prescriptionId]);

  const updateMedication = (index: number, field: keyof Medication, value: string) => {
    setMedications((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addMedication = () => setMedications((prev) => [...prev, emptyMedication()]);

  const removeMedication = (index: number) => {
    if (medications.length <= 1) return;
    setMedications((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    if (!diagnosis.trim()) { setError('Diagnosis is required'); return false; }
    const validMeds = medications.filter((m) => m.name.trim());
    if (validMeds.length === 0) { setError('At least one medication is required'); return false; }
    for (const med of validMeds) {
      if (!med.dosage.trim() || !med.frequency.trim() || !med.duration.trim()) {
        setError('Please fill dosage, frequency, and duration for all medications');
        return false;
      }
    }
    if (validUntil.trim() && !parseValidUntil(validUntil)) {
      setError('Valid Until must be in DD/MM/YYYY format');
      return false;
    }
    return true;
  };

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setError('');
    setSubmitting(true);
    try {
      const validMeds = medications.filter((m) => m.name.trim());

      if (isEditMode && prescriptionId) {
        await doctorApi.updatePrescription(prescriptionId, {
          diagnosis: diagnosis.trim(),
          medications: validMeds,
          notes: notes.trim() || undefined,
          validUntil: parseValidUntil(validUntil),
        });
      } else {
        await doctorApi.createPrescription({
          patient: patientId,
          appointment: appointmentId,
          diagnosis: diagnosis.trim(),
          medications: validMeds,
          notes: notes.trim() || undefined,
          validUntil: parseValidUntil(validUntil),
        });
      }

      if (activeConsultation?._id && !isEditMode) {
        await doctorApi.updateConsultation(activeConsultation._id, { diagnosis });
      }

      Alert.alert('Success', `Prescription has been ${isEditMode ? 'updated' : 'saved'}.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      setError(err.message || `Failed to ${isEditMode ? 'update' : 'save'} prescription`);
    } finally {
      setSubmitting(false);
    }
  }, [diagnosis, medications, notes, validUntil, patientId, appointmentId, prescriptionId, isEditMode, activeConsultation, navigation]);

  // Build address string
  const addr = clinic?.address;
  const addressLine = [addr?.street, addr?.city, addr?.state, addr?.zipCode]
    .filter(Boolean).join(', ');
  const clinicContact = [clinic?.phone, clinic?.email].filter(Boolean).join('  |  ');

  const genderLabel: Record<string, string> = {
    male: 'M', female: 'F', other: 'O', prefer_not_to_say: '--',
  };

  return (
    <SafeScreen noPadding>
      <Header title={isEditMode ? 'Edit Prescription' : 'Write Prescription'} />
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

        {/* ═══ THE PRESCRIPTION PAPER ═══ */}
        <View style={[styles.paper, { backgroundColor: colors.surface, ...shadows.lg }]}>

          {/* ── Clinic Header (Gradient Band) ── */}
          <LinearGradient
            colors={[colors.primary, colors.primaryPressed]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.clinicHeader}
          >
            <View style={styles.clinicHeaderContent}>
              {clinic?.logo ? (
                <Image
                  source={{ uri: resolveMediaUrl(clinic.logo) }}
                  style={styles.clinicLogo}
                  resizeMode="contain"
                />
              ) : null}
              <View style={{ flex: 1 }}>
                {clinicLoading ? (
                  <Skeleton width={180} height={20} radius={4} />
                ) : (
                  <>
                    <Text
                      variant="h3"
                      color="#ffffff"
                      style={{ letterSpacing: 0.5 }}
                    >
                      {clinic?.name || 'Clinic'}
                    </Text>
                    {addressLine ? (
                      <Text variant="caption" color="rgba(255,255,255,0.85)" style={{ marginTop: 2 }}>
                        {addressLine}
                      </Text>
                    ) : null}
                    {clinicContact ? (
                      <Text variant="caption" color="rgba(255,255,255,0.75)" style={{ marginTop: 1 }}>
                        {clinicContact}
                      </Text>
                    ) : null}
                  </>
                )}
              </View>
            </View>
          </LinearGradient>

          {/* ── Doctor Info Bar ── */}
          <View style={[styles.doctorBar, { backgroundColor: colors.primaryLight }]}>
            <View style={{ flex: 1 }}>
              <Text variant="label" color={colors.primaryText}>
                Dr. {stripDrPrefix(user?.name) || 'Doctor'}
              </Text>
              {user?.specialization ? (
                <Text variant="caption" color={colors.primaryText} style={{ marginTop: 1 }}>
                  {user.specialization}
                </Text>
              ) : null}
            </View>
            {user?.licenseNumber ? (
              <Text variant="caption" color={colors.primaryText}>
                Reg: {user.licenseNumber}
              </Text>
            ) : null}
          </View>

          {/* ── Divider ── */}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* ── Patient Info + Date ── */}
          <View style={[styles.patientRow, { paddingHorizontal: s.md }]}>
            <View style={{ flex: 1 }}>
              {patientLoading ? (
                <Skeleton width={150} height={16} radius={4} />
              ) : (
                <>
                  <Text variant="label">
                    Patient: {patient?.name || '--'}
                  </Text>
                  <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                    ID: {patient?.patientId || '--'}{'   '}
                    Age: {calculateAge(patient?.dateOfBirth)}{'   '}
                    {genderLabel[patient?.gender || ''] || '--'}
                  </Text>
                </>
              )}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="caption" color={colors.textTertiary}>Date</Text>
              <Text variant="label">{formatToday()}</Text>
            </View>
          </View>

          {/* ── Divider ── */}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* ── Diagnosis Section ── */}
          <View style={{ paddingHorizontal: s.md, paddingTop: s.md }}>
            <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 4 }}>
              Chief Complaint / Diagnosis:
            </Text>
            <RxUnderlineInput
              value={diagnosis}
              onChangeText={setDiagnosis}
              placeholder="Enter diagnosis..."
              multiline
              fontSize={15}
              fontWeight="medium"
              style={{ minHeight: 40 }}
            />
          </View>

          {/* ── Rx Symbol + Medications ── */}
          <View style={{ paddingHorizontal: s.md, paddingTop: s.md }}>
            <Text style={[styles.rxSymbol, { color: colors.primary }]}>
              {'\u211E'}
            </Text>

            {medications.map((med, index) => (
              <View key={index} style={{ marginBottom: 4 }}>
                {/* Med number + remove */}
                <View style={styles.medHeaderRow}>
                  <Text variant="label" color={colors.primary} style={{ fontSize: 15 }}>
                    {index + 1}.
                  </Text>
                  {medications.length > 1 && (
                    <TouchableOpacity
                      onPress={() => removeMedication(index)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <MaterialCommunityIcons
                        name="close-circle-outline"
                        size={18}
                        color={colors.error}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Medication name */}
                <View style={{ marginLeft: 20 }}>
                  <RxUnderlineInput
                    value={med.name}
                    onChangeText={(val) => updateMedication(index, 'name', val)}
                    placeholder="Medication name"
                    fontWeight="medium"
                    fontSize={14}
                  />

                  {/* Dosage | Frequency | Duration */}
                  <View style={styles.threeCol}>
                    <View style={{ flex: 1 }}>
                      <RxUnderlineInput
                        label="Dosage"
                        value={med.dosage}
                        onChangeText={(val) => updateMedication(index, 'dosage', val)}
                        placeholder="e.g., 500mg"
                        fontSize={13}
                      />
                    </View>
                    <View style={{ width: 8 }} />
                    <View style={{ flex: 1 }}>
                      <RxUnderlineInput
                        label="Frequency"
                        value={med.frequency}
                        onChangeText={(val) => updateMedication(index, 'frequency', val)}
                        placeholder="e.g., Twice daily"
                        fontSize={13}
                      />
                    </View>
                    <View style={{ width: 8 }} />
                    <View style={{ flex: 1 }}>
                      <RxUnderlineInput
                        label="Duration"
                        value={med.duration}
                        onChangeText={(val) => updateMedication(index, 'duration', val)}
                        placeholder="e.g., 7 days"
                        fontSize={13}
                      />
                    </View>
                  </View>

                  {/* Instructions */}
                  <RxUnderlineInput
                    label="Instructions"
                    value={med.instructions || ''}
                    onChangeText={(val) => updateMedication(index, 'instructions', val)}
                    placeholder="e.g., After meals"
                    fontSize={13}
                  />
                </View>

                {/* Dashed separator between medications */}
                {index < medications.length - 1 && (
                  <View style={[styles.dashedSeparator, { borderBottomColor: colors.borderLight }]} />
                )}
              </View>
            ))}

            {/* Add Medication */}
            <TouchableOpacity
              onPress={addMedication}
              style={styles.addMedButton}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="plus-circle-outline" size={18} color={colors.primary} />
              <Text variant="label" color={colors.primary} style={{ marginLeft: 6 }}>
                Add Medication
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── Notes Section ── */}
          <View style={{ paddingHorizontal: s.md, paddingTop: s.sm }}>
            <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 4 }}>
              Instructions to Patient:
            </Text>
            <RxUnderlineInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Special instructions, warnings..."
              multiline
              style={{ minHeight: 36 }}
            />
          </View>

          {/* ── Valid Until ── */}
          <View style={[styles.validUntilRow, { paddingHorizontal: s.md }]}>
            <MaterialCommunityIcons name="calendar-clock" size={16} color={colors.textTertiary} />
            <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4, marginRight: 4 }}>
              Valid Until:
            </Text>
            <RxUnderlineInput
              value={validUntil}
              onChangeText={setValidUntil}
              placeholder="DD/MM/YYYY"
              keyboardType="numeric"
              fontSize={12}
              style={{ flex: 1, marginBottom: 0 }}
            />
          </View>

          {/* ── Signature Area ── */}
          <View style={styles.signatureArea}>
            <View style={[styles.signatureLine, { borderBottomColor: colors.textTertiary }]} />
            <Text variant="label" style={{ textAlign: 'right', marginTop: 4 }}>
              Dr. {stripDrPrefix(user?.name)}
            </Text>
            {user?.specialization ? (
              <Text variant="caption" color={colors.textSecondary} style={{ textAlign: 'right' }}>
                {user.specialization}
              </Text>
            ) : null}
            {user?.licenseNumber ? (
              <Text variant="caption" color={colors.textSecondary} style={{ textAlign: 'right' }}>
                Reg. No: {user.licenseNumber}
              </Text>
            ) : null}
          </View>
        </View>

        {/* ═══ SAVE BUTTON (outside the paper) ═══ */}
        <Button
          title={isEditMode ? 'Update Prescription' : 'Save Prescription'}
          onPress={handleSubmit}
          loading={submitting || prefilling}
          fullWidth
          style={{ marginTop: s.lg, borderRadius: r.full }}
          leftIcon={
            <MaterialCommunityIcons name={isEditMode ? 'pencil-outline' : 'content-save-outline'} size={18} color={colors.textInverse} />
          }
        />
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  paper: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  clinicHeader: {
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  clinicHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clinicLogo: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  doctorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  divider: {
    height: 1,
  },
  patientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  rxSymbol: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  medHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  threeCol: {
    flexDirection: 'row',
  },
  dashedSeparator: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    marginVertical: 12,
  },
  addMedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  validUntilRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },
  signatureArea: {
    alignItems: 'flex-end',
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  signatureLine: {
    width: 160,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
  },
});
