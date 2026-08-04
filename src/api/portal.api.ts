import client from './client';
import publicClient from './publicClient';
import type {
  PatientProfile, Appointment, Prescription, Invoice, Consent,
  ShareToken, TreatmentRecord, Review, AccessLogEntry, EmergencySession,
  BookAppointmentPayload, CreateShareTokenPayload, SubmitReviewPayload,
  UploadInsurancePayload, PortalDashboard, VerifyPaymentPayload,
  CareTask, CareReminder, EnableRemindersResponse, ReminderResponsePayload,
  QueuePositionData, DoctorAvailability, AvailabilitySummary,
} from '../types/models';
import type { ApiResponse, PaginatedResponse, PaginationParams } from '../types/api';
import { qs } from './helpers';

// Lazy import to avoid circular dependency
let _getSlug: () => string;
function getSlug(): string {
  if (!_getSlug) {
    const { useAuthStore } = require('../store/auth.store');
    _getSlug = () => useAuthStore.getState().tenantSlug;
  }
  return _getSlug();
}

export const portalApi = {
  // Profiles
  getProfiles: (): Promise<ApiResponse<PatientProfile[]>> =>
    client.get('/portal/profiles'),
  getProfile: (patientId: string): Promise<ApiResponse<PatientProfile>> =>
    client.get(`/portal/profiles/${patientId}`),
  updateProfile: (patientId: string, data: Partial<Pick<PatientProfile, 'name' | 'phone' | 'dateOfBirth' | 'gender' | 'bloodGroup' | 'address' | 'emergencyContact'>>): Promise<ApiResponse<PatientProfile>> =>
    client.put(`/portal/profiles/${patientId}`, data),

  // Dashboard
  getDashboard: (patientId: string): Promise<ApiResponse<PortalDashboard>> =>
    client.get(`/portal/dashboard/${patientId}`),

  // Appointments
  listAppointments: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<Appointment>> =>
    client.get(`/portal/appointments${qs({ ...params, patientId })}`),
  getAppointment: (id: string): Promise<ApiResponse<Appointment>> =>
    client.get(`/portal/appointments/${id}`),
  bookAppointment: (patientId: string, data: BookAppointmentPayload): Promise<ApiResponse<Appointment>> =>
    client.post('/portal/appointments', { ...data, patientId }),
  cancelAppointment: (patientId: string, id: string, reason: string): Promise<ApiResponse<Appointment>> =>
    client.put(`/portal/appointments/${id}/cancel${qs({ patientId })}`, { reason }),
  rescheduleAppointment: (patientId: string, id: string, scheduledAt: string): Promise<ApiResponse<Appointment>> =>
    client.put(`/portal/appointments/${id}/reschedule${qs({ patientId })}`, { scheduledAt }),
  confirmAttendance: (patientId: string, appointmentId: string, status: 'confirmed' | 'declined'): Promise<ApiResponse<Appointment>> =>
    client.put(`/portal/appointments/${appointmentId}/confirm-attendance${qs({ patientId })}`, { status }),
  checkIn: (patientId: string, appointmentId: string): Promise<ApiResponse<any>> =>
    client.put(`/portal/appointments/${appointmentId}/check-in${qs({ patientId })}`),
  getQueuePosition: (appointmentId: string): Promise<ApiResponse<QueuePositionData>> =>
    client.get(`/portal/queue-position/${appointmentId}`),
  verifyAppointmentPayment: (data: VerifyPaymentPayload & { patientId: string }): Promise<ApiResponse<any>> =>
    client.post('/portal/appointments/verify-payment', data),

  // Emergency
  createEmergency: (patientId: string, data: { type: 'chat' | 'video'; reason?: string }): Promise<ApiResponse<EmergencySession>> =>
    client.post('/portal/emergency', { ...data, patientId }),

  // Prescriptions
  listPrescriptions: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<Prescription>> =>
    client.get(`/portal/prescriptions${qs({ ...params, patientId })}`),
  getPrescription: (id: string): Promise<ApiResponse<Prescription>> =>
    client.get(`/prescriptions/${id}`),

  // Medical History
  getMedicalHistory: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<TreatmentRecord>> =>
    client.get(`/portal/medical-history${qs({ ...params, patientId })}`),

  // Consultation Detail
  getConsultationDetail: (appointmentId: string, patientId: string): Promise<ApiResponse<any>> =>
    client.get(`/portal/consultations/${appointmentId}${qs({ patientId })}`),

  // Payments
  listPayments: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<Invoice>> =>
    client.get(`/portal/payments${qs({ ...params, patientId })}`),
  initiatePayment: (patientId: string, invoiceId: string): Promise<ApiResponse<any>> =>
    client.post(`/portal/payments/${invoiceId}/pay${qs({ patientId })}`),
  verifyInvoicePayment: (data: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; invoiceId: string; patientId: string }): Promise<ApiResponse<any>> =>
    client.post('/portal/payments/verify', data),

  // Share Records
  createShareToken: (patientId: string, data: CreateShareTokenPayload): Promise<ApiResponse<ShareToken>> =>
    client.post('/portal/share', { ...data, patientId }),
  listShareTokens: (patientId: string): Promise<ApiResponse<ShareToken[]>> =>
    client.get(`/portal/share${qs({ patientId })}`),
  revokeShareToken: (patientId: string, tokenId: string): Promise<ApiResponse<null>> =>
    client.delete(`/portal/share/${tokenId}${qs({ patientId })}`),
  // Public — view a shared record (no auth required)
  viewSharedRecord: (token: string, tenantSlug: string): Promise<ApiResponse<any>> =>
    publicClient.get(`/portal/share/view/${token}?tenant=${encodeURIComponent(tenantSlug)}`),

  // Consents
  listConsents: (patientId: string): Promise<ApiResponse<Consent[]>> =>
    client.get(`/portal/consents${qs({ patientId })}`),
  approveConsent: (patientId: string, consentId: string): Promise<ApiResponse<Consent>> =>
    client.put(`/portal/consents/${consentId}/approve${qs({ patientId })}`),
  revokeConsent: (patientId: string, consentId: string): Promise<ApiResponse<Consent>> =>
    client.put(`/portal/consents/${consentId}/revoke${qs({ patientId })}`),

  // Insurance
  uploadInsurance: (patientId: string, data: UploadInsurancePayload): Promise<ApiResponse<any>> =>
    client.post('/portal/insurance/upload', { ...data, patientId }),

  // Reviews
  submitReview: (patientId: string, data: SubmitReviewPayload): Promise<ApiResponse<Review>> =>
    client.post('/portal/reviews', { ...data, patientId }),

  // Financial
  getFinancialSummary: (patientId: string): Promise<ApiResponse<any>> =>
    client.get(`/portal/financial-summary/${patientId}`),
  getLedger: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<any>> =>
    client.get(`/portal/ledger${qs({ ...params, patientId })}`),
  getCreditNotes: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<any>> =>
    client.get(`/portal/credit-notes${qs({ ...params, patientId })}`),
  getInvoicePdf: (invoiceId: string, patientId: string): Promise<any> =>
    client.get(`/portal/invoices/${invoiceId}/pdf${qs({ patientId })}`, { responseType: 'blob' }),

  // Access Log
  getAccessLog: (patientId: string, params?: PaginationParams): Promise<PaginatedResponse<AccessLogEntry>> =>
    client.get(`/portal/access-log${qs({ ...params, patientId })}`),

  // Care Reminders
  enableReminders: (patientId: string, prescriptionId: string): Promise<ApiResponse<EnableRemindersResponse>> =>
    client.post(`/portal/prescriptions/${prescriptionId}/enable-reminders${qs({ patientId })}`),
  disableReminders: (patientId: string, prescriptionId: string): Promise<ApiResponse<{ cancelledReminders: number; cancelledJobs: number }>> =>
    client.delete(`/portal/prescriptions/${prescriptionId}/disable-reminders${qs({ patientId })}`),
  listCareTasks: (patientId: string, params?: PaginationParams & { status?: string }): Promise<PaginatedResponse<CareTask>> =>
    client.get(`/portal/care-tasks${qs({ ...params, patientId })}`),
  listTaskReminders: (patientId: string, taskId: string, params?: { range?: 'today'; status?: string }): Promise<ApiResponse<CareReminder[]>> =>
    client.get(`/portal/care-tasks/${taskId}/reminders${qs({ ...params, patientId })}`),
  respondToReminder: (patientId: string, taskId: string, reminderId: string, data: ReminderResponsePayload): Promise<ApiResponse<any>> =>
    client.put(`/portal/care-tasks/${taskId}/reminders/${reminderId}${qs({ patientId })}`, data),

  // Care Checklist Enhancements
  toggleTaskReminder: (patientId: string, taskId: string): Promise<ApiResponse<{ taskId: string; isActive: boolean; cancelledReminders?: number; newReminders?: number }>> =>
    client.put(`/portal/care-tasks/${taskId}/toggle${qs({ patientId })}`),
  getDailyCareSchedule: (patientId: string): Promise<ApiResponse<{ date: string; reminders: CareReminder[]; stats: { total: number; completed: number; pending: number; skipped: number; missed: number } }>> =>
    client.get(`/portal/care/today${qs({ patientId })}`),
  getDependentCompliance: (dependentId: string): Promise<ApiResponse<any>> =>
    client.get(`/portal/dependents/${dependentId}/compliance`),
  getDependentDailySchedule: (dependentId: string): Promise<ApiResponse<any>> =>
    client.get(`/portal/dependents/${dependentId}/care-today`),
  respondToReminderAsGuardian: (dependentId: string, taskId: string, reminderId: string, data: { status: string }): Promise<ApiResponse<any>> =>
    client.put(`/portal/dependents/${dependentId}/care-tasks/${taskId}/reminders/${reminderId}`, data),
  toggleDependentTaskReminder: (dependentId: string, taskId: string): Promise<ApiResponse<{ taskId: string; isActive: boolean }>> =>
    client.put(`/portal/dependents/${dependentId}/care-tasks/${taskId}/toggle`),

  // EOD Checklist batch respond
  batchRespondToReminders: (patientId: string, data: { responses: Array<{ reminderId: string; taskId: string; status: 'done' | 'skipped' }> }): Promise<ApiResponse<{ responded: number; results: any[] }>> =>
    client.put(`/portal/care-tasks/batch-respond${qs({ patientId })}`, data),

  // Dependent Management (Guardian)

  /**
   * Upgrade a `patient` account to `guardian` so it can manage dependents.
   * The role lives in the JWT, so a successful call returns
   * `requiresTokenRefresh: true` — the caller must refresh tokens before any
   * /portal/dependents route will pass `requireRole('guardian')`.
   */
  becomeGuardian: (): Promise<ApiResponse<{
    role: 'guardian';
    alreadyGuardian: boolean;
    requiresTokenRefresh: boolean;
  }>> => client.post('/portal/become-guardian', { consentAccepted: true }),

  listDependents: (): Promise<ApiResponse<any[]>> =>
    client.get('/portal/dependents'),
  createDependent: (data: {
    firstName: string; lastName: string; dateOfBirth: string; gender: string;
    consentAccepted: boolean;
    phone?: string; bloodGroup?: string; allergies?: string[];
    medicalHistory?: { conditions?: string[]; medications?: string[] };
  }): Promise<ApiResponse<any>> =>
    client.post('/portal/dependents', data),
  updateDependent: (dependentId: string, data: Record<string, any>): Promise<ApiResponse<any>> =>
    client.put(`/portal/dependents/${dependentId}`, data),
  detachDependent: (dependentId: string, data: { email: string; phone: string; password: string }): Promise<ApiResponse<any>> =>
    client.post(`/portal/dependents/${dependentId}/detach`, data),

  // Guardian Archives
  listDependentArchives: (): Promise<ApiResponse<any[]>> =>
    client.get('/portal/dependents/archives'),
  getDependentArchive: (archiveId: string): Promise<ApiResponse<any>> =>
    client.get(`/portal/dependents/archives/${archiveId}`),

  // Doctor Availability (for patient booking) — uses existing public endpoint
  getDoctorAvailability: (doctorId: string, date: string, branchId?: string): Promise<ApiResponse<DoctorAvailability>> =>
    publicClient.get(`/public/clinics/${getSlug()}/doctors/${doctorId}/availability?date=${date}${branchId ? `&branch=${branchId}` : ''}`),
  getDoctorAvailabilitySummary: (doctorId: string, month: number, year: number, branchId?: string): Promise<ApiResponse<AvailabilitySummary>> =>
    publicClient.get(`/public/clinics/${getSlug()}/doctors/${doctorId}/availability-summary?month=${month}&year=${year}${branchId ? `&branch=${branchId}` : ''}`),
};
