export const APPOINTMENT_STATUS = {
  REQUESTED: 'requested',
  CONFIRMED: 'confirmed',
  CHECKED_IN: 'checked_in',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
} as const;

export const INVOICE_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  PAID: 'paid',
  OVERDUE: 'overdue',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
} as const;

export const PRESCRIPTION_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export const CONSENT_STATUS = {
  ACTIVE: 'active',
  REVOKED: 'revoked',
  EXPIRED: 'expired',
} as const;

export const CONSENT_TYPE = {
  DATA_SHARING: 'data_sharing',
  TREATMENT: 'treatment',
  RESEARCH: 'research',
  MARKETING: 'marketing',
} as const;

export const EMERGENCY_SESSION_TYPE = {
  CHAT: 'chat',
  VIDEO: 'video',
} as const;

export const EMERGENCY_SESSION_STATUS = {
  REQUESTED: 'requested',
  ACTIVE: 'active',
  ENDED: 'ended',
  MISSED: 'missed',
} as const;

export const NOTIFICATION_TYPE = {
  APPOINTMENT: 'appointment',
  PAYMENT: 'payment',
  SYSTEM: 'system',
  ALERT: 'alert',
  REMINDER: 'reminder',
} as const;

export const APPOINTMENT_TYPE = {
  CONSULTATION: 'consultation',
  FOLLOW_UP: 'follow_up',
  PROCEDURE: 'procedure',
  EMERGENCY: 'emergency',
  TELECONSULT: 'teleconsult',
} as const;
