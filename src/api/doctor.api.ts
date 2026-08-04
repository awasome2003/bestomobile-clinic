import client from './client';
import type {
  DoctorStats, Consultation, Appointment, Prescription, Medication,
  PatientProfile, UpdateAppointmentPayload, PatientCompliance,
  DoctorSchedule, ScheduleOverride, DoctorLeave, AvailabilitySummary,
} from '../types/models';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

export const doctorApi = {
  getStats: (): Promise<ApiResponse<DoctorStats>> =>
    client.get('/doctor/stats'),

  getProfile: (): Promise<ApiResponse<any>> =>
    client.get('/doctor/profile'),

  updateProfile: (data: { name?: string; phone?: string; specialization?: string; consultationFee?: number }): Promise<ApiResponse<any>> =>
    client.put('/doctor/profile', data),

  startConsultation: (data: { patient: string; appointmentId?: string; notes?: string }): Promise<ApiResponse<Consultation>> =>
    client.post('/doctor/consultations', data),

  updateConsultation: (id: string, data: Partial<Consultation>): Promise<ApiResponse<Consultation>> =>
    client.put(`/doctor/consultations/${id}`, data),

  completeConsultation: (id: string, data?: { doctorSignature: { dataUrl: string; ipAddress?: string }; reminderConfig?: object }): Promise<ApiResponse<Consultation>> =>
    client.put(`/doctor/consultations/${id}/complete`, data),

  uploadAttachment: (data: { treatmentId: string; file: string; type: string }): Promise<ApiResponse<any>> =>
    client.post('/doctor/attachments', data),

  listAttachments: (treatmentId: string): Promise<ApiResponse<any[]>> =>
    client.get(`/doctor/attachments/${treatmentId}`),

  createFollowUp: (data: { treatmentId: string; followUpDate: string; message?: string }): Promise<ApiResponse<any>> =>
    client.post('/doctor/follow-ups', data),

  listPatients: (params?: PaginationParams): Promise<PaginatedResponse<any>> =>
    client.get(`/doctor/patients${qs(params)}`),

  getAppointment: (id: string): Promise<ApiResponse<Appointment>> =>
    client.get(`/appointments/${id}`),

  listAppointments: (params?: PaginationParams & { status?: string; type?: string; date?: string; from?: string; to?: string }): Promise<PaginatedResponse<Appointment>> =>
    client.get(`/appointments${qs(params)}`),

  // Patient lookup
  getPatient: (id: string): Promise<ApiResponse<PatientProfile>> =>
    client.get(`/patients/${id}`),

  getPatientAppointments: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<Appointment>> =>
    client.get(`/appointments${qs({ ...params, patient: patientId })}`),

  getPatientPrescriptions: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<Prescription>> =>
    client.get(`/prescriptions${qs({ ...params, patient: patientId })}`),

  // Prescriptions
  createPrescription: (data: {
    patient: string;
    doctor?: string;
    appointment?: string;
    branch?: string;
    diagnosis: string;
    medications: Medication[];
    notes?: string;
    validUntil?: string;
  }): Promise<ApiResponse<Prescription>> =>
    client.post('/prescriptions', data),

  // Appointment status management
  updateAppointment: (id: string, data: UpdateAppointmentPayload): Promise<ApiResponse<Appointment>> =>
    client.put(`/appointments/${id}`, data),

  // Prescriptions
  getPrescription: (id: string): Promise<ApiResponse<Prescription>> =>
    client.get(`/prescriptions/${id}`),

  listPrescriptions: (params?: PaginationParams & { status?: string }): Promise<PaginatedResponse<Prescription>> =>
    client.get(`/prescriptions${qs(params)}`),

  // Care Compliance
  getPatientCompliance: (patientId: string): Promise<ApiResponse<PatientCompliance>> =>
    client.get(`/doctor/patients/${patientId}/compliance`),
  togglePatientTaskReminder: (patientId: string, taskId: string): Promise<ApiResponse<{ taskId: string; isActive: boolean }>> =>
    client.put(`/doctor/patients/${patientId}/care-tasks/${taskId}/toggle`),

  // Schedule Management (self-service — auto-resolves doctor ID from JWT)
  getSchedule: (_doctorId?: string, branchId?: string): Promise<ApiResponse<DoctorSchedule[]>> =>
    client.get(`/doctor/schedule${qs({ branch: branchId })}`),
  updateSchedule: (doctorId: string, data: any): Promise<ApiResponse<DoctorSchedule>> =>
    client.put(`/doctors/${doctorId}/schedule`, data),
  getAvailabilitySummary: (month: number, year: number, branchId?: string): Promise<ApiResponse<AvailabilitySummary>> =>
    client.get(`/doctors/schedule/availability-summary${qs({ month, year, branch: branchId })}`),

  // Schedule Overrides
  getOverrides: (doctorId: string, params?: { branch?: string; month?: number; year?: number }): Promise<PaginatedResponse<ScheduleOverride>> =>
    client.get(`/doctors/${doctorId}/overrides${qs(params)}`),
  createOverride: (doctorId: string, data: any): Promise<ApiResponse<ScheduleOverride>> =>
    client.post(`/doctors/${doctorId}/overrides`, data),
  deleteOverride: (doctorId: string, overrideId: string): Promise<ApiResponse<null>> =>
    client.delete(`/doctors/${doctorId}/overrides/${overrideId}`),

  // Leaves (self-service — auto-resolves doctor ID from JWT)
  getLeaves: (_doctorId?: string): Promise<PaginatedResponse<DoctorLeave>> =>
    client.get(`/doctor/leaves${qs({ upcoming: 'true', limit: 50 })}`),
  createLeave: (_doctorId: string, data: any): Promise<ApiResponse<DoctorLeave>> =>
    client.post('/doctor/leaves', data),
  deleteLeave: (_doctorId: string, leaveId: string): Promise<ApiResponse<null>> =>
    client.delete(`/doctor/leaves/${leaveId}`),

  // Self-service overrides (uses /doctor prefix — auto-resolves doctor ID from JWT)
  getOwnOverrides: (params?: { branch?: string; month?: number; year?: number; limit?: number }): Promise<PaginatedResponse<ScheduleOverride>> =>
    client.get(`/doctor/overrides${qs(params)}`),
  createOwnOverride: (data: { date: string; type: string; branch: string; slots?: { startTime: string; endTime: string }[]; reason?: string }): Promise<ApiResponse<ScheduleOverride>> =>
    client.post('/doctor/overrides', data),
  deleteOwnOverride: (overrideId: string): Promise<ApiResponse<null>> =>
    client.delete(`/doctor/overrides/${overrideId}`),

  // Holiday visibility (read-only)
  getHolidays: (params?: { limit?: number }): Promise<PaginatedResponse<any>> =>
    client.get(`/doctor/holidays${qs(params)}`),

  // Prescription Edit/Cancel
  updatePrescription: (id: string, data: {
    diagnosis?: string;
    medications?: Medication[];
    notes?: string;
    validUntil?: string;
    status?: string;
  }): Promise<ApiResponse<Prescription>> =>
    client.put(`/prescriptions/${id}`, data),

  cancelPrescription: (id: string): Promise<ApiResponse<Prescription>> =>
    client.put(`/prescriptions/${id}/cancel`),

  // Prescription Reminders
  enablePrescriptionReminders: (patientId: string, prescriptionId: string): Promise<ApiResponse<any>> =>
    client.post(`/doctor/patients/${patientId}/prescriptions/${prescriptionId}/enable-reminders`),

  disablePrescriptionReminders: (patientId: string, prescriptionId: string): Promise<ApiResponse<any>> =>
    client.delete(`/doctor/patients/${patientId}/prescriptions/${prescriptionId}/disable-reminders`),

  // Current Room
  getCurrentRoom: (): Promise<ApiResponse<any>> =>
    client.get('/doctor/current-room'),

  // Appointment Creation
  createAppointment: (data: {
    patient: string;
    doctor: string;
    scheduledAt: string;
    duration?: number;
    type?: string;
    reason?: string;
    notes?: string;
    branch?: string;
    source?: string;
  }): Promise<ApiResponse<Appointment>> =>
    client.post('/appointments', data),

  // Compliance Summary
  getComplianceSummary: (): Promise<ApiResponse<any>> =>
    client.get('/doctor/compliance-summary'),

  // Consultation History
  listConsultations: (params?: PaginationParams & { status?: string; search?: string }): Promise<PaginatedResponse<any>> =>
    client.get(`/doctor/consultations${qs(params)}`),

  // Availability Overview
  getAvailabilityOverview: (date: string, branch?: string, department?: string): Promise<ApiResponse<any[]>> =>
    client.get(`/appointments/availability-overview${qs({ date, branch, department })}`),

  // Calendar Feeds (ICS)
  generateCalendarFeed: (data?: { showPatientNames?: boolean }): Promise<ApiResponse<any>> =>
    client.post('/calendar-feeds/my-feed', data || {}),
  listCalendarFeeds: (): Promise<ApiResponse<any[]>> =>
    client.get('/calendar-feeds/my-feeds'),
  updateCalendarFeed: (feedId: string, data: { showPatientNames?: boolean; isEnabled?: boolean }): Promise<ApiResponse<any>> =>
    client.put(`/calendar-feeds/${feedId}`, data),
  revokeCalendarFeed: (feedId: string): Promise<ApiResponse<null>> =>
    client.delete(`/calendar-feeds/${feedId}`),
  regenerateCalendarFeed: (feedId: string): Promise<ApiResponse<any>> =>
    client.post(`/calendar-feeds/${feedId}/regenerate`),
};
