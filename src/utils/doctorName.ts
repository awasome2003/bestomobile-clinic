/**
 * Doctor name formatting utilities.
 *
 * Database stores names that may or may not include "Dr." prefix.
 * UI always prepends "Dr." — these helpers prevent "Dr. Dr. Name".
 */

/** Strip "Dr." prefix if already present. */
export function stripDrPrefix(name: string | undefined | null): string {
  return (name || '').replace(/^Dr\.?\s*/i, '').trim() || (name ?? '');
}

/** Return "Dr. Name" with dedup protection. Falls back to `fallback`. */
export function formatDoctorName(name: string | undefined | null, fallback = 'Doctor'): string {
  const stripped = stripDrPrefix(name);
  return stripped ? `Dr. ${stripped}` : fallback;
}
