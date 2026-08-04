import { io, Socket } from 'socket.io-client';
import { Config } from '../constants/config';
import type { PresenceEntry, PresenceStatus } from './telemedicine.api';

// ── Lazy store imports to avoid circular dependencies ──
let getAuthState: () => any;
let getNotificationStore: () => any;
let getEmergencyStore: () => any;
let getPresenceStore: () => any;
let getChatStore: () => any;
let getIncomingCallStore: () => any;

function ensureStoreImports() {
  if (!getAuthState) {
    const { useAuthStore } = require('../store/auth.store');
    getAuthState = useAuthStore.getState;
  }
  if (!getNotificationStore) {
    const { useNotificationStore } = require('../store/notification.store');
    getNotificationStore = useNotificationStore.getState;
  }
  if (!getEmergencyStore) {
    const { useEmergencyStore } = require('../store/emergency.store');
    getEmergencyStore = useEmergencyStore.getState;
  }
  if (!getPresenceStore) {
    try {
      const { usePresenceStore } = require('../store/presence.store');
      getPresenceStore = usePresenceStore.getState;
    } catch {
      getPresenceStore = () => null;
    }
  }
  if (!getChatStore) {
    try {
      const { useChatStore } = require('../store/chat.store');
      getChatStore = useChatStore.getState;
    } catch {
      getChatStore = () => null;
    }
  }
  if (!getIncomingCallStore) {
    try {
      const { useIncomingCallStore } = require('../store/incomingCall.store');
      getIncomingCallStore = useIncomingCallStore.getState;
    } catch {
      getIncomingCallStore = () => null;
    }
  }
}

// ── Singleton socket instance ──
let socket: Socket | null = null;

// Track the active video room so we can auto-rejoin after a reconnect.
let _activeVideoRoom: { roomId: string; token: string; iv: string } | null = null;

// ── Chat message subscriber registry ──
export type ChatMessagePayload = {
  sessionId: string;
  messageId?: string;
  message?: string; // legacy ephemeral payload
  content?: string; // new persisted payload
  type?: 'text' | 'system' | 'file' | 'image';
  attachment?: any;
  sender: string;
  senderName?: string;
  senderRole?: string;
  timestamp: string;
};
type ChatMessageCallback = (payload: ChatMessagePayload) => void;
const chatMessageListeners = new Set<ChatMessageCallback>();

// ── Chat read / typing / delivered subscribers ──
export type ChatReadPayload = { sessionId: string; messageId: string; readBy: string; readAt: string };
export type ChatTypingPayload = { sessionId: string; userId: string; role?: string };
export type ChatDeliveredPayload = { sessionId: string; messageId: string; deliveredAt: string };
const chatReadListeners = new Set<(p: ChatReadPayload) => void>();
const chatTypingListeners = new Set<(p: ChatTypingPayload) => void>();
const chatDeliveredListeners = new Set<(p: ChatDeliveredPayload) => void>();

// ── Queue update subscriber registry ──
type QueueUpdatePayload = Record<string, unknown>;
type QueueUpdateCallback = (payload: QueueUpdatePayload) => void;
const queueUpdateListeners = new Set<QueueUpdateCallback>();

// ── Queue called subscriber registry (patient-specific) ──
type QueueCalledPayload = { entryId: string; tokenNumber: number; room?: string };
type QueueCalledCallback = (payload: QueueCalledPayload) => void;
const queueCalledListeners = new Set<QueueCalledCallback>();

// ── Video signaling subscriber registry (WebRTC) ──
export type VideoEventType =
  | 'video:user-joined'
  | 'video:offer'
  | 'video:answer'
  | 'video:ice-candidate'
  | 'video:user-left'
  | 'video:toggle-media'
  | 'video:error';
type VideoEventPayload = Record<string, unknown>;
type VideoEventCallback = (event: VideoEventType, payload: VideoEventPayload) => void;
const videoEventListeners = new Set<VideoEventCallback>();

// ── Video lifecycle subscribers (peer-joined / peer-left / call-ended / media-state) ──
export type VideoLifecycleType =
  | 'video:peer-joined'
  | 'video:peer-left'
  | 'video:call-ended'
  | 'video:media-state'
  | 'video:reconnecting'
  | 'video:session-extended';
