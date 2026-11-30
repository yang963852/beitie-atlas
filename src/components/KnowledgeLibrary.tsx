import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { enNoteVocab, zhNoteVocab } from '../domain/labels';
import { useLocale } from '../i18n';
import { useLibraryStrings } from '../i18n/library';
import { knowledgeRelations, type KnowledgeKind, type NotePeriod } from '../domain/knowledge';
import { findEntry, libraryEntries, libraryHref, libraryNotes, linkedEntries, matchesQuery, noteDisplayTitle, noteExcerpt, type LibraryEntry } from '../domain/library';
import { getDataset, getPlace } from '../domain/data';
import type { Attribution } from '../domain/types';
import { dynastyLabel } from '../domain/dynasties';
import { formatAttribution } from '../domain/attribution';
import { formatDate } from '../domain/dates';
import { isReleaseBuild } from '../domain/build';
import { href, recordCredit, type Route } from '../domain/route';
import { useDocumentMetadata } from '../i18n/document';
import { BUILD_LABEL } from '../domain/version';
import { SourceList } from './SourceList';
import { ClaimSection } from './ClaimSection';
import { KnowledgeProse } from './KnowledgeProse';
import { ProvenanceEvents } from './ProvenanceEvents';
import { ReaderHeader } from './ReaderHeader';
import './knowledge-library.css';

const github = 'https://github.com/yang963852/beitie-atlas';
/** The server render has no layout; fall back to `useEffect` instead of warning. */
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const downloadHref = (import.meta.env.BASE_URL || '/') + 'download/beitie-knowledge.zip';
const tabs: KnowledgeKind[] = ['works', 'people', 'notes'];
const tabHref = (kind: KnowledgeKind) =>
  href(kind === 'works' ? { type: 'library' } : { type: 'library', kind });
const totals = {
  works: libraryEntries.filter((entry) => entry.kind === 'works').length,
  people: libraryEntries.filter((entry) => entry.kind === 'people').length,
  notes: libraryEntries.filter((entry) => entry.kind === 'notes').length,
};

/**
 * What the reader had in one catalogue visit. The index unmounts while a
 * record is open, so the query, the note period, the scroll offset and the
 * focused row are kept here instead of in component state. `sessionStorage`
 * keeps the visit inside one browser tab: a catalogue opened in another tab
 * starts clean.
 */
interface CatalogueVisit {
  kind: KnowledgeKind;
  query: string;
  period: NotePeriod | 'all';
  scrollY: number;
  focusId: string | null;
}

const VISIT_KEY = 'beitie:catalogue-visit:v1';
const ENTRY_KIND: Partial<Record<Route['type'], KnowledgeKind>> = {
  work: 'works',
  person: 'people',
  note: 'notes',
};

