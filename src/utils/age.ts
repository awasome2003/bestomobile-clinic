/**
 * Mirrors src/utils/age.js in the API. Keep the two in sync — the server is the
 * authority (it rejects under-age registration outright); this copy exists so the
 * app can explain the rule before the user submits the form.
 *
 * Uses local date parts, not the getUTC* convention in date.ts: a date of birth
 * is a calendar date the user picked, not a backend-stored instant.
 */
export const MINIMUM_SELF_REGISTRATION_AGE = 18;

/** Whole years elapsed since `dateOfBirth`. Returns NaN for an invalid date. */
export function calculateAge(dateOfBirth: Date | string): number {
  const birth = dateOfBirth instanceof Date ? dateOfBirth : new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) {
    return NaN;
  }

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}
