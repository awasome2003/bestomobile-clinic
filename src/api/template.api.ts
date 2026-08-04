import client from './client';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export interface ConsultationTemplate {
  _id: string;
  name: string;
  code: string;
  category: string;
  description?: string;
  chiefComplaint?: string;
  diagnosis?: string;
  treatment?: string;
  treatmentPlan?: string;
  notes?: string;
  followUpInstructions?: string;
  defaultPrescriptions?: {
    medication: string;
    dosage?: string;
    frequency?: string;
    duration?: string;
    notes?: string;
  }[];
  defaultCareTasks?: {
    title: string;
    taskType?: string;
    instructions?: string;
    frequency?: string;
  }[];
  defaultProcedure?: string;
  defaultPriority?: 'immediate' | 'urgent' | 'routine' | null;
  isSystemTemplate?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type CreateTemplatePayload = Pick<
  ConsultationTemplate,
  'name' | 'code' | 'category' | 'description' | 'chiefComplaint' | 'diagnosis' |
  'treatment' | 'treatmentPlan' | 'notes' | 'followUpInstructions' |
  'defaultPrescriptions' | 'defaultCareTasks' | 'defaultProcedure' | 'defaultPriority'
>;

export type UpdateTemplatePayload = Partial<CreateTemplatePayload>;

export const templateApi = {
  list: (params?: PaginationParams): Promise<PaginatedResponse<ConsultationTemplate>> =>
    client.get(`/doctor/templates${qs(params)}`),

  get: (id: string): Promise<ApiResponse<ConsultationTemplate>> =>
    client.get(`/doctor/templates/${id}`),

  create: (data: CreateTemplatePayload): Promise<ApiResponse<ConsultationTemplate>> =>
    client.post('/doctor/templates', data),

  update: (id: string, data: UpdateTemplatePayload): Promise<ApiResponse<ConsultationTemplate>> =>
    client.put(`/doctor/templates/${id}`, data),

  remove: (id: string): Promise<ApiResponse<null>> =>
    client.delete(`/doctor/templates/${id}`),
};