export type VideoLifecyclePayload = {
  sessionId?: string;
  roomId?: string;
  userId?: string;
  role?: string;
  audio?: boolean;
  video?: boolean;
  endedBy?: string;
  reason?: string;
  durationSec?: number;
  endedAt?: string;
  joinedAt?: string;
  leftAt?: string;
};
type VideoLifecycleCallback = (event: VideoLifecycleType, payload: VideoLifecyclePayload) => void;
const videoLifecycleListeners = new Set<VideoLifecycleCallback>();

// ── Incoming call subscribers (the "ring") ──
export type IncomingCallPayload = {
  sessionId: string;
  callerId?: string;
  callerName: string;
  callerRole?: 'doctor' | 'patient' | 'receptionist' | string;
  callerAvatar?: string;
  type?: 'scheduled' | 'emergency' | 'follow_up';
  reason?: string;
  appointmentId?: string;
};
type IncomingCallCallback = (payload: IncomingCallPayload) => void;
const incomingCallListeners = new Set<IncomingCallCallback>();

// ── Presence subscribers ──
export type PresenceChangePayload = {
  userId: string;
  status: PresenceStatus;
  name?: string;
  role?: string;
  avatar?: string;
  inCall?: boolean;
  lastSeenAt?: string;
};
type PresenceCallback = (payload: PresenceChangePayload) => void;
const presenceListeners = new Set<PresenceCallback>();

// ── Emergency lifecycle subscribers ──
export type EmergencyLifecycleType =
  | 'emergency:new'
  | 'emergency:accepted'
  | 'emergency:declined'
  | 'emergency:cancelled'
  | 'emergency:ended';
export type EmergencyLifecyclePayload = {
  sessionId: string;
  session?: any;
  patient?: any;
  doctor?: any;
  type?: 'chat' | 'video';
  reason?: string;
  symptoms?: string[];
  pain?: number;
  acceptedAt?: string;
  endedAt?: string;
  durationSec?: number;
  videoSessionId?: string;
  roomId?: string;
};
type EmergencyLifecycleCallback = (
  event: EmergencyLifecycleType,
  payload: EmergencyLifecyclePayload,
) => void;
const emergencyLifecycleListeners = new Set<EmergencyLifecycleCallback>();

/**
 * Initialize the Socket.IO connection.
 * Connects with the current auth token and tenant slug.
 * Should be called after successful authentication.
 */
