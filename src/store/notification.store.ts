import { create } from 'zustand';
import type { Notification } from '../types/models';

interface NotificationState {
  unreadCount: number;
  notifications: Notification[];

  setUnreadCount: (count: number) => void;
  incrementUnread: () => void;
  decrementUnread: () => void;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => void;
  markAllRead: () => void;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  unreadCount: 0,
  notifications: [],

  setUnreadCount: (count) => set({ unreadCount: count }),
  incrementUnread: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),
  decrementUnread: () => set((s) => ({ unreadCount: Math.max(0, s.unreadCount - 1) })),

  addNotification: (notification) =>
    set((s) => ({ notifications: [notification, ...s.notifications] })),

  markAsRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n._id === id ? { ...n, isRead: true } : n,
      ),
    })),

  markAllRead: () =>
    set((s) => ({
      unreadCount: 0,
      notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
    })),

  reset: () => set({ unreadCount: 0, notifications: [] }),
}));
