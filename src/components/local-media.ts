import type { MediaItem } from '../domain/types';

/** Built asset URLs, keyed the way a source record writes its `asset` path. */
const localMedia = import.meta.glob<string>('../assets/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/**
 * Resolve a recorded asset to a bundled file.
 *
 * A remote `asset` is deliberately not returned: rendering it would make every
 * reader's browser request an arbitrary host chosen by the record. The rights
 * page stays a normal link, so the original can still be opened on request.
 */
export function mediaUrl(media: MediaItem): string | undefined {
  if (/^https?:\/\//i.test(media.assetPathOrUrl)) return undefined;
  return localMedia[media.assetPathOrUrl.replace(/^src\//, '../')];
}
