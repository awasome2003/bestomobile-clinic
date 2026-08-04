import { create } from 'zustand';
import { mmkv } from '../utils/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';

type ThemeMode = 'light' | 'dark' | 'system';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface UIState {
  themeMode: ThemeMode;
  isOnline: boolean;
  toastQueue: Toast[];

  setThemeMode: (mode: ThemeMode) => void;
  setOnline: (online: boolean) => void;
  showToast: (toast: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  themeMode: (mmkv.getString(STORAGE_KEYS.THEME_MODE) as ThemeMode) || 'system',
  isOnline: true,
  toastQueue: [],

  setThemeMode: (mode) => {
    mmkv.setString(STORAGE_KEYS.THEME_MODE, mode);
    set({ themeMode: mode });
  },

  setOnline: (isOnline) => set({ isOnline }),

  showToast: (toast) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    set((s) => ({ toastQueue: [...s.toastQueue, { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toastQueue: s.toastQueue.filter((t) => t.id !== id) }));
    }, 3500);
  },

  dismissToast: (id) =>
    set((s) => ({ toastQueue: s.toastQueue.filter((t) => t.id !== id) })),
}));
