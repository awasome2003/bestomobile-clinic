import { Config } from '../constants/config';

/**
 * Resolve a potentially-relative media URL to an absolute URL.
 * Backend often returns paths like "/uploads/logos/abc.jpg" or "/clinic/logo.svg".
 * React Native Image needs a full "http://..." URI.
 */
export function resolveMediaUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  // Already absolute — return as-is
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  // Prepend server root (WS_URL = "http://host:port" without /api/v1)
  return `${Config.WS_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}
