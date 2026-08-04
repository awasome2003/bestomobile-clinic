import { Config } from '../constants/config';

/**
 * Convert a relative server path (e.g. `/uploads/dental-scans/uuid.jpg`)
 * to an absolute URL that React Native <Image> can load.
 *
 * Server root is derived by stripping the `/api/v1` suffix from API_BASE_URL.
 */
export function getImageUrl(relativePath: string): string {
  if (!relativePath) return '';

  // Already absolute URL — return as-is
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }

  // Strip /api/vN suffix to get server root
  const serverRoot = Config.API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

  // Ensure relative path starts with /
  const p = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;

  return `${serverRoot}${p}`;
}
