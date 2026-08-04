import client from './client';
import type {
  DentalScan,
  DentalScanResult,
  DoctorRecommendation,
  InitiateScanPayload,
  UploadImagePayload,
  ReviewDentalScanPayload,
} from '../types/models';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export const dentalScanApi = {
  /** Step 1: Initiate a guided scan (consent + creates record) */
  initiate: (data: InitiateScanPayload): Promise<ApiResponse<DentalScan>> =>
    client.post('/dental-scans', data),

  /** Step 2: Upload a single image for a specific angle */
  uploadImage: (scanId: string, data: UploadImagePayload): Promise<ApiResponse<DentalScan>> =>
    client.put(`/dental-scans/${scanId}/upload`, data),

  /** Step 3: Trigger AI analysis (requires all angles for the scan's mode) */
  triggerAnalysis: (scanId: string): Promise<ApiResponse<DentalScan>> =>
    client.post(`/dental-scans/${scanId}/analyze`),

  /** Step 4: Get AI scan result (observations + summary) */
  getResult: (scanId: string): Promise<ApiResponse<DentalScanResult>> =>
    client.get(`/dental-scans/${scanId}/result`),

  /** Step 5: Get doctor recommendations based on observations */
  getRecommendations: (scanId: string, params?: { branch?: string }): Promise<ApiResponse<DoctorRecommendation[]>> =>
    client.get(`/dental-scans/${scanId}/recommendations${qs(params)}`),

  /** Validate a frame during positioning (pre-capture, real-time) */
  validateFrame: (scanId: string, data: { imageData: string; expectedAngle: string; mimeType?: string }): Promise<ApiResponse<{ valid: boolean; feedback: string; confidence: number }>> =>
    client.post(`/dental-scans/${scanId}/validate-frame`, data),

  /** Detect visible teeth per angle (post-capture) */
  detectTeeth: (scanId: string, data: { imageData: string; angle: string; mimeType?: string }): Promise<ApiResponse<{ teethVisible: number[]; quadrants: string[]; confidence: number }>> =>
    client.post(`/dental-scans/${scanId}/detect-teeth`, data),

  /** List scans — patient sees own, doctor sees all */
  list: (
    params?: PaginationParams & {
      status?: string; pendingReview?: string; hasReview?: string;
      /** Narrow to one profile. Omitted, a guardian sees their own plus dependents'. */
      patientId?: string;
    },
  ): Promise<PaginatedResponse<DentalScan>> =>
    client.get(`/dental-scans/history${qs(params)}`),

  /** Get a single scan by ID */
  getById: (id: string): Promise<ApiResponse<DentalScan>> =>
    client.get(`/dental-scans/${id}`),

  /** Doctor submits review for a scan */
  review: (id: string, data: ReviewDentalScanPayload): Promise<ApiResponse<DentalScan>> =>
    client.put(`/dental-scans/${id}/review`, data),
};
