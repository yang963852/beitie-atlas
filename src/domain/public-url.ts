import { storedPathFor, type Route } from './route';

/**
 * The one public address of the deployed site. Canonical links, Open Graph
 * URLs, JSON-LD and the sitemap all derive from this pair, so a page cannot
 * advertise a different host or sub-path from the one Pages serves.
 */
export const PUBLIC_ORIGIN = 'https://yang963852.github.io';
export const PUBLIC_BASE_PATH = '/beitie-atlas/';

/** Absolute URL for a route that owns a stored page; null for hash-only views. */
export function publicUrl(route: Route): string {
  const path = storedPathFor(route);
  if (path == null) throw new Error('Route ' + route.type + ' has no stored public page.');
  return PUBLIC_ORIGIN + PUBLIC_BASE_PATH + path.replace(/^\/+/, '');
}
