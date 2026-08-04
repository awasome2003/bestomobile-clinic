// ── Refs (populated fields) ──
export interface PatientRef {
  _id: string;
  name: string;
  patientId?: string;
}

export interface DoctorRef {
  _id: string;
  name: string;
  specialization?: string;
}

export interface BranchRef {
  _id: string;
  name: string;
}

// ── Patient ──
export interface PatientProfile {
  _id: string;
  patientId: string;
  name: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  bloodGroup?: string;
  avatar?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  medicalHistory?: {
    allergies?: string[];
    medications?: string[];
    conditions?: string[];
    notes?: string;
  };
  insurance?: {
    provider?: string;
    policyNumber?: string;
    groupNumber?: string;
    validTill?: string;
  };
  emergencyContact?: {
    name?: string;
    phone?: string;
    relationship?: string;
  };
  primaryDoctor?: DoctorRef;
  guardian?: string;
  user: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ── Appointment ──
export type AppointmentStatus =
  | 'requested' | 'confirmed' | 'checked_in'
  | 'in_progress' | 'completed' | 'cancelled' | 'no_show';

export type AppointmentType =
  | 'consultation' | 'follow_up' | 'procedure' | 'emergency' | 'teleconsult';

export type PatientConfirmationStatus = 'pending' | 'confirmed' | 'declined';

export interface Appointment {
  _id: string;
  patient: PatientRef;
  doctor: DoctorRef;
  scheduledAt: string;
  duration: number;
  type: AppointmentType;
  status: AppointmentStatus;
  branch?: BranchRef;
  reason?: string;
  notes?: string;
  checkedInAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  invoice?: string;
  createdBy?: string;
  /** Configurable reminder timings (minutes before appointment) */
  reminderTimings?: number[];
  /** Patient attendance confirmation */
  patientConfirmation?: {
    status: PatientConfirmationStatus;
    respondedAt?: string;
    method?: 'app' | 'email' | 'sms';
  };
  createdAt: string;
  updatedAt: string;
}

export interface BookAppointmentPayload {
  doctor: string;
  scheduledAt: string;
  duration?: number;
  type: AppointmentType;
  reason?: string;
  branch?: string;
  source?: 'general' | 'chatbot' | 'walk_in' | 'portal';
  consultationFee?: number;
}

export interface VerifyPaymentPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  appointmentId: string;
}

export interface UpdateAppointmentPayload {
  status?: AppointmentStatus;
  notes?: string;
  cancelReason?: string;
}

// ── Prescription ──
export type PrescriptionStatus = 'active' | 'completed' | 'cancelled';

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Prescription {
  _id: string;
  patient: PatientRef;
  doctor: DoctorRef;
  appointment?: string;
  branch?: BranchRef;
  diagnosis: string;
  medications: Medication[];
  notes?: string;
  status: PrescriptionStatus;
  validUntil?: string;
  followUpRemindersEnabled?: boolean;
  reminderOptInAt?: string;
  tasksExtracted?: boolean;
  createdAt: string;
  updatedAt: string;
}

// ── Invoice ──
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'refunded';
export type PaymentMethod = 'cash' | 'card' | 'upi' | 'net_banking' | 'insurance' | 'other';

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
}

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  patient: PatientRef;
  appointment?: string;
  doctor?: DoctorRef;
  items: InvoiceItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  paidAmount: number;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  paidAt?: string;
  dueDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Consent ──
export type ConsentStatus = 'active' | 'revoked' | 'expired';
export type ConsentType = 'data_sharing' | 'treatment' | 'research' | 'marketing';

