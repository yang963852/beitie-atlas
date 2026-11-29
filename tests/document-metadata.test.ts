import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCompiledKnowledge } from '../scripts/lib/knowledge-compiler';
import {
  documentDescription,
  documentTitle,
  recordCredit,
  type DocumentLocale,
  type RecordDocument,
  type RecordDocumentKind,
  type Route,
} from '../src/domain/route';
import type { Attribution } from '../src/domain/types';

const compiled = readCompiledKnowledge(process.cwd());

const SITE_NAME: Record<DocumentLocale, string> = { zh: '碑帖之间', en: 'Between Steles' };
const LOCALES: DocumentLocale[] = ['zh', 'en'];

interface RecordCase {
  kind: RecordDocumentKind;
  id: string;
  zh: string;
  en: string;
  /** Works only: the credited hand that keeps same-named works apart. */
  attribution: readonly Attribution[];
}

function routeFor(kind: RecordDocumentKind, id: string): Route {
  if (kind === 'work') return { type: 'work', id };
  if (kind === 'person') return { type: 'person', id };
  if (kind === 'note') return { type: 'note', id };
  return { type: 'object', id };
}

/** Every record the reader can open, built from the same corpus the site ships. */
const recordCases: RecordCase[] = [
  ...compiled.works.map((work) => ({
    kind: 'work' as const,
    id: work.id,
    zh: work.titles.zh,
    en: work.titles.en,
    attribution: work.attribution,
  })),
  ...compiled.objects.map((object) => ({
    kind: 'object' as const,
    id: object.id,
    zh: object.titles.zh,
    en: object.titles.en,
    attribution: [],
  })),
  ...compiled.articles.filter((article) => article.kind === 'people').map((article) => ({
    kind: 'person' as const,
    id: article.id,
    zh: article.titleZh,
    en: article.titleEn,
    attribution: [],
  })),
  ...compiled.articles.filter((article) => article.kind === 'notes').map((article) => ({
    kind: 'note' as const,
    id: article.id,
    zh: article.titleZh,
    en: article.titleEn,
    attribution: [],
  })),
];

function documentFor(entry: RecordCase, locale: DocumentLocale): RecordDocument {
  return {
    kind: entry.kind,
    title: locale === 'zh' ? entry.zh : entry.en,
    credit: entry.kind === 'work' ? recordCredit(entry.attribution, locale) : undefined,
  };
}

const staticRoutes: Route[] = [
  { type: 'home' },
  { type: 'collections' },
  { type: 'catalogue' },
  { type: 'library' },
  { type: 'library', kind: 'people' },
  { type: 'library', kind: 'notes' },
  { type: 'about' },
  { type: 'join' },
  { type: 'section', id: 'results' },
  { type: 'section', id: 'map' },
  { type: 'section', id: 'detail' },
  { type: 'work', id: 'missing-record' },
  { type: 'person', id: 'missing-record' },
  { type: 'note', id: 'missing-record' },
  { type: 'object', id: 'missing-record' },
  { type: 'folio', id: 'missing-record' },
  { type: 'transmission', id: 'missing-record' },
  { type: 'journey', id: 'missing-record' },
];

describe('record document metadata', () => {
  it('covers every work, witness, calligrapher and reading note', () => {
    expect(recordCases).toHaveLength(
      compiled.counts.works + compiled.counts.objects
        + compiled.counts.peopleArticles + compiled.counts.noteArticles,
    );
  });

  it.each(LOCALES)('gives every record a non-empty, unique %s title', (locale) => {
    const titles = recordCases.map((entry) => documentTitle(routeFor(entry.kind, entry.id), locale, documentFor(entry, locale)));
    expect(titles.every((title) => title.trim().length > 0)).toBe(true);
    expect(new Set(titles).size).toBe(recordCases.length);
    for (const [index, entry] of recordCases.entries()) {
      const name = locale === 'zh' ? entry.zh : entry.en;
      expect(titles[index]).toContain(name);
      expect(titles[index]).toContain(SITE_NAME[locale]);
    }
  });

  it.each(LOCALES)('describes every record with its name in %s', (locale) => {
    for (const entry of recordCases) {
      const description = documentDescription(routeFor(entry.kind, entry.id), locale, documentFor(entry, locale));
      const name = locale === 'zh' ? entry.zh : entry.en;
      expect(description.trim().length).toBeGreaterThan(0);
      expect(description).toContain(name);
    }
  });

  it('keeps the credited hand visible in a same-named work title', () => {
    const works = compiled.works.filter((work) => work.titles.zh === '急就章');
    expect(works).toHaveLength(2);
    const titles = works.map((work) => documentTitle(
      { type: 'work', id: work.id },
      'zh',
      { kind: 'work', title: work.titles.zh, credit: recordCredit(work.attribution, 'zh') },
    ));
    expect(new Set(titles).size).toBe(2);
    expect(titles.join(' ')).toContain('皇象');
    expect(titles.join(' ')).toContain('宋克');
  });
});

describe('static route document metadata', () => {
  it.each(LOCALES)('titles and describes every route without a record in %s', (locale) => {
    for (const route of staticRoutes) {
      const title = documentTitle(route, locale);
      expect(title.trim().length).toBeGreaterThan(0);
      expect(title).toContain(SITE_NAME[locale]);
      expect(documentDescription(route, locale).trim().length).toBeGreaterThan(0);
    }
  });
});

describe('published interface boundary', () => {
  it('never imports the public copy from browser code', () => {
    const files = readdirSync(join(process.cwd(), 'src'), { recursive: true })
      .map((file) => join(process.cwd(), 'src', file.toString()))
      .filter((file) => statSync(file).isFile());
    const offenders = files.filter((file) => readFileSync(file, 'utf8').includes('public/data'));
    expect(offenders).toEqual([]);
  });
});
