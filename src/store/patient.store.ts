import { create } from 'zustand';
import { mmkv } from '../utils/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';
import { useAuthStore } from './auth.store';
import type { PatientProfile } from '../types/models';

interface PatientState {
  patients: PatientProfile[];
  activePatientId: string | null;
  isLoading: boolean;
  isGuardian: boolean;

  setPatients: (patients: PatientProfile[]) => void;
  switchPatient: (patientId: string) => void;
  clear: () => void;
}

export const usePatientStore = create<PatientState>((set, get) => ({
  patients: [],
  activePatientId: mmkv.getString(STORAGE_KEYS.ACTIVE_PATIENT_ID) || null,
  isLoading: false,
  isGuardian: false,

  setPatients: (patients) => {
    const currentActive = get().activePatientId;
    const validActive = patients.find((p) => p._id === currentActive);
    const activeId = validActive ? currentActive : patients[0]?._id || null;
    if (activeId) mmkv.setString(STORAGE_KEYS.ACTIVE_PATIENT_ID, activeId);

    // Derive guardian status from user role (not patient count)
    const role = useAuthStore.getState().user?.role;
    set({ patients, activePatientId: activeId, isGuardian: role === 'guardian' });
  },

  switchPatient: (patientId) => {
    mmkv.setString(STORAGE_KEYS.ACTIVE_PATIENT_ID, patientId);
    set({ activePatientId: patientId });
  },

  clear: () => {
    mmkv.delete(STORAGE_KEYS.ACTIVE_PATIENT_ID);
    set({ patients: [], activePatientId: null, isGuardian: false });
  },
}));

// Derived selectors
export const selectActivePatient = (state: PatientState) =>
  state.patients.find((p) => p._id === state.activePatientId) || null;

export const selectIsGuardian = (state: PatientState) => state.isGuardian;
