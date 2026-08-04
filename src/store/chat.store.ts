import { create } from 'zustand';
import type { ChatMessageItem } from '../types/models';
import type { ChatMessagePayload } from '../api/socket';

export interface ChatThread {
  sessionId: string;
  messages: ChatMessageItem[];
  // Map of messageId → set of userIds who've read it
  readMap: Record<string, string[]>;
  // messageId → deliveredAt iso string
  deliveredMap: Record<string, string>;
  // userId → last typing timestamp (ms)
  typingMap: Record<string, number>;
  unreadCount: number;
  lastMessageAt?: string;
  lastFetchedAt?: number;
  // Cursor token for pagination (oldest message id)
  oldestMessageId?: string;
  loadingOlder?: boolean;
}

interface ChatState {
  threads: Record<string, ChatThread>;
  activeSessionId: string | null;

  setActiveSession: (sessionId: string | null) => void;
  hydrateThread: (sessionId: string, messages: ChatMessageItem[], opts?: { oldestMessageId?: string }) => void;
  prependOlder: (sessionId: string, messages: ChatMessageItem[], opts?: { oldestMessageId?: string }) => void;
  appendMessage: (sessionId: string, message: ChatMessagePayload | ChatMessageItem) => void;
  markRemoteRead: (sessionId: string, messageId: string, userId: string, readAt: string) => void;
  markDelivered: (sessionId: string, messageId: string, deliveredAt: string) => void;
  setTyping: (sessionId: string, userId: string) => void;
  clearTyping: (sessionId: string, userId: string) => void;
  resetUnread: (sessionId: string) => void;
  setLoadingOlder: (sessionId: string, loading: boolean) => void;
  reset: () => void;
  getThread: (sessionId: string) => ChatThread;
}

const EMPTY_THREAD = (sessionId: string): ChatThread => ({
  sessionId,
  messages: [],
  readMap: {},
  deliveredMap: {},
  typingMap: {},
  unreadCount: 0,
});

export const useChatStore = create<ChatState>((set, get) => ({
  threads: {},
  activeSessionId: null,

  setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),

  getThread: (sessionId) => get().threads[sessionId] ?? EMPTY_THREAD(sessionId),

  hydrateThread: (sessionId, messages, opts) =>
    set((state) => {
      const existing = state.threads[sessionId] ?? EMPTY_THREAD(sessionId);
      // Sort ascending so latest is at the end
      const sorted = [...messages].sort((a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
      return {
        threads: {
          ...state.threads,
          [sessionId]: {
            ...existing,
            messages: sorted,
            lastMessageAt: sorted.length ? sorted[sorted.length - 1].createdAt : undefined,
            lastFetchedAt: Date.now(),
            oldestMessageId: opts?.oldestMessageId ?? sorted[0]?._id,
          },
        },
      };
    }),

  prependOlder: (sessionId, messages, opts) =>
    set((state) => {
      const existing = state.threads[sessionId] ?? EMPTY_THREAD(sessionId);
      const seen = new Set(existing.messages.map((m) => m._id));
      const merged = [
        ...messages.filter((m) => !seen.has(m._id)),
        ...existing.messages,
      ].sort((a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
      return {
        threads: {
          ...state.threads,
          [sessionId]: {
            ...existing,
            messages: merged,
            oldestMessageId: opts?.oldestMessageId ?? merged[0]?._id,
            loadingOlder: false,
          },
        },
      };
    }),

  appendMessage: (sessionId, message) =>
    set((state) => {
      const existing = state.threads[sessionId] ?? EMPTY_THREAD(sessionId);
      const normalized = _normalize(message);
      if (!normalized) return state;
      // Dedup
      if (existing.messages.some((m) => m._id === normalized._id)) return state;
      const isActive = state.activeSessionId === sessionId;
      const isOwn = normalized.sender?._id === '__local__'; // optimistic flag, see SessionChatScreen
      const messages = [...existing.messages, normalized];
      return {
        threads: {
          ...state.threads,
          [sessionId]: {
            ...existing,
            messages,
            lastMessageAt: normalized.createdAt,
            unreadCount: isActive || isOwn ? existing.unreadCount : existing.unreadCount + 1,
          },
        },
      };
    }),

  markRemoteRead: (sessionId, messageId, userId, _readAt) =>
    set((state) => {
      const existing = state.threads[sessionId];
      if (!existing) return state;
      const current = existing.readMap[messageId] ?? [];
      if (current.includes(userId)) return state;
      return {
        threads: {
          ...state.threads,
          [sessionId]: {
            ...existing,
            readMap: { ...existing.readMap, [messageId]: [...current, userId] },
          },
        },
      };
    }),

  markDelivered: (sessionId, messageId, deliveredAt) =>
    set((state) => {
      const existing = state.threads[sessionId];
      if (!existing) return state;
      if (existing.deliveredMap[messageId]) return state;
      return {
        threads: {
          ...state.threads,
          [sessionId]: {
            ...existing,
            deliveredMap: { ...existing.deliveredMap, [messageId]: deliveredAt },
          },
        },
      };
    }),

  setTyping: (sessionId, userId) =>
    set((state) => {
      const existing = state.threads[sessionId] ?? EMPTY_THREAD(sessionId);
      return {
        threads: {
          ...state.threads,
          [sessionId]: {
            ...existing,
            typingMap: { ...existing.typingMap, [userId]: Date.now() },
          },
        },
      };
    }),

  clearTyping: (sessionId, userId) =>
    set((state) => {
      const existing = state.threads[sessionId];
      if (!existing) return state;
      const { [userId]: _omit, ...rest } = existing.typingMap;
      return {
        threads: {
          ...state.threads,
          [sessionId]: { ...existing, typingMap: rest },
        },
      };
    }),

  resetUnread: (sessionId) =>
    set((state) => {
      const existing = state.threads[sessionId];
      if (!existing) return state;
      return {
        threads: {
          ...state.threads,
          [sessionId]: { ...existing, unreadCount: 0 },
        },
      };
    }),

  setLoadingOlder: (sessionId, loading) =>
    set((state) => {
      const existing = state.threads[sessionId] ?? EMPTY_THREAD(sessionId);
      return {
        threads: {
          ...state.threads,
          [sessionId]: { ...existing, loadingOlder: loading },
        },
      };
    }),

  reset: () => set({ threads: {}, activeSessionId: null }),
}));

/**
 * Normalize a message payload (socket-style or REST item) into ChatMessageItem.
 */
function _normalize(input: ChatMessagePayload | ChatMessageItem): ChatMessageItem | null {
  if (!input) return null;
  if ((input as ChatMessageItem).createdAt && (input as ChatMessageItem)._id) {
    return input as ChatMessageItem;
  }
  const p = input as ChatMessagePayload;
  const id = p.messageId || `tmp-${p.timestamp || Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    _id: id,
    session: p.sessionId,
    sender: { _id: p.sender, name: p.senderName },
    senderRole: p.senderRole,
    type: p.type ?? 'text',
    content: p.content ?? p.message ?? '',
    attachment: p.attachment,
    createdAt: p.timestamp || new Date().toISOString(),
  } as unknown as ChatMessageItem;
}
