import { formatDistanceToNow, parseISO } from 'date-fns';

/**
 * All format helpers use getUTC* methods because the backend stores
 * local IST times with a 'Z' suffix ("fake UTC" convention).
 * Using getUTC* reads back the stored local value without browser TZ shift.
 */

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function _utcTime(d: Date): string {
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

function _utcDateStr(d: Date): string {
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  // Check "today" and "yesterday" using UTC date parts (matches fake-UTC convention)
  const now = new Date();
  if (d.getUTCFullYear() === now.getUTCFullYear() && d.getUTCMonth() === now.getUTCMonth()) {
    if (d.getUTCDate() === now.getUTCDate()) return 'Today';
    if (d.getUTCDate() === now.getUTCDate() - 1) return 'Yesterday';
  }
  return _utcDateStr(d);
}

export function formatTime(dateStr: string): string {
  return _utcTime(new Date(dateStr));
}

export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  return `${_utcDateStr(d)}, ${_utcTime(d)}`;
}

export function timeAgo(dateStr: string): string {
  return formatDistanceToNow(parseISO(dateStr), { addSuffix: true });
}

export function isToday(dateStr: string): boolean {
  const d = new Date(dateStr);
  const now = new Date();
  return d.getUTCFullYear() === now.getUTCFullYear()
    && d.getUTCMonth() === now.getUTCMonth()
    && d.getUTCDate() === now.getUTCDate();
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]}`;
}
