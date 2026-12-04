/**
 * The light catalogue: only the fields the reading-room index displays or
 * searches.
 *
 * This module imports no compiled JSON so the compiler can build the same
 * entries in Node and the browser can search them without downloading article
 * bodies. The full reading views keep `library.ts`, which carries the complete
 * `Work` and `KnowledgeArticle` records.
 */
import { dateSortValue } from './dates';
import { dynastyOrder } from './dynasties';
import type { KnowledgeArticle, KnowledgeKind, NoteCategory, NotePeriod } from './knowledge-types';
import { matchesTerms } from './search-terms';
import type { DynastyId, Work } from './types';

type CatalogueWork = Pick<
  Work,
  'id' | 'titles' | 'aliases' | 'attribution' | 'dynastyId' | 'dynastyQualifier' | 'compositionDate'
>;

type CatalogueArticle = Pick<
  KnowledgeArticle,
  | 'kind' | 'id' | 'titleZh' | 'titleEn' | 'aliases' | 'people' | 'works'
  | 'dynastyId' | 'category' | 'period' | 'order' | 'zh' | 'en'
>;

/** One row of the catalogue; the same values sort, group and filter the index. */
export interface CatalogueEntry {
  kind: KnowledgeKind;
  id: string;
  titleZh: string;
  titleEn: string;
  /** The period used for grouping and ordering, when the record has one. */
  dynastyId?: DynastyId;
  dynastyQualifier?: string | null;
  category?: NoteCategory;
  period?: NotePeriod;
  order?: number;
  /** The note's first paragraph, before `noteExcerpt` shortens it for display. */
  excerptZh?: string;
  excerptEn?: string;
  /** Every field the catalogue search may match, precomputed by the compiler. */
  search: string[];
}

export interface CataloguePersonName {
  titleZh: string;
  titleEn: string;
  aliases: readonly string[];
}

export interface CatalogueWorkName {
  titleZh: string;
  titleEn: string;
  aliases: readonly string[];
  attribution: ReadonlyArray<{ name: string; nameEn?: string | null }>;
}

export interface CatalogueNames {
  people: ReadonlyMap<string, CataloguePersonName>;
  works: ReadonlyMap<string, CatalogueWorkName>;
}

export interface CatalogueSearchInput {
  titleZh: string;
  titleEn: string;
  id: string;
  workAliases?: readonly string[];
  workAttribution?: ReadonlyArray<{ name: string; nameEn?: string | null }>;
  guideAliases?: readonly string[];
  guidePeople?: readonly string[];
  guideWorks?: readonly string[];
}

/**
 * The exact field list `matchesQuery` has always searched: titles, id, work
 * and guide aliases, attribution names, and the names behind a guide's people
 * and works. The compiler serialises this list per entry so the light index
 * cannot drift from the full one.
 */
export function catalogueSearchFields(input: CatalogueSearchInput, names: CatalogueNames): string[] {
  const fields = [
    input.titleZh, input.titleEn, input.id,
    ...(input.workAliases ?? []), ...(input.guideAliases ?? []),
  ];
  for (const person of input.workAttribution ?? []) fields.push(person.name, person.nameEn ?? '');
  for (const id of input.guidePeople ?? []) {
    const person = names.people.get(id);
    if (person) fields.push(person.titleZh, person.titleEn, ...person.aliases);
  }
  for (const id of input.guideWorks ?? []) {
    const work = names.works.get(id);
    if (!work) continue;
    fields.push(work.titleZh, work.titleEn, ...work.aliases);
    for (const person of work.attribution) fields.push(person.name, person.nameEn ?? '');
  }
  return fields;
}

export function matchesCatalogueQuery(entry: Pick<CatalogueEntry, 'search'>, query: string): boolean {
  return matchesTerms(entry.search, query);
}

const noteCategoryOrder: NoteCategory[] = ['topic', 'path', 'close-reading', 'books', 'shulun'];

/** Notes keep their authored category/order rather than the dynasty order. */
export function catalogueNotes(entries: readonly CatalogueEntry[]): CatalogueEntry[] {
  return entries
    .filter((entry) => entry.kind === 'notes')
    .sort((a, b) =>
      noteCategoryOrder.indexOf(a.category!) - noteCategoryOrder.indexOf(b.category!) ||
      (a.order ?? Infinity) - (b.order ?? Infinity));
}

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