export interface Consent {
  _id: string;
  patient: PatientRef;
  consentType: ConsentType;
  grantedTo?: DoctorRef;
  scope: 'read' | 'read_write';
  purpose?: string;
  status: ConsentStatus;
  grantedAt?: string;
  revokedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Share Token ──
export type ShareRecordType = 'treatment' | 'prescription' | 'invoice' | 'all';

export interface ShareToken {
  _id: string;
  patient: string;
  token: string;
  recordType: ShareRecordType;
  recordId?: string;
  sharedBy: string;
  sharedWith?: string;
  expiresAt: string;
  accessCount: number;
  maxAccesses: number;
  isRevoked: boolean;
  revokedAt?: string;
  createdAt: string;
}

export interface CreateShareTokenPayload {
  recordType: ShareRecordType;
  recordId?: string;
  sharedWith?: string;
  expiresInHours: number;
  maxAccesses: number;
}

// ── Emergency ──
export type EmergencyType = 'chat' | 'video';
// Mirrors EMERGENCY_SESSION_STATUS in the API's src/config/constants.js.
export type EmergencyStatus = 'requested' | 'active' | 'ended' | 'missed' | 'cancelled';

export interface EmergencySession {
  _id: string;
  patient: PatientRef;
  type: EmergencyType;
  branch?: BranchRef;
  assignedDoctor?: DoctorRef;
  reason?: string;
  status: EmergencyStatus;
  createdAt: string;
  updatedAt: string;
}

// ── Video Session (Telemedicine) ──
export type VideoSessionStatus = 'requested' | 'scheduled' | 'waiting' | 'active' | 'paused' | 'ended' | 'cancelled' | 'expired' | 'no_show';
export type VideoSessionType = 'emergency' | 'scheduled' | 'follow_up';

export interface VideoSession {
  _id: string;
  type: VideoSessionType;
  status: VideoSessionStatus;
  patient: PatientRef;
  doctor: DoctorRef;
  branch?: BranchRef;
  appointment?: string;
  roomId: string;
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  duration?: number;
  maxDuration: number;
  reason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IceServer {
  urls: string;
  username?: string;
  credential?: string;
}

export interface JoinSessionResponse {
  roomId: string;
  token: string;
  iv: string;
  expiresAt: string;
  participantRole: 'doctor' | 'patient';
  iceServers: IceServer[];
  session: {
    _id: string;
    type: VideoSessionType;
    status: VideoSessionStatus;
    patient: PatientRef;
    doctor: DoctorRef;
    startedAt?: string;
    maxDuration: number;
  };
}

export interface ChatMessageItem {
  _id: string;
  session: string;
  sender: { _id: string; name: string };
  senderRole: 'doctor' | 'patient';
  type: 'text' | 'file' | 'image' | 'system';
  content: string;
  attachment?: { name: string; url: string; mimeType: string; size: number };
  createdAt: string;
}

// ── Notification ──
export type NotificationType = 'appointment' | 'payment' | 'system' | 'alert' | 'reminder';

export interface Notification {
  _id: string;
  recipient: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

// ── Treatment Record ──
export interface TreatmentRecord {
  _id: string;
  patient: PatientRef;
  doctor: DoctorRef;
  appointment?: { _id: string; scheduledAt: string; type: string };
  diagnosis?: string;
  treatment?: string;
  teeth?: number[];
  notes?: string;
  attachments?: Array<{
    _id: string;
    fileName: string;
    fileUrl: string;
    fileType: string;
  }>;
  status: string;
  createdAt: string;
  updatedAt: string;
}

// ── Review ──
export interface Review {
  _id: string;
  patient: PatientRef;
  doctor: DoctorRef;
  appointment?: string;
  rating: number;
  title?: string;
  comment?: string;
  isAnonymous: boolean;
  status: 'pending' | 'approved' | 'flagged';
  createdAt: string;
}

export interface SubmitReviewPayload {
  appointmentId: string;
  doctor: string;
  rating: number;
  title?: string;
  comment?: string;
  isAnonymous?: boolean;
}

// ── Access Log ──
export interface AccessLogEntry {
  _id: string;
  patient: PatientRef;
  accessedBy?: DoctorRef;
  accessType: 'view' | 'download' | 'share' | 'export';
  resource: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  shareToken?: string;
  createdAt: string;
}

// ── Clinic Resources ──
export interface Department {
  _id: string;
  name: string;
  code: string;
  branch: BranchRef;
  headOfDepartment?: DoctorRef;
  description?: string;
  isActive: boolean;
}

export interface Branch {
  _id: string;
  name: string;
  code: string;
  address?: { street?: string; city?: string; state?: string; zipCode?: string; country?: string };
  phone?: string;
  email?: string;
  operatingHours?: Array<{ day: string; openTime: string; closeTime: string; isClosed: boolean }>;
  isActive: boolean;
}

export interface Doctor {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  specialization?: string;
  department?: { _id: string; name: string };
  branch?: BranchRef;
  consultationFee?: number;
  licenseNumber?: string;
  isActive: boolean;
}

// ── Doctor Dashboard ──
export interface DoctorStats {
  todayTotal: number;
  todayCompleted: number;
  patientsThisMonth: number;
  revenueThisMonth: number;
  pendingEmergencies: number;
  nextAppointment: (Appointment & { patient: PatientRef }) | null;
  upcomingFollowUps: (Appointment & { patient: PatientRef })[];
}

export interface ConsultationVitals {
  bp?: string;
  temperature?: string;
  pulse?: string;
  spo2?: string;
  painScale?: string;
}

export interface ToothEntry {
  tooth: number;
  conditions: string[];
}

export interface PrescriptionEntry {
  medication: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
  notes?: string;
}

export interface CareTaskEntry {
  title: string;
  taskType?: 'medication' | 'hygiene' | 'post_care' | 'follow_up' | 'dietary' | 'custom';
  instructions?: string;
  frequency?: string;
  customTimes?: string[];
  enabled?: boolean;
  reminderEnabled?: boolean;
}

export interface DoctorSignature {
  dataUrl: string;
  signedAt?: string;
  signedBy?: string;
  ipAddress?: string;
}

export interface AttachmentEntry {
  _id?: string;
  fileName?: string;
  fileUrl?: string;
  fileType?: string;
  uploadedAt?: string;
}

export interface Consultation {
  _id: string;
  patient: string;
  doctor?: string;
  appointment?: string;
  appointmentId?: string;

