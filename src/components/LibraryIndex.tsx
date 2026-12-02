import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { enNoteVocab, zhNoteVocab } from '../domain/labels';
import { useLocale } from '../i18n';
import { useLibraryStrings } from '../i18n/library';
import {
  matchesCatalogueQuery, noteDisplayTitle, noteExcerpt, type CatalogueEntry,
} from '../domain/catalogue';
import { catalogueNoteEntries, catalogueEntries, catalogueTotals } from '../domain/catalogue-data';
import { readCatalogueVisit, saveCatalogueVisit, type CatalogueVisit } from '../domain/catalogue-visit';
import { dynastyLabel } from '../domain/dynasties';
import type { KnowledgeKind, NotePeriod } from '../domain/knowledge-types';
import { isReleaseBuild } from '../domain/build';
import { contentHref, type Route } from '../domain/route';
import { usePreviousRoute } from '../domain/route-history';
import { useDocumentMetadata } from '../i18n/document';
import { BUILD_LABEL } from '../domain/version';
import { downloadHref, entryHref, EntryLink, tabHref, tabs } from './library-parts';
import { ReaderHeader } from './ReaderHeader';

const github = 'https://github.com/yang963852/beitie-atlas';
/** The server render has no layout; fall back to `useEffect` instead of warning. */
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const ENTRY_KIND: Partial<Record<Route['type'], KnowledgeKind>> = {
  work: 'works',
  person: 'people',
  note: 'notes',
};

function Index({ kind, visit }: { kind: KnowledgeKind; visit: CatalogueVisit | null }) {
  const { locale } = useLocale();
  const t = useLibraryStrings();
  const noteLabels = locale === 'zh' ? zhNoteVocab : enNoteVocab;
  const noteCategoryLabels = noteLabels.noteCategory;
  const notePeriodLabels = noteLabels.notePeriod;
  const notePeriodsList = Object.keys(notePeriodLabels) as NotePeriod[];
  const zh = locale === 'zh';
  const isNotes = kind === 'notes';
  const [query, setQuery] = useState(visit?.query ?? '');
  const [period, setPeriod] = useState<NotePeriod | 'all'>(visit?.period ?? 'all');
  const rowRefs = useRef(new Map<string, HTMLAnchorElement>());
  const rowRef = (id: string) => (node: HTMLAnchorElement | null) => {
    if (node) rowRefs.current.set(id, node);
    else rowRefs.current.delete(id);
  };
  const rememberVisit = (id: string) => saveCatalogueVisit({
    kind,
    query,
    period: isNotes ? period : 'all',
    scrollY: window.scrollY,
    focusId: id,
  });
  const searching = Boolean(query.trim());
  const notesAvailable = catalogueTotals.notes > 0;
  const emptyNotes = isNotes && !notesAvailable;
  const notePeriodOptions = notePeriodsList.filter((value) =>
    catalogueNoteEntries.some((entry) => entry.period === value));
  const entries = (isNotes ? catalogueNoteEntries : catalogueEntries.filter((entry) => entry.kind === kind))
    .filter((entry) => (!searching || matchesCatalogueQuery(entry, query))
      && (!isNotes || period === 'all' || entry.period === period));
  const groups = new Map<string, CatalogueEntry[]>();
  for (const entry of entries) {
    const label = isNotes
      ? noteCategoryLabels[entry.category!]
      : entry.kind === 'people' && entry.dynastyId
        ? dynastyLabel(entry.dynastyId, locale)
        : entry.kind === 'works' && entry.dynastyId && !searching
          ? dynastyLabel(entry.dynastyId, locale, entry.dynastyQualifier)
          : t[entry.kind];
    const group = groups.get(label) ?? [];
    group.push(entry);
    groups.set(label, group);
  }
  const reset = () => { setQuery(''); setPeriod('all'); };
  useIsomorphicLayoutEffect(() => {
    if (!visit) return;
    window.scrollTo(0, visit.scrollY);
    const row = visit.focusId ? rowRefs.current.get(visit.focusId) : undefined;
    (row ?? document.getElementById('reading-main'))?.focus({ preventScroll: true });
  }, []);
  const lede = isNotes
    ? notesAvailable
      ? (zh
        ? `共 ${catalogueTotals.notes} 篇读帖笔记，分时代专题、阅读路径、单篇细读与书库`
        : `${catalogueTotals.notes} reading notes, across period topics, reading paths, close readings and the bookshelf`)
      : ''
    : (zh
      ? `共 ${catalogueTotals.people} 位书家，依时代编次${notesAvailable ? ` · ${catalogueTotals.notes} 篇读帖笔记` : ''}`
      : `${catalogueTotals.people} calligraphers, arranged by period${notesAvailable ? ` · ${catalogueTotals.notes} reading notes` : ''}`);
  return <>
    <header className="library-head">
      <h1>{isNotes ? t.notes : kind === 'works' ? t.title : t[kind]}</h1>
      {lede ? <p className="library-lede">{lede}</p> : null}
    </header>
    <div className="library-tools">
      <nav aria-label={t.title}>{tabs.map((tab) => <a key={tab} href={tabHref(tab)} aria-current={tab === kind ? 'page' : undefined}>{t[tab]}</a>)}<a href={contentHref({ type: 'shulun' })}>{zh ? '古代书论' : 'Classical writings'}</a></nav>
      {!emptyNotes && <div className="library-tools__filters">
        {isNotes && <label className="library-period">
          <span>{zh ? '时代' : 'Period'}</span>
          <select value={period} onChange={(event) => setPeriod(event.target.value as NotePeriod | 'all')}>
            <option value="all">{zh ? '全部时代' : 'All periods'}</option>
            {notePeriodOptions.map((value) => <option key={value} value={value}>{notePeriodLabels[value]}</option>)}
          </select>
        </label>}
        <input type="search" aria-label={t.search[kind]} placeholder={t.search[kind]} value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>}
    </div>
    {emptyNotes
      ? <section className="library-empty">
        <h2>{t.notesEmptyTitle}</h2>
        <p>{t.notesEmptyBody}</p>
        <a href={github + '/issues/new?template=knowledge.yml'}>{t.contribute}</a>
      </section>
      : <>
        {Array.from(groups, ([label, group]) => <section className="library-shelf" key={label}>
          <h2>{label} <small>{group.length}</small></h2>
          <ul className={'library-index' + (isNotes ? ' library-index--notes' : '')}>{group.map(entry => {
            return <li key={entry.id}>
              {isNotes
                ? <a href={entryHref(entry)} ref={rowRef(entry.id)} onClick={() => rememberVisit(entry.id)}>{noteDisplayTitle(locale === 'zh' ? entry.titleZh : entry.titleEn || entry.titleZh)}</a>
                : <EntryLink entry={entry} linkRef={rowRef(entry.id)} onClick={() => rememberVisit(entry.id)} />}
              {isNotes
                ? <small>{entry.period ? notePeriodLabels[entry.period] : (zh ? '跨代' : 'Cross-period')}</small>
                : entry.kind === 'works' && entry.dynastyId ? <small>{dynastyLabel(entry.dynastyId, locale, entry.dynastyQualifier)}</small> : null}
              {isNotes && <p className="library-index__note">{noteExcerpt(locale === 'en' && entry.excerptEn ? entry.excerptEn : entry.excerptZh ?? '', zh ? 96 : 150)}</p>}
            </li>;
          })}</ul>
        </section>)}
        {!entries.length && <p role="status">{isNotes ? (zh ? '没有符合条件的笔记。' : 'No notes match these filters.') : t.empty} <button onClick={reset}>{isNotes ? (zh ? '查看全部笔记' : 'View all notes') : t.clear}</button></p>}
      </>}
  </>;
}

