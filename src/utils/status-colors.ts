import type { AppointmentStatus, InvoiceStatus, ConsentStatus, PrescriptionStatus, EmergencyStatus } from '../types/models';

type StatusColorKey = 'success' | 'warning' | 'error' | 'info' | 'primary' | 'textTertiary';

const appointmentStatusColorMap: Record<AppointmentStatus, StatusColorKey> = {
  requested: 'warning',
  confirmed: 'warning',
  checked_in: 'info',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'error',
  no_show: 'error',
};

const invoiceStatusColorMap: Record<InvoiceStatus, StatusColorKey> = {
  draft: 'textTertiary',
  sent: 'warning',
  paid: 'success',
  overdue: 'error',
  cancelled: 'textTertiary',
  refunded: 'info',
};

const consentStatusColorMap: Record<ConsentStatus, StatusColorKey> = {
  active: 'success',
  revoked: 'error',
  expired: 'textTertiary',
};

const prescriptionStatusColorMap: Record<PrescriptionStatus, StatusColorKey> = {
  active: 'success',
  completed: 'textTertiary',
  cancelled: 'error',
};

const emergencyStatusColorMap: Record<EmergencyStatus, StatusColorKey> = {
  requested: 'warning',
  active: 'error',
  ended: 'textTertiary',
  missed: 'error',
  cancelled: 'textTertiary',
};

export function getAppointmentStatusColor(status: AppointmentStatus): StatusColorKey {
  return appointmentStatusColorMap[status] || 'textTertiary';
}

export function getInvoiceStatusColor(status: InvoiceStatus): StatusColorKey {
  return invoiceStatusColorMap[status] || 'textTertiary';
}

export function getConsentStatusColor(status: ConsentStatus): StatusColorKey {
  return consentStatusColorMap[status] || 'textTertiary';
}

export function getPrescriptionStatusColor(status: PrescriptionStatus): StatusColorKey {
  return prescriptionStatusColorMap[status] || 'textTertiary';
}

export function getEmergencyStatusColor(status: EmergencyStatus): StatusColorKey {
  return emergencyStatusColorMap[status] || 'textTertiary';
}

export function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
