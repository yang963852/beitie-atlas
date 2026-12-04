import { catalogueSearchFields, type CatalogueNames } from './catalogue';
import { getDataset } from './data';
import { dateSortValue } from './dates';
import { dynastyOrder } from './dynasties';
import { contentHref } from './route';
import { knowledgeArticles, type KnowledgeArticle, type KnowledgeKind, type NoteCategory } from './knowledge';
import { matchesTerms } from './search';
import type { Work } from './types';

export interface LibraryEntry {
  kind: KnowledgeKind;
  id: string;
  titleZh: string;
  titleEn: string;
  guide?: KnowledgeArticle;
  work?: Work;
}

export const libraryHref = ({ kind, id }: Pick<LibraryEntry, 'kind' | 'id'>) =>
  contentHref(kind === 'works' ? { type: 'work', id } : kind === 'people' ? { type: 'person', id } : { type: 'note', id });

const byKey = new Map<string, LibraryEntry>();
const dataset = getDataset();
const worksById = new Map(dataset.works.map((work) => [work.id, work]));
for (const work of dataset.works) {
  byKey.set('works/' + work.id, { kind: 'works', id: work.id, titleZh: work.titles.zh, titleEn: work.titles.en, work });
}
for (const guide of knowledgeArticles) {
  const key = guide.kind + '/' + guide.id;
  byKey.set(key, { ...byKey.get(key), kind: guide.kind, id: guide.id, titleZh: guide.titleZh, titleEn: guide.titleEn, guide });
}

const periodId = (entry: LibraryEntry) => entry.work?.dynastyId ?? entry.guide?.dynastyId;

/**
 * A calligrapher is placed by their earliest dated work inside their own
 * period. A work with only an upper bound has no recorded start, so it does
 * not date the calligrapher and is excluded here.
 */
function entryYear(entry: LibraryEntry): number {
  if (entry.work) return dateSortValue(entry.work.compositionDate);
  const dynastyId = entry.guide?.dynastyId;
  if (!dynastyId) return Infinity;
  const years = (entry.guide?.works ?? []).flatMap((id) => {
    const work = worksById.get(id);
    return work && work.dynastyId === dynastyId
      ? [dateSortValue(work.compositionDate)]
      : [];
  }).filter((year) => Number.isFinite(year));
  return years.length ? Math.min(...years) : Infinity;
}

export const libraryEntries = [...byKey.values()].sort((a, b) =>
  dynastyOrder(periodId(a)) - dynastyOrder(periodId(b)) ||
  (entryYear(a) - entryYear(b)) || 0 ||
  a.titleZh.localeCompare(b.titleZh, 'zh-Hans'));
export const findEntry = (kind: KnowledgeKind, id: string) => byKey.get(kind + '/' + id);

export function linkedEntries(entry: LibraryEntry, kind: KnowledgeKind): LibraryEntry[] {
  return libraryEntries.filter((other) => {
    if (other.kind !== kind || other === entry) return false;
    const forward = other.kind !== 'notes' && entry.guide?.[other.kind].includes(other.id);
    const reverse = entry.kind !== 'notes' && other.guide?.[entry.kind].includes(entry.id);
    return forward || reverse;
  });
}

const noteCategoryOrder: NoteCategory[] = ['topic', 'path', 'close-reading', 'books', 'shulun'];

export const libraryNotes = libraryEntries
  .filter((entry) => entry.kind === 'notes')
  .sort((a, b) =>
    noteCategoryOrder.indexOf(a.guide!.category!) - noteCategoryOrder.indexOf(b.guide!.category!) ||
    (a.guide!.order ?? Infinity) - (b.guide!.order ?? Infinity));

export { noteDisplayTitle, noteExcerpt } from './catalogue';

/**
 * Names the full records already hold, in the shape the shared search-field
 * builder expects. The light catalogue builds the same fields at compile time;
 * a parity test compares the two implementations.
 */
const searchNames: CatalogueNames = {
  people: new Map(libraryEntries
    .filter((entry) => entry.kind === 'people')
    .map((entry) => [entry.id, {
      titleZh: entry.titleZh,
      titleEn: entry.titleEn,
      aliases: entry.guide?.aliases ?? [],
    }])),
  works: new Map(dataset.works.map((work) => [work.id, {
    titleZh: work.titles.zh,
    titleEn: work.titles.en,
    aliases: work.aliases,
    attribution: work.attribution,
  }])),
};

export function matchesQuery(entry: LibraryEntry, query: string): boolean {
  return matchesTerms(catalogueSearchFields({
    titleZh: entry.titleZh,
    titleEn: entry.titleEn,
    id: entry.id,
    workAliases: entry.work?.aliases,
    workAttribution: entry.work?.attribution,
    guideAliases: entry.guide?.aliases,
    guidePeople: entry.guide?.people,
    guideWorks: entry.guide?.works,
  }, searchNames), query);
}
