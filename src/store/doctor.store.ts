import { create } from 'zustand';
import type { DoctorStats, Appointment, Consultation } from '../types/models';

interface DoctorState {
  stats: DoctorStats | null;
  todayAppointments: Appointment[];
  activeConsultation: Consultation | null;

  setStats: (stats: DoctorStats) => void;
  setTodayAppointments: (appointments: Appointment[]) => void;
  setActiveConsultation: (consultation: Consultation | null) => void;
}

export const useDoctorStore = create<DoctorState>((set) => ({
  stats: null,
  todayAppointments: [],
  activeConsultation: null,

  setStats: (stats) => set({ stats }),
  setTodayAppointments: (todayAppointments) => set({ todayAppointments }),
  setActiveConsultation: (activeConsultation) => set({ activeConsultation }),
}));
