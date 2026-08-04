import client from './client';
import type { ApiResponse } from '../types/api';
import type { ConsultationRoom, DoctorPresence, WaitingPatient, BranchCapacity, ActivityEvent } from '../types/models';
import { qs } from './helpers';

export const branchApi = {
  listRooms: (branchId?: string): Promise<ApiResponse<ConsultationRoom[]>> =>
    client.get(`/branches/rooms${qs({ branch: branchId })}`),

  getDoctorPresence: (branchId?: string): Promise<ApiResponse<DoctorPresence[]>> =>
    client.get(`/branches/monitor/presence${qs({ branch: branchId })}`),

  getWaitingPatients: (branchId?: string): Promise<ApiResponse<WaitingPatient[]>> =>
    client.get(`/branches/monitor/waiting${qs({ branch: branchId })}`),

  getBranchCapacity: (): Promise<ApiResponse<BranchCapacity[]>> =>
    client.get('/branches/monitor/capacity'),

  getActivityFeed: (branchId?: string, limit?: number): Promise<ApiResponse<ActivityEvent[]>> =>
    client.get(`/branches/monitor/activity${qs({ branch: branchId, limit })}`),
};
