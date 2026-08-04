import client from './client';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export interface QueueEntry {
  _id: string;
  patient: { _id: string; name: string; patientId?: string };
  doctor: { _id: string; name: string };
  appointment?: { _id: string };
  branch: { _id: string; name: string };
  department?: { _id: string; name: string };
  tokenNumber: number;
  status: 'waiting' | 'in_consultation' | 'completed' | 'cancelled' | 'no_show';
  priority: 'normal' | 'high' | 'emergency';
  room?: { _id: string; name: string };
  checkedInAt?: string;
  calledAt?: string;
  completedAt?: string;
  estimatedWaitMinutes?: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const queueApi = {
  list: (params?: PaginationParams): Promise<PaginatedResponse<QueueEntry>> =>
    client.get(`/queue${qs(params)}`),

  getCurrent: (): Promise<PaginatedResponse<QueueEntry>> =>
    client.get('/queue/current'),

  get: (id: string): Promise<ApiResponse<QueueEntry>> =>
    client.get(`/queue/${id}`),

  call: (id: string): Promise<ApiResponse<QueueEntry>> =>
    client.put(`/queue/${id}/call`),

  complete: (id: string): Promise<ApiResponse<QueueEntry>> =>
    client.put(`/queue/${id}/complete`),

  cancel: (id: string, reason?: string): Promise<ApiResponse<QueueEntry>> =>
    client.put(`/queue/${id}/cancel`, reason ? { reason } : {}),
};
