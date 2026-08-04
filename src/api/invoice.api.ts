import client from './client';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
  itemType?: 'treatment' | 'medicine' | 'equipment' | 'lab' | 'consultation' | 'other';
  hsnCode?: string;
  taxRate?: number;
}

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  patient: { _id: string; name: string; patientId?: string };
  appointment?: { _id: string };
  doctor?: { _id: string; name: string };
  branch?: { _id: string; name: string };
  items: InvoiceItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  gstDetails?: {
    cgst: number;
    sgst: number;
    igst: number;
    cessAmount: number;
  };
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'partially_paid' | 'overdue' | 'cancelled' | 'refunded';
  paidAmount: number;
  paymentMethod?: string;
  paymentReference?: string;
  paidAt?: string;
  dueDate?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const invoiceApi = {
  list: (params?: PaginationParams & { patient?: string; status?: string }): Promise<PaginatedResponse<Invoice>> =>
    client.get(`/invoices${qs(params)}`),

  get: (id: string): Promise<ApiResponse<Invoice>> =>
    client.get(`/invoices/${id}`),

  getPdfUrl: (id: string): string =>
    `/invoices/${id}/pdf`,
};
