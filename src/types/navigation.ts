import type { NavigatorScreenParams } from '@react-navigation/native';

// ── Shared ──
export type PolicyType = 'privacy' | 'terms' | 'data-security' | 'data-handling' | 'faq';

// ── Auth ──
export type AuthStackParamList = {
  Welcome: undefined;
  Onboarding: undefined;
  JoinClinic: undefined;
  Browse: { specialty?: string } | undefined;
  ClinicDetail: {
    slug?: string;
    clinicId?: string;
    clinicName?: string;
    clinicCode?: string;
    clinicLogo?: string;
    source?: 'browse' | 'qr';
  };
  DoctorDetail: {
    doctorId: string;
    clinicSlug: string;
    doctor?: {
      name: string;
      specializations: string[];
      clinicName?: string;
      [key: string]: any;
    };
  };
  UnifiedLogin: { email?: string; clinicId?: string; clinicName?: string; clinicCode?: string; clinicLogo?: string } | undefined;
  ClinicCode: { code?: string; returnTo?: 'UnifiedLogin' | 'Register' } | undefined;
  Register: { clinicId?: string; clinicName?: string; clinicCode?: string; clinicLogo?: string } | undefined;
  ForgotPassword: undefined;
  Policy: { type: PolicyType };
  DentalScanChatbot: undefined;
  PrescriptionScanner: undefined;
};

// ── Patient Tab Stacks ──
export type PatientHomeStackParamList = {
  Dashboard: undefined;
  NotificationList: undefined;
};

export type PatientAppointmentStackParamList = {
  AppointmentList: undefined;
  AppointmentDetail: { appointmentId: string };
  BookAppointment: { doctorId?: string; departmentId?: string };
};

export type PatientHealthStackParamList = {
  HealthHome: undefined;
  MedicalHistory: undefined;
  ConsultationDetail: { appointmentId: string };
  PrescriptionList: undefined;
  PrescriptionDetail: { prescriptionId: string };
  CareTaskList: undefined;
  CareTaskDetail: { taskId: string };
  DentalScanList: undefined;
  EodChecklist: { date: string; tasks?: string };
};

export type PatientProfileStackParamList = {
  ProfileHome: undefined;
  EditProfile: undefined;
  PaymentHistory: undefined;
  FinancialSummary: undefined;
  ShareRecords: undefined;
  ConsentList: undefined;
  AccessLog: undefined;
  AccessLogDetail: { entry: import('../types/models').AccessLogEntry };
  Review: { appointmentId?: string; doctorId?: string; doctorName?: string; doctorSpecialization?: string };
  Settings: undefined;
  Policy: { type: PolicyType };
  BecomeGuardian: undefined;
  Dependents: undefined;
  AddDependent: undefined;
  EditDependent: { dependent: any };
  DependentCompliance: { dependentId: string; dependentName: string };
};

export type PatientTabParamList = {
  HomeTab: NavigatorScreenParams<PatientHomeStackParamList>;
  AppointmentsTab: NavigatorScreenParams<PatientAppointmentStackParamList>;
  HealthTab: NavigatorScreenParams<PatientHealthStackParamList>;
  ProfileTab: NavigatorScreenParams<PatientProfileStackParamList>;
};

// ── Doctor Tab Stacks ──
export type DoctorHomeStackParamList = {
  Dashboard: undefined;
  NotificationList: undefined;
  RoomMonitor: { branchId?: string } | undefined;
  AnalyticsDashboard: undefined;
  QueueManagement: undefined;
};

export type DoctorTelemedicineStackParamList = {
  TelemedicineList: undefined;
  EmergencyQueue: undefined;
  ChatInbox: undefined;
};

