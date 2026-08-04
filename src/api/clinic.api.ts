import client from './client';
import type { Department, Doctor, Branch } from '../types/models';
import type { ApiResponse, PaginatedResponse } from '../types/api';
import { qs } from './helpers';

export const clinicApi = {
  listDepartments: (): Promise<PaginatedResponse<Department>> =>
    client.get('/portal/departments'),

  listDoctors: (params?: {
    department?: string;
    branch?: string;
    specialization?: string;
    search?: string;
  }): Promise<PaginatedResponse<Doctor>> =>
    client.get(`/portal/doctors${qs({ ...params, limit: 50 })}`),

  getDoctor: (id: string): Promise<ApiResponse<Doctor>> =>
    client.get(`/portal/doctors/${id}`),

  listBranches: (): Promise<PaginatedResponse<Branch>> =>
    client.get('/branches'),
};
