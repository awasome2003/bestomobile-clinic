import type { GuestScanObservation } from '../../api/guestScan.api';

// ── Scan angles ──
export type ScanAngle = 'left' | 'front' | 'right' | 'tongue';
export const AUTO_ANGLES: ScanAngle[] = ['left', 'front', 'right', 'tongue'];
export const MAX_PHOTOS = 4;

// ── Chat phase ──
export type ChatPhase =
  | 'idle' | 'greeting' | 'consent' | 'permission' | 'scanning'
  | 'lead_capture' | 'analyzing' | 'results' | 'done' | 'error';

// ── Message types ──
export type MessageType =
  | 'bot_text' | 'bot_consent_card' | 'bot_upload_status'
  | 'bot_lead_form' | 'bot_analyzing' | 'bot_result_summary'
  | 'bot_observation' | 'bot_specializations' | 'bot_disclaimer'
  | 'bot_action' | 'bot_photo_history' | 'bot_dental_chart' | 'bot_health_score'
  | 'bot_doctors' | 'bot_no_doctors' | 'bot_city_picker'
  | 'bot_typing' | 'bot_welcome_card' | 'bot_location_card' | 'bot_location_confirmed'
  | 'bot_immersive_scanner'
  | 'user_reply';

// ── Captured preview ──
export interface CapturedPreview {
  angle: string;
  base64: string;
}

// ── Chat message ──
export interface ChatMessage {
  id: string;
  type: MessageType;
  text?: string;
  consentActions?: { label: string; action: 'accept' | 'decline' }[];
  observation?: GuestScanObservation;
  observations?: GuestScanObservation[];
  specializations?: string[];
  doctors?: any[];
  specLabel?: string;
  clinicInfo?: { clinicName: string; clinicSlug: string; clinicCity: string; distanceKm: number };
  city?: string;
  actions?: { label: string; action: string; variant?: 'primary' | 'outline' }[];
  photos?: CapturedPreview[];
  healthScore?: { overall: number; teeth: number; gums: number; alignment: number; hygiene: number; label: string };
  userText?: string;
  done?: boolean;
  source?: 'scan' | 'discovery';
}

// ── Specializations ──
export const DENTAL_SPECIALIZATIONS = [
  'General Dentistry', 'Periodontics', 'Orthodontics', 'Cosmetic Dentistry',
  'Endodontics', 'Oral Surgery', 'Prosthodontics', 'Pediatric Dentistry',
];

// ── City coordinates ──
export const CITY_COORDS: Record<string, { lat: number; lon: number }> = {
  'Mumbai': { lat: 19.0760, lon: 72.8777 },
  'Pune': { lat: 18.5204, lon: 73.8567 },
  'Bangalore': { lat: 12.9716, lon: 77.5946 },
  'Hyderabad': { lat: 17.3850, lon: 78.4867 },
  'Kolkata': { lat: 22.5726, lon: 88.3639 },
  'Noida': { lat: 28.5355, lon: 77.3910 },
  'Kochi': { lat: 9.9312, lon: 76.2673 },
  'Bhopal': { lat: 23.2599, lon: 77.4126 },
  'Chandigarh': { lat: 30.7333, lon: 76.7794 },
  'Guwahati': { lat: 26.1445, lon: 91.7362 },
};
export const AVAILABLE_CITIES = Object.keys(CITY_COORDS);

/** Find nearest city from CITY_COORDS based on user's lat/lon */
export function findNearestCity(lat: number, lon: number): string | null {
  let nearest: string | null = null;
  let minDist = Infinity;
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    const dlat = lat - coords.lat;
    const dlon = lon - coords.lon;
    const dist = dlat * dlat + dlon * dlon;
    if (dist < minDist) {
      minDist = dist;
      nearest = city;
    }
  }
  return nearest;
}

// ── Observation helpers ──
export const OBS_TYPE_LABELS: Record<string, string> = {
  plaque: 'Plaque Buildup', inflammation: 'Gum Inflammation',
  discoloration: 'Tooth Discoloration', misalignment: 'Misalignment',
  cavity: 'Cavity / Decay', gum_recession: 'Gum Recession', other: 'Other Finding',
};

export const CONFIDENCE_CONFIG: Record<string, { icon: string; color: string }> = {
  high: { icon: 'alert-circle', color: 'error' },
  medium: { icon: 'alert', color: 'warning' },
  low: { icon: 'information', color: 'info' },
};

// ── Timing ──
export const TYPING_DELAY = 600;

// ── Unique ID generator ──
let _msgId = 0;
export function uid() { return `msg-${++_msgId}`; }
export function resetMsgId() { _msgId = 0; }
