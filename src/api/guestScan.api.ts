import publicClient from './publicClient';
import type { ApiResponse } from '../types/api';

export interface GuestScanSession {
  _id: string;
  sessionToken: string;
  status: 'capturing' | 'processing' | 'completed' | 'failed';
}

export interface GuestScanUploadResult {
  uploadedAngles: string[];
  remaining: number;
}

export interface GuestScanObservation {
  type: string;
  area: string;
  toothNumbers: number[];
  confidence: 'low' | 'medium' | 'high';
  description: string;
}

export interface GuestScanResult {
  status: 'capturing' | 'processing' | 'completed' | 'failed';
  result?: {
    observations: GuestScanObservation[];
    overallSummary: string;
    recommendedSpecs: string[];
    disclaimer: string;
    healthScore?: {
      overall: number;
      teeth?: number;
      gums?: number;
      alignment?: number;
      hygiene?: number;
      label?: string;
    };
  };
}

export const guestScanApi = {
  /** Initiate a guest scan session (no auth required) */
  initiate: (): Promise<ApiResponse<GuestScanSession>> =>
    publicClient.post('/public/guest-scan/initiate', { consentGiven: true }),

  /** Upload a dental image for a specific angle */
  uploadImage: (
    token: string,
    data: { imageData: string; angle: string; mimeType: string },
  ): Promise<ApiResponse<GuestScanUploadResult>> =>
    publicClient.put(`/public/guest-scan/${token}/upload`, data),

  /** Submit lead capture data (name/email/phone) */
  submitLead: (
    token: string,
    data: { name: string; email: string; phone: string },
  ): Promise<ApiResponse<{ status: string }>> =>
    publicClient.post(`/public/guest-scan/${token}/lead`, data),

  /** Trigger AI analysis */
  triggerAnalysis: (token: string): Promise<ApiResponse<{ status: string }>> =>
    publicClient.post(`/public/guest-scan/${token}/analyze`),

  /** Poll scan status and results */
  getStatus: (token: string): Promise<ApiResponse<GuestScanResult>> =>
    publicClient.get(`/public/guest-scan/${token}/status`),

  /** Validate a captured dental frame for correct angle/quality */
  validateFrame: (
    token: string,
    data: { imageData: string; expectedAngle: string; mimeType: string },
  ): Promise<ApiResponse<{ valid: boolean; feedback: string; confidence: number }>> =>
    publicClient.post(`/public/guest-scan/${token}/validate-frame`, data),

  /** Detect visible teeth in captured frame (post-capture analysis) */
  detectTeeth: (
    token: string,
    data: { imageData: string; angle: string; mimeType: string },
  ): Promise<
    ApiResponse<{
      teethVisible: number[];
      quadrants: string[];
      confidence: number;
      qualityScore: number;
    }>
  > => publicClient.post(`/public/guest-scan/${token}/detect-teeth`, data),

  /** Send dental scan report to email */
  sendReport: (token: string): Promise<ApiResponse<{ email: string; reportId: string }>> =>
    publicClient.post(`/public/guest-scan/${token}/send-report`),
};
