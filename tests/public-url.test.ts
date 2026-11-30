import { describe, expect, it } from 'vitest';
import { PUBLIC_BASE_PATH, PUBLIC_ORIGIN, publicUrl } from '../src/domain/public-url';

describe('public site URLs', () => {
  it('keeps the Pages origin and sub-path in one place', () => {
    expect(PUBLIC_ORIGIN).toBe('https://yang963852.github.io');
    expect(PUBLIC_BASE_PATH).toBe('/beitie-atlas/');
  });

  it.each([
    [{ type: 'home' } as const, 'https://yang963852.github.io/beitie-atlas/'],
    [{ type: 'library' } as const, 'https://yang963852.github.io/beitie-atlas/library/'],
    [{ type: 'about' } as const, 'https://yang963852.github.io/beitie-atlas/about/'],
    [{ type: 'join' } as const, 'https://yang963852.github.io/beitie-atlas/join/'],
    [{ type: 'work', id: 'yan-qinli-bei' } as const, 'https://yang963852.github.io/beitie-atlas/work/yan-qinli-bei/'],
    [{ type: 'object', id: 'witness-lanting' } as const, 'https://yang963852.github.io/beitie-atlas/object/witness-lanting/'],
    [{ type: 'person', id: 'yan-zhenqing' } as const, 'https://yang963852.github.io/beitie-atlas/person/yan-zhenqing/'],
    [{ type: 'note', id: 'yan-qinli-story' } as const, 'https://yang963852.github.io/beitie-atlas/note/yan-qinli-story/'],
  ])('builds %o as a stored page URL', (route, expected) => {
    expect(publicUrl(route)).toBe(expected);
  });

  it('refuses a route that has no stored page', () => {
    expect(() => publicUrl({ type: 'collections' })).toThrow(/no stored public page/);
  });
});