export function initSocket(): Socket | null {
  // Tear down any existing connection first
  if (socket?.connected) {
    socket.disconnect();
  }

  ensureStoreImports();
  const { accessToken, tenantSlug } = getAuthState();

  if (!accessToken) {
    console.warn('[Socket] Cannot connect: no access token');
    return null;
  }

  socket = io(Config.WS_URL, {
    transports: ['websocket'],
    auth: {
      token: accessToken,
      tenantSlug: tenantSlug ?? undefined,
    },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 10_000,
    timeout: 20_000,
  });

  // ── Connection lifecycle ──
  socket.on('connect', () => {
    if (__DEV__) console.log('[Socket] Connected:', socket?.id);
    // Auto-rejoin the video room after a reconnect so signaling keeps working.
    if (_activeVideoRoom && socket) {
      const { roomId, token, iv } = _activeVideoRoom;
      socket.emit('video:join-room', { roomId, token, iv });
      if (__DEV__) console.log('[Socket] Auto-rejoined video room after reconnect:', roomId);
    }
  });

  socket.on('disconnect', (reason) => {
    if (__DEV__) console.log('[Socket] Disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    if (__DEV__) console.warn('[Socket] Connection error:', err.message);
  });

  // ── Notification events ──
  socket.on('notification:new', (notification: any) => {
    ensureStoreImports();
    const store = getNotificationStore();
    if (notification?._id) {
      store.addNotification(notification);
      store.incrementUnread();
    }
  });

  // ── Emergency events ──
  socket.on('emergency:new', (data: any) => {
    ensureStoreImports();
    const emergencyStore = getEmergencyStore();
    if (data?.session) {
      emergencyStore.setSession(data.session);
      emergencyStore.setCallState('requesting');
    }
    _broadcastEmergency('emergency:new', data);
  });

  socket.on('emergency:accepted', (data: any) => {
    ensureStoreImports();
    const emergencyStore = getEmergencyStore();
    if (data?.session) {
      emergencyStore.setSession(data.session);
      emergencyStore.setCallState('connecting');
    }
    if (data?.roomId) emergencyStore.setRoomId(data.roomId);
    _broadcastEmergency('emergency:accepted', data);
  });

  socket.on('emergency:declined', (data: any) => {
    // Targeted to the declining doctor's user room only — other doctors still see it.
    _broadcastEmergency('emergency:declined', data);
  });

  socket.on('emergency:cancelled', (data: any) => {
    ensureStoreImports();
    const emergencyStore = getEmergencyStore();
    emergencyStore.setCallState('ended');
    _broadcastEmergency('emergency:cancelled', data);
  });

  socket.on('emergency:ended', (data: any) => {
    ensureStoreImports();
    const emergencyStore = getEmergencyStore();
    emergencyStore.setCallState('ended');
    _broadcastEmergency('emergency:ended', data);
  });

  // ── Chat events (unified, video-session-scoped) ──
  socket.on('chat:message', (payload: ChatMessagePayload) => {
    // Update store first so screens that aren't mounted still get the unread bump
    ensureStoreImports();
    const chatStore = getChatStore();
    if (chatStore && payload?.sessionId) {
      try {
        chatStore.appendMessage(payload.sessionId, payload);
      } catch (err) {
        if (__DEV__) console.warn('[Socket] chat store append failed:', err);
      }
    }
    chatMessageListeners.forEach((cb) => {
      try {
        cb(payload);
      } catch (err) {
        if (__DEV__) console.error('[Socket] Chat listener error:', err);
      }
    });
  });

  socket.on('chat:read', (payload: ChatReadPayload) => {
    ensureStoreImports();
    const chatStore = getChatStore();
    if (chatStore && payload?.sessionId && payload?.messageId) {
      try {
        chatStore.markRemoteRead(payload.sessionId, payload.messageId, payload.readBy, payload.readAt);
      } catch {}
    }
    chatReadListeners.forEach((cb) => {
      try { cb(payload); } catch (err) { if (__DEV__) console.error('[Socket] read listener error:', err); }
    });
  });

  socket.on('chat:typing', (payload: ChatTypingPayload) => {
    chatTypingListeners.forEach((cb) => {
      try { cb(payload); } catch (err) { if (__DEV__) console.error('[Socket] typing listener error:', err); }
    });
  });

  socket.on('chat:delivered', (payload: ChatDeliveredPayload) => {
    ensureStoreImports();
    const chatStore = getChatStore();
    if (chatStore && payload?.sessionId && payload?.messageId) {
      try {
        chatStore.markDelivered(payload.sessionId, payload.messageId, payload.deliveredAt);
      } catch {}
    }
    chatDeliveredListeners.forEach((cb) => {
      try { cb(payload); } catch (err) { if (__DEV__) console.error('[Socket] delivered listener error:', err); }
    });
  });

  // ── Queue events ──
  socket.on('queue:update', (payload: QueueUpdatePayload) => {
    queueUpdateListeners.forEach((cb) => {
      try {
        cb(payload);
      } catch (err) {
        if (__DEV__) console.error('[Socket] Queue listener error:', err);
      }
    });
  });

  socket.on('queue:called', (payload: QueueCalledPayload) => {
    queueCalledListeners.forEach((cb) => {
      try {
        cb(payload);
      } catch (err) {
        if (__DEV__) console.error('[Socket] QueueCalled listener error:', err);
      }
    });
  });

  // ── Video signaling events (WebRTC) ──
  const videoEvents: VideoEventType[] = [
    'video:user-joined',
    'video:offer',
    'video:answer',
    'video:ice-candidate',
    'video:user-left',
    'video:toggle-media',
    'video:error',
  ];
  videoEvents.forEach((eventName) => {
    socket!.on(eventName, (payload: VideoEventPayload) => {
      videoEventListeners.forEach((cb) => {
        try {
          cb(eventName, payload);
        } catch (err) {
          if (__DEV__) console.error('[Socket] Video listener error:', err);
        }
      });
    });
  });

  // ── Video lifecycle events ──
  const videoLifecycleEvents: VideoLifecycleType[] = [
    'video:peer-joined',
    'video:peer-left',
    'video:call-ended',
    'video:media-state',
    'video:reconnecting',
    'video:session-extended',
  ];
  videoLifecycleEvents.forEach((eventName) => {
    socket!.on(eventName, (payload: VideoLifecyclePayload) => {
      videoLifecycleListeners.forEach((cb) => {
        try {
          cb(eventName, payload);
        } catch (err) {
          if (__DEV__) console.error('[Socket] VideoLifecycle listener error:', err);
        }
      });
    });
  });

  // ── Incoming call event ──
  socket.on('video:incoming-call', (payload: IncomingCallPayload) => {
    ensureStoreImports();
    const ring = getIncomingCallStore();
    if (ring && payload?.sessionId) {
      try { ring.show(payload); } catch {}
    }
    incomingCallListeners.forEach((cb) => {
      try { cb(payload); } catch (err) { if (__DEV__) console.error('[Socket] IncomingCall listener error:', err); }
    });
  });

  // ── Presence ──
  socket.on('presence:change', (payload: PresenceChangePayload) => {
    ensureStoreImports();
    const presence = getPresenceStore();
    if (presence && payload?.userId) {
      try { presence.upsert(payload); } catch {}
    }
    presenceListeners.forEach((cb) => {
      try { cb(payload); } catch (err) { if (__DEV__) console.error('[Socket] presence listener error:', err); }
    });
  });

  socket.on('presence:snapshot', (payload: { entries: PresenceEntry[] }) => {
    ensureStoreImports();
    const presence = getPresenceStore();
    if (presence && Array.isArray(payload?.entries)) {
      try { presence.replaceAll(payload.entries); } catch {}
    }
  });

  return socket;
}

/**
 * Disconnect the socket and clean up listeners.
 */
export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  chatMessageListeners.clear();
  chatReadListeners.clear();
  chatTypingListeners.clear();
  chatDeliveredListeners.clear();
  queueUpdateListeners.clear();
  queueCalledListeners.clear();
  videoEventListeners.clear();
  videoLifecycleListeners.clear();
  incomingCallListeners.clear();
  presenceListeners.clear();
  emergencyLifecycleListeners.clear();
}