function readCatalogueVisit(kind: KnowledgeKind): CatalogueVisit | null {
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

function saveCatalogueVisit(visit: CatalogueVisit): void {
  try {
    window.sessionStorage.setItem(VISIT_KEY, JSON.stringify(visit));
  } catch {
    // Storage can be unavailable; the reader still sees every row.
  }
}

function EntryLink({ entry, linkRef, onClick }: {
  entry: LibraryEntry;
  linkRef?: (node: HTMLAnchorElement | null) => void;
  onClick?: () => void;
}) {
  const { locale } = useLocale();
  return <a href={libraryHref(entry)} ref={linkRef} onClick={onClick}>{locale === 'zh' ? entry.titleZh : entry.titleEn || entry.titleZh}</a>;
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="library-section"><h2>{title}</h2>{children}</section>;
}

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
  const notePeriodOptions = notePeriodsList.filter((value) =>
    libraryNotes.some((entry) => entry.guide?.period === value));
  const entries = (isNotes ? libraryNotes : libraryEntries.filter((entry) => entry.kind === kind))
    .filter((entry) => (!searching || matchesQuery(entry, query))
      && (!isNotes || period === 'all' || entry.guide?.period === period));
  const groups = new Map<string, LibraryEntry[]>();
  for (const entry of entries) {
    const label = isNotes
      ? noteCategoryLabels[entry.guide!.category!]
      : entry.kind === 'people' && entry.guide?.dynastyId
        ? dynastyLabel(entry.guide.dynastyId, locale)
        : entry.work && !searching
          ? dynastyLabel(entry.work.dynastyId, locale)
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
  return <>
    <header className="library-head">
      <h1>{isNotes ? t.notes : kind === 'works' ? t.title : t[kind]}</h1>
      <p className="library-lede">{locale === 'zh'
        ? `共 ${totals.works} 部作品 · ${totals.people} 位书家 · ${totals.notes} 篇读帖笔记${kind === 'works' ? '，依时代编次' : isNotes ? '，分时代专题、阅读路径与单篇细读' : ''}`
        : `${totals.works} works · ${totals.people} calligraphers · ${totals.notes} reading notes${kind === 'works' ? ', arranged by period' : isNotes ? ', across period topics, reading paths and close readings' : ''}`}</p>
    </header>
    <div className="library-tools">
      <nav aria-label={t.title}>{tabs.map((tab) => <a key={tab} href={tabHref(tab)} aria-current={tab === kind ? 'page' : undefined}>{t[tab]}</a>)}</nav>
      <div className="library-tools__filters">
        {isNotes && <label className="library-period">
          <span>{zh ? '时代' : 'Period'}</span>
          <select value={period} onChange={(event) => setPeriod(event.target.value as NotePeriod | 'all')}>
            <option value="all">{zh ? '全部时代' : 'All periods'}</option>
            {notePeriodOptions.map((value) => <option key={value} value={value}>{notePeriodLabels[value]}</option>)}
          </select>
        </label>}
        <input type="search" aria-label={t.search[kind]} placeholder={t.search[kind]} value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
    </div>
    {Array.from(groups, ([label, group]) => <section className="library-shelf" key={label}>
      <h2>{label} <small>{group.length}</small></h2>
      <ul className={'library-index' + (isNotes ? ' library-index--notes' : '')}>{group.map(entry => {
        const guide = entry.guide;
        return <li key={entry.id}>
          {isNotes
            ? <a href={libraryHref(entry)} ref={rowRef(entry.id)} onClick={() => rememberVisit(entry.id)}>{noteDisplayTitle(locale === 'zh' ? entry.titleZh : entry.titleEn || entry.titleZh)}</a>
            : <EntryLink entry={entry} linkRef={rowRef(entry.id)} onClick={() => rememberVisit(entry.id)} />}
          {isNotes
            ? <small>{guide?.period ? notePeriodLabels[guide.period] : (zh ? '跨代' : 'Cross-period')}</small>
            : entry.work ? <small>{dynastyLabel(entry.work.dynastyId, locale, entry.work.dynastyQualifier)}</small> : null}
          {isNotes && guide && <p className="library-index__note">{noteExcerpt(locale === 'en' && guide.en ? guide.en : guide.zh, zh ? 96 : 150)}</p>}
        </li>;
      })}</ul>
    </section>)}
    {!entries.length && <p role="status">{isNotes ? (zh ? '没有符合条件的笔记。' : 'No notes match these filters.') : t.empty} <button onClick={reset}>{isNotes ? (zh ? '查看全部笔记' : 'View all notes') : t.clear}</button></p>}
  </>;
}

function Entry({ entry }: { entry: LibraryEntry }) {
  const { locale, strings } = useLocale();
  const t = useLibraryStrings();
  const noteCategoryLabels = (locale === 'zh' ? zhNoteVocab : enNoteVocab).noteCategory;
  const { guide, work } = entry;
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const people = linkedEntries(entry, 'people');
  const links = [...linkedEntries(entry, 'works'), ...linkedEntries(entry, 'notes')];
  const objects = getDataset().objects.filter((object) => (entry.kind === 'works' && entry.id === object.workId) || guide?.objects.includes(object.id));
  const selectedObject = objects.find((object) => object.id === selectedObjectId) ?? objects[0];
  const relations = entry.kind === 'people' ? knowledgeRelations.filter((r) => r.from === entry.id || r.to === entry.id) : [];
  const objectHeading = objects.every(o => o.survivalStatus === 'surviving') ? t.objects : t.collection;
  const sourceIds = [...new Set([...(guide?.sources ?? []), ...(work?.sourceRefs ?? [])])];
  const sourceName = entry.kind === 'works' ? 'works' : entry.kind === 'people' ? 'people' : 'notes';
  const original = 'knowledge/' + sourceName + '/' + entry.id + '.md';
  const editPath = original;
  // Both lists come from the compiled article: the compiler derives a person's
  // works and witnesses from work/object attribution and `guidePeople`.
  const relatedWorks = entry.kind === 'people'
    ? (entry.guide?.works ?? [])
      .map((id) => getDataset().works.find((work) => work.id === id))
      .filter((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate))
      .map((candidate) => ({
        candidate,
        credits: [
          ...candidate.attribution.filter((credit) => credit.personId === entry.id),
          ...getDataset().objects
            .filter((object) => object.workId === candidate.id)
            .flatMap((object) => (object.attribution ?? []).filter((credit) => credit.personId === entry.id)),
        ],
      }))
    : [];
  const relatedObjects = entry.kind === 'people'
    ? (entry.guide?.objects ?? [])
      .map((id) => getDataset().objects.find((object) => object.id === id))
      .filter((object): object is NonNullable<typeof object> => Boolean(object))
      .map((object) => ({ object, credits: (object.attribution ?? []).filter((credit) => credit.personId === entry.id) }))
      .filter((item) => item.credits.length > 0)
    : [];
  // A work and its witness can each credit the same person for the same role;
  // list the role once and keep any non-default certainty.
  const roleText = (credits: Attribution[]) => {
    const byRole = new Map<Attribution['role'], string[]>();
    for (const credit of credits) {
      const certainties = byRole.get(credit.role) ?? [];
      if (credit.certainty !== 'documented' && !certainties.includes(strings.certaintyLabels[credit.certainty])) {
        certainties.push(strings.certaintyLabels[credit.certainty]);
      }
      byRole.set(credit.role, certainties);
    }
    return [...byRole].map(([role, certainties]) => [strings.attributionRoleLabels[role], ...certainties].join(' · '))
      .join(locale === 'zh' ? '、' : ', ');
  };
  const selectedPlace = selectedObject && selectedObject.currentCollection.locationKind !== 'unknown' ? getPlace(selectedObject.currentCollection.placeId) : undefined;
  const personDynasty = entry.kind === 'people' ? entry.guide?.dynastyId : undefined;
  return <article>
    <header className="library-heading">
      <p className="library-kicker">{personDynasty ? dynastyLabel(personDynasty, locale) + ' · ' : ''}{entry.kind === 'notes' && guide?.category ? noteCategoryLabels[guide.category] + ' · ' : ''}{t[entry.kind]}</p>
      <h1>{locale === 'zh' ? entry.titleZh : entry.titleEn || entry.titleZh}</h1>
      {work && <p className="library-byline">{formatDate(work.compositionDate, locale)}
        {work.compositionDate.meaning ? ' · ' + strings.dateMeaningLabels[work.compositionDate.meaning] : ''}
        {' · '}{formatAttribution(work.attribution, locale, strings.attributionRoleShort)}</p>}
    </header>
    {guide && work && <p className="library-guide-meta">{t.authored}</p>}
    {guide ? <KnowledgeProse guide={guide} /> : work && <p className="library-intro">{(locale === 'zh' && work.backgroundZh) || work.background}</p>}
    {people.length > 0 && <Section title={t.people}><ul>{people.map((p) => <li key={p.id}><EntryLink entry={p} /></li>)}</ul></Section>}
    {entry.kind === 'people' && (relatedWorks.length > 0 || relatedObjects.length > 0) && <Section title={t.roles}>
      <ul>
        {relatedWorks.map(({ candidate, credits }) => {
          const roles = roleText(credits);
          return <li key={candidate.id}><a href={href({ type: 'work', id: candidate.id })}>{locale === 'zh' ? candidate.titles.zh : candidate.titles.en}</a>{roles ? <> <small>{roles}</small></> : null}</li>;
        })}
        {relatedObjects.map(({ object, credits }) => {
          const roles = roleText(credits);
          return <li key={object.id}><a href={href({ type: 'object', id: object.id })}>{locale === 'zh' ? object.titles.zh : object.titles.en}</a> <small>{roles}</small></li>;
        })}
      </ul>
    </Section>}
    {objects.length > 0 && <Section title={objectHeading}>
      <p className="section__meta">{t.objectsHint}</p>
      <div className="library-objects" role="group" aria-label={t.objectsHeading}>
        {objects.map((object) => <button type="button" key={object.id} aria-pressed={selectedObject?.id === object.id} onClick={() => setSelectedObjectId(object.id)}>
          <strong>{object.titles[locale]}</strong>
          <small>{strings.objectTypeLabels[object.objectType]} · {formatDate(object.productionDate, locale)}</small>
        </button>)}
      </div>
      {selectedObject ? <div className="library-object">
        <h3>{selectedObject.titles[locale]}</h3>
        <p className="section__meta">{strings.objectTypeLabels[selectedObject.objectType]} · {strings.survivalLabels[selectedObject.survivalStatus]} · {selectedPlace && selectedObject.currentCollection.locationKind === 'last-known' ? strings.lastKnownPlace(selectedPlace.names[locale]) : selectedPlace?.names[locale] ?? t.unknownPlace}</p>
        <a href={href({ type: 'object', id: selectedObject.id })}>{t.objectMap}</a>
        <ProvenanceEvents object={selectedObject} />
        <ClaimSection claims={selectedObject.claims} />
        <a className="library-edit" href={github + '/edit/main/knowledge/objects/' + selectedObject.id + '.md'}>{locale === 'zh' ? '编辑这件实物的源稿' : 'Edit this object record'}</a>
      </div> : <p className="section__empty">{t.noObjects}</p>}
    </Section>}
    {objects.length === 0 && entry.kind === 'works' ? <Section title={objectHeading}><p className="section__empty">{t.noObjects}</p></Section> : null}
    {work ? <ClaimSection claims={work.claims} /> : null}
    {links.length > 0 && tabs.filter((tab) => tab !== 'people').map((tab) => {
      const subset = links.filter((item) => item.kind === tab);
      return subset.length > 0 && <Section key={tab} title={t[tab]}><ul>{subset.map((item) => <li key={item.id}><EntryLink entry={item} /></li>)}</ul></Section>;
    })}
    {relations.length > 0 && <Section title={t.relations}><ul>{relations.map((r) => {
      const from = findEntry('people', r.from);
      const to = findEntry('people', r.to);
      return from && to && <li key={[r.from, r.type, r.to].join('/')}>
        <EntryLink entry={from} /> · {locale === 'zh' ? r.labelZh : r.labelEn} · <EntryLink entry={to} />
        <SourceList ids={r.sourceRefs} compact />
      </li>;
    })}</ul></Section>}
    {sourceIds.length > 0 && <Section title={t.sources}><SourceList ids={sourceIds} plain /></Section>}
    <div className="library-editrow">
      <a className="library-edit" href={github + '/edit/main/' + editPath}>{locale === 'zh' ? '编辑条目并提交' : 'Edit and submit changes'}</a>
    </div>
    <div className="library-footlinks"><a href={github + '/blob/main/' + original}>{t.github}</a>
      <a href={downloadHref} download>{t.download}</a>
      <a href={github + '/issues/new?template=knowledge.yml&title=' + encodeURIComponent(entry.titleZh)}>{t.contribute}</a></div>
  </article>;
}

export function KnowledgeLibrary({ route }: { route: Route }) {
  const { locale } = useLocale();
  const t = useLibraryStrings();
  const isIndex = route.type === 'library';
  const kind: KnowledgeKind = route.type === 'work' ? 'works'
    : route.type === 'person' ? 'people'
      : route.type === 'note' ? 'notes'
        : route.type === 'library' && route.kind ? route.kind : 'works';
  const entry = route.type === 'work' || route.type === 'person' || route.type === 'note'
    ? findEntry(kind, route.id)
    : undefined;
  const indexKind = route.type === 'library' ? (route.kind ?? 'works') : 'works';
  // Which route immediately preceded this one inside the reading room. Leaving
  // for the atlas, the chronology or an object record unmounts this view, so a
  // catalogue reopened from elsewhere starts as a new visit.
  const previousRoute = useRef<Route | null>(null);
  const cameFrom = useRef<Route | null>(null);
  if (previousRoute.current !== route) {
    cameFrom.current = previousRoute.current;
    previousRoute.current = route;
  }
  const visit = isIndex ? readCatalogueVisit(indexKind) : null;
  const returning = Boolean(visit)
    && ENTRY_KIND[cameFrom.current?.type ?? 'home'] === indexKind;
  const record = entry && (route.type === 'work' || route.type === 'person' || route.type === 'note')
    ? {
      kind: route.type,
      title: locale === 'zh' ? entry.titleZh : entry.titleEn || entry.titleZh,
      credit: route.type === 'work' ? recordCredit(entry.work?.attribution ?? [], locale) : undefined,
    }
    : undefined;
  useDocumentMetadata(route, record);
  useIsomorphicLayoutEffect(() => {
    if (returning) return;
    const heading = document.getElementById('reading-main');
    heading?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [route, returning]);
  return <div className="reading-room">
    <ReaderHeader active="library" />
    <main className="reading-main" id="reading-main" tabIndex={-1}>
      {!isIndex && <nav className="library-back" aria-label={t.title}><a href={tabHref(kind)}>← {t.home}</a></nav>}
      {isIndex ? <Index key={indexKind} kind={indexKind} visit={returning ? visit : null} /> : entry ? <Entry entry={entry} /> : <h1>{t.none}</h1>}
    </main>
    <footer className="reading-footer">{isIndex && <a href={downloadHref} download>{t.download}</a>}<a href={github + '/tree/main/knowledge'}>{t.github}</a>
      <a href={github + '/issues/new?template=knowledge.yml'}>{t.contribute}</a>
      {!isReleaseBuild && <a href={github + '/issues/new?template=beta-feedback.yml'}>{t.beta} · {t.feedback}</a>}
      <p className="reading-colophon">碑帖之间 · {t.title} · {t.beta} · {BUILD_LABEL[locale]}</p></footer>
  </div>;
}
