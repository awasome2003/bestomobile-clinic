export const queryKeys = {
  portal: {
    profiles: ['portal', 'profiles'] as const,
    dashboard: (patientId: string) => ['portal', 'dashboard', patientId] as const,
  },
  appointments: {
    all: ['appointments'] as const,
    list: (patientId: string, filters?: Record<string, unknown>) =>
      ['appointments', 'list', patientId, filters] as const,
    detail: (id: string) => ['appointments', 'detail', id] as const,
  },
  prescriptions: {
    list: (patientId: string) => ['prescriptions', 'list', patientId] as const,
    detail: (id: string) => ['prescriptions', 'detail', id] as const,
  },
  medicalHistory: {
    list: (patientId: string) => ['medicalHistory', 'list', patientId] as const,
  },
  payments: {
    list: (patientId: string) => ['payments', 'list', patientId] as const,
  },
  consents: {
    list: (patientId: string) => ['consents', 'list', patientId] as const,
  },
  shareTokens: {
    list: (patientId: string) => ['shareTokens', 'list', patientId] as const,
  },
  accessLog: {
    list: (patientId: string) => ['accessLog', 'list', patientId] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    unreadCount: ['notifications', 'unreadCount'] as const,
  },
  doctor: {
    stats: ['doctor', 'stats'] as const,
    patients: (search?: string) => ['doctor', 'patients', search] as const,
    schedule: (date?: string) => ['doctor', 'schedule', date] as const,
  },
} as const;
