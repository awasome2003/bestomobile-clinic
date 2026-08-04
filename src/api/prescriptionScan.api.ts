import publicClient from './publicClient';
import type { ApiResponse } from '../types/api';

export interface PrescriptionMedication {
  name: string;
  dosage: string | null;
  frequency: string | null;
  duration: string | null;
  notes: string | null;
}

export interface PrescriptionScanResult {
  transcription: string;
  detectedLanguages: string[];
  medications: PrescriptionMedication[];
  patientName: string | null;
  doctorName: string | null;
  date: string | null;
  complaints: string | null;
  diagnosis: string | null;
  advice: string | null;
  confidence: 'low' | 'medium' | 'high';
  imageQuality: 'good' | 'fair' | 'poor';
  notes: string | null;
}

export interface PrescriptionTranslation {
  translatedText: string;
  targetLanguage: string;
  sourceLanguages: string[];
  translatedAt: string;
}

export interface PrescriptionScanResponse {
  scanId: string;
  sessionToken: string;
  status: 'pending' | 'completed' | 'failed';
  image: { fileUrl: string; fileName?: string };
  result?: PrescriptionScanResult;
  translation?: PrescriptionTranslation;
  modelVersion?: string;
  processingMs?: number;
  failureReason?: string;
  createdAt: string;
}

export const prescriptionScanApi = {
  /** Upload prescription image and get transcription (synchronous, 2-5s) */
  upload: (data: { imageData: string; mimeType: string; source?: string }): Promise<ApiResponse<PrescriptionScanResponse>> =>
    publicClient.post('/public/prescription-scan/upload', data),

  /** Translate transcription to target language */
  translate: (
    scanId: string,
    targetLanguage: string,
  ): Promise<ApiResponse<{ scanId: string; translation: PrescriptionTranslation }>> =>
    publicClient.post(`/public/prescription-scan/${scanId}/translate`, { targetLanguage }),

  /** Retrieve a saved scan */
  getScan: (scanId: string): Promise<ApiResponse<PrescriptionScanResponse>> =>
    publicClient.get(`/public/prescription-scan/${scanId}`),
};