/**
 * Get the current socket instance (may be null if not connected).
 */
export function getSocket(): Socket | null {
  return socket;
}

// ── Internal helper ──
function _broadcastEmergency(event: EmergencyLifecycleType, raw: any) {
  const payload: EmergencyLifecyclePayload = {
    sessionId: raw?.sessionId || raw?.session?._id || raw?._id,
    session: raw?.session,
    patient: raw?.patient || raw?.session?.patient,
    doctor: raw?.doctor || raw?.session?.doctor,
    type: raw?.type || raw?.session?.type,
    reason: raw?.reason,
    symptoms: raw?.symptoms,
    pain: raw?.pain,
    acceptedAt: raw?.acceptedAt,
    endedAt: raw?.endedAt,
    durationSec: raw?.durationSec,
    videoSessionId: raw?.videoSessionId || raw?.session?.videoSession,
    roomId: raw?.roomId,
  };
  emergencyLifecycleListeners.forEach((cb) => {
    try { cb(event, payload); } catch (err) { if (__DEV__) console.error('[Socket] emergency listener error:', err); }
  });
}

// ── Chat ──
/**
 * Subscribe to chat messages.
 * Returns the callback for convenience (use with offChatMessage).
 */
export function onChatMessage(cb: ChatMessageCallback): ChatMessageCallback {
  chatMessageListeners.add(cb);
  return cb;
}

export function offChatMessage(cb: ChatMessageCallback): void {
  chatMessageListeners.delete(cb);
}

export function onChatRead(cb: (p: ChatReadPayload) => void) {
  chatReadListeners.add(cb);
  return cb;
}
export function offChatRead(cb: (p: ChatReadPayload) => void) {
  chatReadListeners.delete(cb);
}

export function onChatTyping(cb: (p: ChatTypingPayload) => void) {
  chatTypingListeners.add(cb);
  return cb;
}
export function offChatTyping(cb: (p: ChatTypingPayload) => void) {
  chatTypingListeners.delete(cb);
}

export function onChatDelivered(cb: (p: ChatDeliveredPayload) => void) {
  chatDeliveredListeners.add(cb);
  return cb;
}
export function offChatDelivered(cb: (p: ChatDeliveredPayload) => void) {
  chatDeliveredListeners.delete(cb);
}

