import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { ToothEntry, PrescriptionEntry, CareTaskEntry, Consultation } from '../types/models';
import type { ConsultationTemplate } from '../api/template.api';
import { doctorApi } from '../api/doctor.api';

// ── Form State ──────────────────────────────────────────────────────────────

export interface ConsultationFormState {
  // Clinical Examination
  chiefComplaint: string;
  oralFindings: string;
  examination: string;
  // Assessment & Diagnosis
  diagnosis: string;
  severity: 'mild' | 'moderate' | 'severe' | null;
  assessmentNotes: string;
  // Treatment
  treatment: string;
  treatmentPlan: string;
  procedure: string;
  estimatedCost: string;
  followUpInstructions: string;
  followUpDate: string;
  visitType: string;
  priority: 'immediate' | 'urgent' | 'routine' | null;
  // Dental Chart
  teeth: ToothEntry[];
  // Rx Pad
  prescription: PrescriptionEntry[];
  // Care Tasks
  careTasks: CareTaskEntry[];
  // Signature & Consent
  doctorSignature: string;
  patientConsent: string;
  // Notes
  notes: string;
  // Reminder Config
  reminderConfig: ReminderConfig;
}

export interface ReminderConfig {
  medications?: Record<number, { enabled: boolean; customTimes: string[] }>;
}

const INITIAL_STATE: ConsultationFormState = {
  chiefComplaint: '',
  oralFindings: '',
  examination: '',
  diagnosis: '',
  severity: null,
  assessmentNotes: '',
  treatment: '',
  treatmentPlan: '',
  procedure: '',
  estimatedCost: '',
  followUpInstructions: '',
  followUpDate: '',
  visitType: '',
  priority: null,
  teeth: [],
  prescription: [],
  careTasks: [],
  doctorSignature: '',
  patientConsent: '',
  notes: '',
  reminderConfig: {},
};

// ── Tooth Condition Cycle ───────────────────────────────────────────────────

const CONDITIONS = ['cavity', 'filling', 'pain', 'missing'] as const;

function cycleToothCondition(teeth: ToothEntry[], toothNum: number): ToothEntry[] {
  const existing = teeth.find((t) => t.tooth === toothNum);
  if (!existing) {
    return [...teeth, { tooth: toothNum, conditions: ['cavity'] }];
  }
  const current = existing.conditions[0] || 'cavity';
  const idx = CONDITIONS.indexOf(current as typeof CONDITIONS[number]);
  if (idx === CONDITIONS.length - 1) {
    // Remove tooth (cycle back to unmarked)
    return teeth.filter((t) => t.tooth !== toothNum);
  }
  const next = CONDITIONS[idx + 1];
  return teeth.map((t) => (t.tooth === toothNum ? { ...t, conditions: [next] } : t));
}

// ── Reducer Actions ─────────────────────────────────────────────────────────

export type ConsultationFormAction =
  | { type: 'SET_FIELD'; field: keyof ConsultationFormState; value: any }
  | { type: 'TOGGLE_TOOTH'; toothNum: number }
  | { type: 'SET_PRESCRIPTIONS'; prescription: PrescriptionEntry[] }
  | { type: 'SET_CARE_TASKS'; careTasks: CareTaskEntry[] }
  | { type: 'SET_REMINDER'; index: number; enabled: boolean; customTimes: string[] }
  | { type: 'SET_SIGNATURE'; dataUrl: string }
  | { type: 'APPLY_TEMPLATE'; template: ConsultationTemplate }
  | { type: 'LOAD_EXISTING'; data: Partial<ConsultationFormState> }
  | { type: 'RESET' };

function formReducer(state: ConsultationFormState, action: ConsultationFormAction): ConsultationFormState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };

    case 'TOGGLE_TOOTH':
      return { ...state, teeth: cycleToothCondition(state.teeth, action.toothNum) };

    case 'SET_PRESCRIPTIONS':
      return { ...state, prescription: action.prescription };

    case 'SET_CARE_TASKS':
      return { ...state, careTasks: action.careTasks };

    case 'SET_REMINDER': {
      const meds = { ...(state.reminderConfig.medications || {}) };
      meds[action.index] = { enabled: action.enabled, customTimes: action.customTimes };
      return { ...state, reminderConfig: { ...state.reminderConfig, medications: meds } };
    }

    case 'SET_SIGNATURE':
      return { ...state, doctorSignature: action.dataUrl };

    case 'APPLY_TEMPLATE': {
      const t = action.template;
      const merged = { ...state };
      if (t.chiefComplaint) merged.chiefComplaint = t.chiefComplaint;
      if (t.diagnosis) merged.diagnosis = t.diagnosis;
      if (t.treatment) merged.treatment = t.treatment;
      if (t.treatmentPlan) merged.treatmentPlan = t.treatmentPlan;
      if (t.notes) merged.notes = t.notes;
      if (t.followUpInstructions) merged.followUpInstructions = t.followUpInstructions;
      if (t.defaultProcedure) merged.procedure = t.defaultProcedure;
      if (t.defaultPriority) merged.priority = t.defaultPriority;
      if (t.defaultPrescriptions?.length) {
        merged.prescription = t.defaultPrescriptions.map((p) => ({
          medication: p.medication,
          dosage: p.dosage || '',
          frequency: p.frequency || '',
          duration: p.duration || '',
          notes: p.notes || '',
        }));
      }
      if (t.defaultCareTasks?.length) {
        merged.careTasks = t.defaultCareTasks.map((ct) => ({
          title: ct.title,
          taskType: (ct.taskType as CareTaskEntry['taskType']) || 'custom',
          instructions: ct.instructions || '',
          frequency: ct.frequency || '',
          enabled: true,
          reminderEnabled: true,
          customTimes: [],
        }));
      }
      return merged;
    }

    case 'LOAD_EXISTING':
      return { ...state, ...action.data };

    case 'RESET':
      return INITIAL_STATE;

    default:
      return state;
  }
}

