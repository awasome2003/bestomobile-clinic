import client from './client';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export interface Consent {
  _id: string;
  patient: { _id: string; name: string; patientId?: string };
  consentType: 'data_sharing' | 'treatment' | 'research' | 'marketing';
  grantedTo?: { _id: string; name: string };
  scope: 'read' | 'read_write';
  purpose?: string;
  status: 'active' | 'revoked' | 'expired';
  grantedAt?: string;
  revokedAt?: string;
  expiresAt?: string;
  createdBy?: { _id: string; name: string };
  createdAt?: string;
  updatedAt?: string;
}

export const consentApi = {
  list: (params?: PaginationParams & { patient?: string; status?: string }): Promise<PaginatedResponse<Consent>> =>
    client.get(`/consents${qs(params)}`),

  get: (id: string): Promise<ApiResponse<Consent>> =>
    client.get(`/consents/${id}`),
};
