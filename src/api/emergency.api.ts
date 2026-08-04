import client from './client';
import type { EmergencySession, EmergencyStatus } from '../types/models';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export const emergencyApi = {
  list: (params?: PaginationParams & {
    status?: EmergencyStatus;
    type?: 'chat' | 'video';
  }): Promise<PaginatedResponse<EmergencySession>> =>
    client.get(`/emergency${qs(params)}`),

  getById: (id: string): Promise<ApiResponse<EmergencySession>> =>
    client.get(`/emergency/${id}`),

  /**
   * Doctor accepts an incoming emergency.
   * Backend auto-creates a paired VideoSession (type='emergency', status='waiting'),
   * emits `emergency:accepted` + dispatches incoming-call FCM to the patient.
   */
  accept: (id: string): Promise<ApiResponse<EmergencySession & { videoSession?: string; roomId?: string }>> =>
    client.put(`/emergency/${id}/accept`),

  /**
   * Doctor dismisses (passes on) an incoming emergency.
   * The session stays pending so another on-duty doctor can pick it up.
   */
  decline: (id: string, data?: { reason?: string }): Promise<ApiResponse<EmergencySession>> =>
    client.put(`/emergency/${id}/decline`, data ?? {}),

  /**
   * Patient cancels their own pending emergency request.
   */
  cancel: (id: string, data?: { reason?: string }): Promise<ApiResponse<EmergencySession>> =>
    client.put(`/emergency/${id}/cancel`, data ?? {}),

  end: (id: string, data?: { notes?: string }): Promise<ApiResponse<EmergencySession>> =>
    client.put(`/emergency/${id}/end`, data),
};
