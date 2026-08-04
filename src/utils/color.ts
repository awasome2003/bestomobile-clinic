/**
 * Convert a hex color to hex+alpha format.
 * Handles 3-char, 6-char, and 8-char hex strings.
 */
export function withOpacity(hex: string, opacity: number): string {
  const raw = hex.replace(/^#/, '');
  let base: string;
  if (raw.length === 3) {
    base = raw.split('').map((c) => c + c).join('');
  } else {
    base = raw.slice(0, 6);
  }
  const alpha = Math.round(Math.min(Math.max(opacity, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${base}${alpha}`;
}
