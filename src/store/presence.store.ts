import { create } from 'zustand';
import type { PresenceEntry, PresenceStatus } from '../api/telemedicine.api';

interface PresenceState {
  // Map from userId to presence entry — cheap lookups by id
  byUserId: Record<string, PresenceEntry>;
  // Local doctor's own current status (for header toggle)
  myStatus: PresenceStatus;
  hydratedAt: number | null;

  // Mutations
  upsert: (entry: PresenceEntry) => void;
  replaceAll: (entries: PresenceEntry[]) => void;
  remove: (userId: string) => void;
  setMyStatus: (status: PresenceStatus) => void;
  reset: () => void;

  // Selectors / convenience
  getDoctors: () => PresenceEntry[];
  getStatus: (userId: string) => PresenceStatus;
}

export const usePresenceStore = create<PresenceState>((set, get) => ({
  byUserId: {},
  myStatus: 'offline',
  hydratedAt: null,

  upsert: (entry) =>
    set((state) => ({
      byUserId: {
        ...state.byUserId,
        [entry.userId]: { ...state.byUserId[entry.userId], ...entry },
      },
    })),

  replaceAll: (entries) => {
    const map: Record<string, PresenceEntry> = {};
    entries.forEach((e) => { if (e?.userId) map[e.userId] = e; });
    set({ byUserId: map, hydratedAt: Date.now() });
  },

  remove: (userId) =>
    set((state) => {
      const { [userId]: _omit, ...rest } = state.byUserId;
      return { byUserId: rest };
    }),

  setMyStatus: (status) => set({ myStatus: status }),

  reset: () => set({ byUserId: {}, myStatus: 'offline', hydratedAt: null }),

  getDoctors: () =>
    Object.values(get().byUserId)
      .filter((e) => !e.role || e.role === 'doctor')
      .sort((a, b) => _statusRank(a.status) - _statusRank(b.status)),

  getStatus: (userId) => get().byUserId[userId]?.status ?? 'offline',
}));

function _statusRank(status: PresenceStatus): number {
  switch (status) {
    case 'online': return 0;
    case 'busy':   return 1;
    case 'dnd':    return 2;
    case 'offline':
    default:       return 3;
  }
}
