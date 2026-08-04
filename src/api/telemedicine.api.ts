import client from './client';
import type {
  VideoSession,
  JoinSessionResponse,
  ChatMessageItem,
} from '../types/models';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

// ── Presence ──
export type PresenceStatus = 'online' | 'busy' | 'dnd' | 'offline';

export interface PresenceEntry {
  userId: string;
  name?: string;
  role?: string;
  avatar?: string;
  status: PresenceStatus;
  lastSeenAt?: string;
  inCall?: boolean;
}

export interface PresenceSnapshot {
  doctors: PresenceEntry[];
  receptionists?: PresenceEntry[];
  updatedAt: string;
}

// ── Chat file share ──
export interface ChatFileUploadPayload {
  uri: string;
  name: string;
  type: string; // mime
  size?: number;
}

export const telemedicineApi = {
  // ── Sessions ──
  list: (params?: PaginationParams & {
    status?: string;
    type?: string;
    appointment?: string;
    role?: 'patient' | 'doctor';
  }): Promise<PaginatedResponse<VideoSession>> =>
    client.get(`/telemedicine${qs(params)}`),

  getById: (id: string): Promise<ApiResponse<VideoSession>> =>
    client.get(`/telemedicine/${id}`),

  create: (data: {
    patient: string;
    doctor?: string;
    branch?: string;
    appointment?: string;
    type: 'emergency' | 'scheduled' | 'follow_up';
    scheduledAt?: string;
    maxDuration?: number;
    reason?: string;
  }): Promise<ApiResponse<VideoSession>> =>
    client.post('/telemedicine', data),

  join: (id: string): Promise<ApiResponse<JoinSessionResponse>> =>
    client.post(`/telemedicine/${id}/join`),

  /**
   * Decline an incoming video call invitation (Wave 4 contract).
   * Backend emits `video:call-ended` with `endedBy=<actor>`, `reason='declined'`.
   */
  decline: (id: string, data?: { reason?: string }): Promise<ApiResponse<VideoSession>> =>
    client.put(`/telemedicine/${id}/decline`, data ?? {}),

  end: (id: string, data?: { notes?: string; diagnosis?: string }): Promise<ApiResponse<VideoSession>> =>
    client.put(`/telemedicine/${id}/end`, data),

  cancel: (id: string, data?: { reason?: string }): Promise<ApiResponse<VideoSession>> =>
    client.put(`/telemedicine/${id}/cancel`, data),

  /**
   * Patient consent toggle for the active call.
   * Emits a socket lifecycle event so the doctor side reflects opt-in/out instantly.
   * Backend expects `{ consent: boolean }` (single boolean field).
   */
  updateConsent: (
    id: string,
    data: { consent: boolean },
  ): Promise<ApiResponse<VideoSession>> =>
    client.put(`/telemedicine/${id}/consent`, data),

  // ── Chat ──
  sendMessage: (
    id: string,
    data: { content: string; type?: 'text' | 'system' | 'file' | 'image'; attachment?: any },
  ): Promise<ApiResponse<ChatMessageItem>> =>
    client.post(`/telemedicine/${id}/messages`, data),

  getMessages: (
    id: string,
    params?: PaginationParams & { before?: string },
  ): Promise<PaginatedResponse<ChatMessageItem>> =>
    client.get(`/telemedicine/${id}/messages${qs(params)}`),

  /**
   * Mark a single chat message as read.
   * Backend persists `readBy[]` and emits `chat:read` to the room.
   */
  markRead: (
    id: string,
    messageId: string,
  ): Promise<ApiResponse<{ messageId: string; readAt: string }>> =>
    client.post(`/telemedicine/${id}/messages/${messageId}/read`),

  /**
   * Bulk-acknowledge all messages up to (and including) a given message id.
   * Convenience to drain the unread badge in one call.
   */
  markAllRead: (
    id: string,
    upToMessageId: string,
  ): Promise<ApiResponse<{ count: number }>> =>
    client.post(`/telemedicine/${id}/messages/${upToMessageId}/read`, {
      upTo: true,
    }),

  /**
   * Upload a file attachment into the session chat thread.
   * The file should already be uploaded (e.g., via a general upload endpoint).
   * This endpoint registers the file URL with the session and creates a chat message.
   * Backend expects JSON: { name, url, mimeType, size }.
   */
  shareFile: (id: string, file: { name: string; url: string; mimeType: string; size?: number }): Promise<ApiResponse<ChatMessageItem>> =>
    client.post(`/telemedicine/${id}/files`, {
      name: file.name,
      url: file.url,
      mimeType: file.mimeType,
      size: file.size ?? 0,
    }),

  // ── Presence ──
  /**
   * Doctor toggles their availability state.
   * Emits `presence:change` to the tenant doctor + receptionist rooms.
   */
  setPresence: (status: PresenceStatus): Promise<ApiResponse<PresenceEntry>> =>
    client.post('/telemedicine/presence', { status }),

  /**
   * Snapshot of current presence map for the tenant (used on Receptionist screens
   * and for the patient "doctor is online" badge).
   */
  getPresenceSnapshot: (params?: { role?: 'doctor' | 'receptionist' }): Promise<ApiResponse<PresenceSnapshot>> =>
    client.get(`/telemedicine/presence${qs(params)}`),

  // ── Session extension ──
  extend: (id: string): Promise<ApiResponse<{
    expiresAt: string;
    maxDuration: number;
    extensionsUsed: number;
    maxExtensions: number;
  }>> => client.put(`/telemedicine/${id}/extend`),

  // ── Connection Events ──
  logEvent: (
    id: string,
    data: { event: string; metadata?: Record<string, unknown> },
  ): Promise<ApiResponse<{ logged: boolean }>> =>
    client.post(`/telemedicine/${id}/events`, data),
};
