import { describe, expect, it } from 'vitest';
import type { MediaItem } from '../src/domain/types';
import { mediaUrl } from '../src/components/local-media';

function media(assetPathOrUrl: string): MediaItem {
  return {
    id: 'media-test',
    objectId: 'object-test',
    assetPathOrUrl,
    width: null,
    height: null,
    creator: 'Test',
    sourceRefs: ['src-test'],
    license: 'Test',
    credit: 'Test',
    rightsEvidence: 'https://example.org/rights',
    acquiredAt: '2026-11-30',
  };
}

describe('recorded media resolution', () => {
  it('resolves a bundled asset', () => {
    expect(mediaUrl(media('src/assets/shenlong-opening.webp'))).toContain('shenlong-opening');
  });

  it('never hotlinks a remote asset chosen by a record', () => {
    expect(mediaUrl(media('https://example.org/tracker.png'))).toBeUndefined();
    expect(mediaUrl(media('http://example.org/tracker.png'))).toBeUndefined();
  });

  it('leaves an unknown local path unresolved', () => {
    expect(mediaUrl(media('src/assets/not-recorded.webp'))).toBeUndefined();
  });
});
