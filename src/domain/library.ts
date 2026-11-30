import { getDataset } from './data';
import { dateSortValue } from './dates';
import { dynastyOrder } from './dynasties';
import { href } from './route';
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
  href(kind === 'works' ? { type: 'work', id } : kind === 'people' ? { type: 'person', id } : { type: 'note', id });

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

const noteCategoryOrder: NoteCategory[] = ['topic', 'path', 'close-reading'];

export const libraryNotes = libraryEntries
  .filter((entry) => entry.kind === 'notes')
  .sort((a, b) =>
    noteCategoryOrder.indexOf(a.guide!.category!) - noteCategoryOrder.indexOf(b.guide!.category!) ||
    (a.guide!.order ?? Infinity) - (b.guide!.order ?? Infinity));

export function noteDisplayTitle(title: string): string {
  return title
    .replace(/^\d+｜(?:专题|阅读路径)[：:]\s*/, '')
    .replace(/^\d+\s+—\s+(?:Topic|Reading Path):\s*/i, '');
}

export function noteExcerpt(body: string, maxLength: number): string {
  const paragraph = body.trim().split(/\n\s*\n/)[0] ?? '';
  const plain = paragraph
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const characters = Array.from(plain);
  return characters.length > maxLength ? characters.slice(0, maxLength).join('').trimEnd() + '…' : plain;
}

export function matchesQuery(entry: LibraryEntry, query: string): boolean {
  const names = [
    entry.titleZh, entry.titleEn, entry.id,
    ...(entry.work?.aliases ?? []), ...(entry.guide?.aliases ?? []),
  ];
  for (const person of entry.work?.attribution ?? []) names.push(person.name, person.nameEn ?? '');
  for (const id of entry.guide?.people ?? []) {
    const person = findEntry('people', id);
    if (person) {
      names.push(person.titleZh, person.titleEn, ...(person.guide?.aliases ?? []));
    }
  }
  for (const id of entry.guide?.works ?? []) {
    const work = worksById.get(id);
    if (!work) continue;
    names.push(work.titles.zh, work.titles.en, ...work.aliases);
    for (const person of work.attribution) names.push(person.name, person.nameEn ?? '');
  }
  return matchesTerms(names, query);
}
