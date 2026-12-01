import { describe, expect, it } from 'vitest';
import { catalogueEntries, catalogueNoteEntries, catalogueTotals } from '../src/domain/catalogue-data';
import { matchesCatalogueQuery, type CatalogueEntry } from '../src/domain/catalogue';
import { libraryEntries, libraryNotes, matchesQuery } from '../src/domain/library';

/**
 * The light catalogue is a derived file. These tests compare it with the full
 * reading library so a compiler change cannot silently narrow search or change
 * the reading order.
 */
describe('compiled catalogue index', () => {
  it('has one row per reading-library entry in the same order', () => {
    expect(catalogueEntries.map((entry) => entry.kind + '/' + entry.id))
      .toEqual(libraryEntries.map((entry) => entry.kind + '/' + entry.id));
    expect(catalogueTotals).toEqual({
      works: catalogueEntries.filter((entry) => entry.kind === 'works').length,
      people: catalogueEntries.filter((entry) => entry.kind === 'people').length,
      notes: catalogueEntries.filter((entry) => entry.kind === 'notes').length,
    });
    expect(catalogueTotals.works).toBe(173);
    expect(catalogueTotals.people).toBe(59);
    expect(catalogueTotals.notes).toBe(29);
  });

  it('keeps the authored note order', () => {
    expect(catalogueNoteEntries.map((entry) => entry.id))
      .toEqual(libraryNotes.map((entry) => entry.id));
  });

  it('matches exactly what the full library matches', () => {
    const full = new Map(libraryEntries.map((entry) => [entry.kind + '/' + entry.id, entry]));
    const queries = [
      '', '颜勤礼', '颜真卿', '兰亭', '王羲之 兰亭', '沈尹默', '故宫', '大盂鼎',
      '曹全', '碑', '西安', '唐', 'cao', 'shen yinmo', '不存在的词',
    ];
    for (const entry of catalogueEntries) {
      const reference = full.get(entry.kind + '/' + entry.id);
      expect(reference, entry.id).toBeTruthy();
      for (const query of queries) {
        expect(matchesCatalogueQuery(entry, query), entry.id + ' / ' + query)
          .toBe(matchesQuery(reference!, query));
      }
    }
  });

  it('carries display fields and the first note paragraph, never a body', () => {
    const allowed = new Set([
      'kind', 'id', 'titleZh', 'titleEn', 'dynastyId', 'dynastyQualifier',
      'category', 'period', 'order', 'excerptZh', 'excerptEn', 'search',
    ]);
    for (const entry of catalogueEntries) {
      for (const key of Object.keys(entry)) expect(allowed.has(key), key).toBe(true);
      expect(entry).not.toHaveProperty('zh');
      expect(entry).not.toHaveProperty('en');
    }
    const note = catalogueEntries.find((entry) => entry.id === 'yan-qinli-story')!;
    expect(note.excerptZh).toContain('临《颜勤礼碑》');
    expect(note.excerptZh!.length).toBeLessThan(400);
  });

  it('every entry has a non-empty search field list', () => {
    for (const entry of catalogueEntries as CatalogueEntry[]) {
      expect(entry.search.length).toBeGreaterThan(0);
      expect(entry.search.some((field) => field.trim().length > 0)).toBe(true);
    }
  });
});
