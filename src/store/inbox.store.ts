import { create } from 'zustand';
import { emergencyApi } from '../api/emergency.api';
import { telemedicineApi } from '../api/telemedicine.api';
import { doctorApi } from '../api/doctor.api';
import { notificationApi } from '../api/notification.api';

export type InboxItemType =
  | 'emergency'
  | 'scan_review'
  | 'chat'
  | 'follow_up'
  | 'consent'
  | 'prescription'
  | 'notification';

export interface InboxItem {
  id: string;
  type: InboxItemType;
  title: string;
  subtitle: string;
  timestamp: string;
  isRead: boolean;
  priority: 'critical' | 'high' | 'normal' | 'low';
  avatar?: string;
  meta?: any;
}

interface InboxState {
  items: InboxItem[];
  unreadCount: number;
  loading: boolean;
  error: string;
  filter: InboxItemType | 'all';

  fetchAll: () => Promise<void>;
  markRead: (id: string) => void;
  removeItem: (id: string) => void;
  addItem: (item: InboxItem) => void;
  setFilter: (filter: InboxItemType | 'all') => void;
  reset: () => void;
}

export const useInboxStore = create<InboxState>((set, get) => ({
  items: [],
  unreadCount: 0,
  loading: false,
  error: '',
  filter: 'all',

  fetchAll: async () => {
    set({ loading: true, error: '' });
    try {
      const results: InboxItem[] = [];

      // Fetch all inbox sources in parallel
      const [emergencies, chatSessions, followUps, notifications] = await Promise.all([
        emergencyApi.list({ status: 'requested', limit: 20 }).catch(() => ({ data: [] })),
        telemedicineApi.list({ limit: 20 }).catch(() => ({ data: [] })),
        doctorApi.listAppointments({ type: 'follow_up', limit: 20 }).catch(() => ({ data: [] })),
        notificationApi.list({ limit: 20 }).catch(() => ({ data: [] })),
      ]);

      // Map emergencies
      (emergencies.data || []).forEach((em: any) => {
        if (em.status === 'requested') {
          results.push({
            id: `emergency-${em._id}`,
            type: 'emergency',
            title: em.patientName || 'Emergency Request',
            subtitle: em.reason || 'Patient needs immediate attention',
            timestamp: em.createdAt,
            isRead: false,
            priority: 'critical',
            avatar: em.patientAvatar,
            meta: em,
          });
        }
      });

      // Map chat sessions with unread messages
      (chatSessions.data || []).forEach((session: any) => {
        const hasUnread = session.unreadCount > 0 || session.status === 'waiting' || session.status === 'requested';
        if (hasUnread || session.status === 'active') {
          results.push({
            id: `chat-${session._id}`,
            type: 'chat',
            title: session.patient?.name || 'Chat Message',
            subtitle: session.lastMessage || `${session.type || 'chat'} session`,
            timestamp: session.updatedAt || session.createdAt,
            isRead: !hasUnread,
            priority: session.status === 'requested' ? 'high' : 'normal',
            avatar: session.patient?.avatar,
            meta: session,
          });
        }
      });

      // Map follow-ups
      (followUps.data || []).forEach((apt: any) => {
        const followUpDate = new Date(apt.scheduledAt);
        const isOverdue = followUpDate < new Date();
        results.push({
          id: `followup-${apt._id}`,
          type: 'follow_up',
          title: apt.patient?.name || 'Follow-up',
          subtitle: `Follow-up ${isOverdue ? 'overdue' : 'upcoming'} — ${new Date(apt.scheduledAt).toLocaleDateString()}`,
          timestamp: apt.scheduledAt,
          isRead: false,
          priority: isOverdue ? 'high' : 'normal',
          avatar: apt.patient?.avatar,
          meta: apt,
        });
      });

      // Map relevant notifications
      (notifications.data || []).forEach((notif: any) => {
        // Only include actionable notification types
        const actionableTypes = ['consent_request', 'prescription_refill', 'scan_review', 'dental_scan_complete'];
        if (actionableTypes.includes(notif.type)) {
          let itemType: InboxItemType = 'notification';
          if (notif.type === 'consent_request') itemType = 'consent';
          else if (notif.type === 'prescription_refill') itemType = 'prescription';
          else if (notif.type === 'scan_review' || notif.type === 'dental_scan_complete') itemType = 'scan_review';

          results.push({
            id: `notif-${notif._id}`,
            type: itemType,
            title: notif.title || notif.type,
            subtitle: notif.body || notif.message || '',
            timestamp: notif.createdAt,
            isRead: notif.isRead || false,
            priority: 'normal',
            meta: notif,
          });
        }
      });

      // Sort by priority then timestamp
      const priorityOrder: Record<string, number> = { critical: 0, high: 1, normal: 2, low: 3 };
      results.sort((a, b) => {
        const pDiff = (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
        if (pDiff !== 0) return pDiff;
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });

      const unread = results.filter((i) => !i.isRead).length;
      set({ items: results, unreadCount: unread, loading: false });
    } catch (err: any) {
      set({ error: err.message || 'Failed to load inbox', loading: false });
    }
  },

  markRead: (id: string) => {
    set((state) => {
      const items = state.items.map((i) =>
        i.id === id && !i.isRead ? { ...i, isRead: true } : i,
      );
      return { items, unreadCount: items.filter((i) => !i.isRead).length };
    });
  },

  removeItem: (id: string) => {
    set((state) => {
      const items = state.items.filter((i) => i.id !== id);
      return { items, unreadCount: items.filter((i) => !i.isRead).length };
    });
  },

  addItem: (item: InboxItem) => {
    set((state) => {
      const exists = state.items.some((i) => i.id === item.id);
      if (exists) return state;
      const items = [item, ...state.items];
      return { items, unreadCount: items.filter((i) => !i.isRead).length };
    });
  },

  setFilter: (filter) => set({ filter }),

  reset: () => set({ items: [], unreadCount: 0, loading: false, error: '', filter: 'all' }),
}));
