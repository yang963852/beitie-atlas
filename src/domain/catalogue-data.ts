/**
 * The light compiled catalogue, and nothing else.
 *
 * Importing this module keeps the reading-room index off the full records and
 * articles. Record pages import `library.ts` instead; `tests/bundle-boundary`
 * guards the split.
 */
import compiled from '../../data/index/knowledge-catalogue-v1.json';
import { catalogueNotes, type CatalogueEntry } from './catalogue';

const catalogue = compiled as unknown as {
  formatVersion: string;
  schemaVersion: number;
  entries: CatalogueEntry[];
};

export const catalogueEntries: CatalogueEntry[] = catalogue.entries;

/** Notes in authored category/order, the same order `libraryNotes` produces. */
export const catalogueNoteEntries: CatalogueEntry[] = catalogueNotes(catalogueEntries);

export const catalogueTotals = {
  works: catalogueEntries.filter((entry) => entry.kind === 'works').length,
  people: catalogueEntries.filter((entry) => entry.kind === 'people').length,
  notes: catalogueEntries.filter((entry) => entry.kind === 'notes').length,
};
