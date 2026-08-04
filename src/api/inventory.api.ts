import client from './client';
import type {
  InventoryItem, ProcedureTemplate, MaterialReservation,
  AvailabilityCheck, CreateItemPayload, RestockPayload,
  CreateReservationPayload,
} from '../types/models';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export const inventoryApi = {
  // Inventory Items
  listItems: (params?: PaginationParams & {
    branch?: string; category?: string; search?: string;
    lowStock?: boolean; expiring?: boolean;
  }): Promise<PaginatedResponse<InventoryItem>> =>
    client.get(`/inventory${qs(params)}`),

  getItem: (id: string): Promise<ApiResponse<InventoryItem>> =>
    client.get(`/inventory/${id}`),

  createItem: (data: CreateItemPayload): Promise<ApiResponse<InventoryItem>> =>
    client.post('/inventory', data),

  updateItem: (id: string, data: Partial<CreateItemPayload>): Promise<ApiResponse<InventoryItem>> =>
    client.put(`/inventory/${id}`, data),

  deleteItem: (id: string): Promise<ApiResponse<null>> =>
    client.delete(`/inventory/${id}`),

  restockItem: (id: string, data: RestockPayload): Promise<ApiResponse<InventoryItem>> =>
    client.put(`/inventory/${id}/restock`, data),

  getLowStock: (branch?: string): Promise<ApiResponse<InventoryItem[]>> =>
    client.get(`/inventory/low-stock${qs({ branch })}`),

  getExpiring: (params?: { days?: number; branch?: string }): Promise<ApiResponse<InventoryItem[]>> =>
    client.get(`/inventory/expiring${qs(params)}`),

  getReports: (params?: { type?: string; from?: string; to?: string; branch?: string }): Promise<ApiResponse<any>> =>
    client.get(`/inventory/reports${qs(params)}`),

  // Procedures
  listProcedures: (params?: PaginationParams & { category?: string }): Promise<PaginatedResponse<ProcedureTemplate>> =>
    client.get(`/procedures${qs(params)}`),

  createProcedure: (data: {
    name: string; code: string; category: string;
    requiredMaterials?: { item: string; quantity: number }[];
    estimatedDuration?: number; estimatedCost?: number;
  }): Promise<ApiResponse<ProcedureTemplate>> =>
    client.post('/procedures', data),

  updateProcedure: (id: string, data: Partial<{
    name: string; code: string; category: string;
    requiredMaterials: { item: string; quantity: number }[];
    estimatedDuration: number; estimatedCost: number;
  }>): Promise<ApiResponse<ProcedureTemplate>> =>
    client.put(`/procedures/${id}`, data),

  checkAvailability: (procedureId: string, branch: string): Promise<ApiResponse<AvailabilityCheck>> =>
    client.get(`/procedures/${procedureId}/check-availability${qs({ branch })}`),

  // Reservations
  createReservation: (data: CreateReservationPayload): Promise<ApiResponse<MaterialReservation>> =>
    client.post('/reservations', data),

  getReservation: (appointmentId: string): Promise<ApiResponse<MaterialReservation>> =>
    client.get(`/reservations/${appointmentId}`),

  releaseReservation: (id: string): Promise<ApiResponse<MaterialReservation>> =>
    client.delete(`/reservations/${id}`),
};
