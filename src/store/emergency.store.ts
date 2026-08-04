import { create } from 'zustand';
import type { EmergencySession } from '../types/models';

type CallState = 'idle' | 'requesting' | 'connecting' | 'active' | 'ended';

interface EmergencyState {
  activeSession: EmergencySession | null;
  callState: CallState;
  roomId: string | null;

  setSession: (session: EmergencySession) => void;
  setCallState: (state: CallState) => void;
  setRoomId: (roomId: string) => void;
  clearSession: () => void;
}

export const useEmergencyStore = create<EmergencyState>((set) => ({
  activeSession: null,
  callState: 'idle',
  roomId: null,

  setSession: (session) => set({ activeSession: session }),
  setCallState: (callState) => set({ callState }),
  setRoomId: (roomId) => set({ roomId }),
  clearSession: () => set({ activeSession: null, callState: 'idle', roomId: null }),
}));
