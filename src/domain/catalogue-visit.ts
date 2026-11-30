/**
 * What the reader had in one catalogue visit.
 *
 * The index unmounts while a record is open, so the query, the note period,
 * the scroll offset and the focused row are kept here instead of in component
 * state. `sessionStorage` keeps the visit inside one browser tab: a catalogue
 * opened in another tab starts clean.
 */
import type { KnowledgeKind, NotePeriod } from './knowledge-types';

export interface CatalogueVisit {
  kind: KnowledgeKind;
  query: string;
  period: NotePeriod | 'all';
  scrollY: number;
  focusId: string | null;
}

const VISIT_KEY = 'beitie:catalogue-visit:v1';

export function readCatalogueVisit(kind: KnowledgeKind): CatalogueVisit | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(VISIT_KEY);
    if (!raw) return null;
    const visit = JSON.parse(raw) as Partial<CatalogueVisit> | null;
    if (!visit || visit.kind !== kind || typeof visit.query !== 'string'
      || typeof visit.scrollY !== 'number' || typeof visit.period !== 'string') return null;
    return {
      kind,
      query: visit.query,
      period: visit.period as CatalogueVisit['period'],
      scrollY: visit.scrollY,
      focusId: typeof visit.focusId === 'string' ? visit.focusId : null,
    };
  } catch {
    return null;
  }
}

export function saveCatalogueVisit(visit: CatalogueVisit): void {
  try {
    window.sessionStorage.setItem(VISIT_KEY, JSON.stringify(visit));
  } catch {
    // Storage can be unavailable; the reader still sees every row.
  }
}