/**
 * Send a chat message to a specific session via socket (emits chat:message).
 * Server persists + rebroadcasts to the room.
 */
export function sendChatMessage(sessionId: string, message: string): void {
  if (!socket?.connected) {
    console.warn('[Socket] Cannot send message: socket not connected');
    return;
  }
  socket.emit('chat:message', { sessionId, message, content: message });
}

/**
 * Notify the other side that the local user is typing.
 * Throttle the caller (don't fire on every keystroke).
 * Sends `roomId` because the backend videoHandler scopes chat events to the video room.
 */
export function emitTyping(roomId: string): void {
  if (!socket?.connected) return;
  socket.emit('chat:typing', { roomId, isTyping: true });
}

/**
 * Acknowledge a message as read (real-time). Backend persists `readBy[]`.
 * Sends `roomId` because the backend videoHandler scopes chat events to the video room.
 */
export function emitChatRead(roomId: string, messageId: string): void {
  if (!socket?.connected) return;
  socket.emit('chat:read', { roomId, messageId });
}

// ── Queue ──
export function onQueueUpdate(cb: QueueUpdateCallback): QueueUpdateCallback {
  queueUpdateListeners.add(cb);
  return cb;
}
export function offQueueUpdate(cb: QueueUpdateCallback): void {
  queueUpdateListeners.delete(cb);
}
export function onQueueCalled(cb: QueueCalledCallback): QueueCalledCallback {
  queueCalledListeners.add(cb);
  return cb;
}
export function offQueueCalled(cb: QueueCalledCallback): void {
  queueCalledListeners.delete(cb);
}

// ── Video signaling (WebRTC) ──
export function joinVideoRoom(roomId: string, token: string, iv: string): void {
  _activeVideoRoom = { roomId, token, iv };
  if (!socket?.connected) {
    console.warn('[Socket] Cannot join video room: socket not connected');
    return;
  }
  socket.emit('video:join-room', { roomId, token, iv });
}

export function leaveVideoRoom(roomId: string): void {
  _activeVideoRoom = null;
  if (!socket?.connected) return;
  socket.emit('video:leave-room', { roomId });
}

export function sendVideoOffer(roomId: string, sdp: any): void {
  if (!socket?.connected) return;
  socket.emit('video:offer', { roomId, sdp });
}

export function sendVideoAnswer(roomId: string, sdp: any): void {
  if (!socket?.connected) return;
  socket.emit('video:answer', { roomId, sdp });
}

export function sendIceCandidate(roomId: string, candidate: any): void {
  if (!socket?.connected) return;
  socket.emit('video:ice-candidate', { roomId, candidate });
}

export function sendMediaToggle(roomId: string, mediaType: 'audio' | 'video', enabled: boolean): void {
  if (!socket?.connected) return;
  socket.emit('video:toggle-media', { roomId, mediaType, enabled });
}

export function onVideoEvent(cb: VideoEventCallback): VideoEventCallback {
  videoEventListeners.add(cb);
  return cb;
}
export function offVideoEvent(cb: VideoEventCallback): void {
  videoEventListeners.delete(cb);
}

// ── Video lifecycle ──
export function onVideoLifecycle(cb: VideoLifecycleCallback): VideoLifecycleCallback {
  videoLifecycleListeners.add(cb);
  return cb;
}
export function offVideoLifecycle(cb: VideoLifecycleCallback): void {
  videoLifecycleListeners.delete(cb);
}

// ── Incoming call ──
export function onIncomingCall(cb: IncomingCallCallback): IncomingCallCallback {
  incomingCallListeners.add(cb);
  return cb;
}
export function offIncomingCall(cb: IncomingCallCallback): void {
  incomingCallListeners.delete(cb);
}

// ── Presence ──
export function onPresenceChange(cb: PresenceCallback): PresenceCallback {
  presenceListeners.add(cb);
  return cb;
}
export function offPresenceChange(cb: PresenceCallback): void {
  presenceListeners.delete(cb);
}

// ── Emergency lifecycle ──
export function onEmergencyLifecycle(cb: EmergencyLifecycleCallback): EmergencyLifecycleCallback {
  emergencyLifecycleListeners.add(cb);
  return cb;
}
export function offEmergencyLifecycle(cb: EmergencyLifecycleCallback): void {
  emergencyLifecycleListeners.delete(cb);
}