  // Clinical Examination
  chiefComplaint?: string;
  examination?: string;
  oralFindings?: string;

  // Assessment & Diagnosis
  diagnosis?: string;
  severity?: 'mild' | 'moderate' | 'severe' | null;
  assessmentNotes?: string;

  // Treatment
  treatment?: string;
  treatmentPlan?: string;
  procedure?: string;
  priority?: 'immediate' | 'urgent' | 'routine' | null;
  estimatedCost?: number;
  visitType?: string;
  followUpInstructions?: string;
  followUpDate?: string;

  // Signature & Consent
  doctorSignature?: DoctorSignature;
  patientConsent?: string;

  // Dental Chart
  teeth?: ToothEntry[];

  // Prescriptions (inline)
  prescription?: PrescriptionEntry[];

  // Care Tasks
  careTasks?: CareTaskEntry[];

  // Attachments
  attachments?: AttachmentEntry[];

  // Notes & Vitals (legacy)
  notes?: string;
  vitals?: ConsultationVitals;

  // Meta
  status: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortalDashboard {
  upcomingAppointments: number;
  nextAppointment: (Appointment & { doctor: DoctorRef }) | null;
  activePrescriptions: number;
  pendingPayments: { count: number; total: number };
  unreadNotifications: number;
}

export interface UploadInsurancePayload {
  fileData: string;
  fileName: string;
  mimeType: string;
}

// ── Dental Scan (AI) ──
export type ScanAngle = 'front' | 'left' | 'right' | 'upper' | 'lower' | 'tongue';
export type ScanMode = 'guided_3pos' | 'classic_5angle';
export type DentalScanStatus = 'capturing' | 'processing' | 'completed' | 'failed';
export type ObservationType = 'plaque' | 'inflammation' | 'discoloration' | 'misalignment' | 'cavity' | 'gum_recession' | 'other';
export type ConfidenceLevel = 'low' | 'medium' | 'high';

export interface ScanImage {
  angle: ScanAngle;
  fileUrl: string;
  fileName?: string;
  fileSize?: number;
  uploadedAt: string;
}

export type ReviewVerdict = 'confirmed' | 'modified' | 'rejected';
export type ReviewUrgency = 'none' | 'routine' | 'soon' | 'urgent';

export interface DoctorReview {
  reviewedBy?: { _id: string; name: string };
  reviewedAt?: string;
  verdict: ReviewVerdict;
  clinicalNotes?: string;
  modifiedFindings?: Array<{
    condition: string;
    confidence?: number;
    severity?: string;
    location?: string;
    description?: string;
  }>;
  recommendations?: string;
  urgency?: ReviewUrgency;
}

export interface DentalScan {
  _id: string;
  patient: string | { _id: string; name: string; patientId: string };
  status: DentalScanStatus;
  scanMode?: ScanMode;
  scanType?: 'intraoral' | 'xray' | 'general';
  images: ScanImage[];
  consentGiven: boolean;
  consentTimestamp?: string;
  scanStartedAt: string;
  completedAt?: string;
  failureReason?: string;
  analysisJobId?: string;
  doctorReview?: DoctorReview;
  createdBy?: string | { _id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface Observation {
  type: ObservationType;
  area?: string;
  toothNumbers?: number[];
  confidence: ConfidenceLevel;
  description: string;
}

export interface HealthScore {
  overall: number;
  teeth: number;
  gums: number;
  alignment: number;
  hygiene: number;
  label: string;
}

export interface DentalScanResult {
  _id: string;
  scan: string;
  patient: string;
  observations: Observation[];
  overallSummary: string;
  recommendedSpecs: string[];
  disclaimer: string;
  disclaimerAcknowledged: boolean;
  healthScore?: HealthScore;
  angleAnalysis?: Array<{
    angle: string;
    teethVisible: number[];
    quadrants: string[];
    observations: Observation[];
    qualityScore: number;
  }>;
  analysisModel?: string;
  analysisLatencyMs?: number;
  createdAt: string;
}

export interface DoctorRecommendation {
  doctor: {
    _id: string;
    name: string;
    specialization: string;
    consultationFee?: number;
    averageRating?: number;
    reviewCount?: number;
  };
  matchedObservations: string[];
  relevanceScore: number;
  nextAvailableSlot?: string;
}

export interface InitiateScanPayload {
  consentGiven: true;
  scanType?: 'intraoral' | 'xray' | 'general';
  scanMode?: 'guided_3pos' | 'classic_5angle';
  /**
   * Whose scan this is. Omit for the signed-in user's own record; a guardian
   * passes the active dependent's id. The API authorises it — a patient id that
   * is neither yours nor a dependent's is rejected.
   */
  patientId?: string;
}

export interface UploadImagePayload {
  imageData: string;
  mimeType?: string;
  angle: ScanAngle;
}

export interface ReviewDentalScanPayload {
  verdict: ReviewVerdict;
  clinicalNotes?: string;
  modifiedFindings?: Array<{
    condition: string;
    confidence?: number;
    severity?: string;
    location?: string;
    description?: string;
  }>;
  recommendations?: string;
  urgency?: ReviewUrgency;
}

// ── Care Reminders ──
export type CareTaskType = 'medication' | 'hygiene' | 'post_care' | 'follow_up' | 'dietary';
export type CareReminderStatus = 'pending' | 'sent' | 'done' | 'skipped' | 'missed' | 'cancelled';

export interface CareTask {
  _id: string;
  prescription: { _id: string; diagnosis?: string; medications?: Medication[] };
  patient: string;
  doctor: DoctorRef;
  taskType: CareTaskType;
  title: string;
  instructions?: string;
  frequency: string;
  customTimes: string[];
  startDate: string;
  endDate: string;
  totalReminders: number;
  completedCount: number;
  skippedCount: number;
  missedCount: number;
  isActive: boolean;
  nextReminder?: string;
  completionRate: number;
  remainingReminders: number;
  createdAt: string;
  updatedAt: string;
}

export interface CareReminder {
  _id: string;
  task: { _id: string; title: string; taskType: CareTaskType };
  patient: string;
  prescription: string;
  scheduledAt: string;
  status: CareReminderStatus;
  sentAt?: string;
  respondedAt?: string;
  response?: string;
  createdAt: string;
}

export interface EnableRemindersResponse {
  prescription: string;
  tasksCreated: number;
  totalReminders: number;
  firstReminderAt: string | null;
  lastReminderAt: string | null;
}

export interface ReminderResponsePayload {
  status: 'done' | 'skipped';
  note?: string;
}

export interface PrescriptionCompliance {
  _id: string;
  diagnosis: string;
  createdAt: string;
  tasks: {
    title: string;
    taskType: CareTaskType;
    frequency: string;
    completionRate: number;
    completedCount: number;
    totalReminders: number;
    skippedCount: number;
    missedCount: number;
  }[];
  overallComplianceRate: number;
}

export interface PatientCompliance {
  patient: { _id: string; name: string; patientId: string };
  prescriptions: PrescriptionCompliance[];
  averageCompliance: number;
  recentReminders: CareReminder[];
}

// ── Clinical Inventory ──
export type InventoryCategory =
  | 'braces' | 'implants' | 'prosthetics' | 'surgical_kits' | 'consumables'
  | 'instruments' | 'orthodontic' | 'endodontic' | 'periodontal' | 'imaging' | 'sterilization' | 'other';

export type InventoryTransactionType =
  | 'stock_in' | 'stock_out' | 'reserved' | 'released' | 'adjustment' | 'expired' | 'damaged';

export type ReservationStatus = 'reserved' | 'partially_used' | 'used' | 'released' | 'cancelled';

export type ProcedureCategory =
  | 'surgery' | 'orthodontic' | 'prosthetic' | 'endodontic' | 'periodontal'
  | 'cosmetic' | 'diagnostic' | 'other';

export interface SupplierInfo {
  name?: string;
  contactPhone?: string;
  contactEmail?: string;
  leadTimeDays?: number;
}

export interface InventoryItem {
  _id: string;
  name: string;
  code: string;
  category: InventoryCategory;
  description?: string;
  unit: string;
  currentStock: number;
  reservedStock: number;
  minimumThreshold: number;
  costPerUnit?: number;
  currency: string;
  supplier?: SupplierInfo;
  expiryDate?: string;
  branch: BranchRef;
  lastRestockedAt?: string;
  lastRestockedBy?: DoctorRef;
  isActive: boolean;
  availableStock: number;
  isLowStock: boolean;
  isExpiringSoon: boolean;
  recentTransactions?: InventoryTransaction[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryTransaction {
  _id: string;
  item: string;
  type: InventoryTransactionType;
  quantity: number;
  previousStock: number;
  newStock: number;
  previousReserved: number;
  newReserved: number;
  reason?: string;
  performedBy?: DoctorRef;
  createdAt: string;
}

export interface RequiredMaterial {
  item: string;
  itemName?: string;
  quantity: number;
  isOptional: boolean;
}

export interface ProcedureTemplate {
  _id: string;
  name: string;
  code: string;
  category: ProcedureCategory;
  description?: string;
  requiredMaterials: RequiredMaterial[];
  estimatedDuration?: number;
  estimatedCost?: number;
  department?: { _id: string; name: string };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityItem {
  item: string;
  itemName: string;
  required: number;
  available: number;
  sufficient: boolean;
  isOptional: boolean;
}

export interface AvailabilityCheck {
  procedure: { _id: string; name: string; code: string };
  ready: boolean;
  items: AvailabilityItem[];
  missingItems: { item: string; itemName: string; required: number; available: number }[];
}

export interface ReservationItem {
  item: string;
  itemName: string;
  quantity: number;
  status: 'reserved' | 'used' | 'released';
}

export interface MaterialReservation {
  _id: string;
  appointment: string;
  patient: string;
  procedure: { _id: string; name: string; code: string; category: ProcedureCategory };
  items: ReservationItem[];
  status: ReservationStatus;
  reservedAt?: string;
  releasedAt?: string;
  usedAt?: string;
  branch: string;
  createdAt: string;
}

export interface CreateItemPayload {
  name: string;
  code: string;
  category: InventoryCategory;
  description?: string;
  unit?: string;
  currentStock?: number;
  minimumThreshold?: number;
  costPerUnit?: number;
  currency?: string;
  supplier?: SupplierInfo;
  expiryDate?: string;
  branch: string;
}

export interface RestockPayload {
  quantity: number;
  reason?: string;
}

export interface CreateReservationPayload {
  appointmentId: string;
  procedureId: string;
  branch: string;
}

// ── Branch Room Monitor ──
export interface ConsultationRoom {
  _id: string;
  branch: BranchRef;
  name: string;
  code: string;
  type: 'consultation' | 'procedure' | 'emergency' | 'general';
  floor?: string;
  currentDoctor: DoctorRef | null;
  currentPatient: PatientRef | null;
  currentAppointment: string | null;
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance' | 'reserved';
  occupiedSince: string | null;
  isActive: boolean;
}

export interface DoctorPresence {
  _id: string;
  name: string;
  specialization?: string;
  avatar?: string;
  status: 'offline' | 'on_leave' | 'in_consultation' | 'upcoming' | 'available' | 'shift_ended';
  statusDetail: string;
  currentPatient: PatientRef | null;
  consultingSince: string | null;
  room: { name: string; code: string; occupiedSince: string } | null;
  waitingCount: number;
  appointments: { total: number; completed: number; remaining: number; inProgress: number };
}

export interface WaitingPatient {
  _id: string;
  source: 'queue' | 'appointment';
  patient: PatientRef & { phone?: string };
  doctor: DoctorRef;
  branch: BranchRef;
  priority: string;
  tokenNumber: number | null;
  waitingSince: string;
  waitMinutes: number;
  severity: 'critical' | 'warning' | 'normal';
}

export interface BranchCapacity {
  _id: string;
  name: string;
  code: string;
  doctors: { total: number; scheduled: number; busy: number; onLeave: number; available: number };
  queue: { waiting: number; inConsultation: number };
  appointments: { total: number; completed: number; inProgress: number; upcoming: number; cancelled: number };
  rooms: { total: number; available: number; occupied: number; maintenance: number };
  utilization: number;
}

export interface ActivityEvent {
  type: string;
  message: string;
  timestamp: string;
  icon: string;
  branch?: BranchRef;
  patient?: PatientRef;
  doctor?: DoctorRef;
  priority?: string;
}

// ── Queue Position (Check-in flow) ──
export interface QueuePositionData {
  inQueue: boolean;
  status?: 'waiting' | 'in_consultation';
  position?: number;
  tokenNumber?: number;
  estimatedWaitMinutes?: number;
  doctorName?: string;
  room?: string;
}

export interface QueueCalledPayload {
  entryId: string;
  tokenNumber: number;
  room?: string;
}

// ── Calendar Availability ──
export type AvailabilityStatus = 'available' | 'few_left' | 'fully_booked' | 'off' | 'leave' | 'past' | 'unavailable';

export interface TimeSlot {
  startTime: string;
  endTime: string;
  display: string;
  available: boolean;
  isPast?: boolean;
  /** @deprecated backend does not send this — use display or startTime */
  time?: string;
}

export interface DoctorAvailability {
  date: string;
  doctorId: string;
  slots: TimeSlot[];
  isOnLeave?: boolean;
  isOffDay?: boolean;
  isOverrideDayOff?: boolean;
  isBranchClosed?: boolean;
  isBeyondMaxAdvance?: boolean;
  leaveReason?: string;
  reason?: string;
  bufferMinutes?: number;
  minNoticeMinutes?: number;
  maxAdvanceDays?: number;
}

export interface AvailabilitySummary {
  doctorId: string;
  month: number;
  year: number;
  dates: Record<string, AvailabilityStatus>;
  maxAdvanceDays: number;
  minNoticeMinutes: number;
}

export interface ScheduleOverride {
  _id: string;
  doctor: string;
  branch: string | BranchRef;
  date: string;
  type: 'custom_hours' | 'day_off' | 'extra_day';
  startTime?: string;
  endTime?: string;
  breakStart?: string;
  breakEnd?: string;
  reason?: string;
}

export interface DaySchedule {
  day: string;
  isWorking: boolean;
  startTime: string;
  endTime: string;
  breakStart?: string | null;
  breakEnd?: string | null;
}

export interface DoctorSchedule {
  _id: string;
  doctor: string;
  branch: string | BranchRef;
  weeklySchedule: DaySchedule[];
  slotDuration: number;
  bufferMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  isActive: boolean;
}

export interface DoctorLeave {
  _id: string;
  doctor: string;
  startDate: string;
  endDate: string;
  reason?: string;
  leaveType: 'planned' | 'sick' | 'personal' | 'conference' | 'other';
  status: 'pending' | 'approved' | 'rejected';
}