// ── Build API Payload ───────────────────────────────────────────────────────

function buildPayload(state: ConsultationFormState): Partial<Consultation> {
  return {
    chiefComplaint: state.chiefComplaint || undefined,
    oralFindings: state.oralFindings || undefined,
    examination: state.examination || undefined,
    diagnosis: state.diagnosis || undefined,
    severity: state.severity,
    assessmentNotes: state.assessmentNotes || undefined,
    treatment: state.treatment || state.treatmentPlan || undefined,
    treatmentPlan: state.treatmentPlan || undefined,
    procedure: state.procedure || undefined,
    estimatedCost: state.estimatedCost ? Number(state.estimatedCost) : undefined,
    followUpInstructions: state.followUpInstructions || undefined,
    followUpDate: state.followUpDate || undefined,
    visitType: state.visitType || undefined,
    priority: state.priority,
    patientConsent: state.patientConsent || undefined,
    teeth: state.teeth.length > 0 ? state.teeth : undefined,
    prescription: state.prescription.length > 0 ? state.prescription : undefined,
    careTasks: state.careTasks.length > 0 ? state.careTasks : undefined,
    notes: state.notes || undefined,
  };
}

// ── Parse Existing Consultation Into Form State ─────────────────────────────

function parseExisting(data: Consultation): Partial<ConsultationFormState> {
  return {
    chiefComplaint: data.chiefComplaint || '',
    oralFindings: data.oralFindings || '',
    examination: data.examination || '',
    diagnosis: data.diagnosis === 'In progress' ? '' : (data.diagnosis || ''),
    severity: data.severity || null,
    assessmentNotes: data.assessmentNotes || '',
    treatment: data.treatment === 'In progress' ? '' : (data.treatment || ''),
    treatmentPlan: data.treatmentPlan || '',
    procedure: data.procedure || '',
    estimatedCost: data.estimatedCost ? String(data.estimatedCost) : '',
    followUpInstructions: data.followUpInstructions || '',
    followUpDate: data.followUpDate || '',
    visitType: data.visitType || '',
    priority: data.priority || null,
    teeth: data.teeth || [],
    prescription: (data.prescription || []).map((p) => ({
      medication: p.medication || '',
      dosage: p.dosage || '',
      frequency: p.frequency || '',
      duration: p.duration || '',
      notes: p.notes || '',
    })),
    careTasks: (data.careTasks || []).map((ct) => ({
      title: ct.title || '',
      taskType: ct.taskType || 'custom',
      instructions: ct.instructions || '',
      frequency: ct.frequency || '',
      enabled: ct.enabled !== false,
      reminderEnabled: ct.reminderEnabled !== false,
      customTimes: ct.customTimes || [],
    })),
    doctorSignature: data.doctorSignature?.dataUrl || '',
    patientConsent: data.patientConsent || '',
    notes: data.notes || '',
  };
}

// ── Hook ────────────────────────────────────────────────────────────────────

const AUTO_SAVE_DELAY = 30000; // 30 seconds

export function useConsultationForm(consultationId: string | null) {
  const [state, dispatch] = useReducer(formReducer, INITIAL_STATE);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef(state);
  const idRef = useRef(consultationId);

  // Keep refs updated
  stateRef.current = state;
  idRef.current = consultationId;

  // Save function
  const performSave = useCallback(async (throwOnError = false) => {
    const id = idRef.current;
    if (!id || !dirtyRef.current) return;
    setIsSaving(true);
    try {
      await doctorApi.updateConsultation(id, buildPayload(stateRef.current));
      dirtyRef.current = false;
      setLastSavedAt(new Date());
    } catch (err) {
      if (throwOnError) throw err;
      // Silent fail for auto-save — user can manually save
    } finally {
      setIsSaving(false);
    }
  }, []);

  // Imperative save (flush before completion) — throws on error so callers can handle it
  const saveNow = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    dirtyRef.current = true; // Force save
    await performSave(true);
  }, [performSave]);

  // Auto-save on state changes
  useEffect(() => {
    if (!consultationId) return;
    dirtyRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(performSave, AUTO_SAVE_DELAY);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, consultationId]);

  // Load existing consultation data
  const loadExisting = useCallback((data: Consultation) => {
    dispatch({ type: 'LOAD_EXISTING', data: parseExisting(data) });
    dirtyRef.current = false; // Don't trigger auto-save from initial load
  }, []);

  return {
    state,
    dispatch,
    isSaving,
    lastSavedAt,
    saveNow,
    loadExisting,
    buildPayload: () => buildPayload(stateRef.current),
  };
}
