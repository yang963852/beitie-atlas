/**
 * Controlled vocabularies for the corpus, defined once.
 *
 * The unions in `src/domain/types.ts` and `src/domain/knowledge-types.ts`
 * derive from these arrays (`(typeof X)[number]`), and the parser
 * (`scripts/lib/knowledge-schema.ts`) and the validator
 * (`src/domain/validate.ts`) build their membership Sets from the same arrays.
 * A value can therefore no longer be legal in one layer and unknown in
 * another. Bilingual labels live in `src/domain/labels.ts`;
 * `tests/vocab.test.ts` checks that every key carries both labels.
 */

export const REVIEW_STATES = ['draft', 'reviewed'] as const;
export const STUDY_CATEGORIES = ['bei', 'tie'] as const;
export const DATE_KINDS = ['single', 'range', 'approximate', 'era', 'unknown'] as const;
export const DATE_CERTAINTIES = ['documented', 'approximate', 'disputed', 'unknown'] as const;
export const DATE_MEANINGS = [
  'composition', 'publication', 'colophon', 'production', 'discovery', 'accession', 'other',
] as const;
export const ATTRIBUTION_ROLES = [
  'author-and-calligrapher', 'author', 'calligrapher', 'copyist', 'colophon-author',
  'engraver', 'title-writer', 'compiler', 'sponsor', 'unknown',
] as const;
export const CLAIM_KINDS = ['source-report', 'scholarly-opinion', 'editor-interpretation'] as const;
export const CLAIM_STANCES = ['supports', 'questions', 'neutral'] as const;
export const OBJECT_TYPES = [
  'ink-manuscript', 'manuscript-copy', 'original-stele', 'cliff-inscription',
  'bronze-vessel', 'recarving', 'rubbing', 'fragment',
] as const;
export const SURVIVAL_STATUSES = ['surviving', 'lost', 'unknown'] as const;
export const RELATIONSHIP_TYPES = ['rubbing-of', 'recarving-of', 'fragment-of'] as const;
export const LOCATION_KINDS = ['collection-institution', 'in-situ', 'last-known', 'unknown'] as const;
export const EVENT_TYPES = [
  'composition', 'carving', 'discovery', 'relocation', 'custody',
  'rubbing-taken', 'accession', 'documented', 'other',
] as const;
export const PLACE_KINDS = ['institution', 'historical-site', 'district', 'city', 'region'] as const;
export const COORDINATE_PRECISIONS = ['site', 'institution', 'city', 'region'] as const;
export const COORDINATE_METHODS = [
  'official-publication', 'secondary-database', 'geocoder', 'field-survey',
] as const;
export const COORDINATE_VERIFICATIONS = ['verified', 'unverified'] as const;
export const SOURCE_KINDS = ['web', 'book'] as const;
export const KNOWLEDGE_KINDS = ['works', 'people', 'notes'] as const;
export const NOTE_CATEGORIES = ['topic', 'path', 'close-reading', 'books', 'shulun'] as const;
export const NOTE_PERIODS = [
  'pre-qin', 'qin-han', 'wei-jin', 'northern-southern', 'sui-tang',
  'song', 'yuan-ming', 'qing-modern', 'tang',
] as const;
