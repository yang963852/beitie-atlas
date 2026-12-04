import { describe, expect, it } from 'vitest';
import { enNoteVocab, enVocab, zhNoteVocab, zhVocab } from '../src/domain/labels';
import * as VOCAB from '../src/domain/vocab';

/**
 * The vocabularies in `src/domain/vocab.ts` are the single source for the
 * derived unions, the parser Sets, the validator Sets and the label tables.
 * The `VocabLabels` interface already enforces exact key coverage at compile
 * time; these tests re-check it at run time, so widening a table to
 * `Record<string, string>` or a partial edit cannot pass silently.
 */
const LABELLED: Array<[keyof typeof zhVocab, readonly string[]]> = [
  ['study', VOCAB.STUDY_CATEGORIES],
  ['objectType', VOCAB.OBJECT_TYPES],
  ['survival', VOCAB.SURVIVAL_STATUSES],
  ['locationKind', VOCAB.LOCATION_KINDS],
  ['attributionRole', VOCAB.ATTRIBUTION_ROLES],
  ['attributionRoleShort', VOCAB.ATTRIBUTION_ROLES],
  ['claimKind', VOCAB.CLAIM_KINDS],
  ['claimStance', VOCAB.CLAIM_STANCES],
  ['dateMeaning', VOCAB.DATE_MEANINGS],
  ['eventType', VOCAB.EVENT_TYPES],
  ['certainty', VOCAB.DATE_CERTAINTIES],
  ['precision', VOCAB.COORDINATE_PRECISIONS],
  ['relationship', VOCAB.RELATIONSHIP_TYPES],
];

const NOTE_LABELLED: Array<[keyof typeof zhNoteVocab, readonly string[]]> = [
  ['noteCategory', VOCAB.NOTE_CATEGORIES],
  ['notePeriod', VOCAB.NOTE_PERIODS],
];

const sorted = (values: readonly string[]) => [...values].sort();

function expectComplete(zh: Record<string, string>, en: Record<string, string>, values: readonly string[]) {
  expect(Object.keys(zh).sort()).toEqual(sorted(values));
  expect(Object.keys(en).sort()).toEqual(sorted(values));
  for (const value of values) {
    expect(zh[value]?.trim()).toBeTruthy();
    expect(en[value]?.trim()).toBeTruthy();
  }
}

describe('vocabulary label tables', () => {
  it.each(LABELLED)('labels every %s key in Chinese and English', (group, values) => {
    expectComplete(zhVocab[group], enVocab[group], values);
  });

  it.each(NOTE_LABELLED)('labels every %s note key in Chinese and English', (group, values) => {
    expectComplete(zhNoteVocab[group], enNoteVocab[group], values);
  });

  it('names the category the three 古代书论 chapters are filed under', () => {
    // The label is the page kicker a reader sees above 笔法篇 / 结体篇 / 章法篇,
    // so a rename here would silently relabel those pages.
    expect(VOCAB.NOTE_CATEGORIES).toContain('shulun');
    expect(zhNoteVocab.noteCategory.shulun).toBe('古代书论');
    expect(enNoteVocab.noteCategory.shulun).toBe('Classical writings');
  });

  it('keeps every vocabulary non-empty and duplicate-free', () => {
    for (const values of Object.values(VOCAB)) {
      expect(values.length).toBeGreaterThan(0);
      expect(new Set(values).size).toBe(values.length);
    }
  });
});