export type DoctorScheduleStackParamList = {
  Schedule: { date?: string };
  ScheduleManagement: undefined;
  AppointmentDetail: { appointmentId: string };
  Consultation: { appointmentId: string; patientId: string };
  PrescriptionForm: { patientId: string; appointmentId: string; prescriptionId?: string };
  PrescriptionList: undefined;
  PrescriptionDetail: { prescriptionId: string };
  FollowUpList: undefined;
  ProcedureList: { appointmentId?: string };
  ProcedureAvailability: { procedureId: string; appointmentId?: string };
  TemplateList: undefined;
  TemplateForm: { templateId?: string };
  CreateAppointment: undefined;
  ConsultationList: undefined;
  ProcedureForm: { procedureId?: string };
  AvailabilityOverview: undefined;
  DentalScanReviewList: undefined;
  DentalScanReviewDetail: { scanId: string };
};

export type InventoryStackParamList = {
  InventoryList: undefined;
  InventoryDetail: { itemId: string };
  InventoryRestock: { itemId: string };
};

export type DoctorPatientsStackParamList = {
  PatientList: undefined;
  PatientRecord: { patientId: string };
  PatientCompliance: { patientId: string };
  ComplianceSummary: undefined;
  ConsentList: { patientId: string };
  ConsentDetail: { consentId: string };
  InvoiceList: { patientId: string };
  InvoiceDetail: { invoiceId: string };
};

// ── New v2 Stacks ──
export type DoctorInboxStackParamList = {
  InboxFeed: undefined;
};

export type DoctorMoreStackParamList = {
  MoreHome: undefined;
  // Profile & Account
  Profile: undefined;
  EditProfile: undefined;
  Settings: undefined;
  Policy: { type: PolicyType };
  // Clinic Operations
  InventoryList: undefined;
  InventoryDetail: { itemId: string };
  InventoryRestock: { itemId: string };
  RoomMonitor: { branchId?: string } | undefined;
  QueueManagement: undefined;
  // Clinical
  TemplateList: undefined;
  TemplateForm: { templateId?: string };
  ProcedureList: { appointmentId?: string };
  ProcedureForm: { procedureId?: string };
  ProcedureAvailability: { procedureId: string; appointmentId?: string };
  AvailabilityOverview: undefined;
  ScheduleManagement: undefined;
  PrescriptionList: undefined;
  PrescriptionDetail: { prescriptionId: string };
  FollowUpList: undefined;
  // Insights
  AnalyticsDashboard: undefined;
  ComplianceSummary: undefined;
  ConsultationList: undefined;
  // Telemedicine
  TelemedicineList: undefined;
};

// ── v2 Tab Layout (5 tabs) ──
export type DoctorTabParamList = {
  HomeTab: NavigatorScreenParams<DoctorHomeStackParamList>;
  ScheduleTab: NavigatorScreenParams<DoctorScheduleStackParamList>;
  InboxTab: NavigatorScreenParams<DoctorInboxStackParamList>;
  PatientsTab: NavigatorScreenParams<DoctorPatientsStackParamList>;
  MoreTab: NavigatorScreenParams<DoctorMoreStackParamList>;
};

// ── Modal ──
export type ModalParamList = {
  EmergencyChat: { sessionId: string; type: 'chat' | 'video' };
  VideoCall: { sessionId?: string; appointmentId?: string };
  IncomingCall: {
    sessionId: string;
    callerName?: string;
    callerRole?: string;
    callerAvatar?: string;
    type?: string;
    reason?: string;
    autoAccept?: boolean;
  };
  SessionChat: {
    sessionId: string;
    title?: string;
    subtitle?: string;
    avatar?: string;
    role?: 'patient' | 'doctor';
  };
  EmergencyTriage: undefined;
  DentalScanCamera: undefined;
  DentalScanResult: { scanId: string };
};

// ── Root ──
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  PatientApp: NavigatorScreenParams<PatientTabParamList>;
  DoctorApp: NavigatorScreenParams<DoctorTabParamList>;
  Modal: NavigatorScreenParams<ModalParamList>;
  SharedRecordView: { token: string; tenant: string };
};