function firstParagraph(body: string): string {
  return body.trim().split(/\n\s*\n/)[0] ?? '';
}

/**
 * Build the catalogue in the same order as the full `libraryEntries`: period,
 * earliest dated work inside the period, then Chinese title. The full library
 * imports this order through its own `LibraryEntry` objects; keeping both
 * algorithms here and there is deliberate, and a parity test guards them.
 */
export function buildCatalogue(
  works: readonly CatalogueWork[],
  articles: readonly CatalogueArticle[],
): CatalogueEntry[] {
  const worksById = new Map(works.map((work) => [work.id, work]));
  const pending = new Map<string, {
    kind: KnowledgeKind;
    id: string;
    titleZh: string;
    titleEn: string;
    work?: CatalogueWork;
    guide?: CatalogueArticle;
  }>();
  const keys: string[] = [];

  for (const work of works) {
    const key = 'works/' + work.id;
    pending.set(key, {
      kind: 'works', id: work.id, titleZh: work.titles.zh, titleEn: work.titles.en, work,
    });
    keys.push(key);
  }
  for (const guide of articles) {
    const key = guide.kind + '/' + guide.id;
    const existing = pending.get(key);
    if (existing) {
      existing.kind = guide.kind;
      existing.id = guide.id;
      existing.titleZh = guide.titleZh;
      existing.titleEn = guide.titleEn;
      existing.guide = guide;
    } else {
      pending.set(key, {
        kind: guide.kind, id: guide.id, titleZh: guide.titleZh, titleEn: guide.titleEn, guide,
      });
      keys.push(key);
    }
  }

  const names: CatalogueNames = {
    people: new Map(articles
      .filter((article) => article.kind === 'people')
      .map((article) => [article.id, {
        titleZh: article.titleZh,
        titleEn: article.titleEn,
        aliases: article.aliases ?? [],
      }])),
    works: new Map(works.map((work) => [work.id, {
      titleZh: work.titles.zh,
      titleEn: work.titles.en,
      aliases: work.aliases,
      attribution: work.attribution,
    }])),
  };

  const periodId = (entry: { work?: CatalogueWork; guide?: CatalogueArticle }) =>
    entry.work?.dynastyId ?? entry.guide?.dynastyId;

  const entryYear = (entry: { work?: CatalogueWork; guide?: CatalogueArticle }): number => {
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
  };

  const entries = keys.map((key): CatalogueEntry => {
    const merged = pending.get(key)!;
    const { work, guide } = merged;
    const entry: CatalogueEntry = {
      kind: merged.kind,
      id: merged.id,
      titleZh: merged.titleZh,
      titleEn: merged.titleEn,
      search: [],
    };
    if (work) {
      entry.dynastyId = work.dynastyId;
      entry.dynastyQualifier = work.dynastyQualifier;
    } else if (guide?.dynastyId) {
      entry.dynastyId = guide.dynastyId;
    }
    if (guide?.kind === 'notes') {
      entry.category = guide.category;
      entry.period = guide.period;
      entry.order = guide.order;
      entry.excerptZh = firstParagraph(guide.zh);
      entry.excerptEn = firstParagraph(guide.en);
    }
    entry.search = catalogueSearchFields({
      titleZh: merged.titleZh,
      titleEn: merged.titleEn,
      id: merged.id,
      workAliases: work?.aliases,
      workAttribution: work?.attribution,
      guideAliases: guide?.aliases,
      guidePeople: guide?.people,
      guideWorks: guide?.works,
    }, names);
    return entry;
  });

  const sortKey = new Map(keys.map((key) => {
    const merged = pending.get(key)!;
    return [key, { period: periodId(merged), year: entryYear(merged) }];
  }));

  return entries.sort((a, b) => {
    const keyA = sortKey.get(a.kind + '/' + a.id)!;
    const keyB = sortKey.get(b.kind + '/' + b.id)!;
    return dynastyOrder(keyA.period) - dynastyOrder(keyB.period) ||
      (keyA.year - keyB.year) || 0 ||
      a.titleZh.localeCompare(b.titleZh, 'zh-Hans');
  });
}
