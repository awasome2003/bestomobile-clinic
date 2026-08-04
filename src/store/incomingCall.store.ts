import { create } from 'zustand';
import type { IncomingCallPayload } from '../api/socket';

export type RingState = 'idle' | 'ringing' | 'accepting' | 'declining';

interface IncomingCallState {
  call: IncomingCallPayload | null;
  state: RingState;
  ringingSince: number | null;

  show: (call: IncomingCallPayload) => void;
  dismiss: () => void;
  setState: (state: RingState) => void;
}

export const useIncomingCallStore = create<IncomingCallState>((set) => ({
  call: null,
  state: 'idle',
  ringingSince: null,

  show: (call) => {
    if (!call?.sessionId) return;
    set({ call, state: 'ringing', ringingSince: Date.now() });
  },

  dismiss: () => set({ call: null, state: 'idle', ringingSince: null }),

  setState: (state) => set({ state }),
}));
