import { KNOWLEDGE_KINDS, NOTE_CATEGORIES, NOTE_PERIODS } from './vocab';
import type { DynastyId, ReviewState } from './types';

export const knowledgeKinds = KNOWLEDGE_KINDS;
export type KnowledgeKind = (typeof KNOWLEDGE_KINDS)[number];

export const noteCategories = NOTE_CATEGORIES;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export const notePeriods = NOTE_PERIODS;
export type NotePeriod = (typeof NOTE_PERIODS)[number];

export interface KnowledgeArticle {
  kind: KnowledgeKind;
  id: string;
  titleZh: string;
  titleEn: string;
  /** Alternative names that should reach the same article from the index search. */
  aliases?: string[];
  timelineYear?: number;
  /** The conventional period of a calligrapher, for the library reading order. */
  dynastyId?: DynastyId;
  /** The person source that states that period. */
  dynastySource?: string;
  category?: NoteCategory;
  period?: NotePeriod;
  order?: number;
  state: ReviewState;
  people: string[];
  works: string[];
  objects: string[];
  sources: string[];
  zh: string;
  en: string;
}

export interface KnowledgeRelation {
  from: string;
  to: string;
  type: string;
  labelZh: string;
  labelEn: string;
  sourceRefs: string[];
  state: ReviewState;
}

/**
 * The validator's summary, computed once at build time and published with the
 * compiled interface. A reader can show the warning count without importing the
 * validator; the validator itself stays on the build side.
 */
export interface KnowledgeQuality {
  errors: number;
  warnings: number;
  warningCodes: Record<string, number>;
}

export function knowledgeSourceIds(articles: KnowledgeArticle[], relations: KnowledgeRelation[]): string[] {
  return [...articles.flatMap(article => article.sources), ...relations.flatMap(relation => relation.sourceRefs)];
}
