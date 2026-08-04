import client from './client';
import type { Notification } from '../types/models';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export const notificationApi = {
  list: (params?: PaginationParams): Promise<PaginatedResponse<Notification>> =>
    client.get(`/notifications${qs(params)}`),

  unreadCount: (): Promise<ApiResponse<{ unreadCount: number }>> =>
    client.get('/notifications/unread-count'),

  markAsRead: (id: string): Promise<ApiResponse<Notification>> =>
    client.put(`/notifications/${id}/read`),

  markAllRead: (): Promise<ApiResponse<null>> =>
    client.put('/notifications/read-all'),

  deleteNotification: (id: string): Promise<ApiResponse<null>> =>
    client.delete(`/notifications/${id}`),

  updatePreferences: (data: { preferredChannel: string }): Promise<ApiResponse<any>> =>
    client.put('/portal/notification-preferences', data),
};