export function KnowledgeCatalogue({ route }: { route: Route }) {
  const { locale } = useLocale();
  const t = useLibraryStrings();
  // The reading room is a people index by default; works live in the
  // chronology and keep their record pages for old links.
  const indexKind = route.type === 'library' && route.kind ? route.kind : 'people';
  const visit = readCatalogueVisit(indexKind);
  const previous = usePreviousRoute();
  const returning = Boolean(visit) && ENTRY_KIND[previous?.type ?? 'home'] === indexKind;
  useDocumentMetadata(route, undefined);
  useIsomorphicLayoutEffect(() => {
    if (returning) return;
    const heading = document.getElementById('reading-main');
    heading?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [route, returning]);
  return <div className="reading-room">
    <ReaderHeader active="library" />
    <main className="reading-main" id="reading-main" tabIndex={-1}>
      <Index key={indexKind} kind={indexKind} visit={returning ? visit : null} />
    </main>
    <footer className="reading-footer"><a href={downloadHref} download>{t.download}</a><a href={github + '/tree/main/knowledge'}>{t.github}</a>
      <a href={github + '/issues/new?template=knowledge.yml'}>{t.contribute}</a>
      {!isReleaseBuild && <a href={github + '/issues/new?template=beta-feedback.yml'}>{t.beta} · {t.feedback}</a>}
      <p className="reading-colophon">碑帖之间 · {t.title} · {t.beta} · {BUILD_LABEL[locale]}</p></footer>
  </div>;
}
