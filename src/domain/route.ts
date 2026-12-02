/**
 * The one hash route table for the reader.
 *
 * Every in-app link is built by `href`, every incoming hash is read by
 * `parseHash`, and every in-app transition goes through `navigate`. Keeping the
 * shapes here means a record link is generated and recognised by the same
 * rule, so a shared link always resolves back to the record it names.
 *
 * Pure data plus the browser history API only: no corpus import, so the entry
 * router can use it without pulling the compiled dataset into the first paint.
 */
import { useSyncExternalStore } from 'react';
import { chapters, type Chapter } from './shulun';
import type { Attribution } from './types';

export type SectionId = 'results' | 'map' | 'detail';
export type LibraryKind = 'people' | 'notes';

export type Route =
  | { type: 'shulun'; chapter?: Chapter }
  | { type: 'home' }
  | { type: 'collections' }
  | { type: 'catalogue' }
  | { type: 'object'; id: string }
  | { type: 'folio'; id: string }
  | { type: 'transmission'; id: string }
  | { type: 'library'; kind?: LibraryKind }
  | { type: 'work'; id: string }
  | { type: 'person'; id: string }
  | { type: 'note'; id: string }
  | { type: 'about' }
  | { type: 'join' }
  | { type: 'section'; id: SectionId };

type IdRouteType = 'object' | 'folio' | 'transmission' | 'work' | 'person' | 'note';

/** Record ids are the stable slugs used in the authored corpus. */
const ID_PATTERN = /^#\/(object|folio|transmission|work|person|note)\/([a-z0-9-]+)$/;

/**
 * The Yan Qinli journey was removed from the interface. Its old address still
 * opens the object record it was built on, so a saved or shared link keeps
 * working after the feature is gone.
 */
const LEGACY_JOURNEY_PATTERN = /^#\/object\/([a-z0-9-]+)\/journey$/;
const LIBRARY_PATTERN = /^#\/library(?:\/(people|notes))?$/;
const SECTION_PATTERN = /^#(results|map|detail)$/;

const STATIC: Record<string, Route> = {
  '#': { type: 'home' },
  '#catalogue': { type: 'catalogue' },
  '#/collections': { type: 'collections' },
  '#/about': { type: 'about' },
  '#/join': { type: 'join' },
};

/**
 * Prerendered pages are served at a real path. They mirror the hash shapes the
 * reader already knows, so `/work/<id>/` and `#/work/<id>` name the same
 * record; only the four record kinds and the three static pages get a path.
 */
const PATH_RECORD = /^\/(object|work|person|note)\/([a-z0-9-]+)$/;
const PATH_STATIC: Record<string, Route> = {
  '/library': { type: 'library' },
  '/about': { type: 'about' },
  '/join': { type: 'join' },
};

function parseShulun(path: string): Route | null {
  if (path === '/library/shulun') return { type: 'shulun' };
  const match = /^\/library\/shulun\/([^/]+)$/.exec(path);
  return match && Object.hasOwn(chapters, match[1]) ? { type: 'shulun', chapter: match[1] as Chapter } : null;
}

export function parsePath(pathname: string): Route | null {
  const value = pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
  if (value === '/') return { type: 'home' };
  const shulun = parseShulun(value);
  if (shulun) return shulun;
  if (PATH_STATIC[value]) return PATH_STATIC[value];
  const record = PATH_RECORD.exec(value);
  return record ? { type: record[1] as IdRouteType, id: record[2] } : null;
}

/** The inverse of `parsePath`, for canonical URLs and the sitemap. */
const STORED_PATH: Partial<Record<Route['type'], string>> = {
  home: '/',
  library: '/library/',
  about: '/about/',
  join: '/join/',
  object: '/object/',
  work: '/work/',
  person: '/person/',
  note: '/note/',
};

export function storedPathFor(route: Route): string | null {
  // Only the default reading-room tab has a stored page. The people and notes
  // tabs are app views, so they must keep the hash address rather than link
  // every tab to the works index.
  if (route.type === 'shulun') return '/library/shulun/' + (route.chapter ? route.chapter + '/' : '');
  if (route.type === 'library' && route.kind) return null;
  const base = STORED_PATH[route.type];
  if (base == null) return null;
  return 'id' in route ? base + route.id + '/' : base;
}

export function parseHash(hash: string): Route {
  const value = hash || '#';
  if (STATIC[value]) return STATIC[value];

  const shulun = parseShulun(value.slice(1));
  if (shulun) return shulun;
  const journey = LEGACY_JOURNEY_PATTERN.exec(value);
  if (journey) return { type: 'object', id: journey[1] };

  const library = LIBRARY_PATTERN.exec(value);
  if (library) {
    return library[1] ? { type: 'library', kind: library[1] as LibraryKind } : { type: 'library' };
  }

  const record = ID_PATTERN.exec(value);
  if (record) return { type: record[1] as IdRouteType, id: record[2] };

  const section = SECTION_PATTERN.exec(value);
  if (section) return { type: 'section', id: section[1] as SectionId };
  // An unrecognised hash lands on the reading workspace, as an untyped hash did.
  return { type: 'section', id: 'results' };
}

const HREF: Partial<Record<Route['type'], string>> = {
  home: '#', collections: '#/collections', catalogue: '#catalogue', about: '#/about', join: '#/join',
  object: '#/object/', folio: '#/folio/', transmission: '#/transmission/',
  work: '#/work/', person: '#/person/', note: '#/note/',
};

export function href(route: Route): string {
  if (route.type === 'shulun') return '#' + storedPathFor(route)!.slice(0, -1);
  if (route.type === 'library') return route.kind ? `#/library/${route.kind}` : '#/library';
  if (route.type === 'section') return `#${route.id}`;
  const base = HREF[route.type] ?? '#';
  return 'id' in route ? base + route.id : base;
}

function deploymentBase(): string {
  return ((import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/').replace(/\/$/, '');
}

/**
 * A link a reader can open in a new tab, bookmark or follow without
 * JavaScript. Records with a stored page get their real path under the Pages
 * base; views that only exist in the app keep their hash address.
 */
export function contentHref(route: Route): string {
  const stored = storedPathFor(route);
  return stored == null ? href(route) : deploymentBase() + stored;
}

/** Parse a browser pathname, accepting either the root or the deployment base. */
export function parsePublicPath(pathname: string): Route | null {
  return parsePath(stripBase(pathname));
}

/** Push a route and notify route listeners the same way a native link does. */
export function navigate(route: Route, state?: unknown): void {
  window.history.pushState(state ?? null, '', contentHref(route));
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** Cached snapshot: `useSyncExternalStore` needs a stable object per address. */
let snapshotKey: string | null = null;
let snapshotRoute: Route = { type: 'home' };

/** Strip the deployment base so `/beitie-atlas/work/…` parses like `/work/…`. */
function stripBase(pathname: string): string {
  const base = deploymentBase();
  return base && (pathname === base || pathname.startsWith(base + '/')) ? pathname.slice(base.length) : pathname;
}

function locationPath(): string {
  return stripBase(window.location.pathname);
}

/** Hydration requires the selected route to match the page served at this path. */
export function matchesServedPath(route: Route): boolean {
  const served = parsePath(locationPath());
  return served !== null && href(served) === href(route);
}

export function currentRoute(): Route {
  if (typeof window === 'undefined') return { type: 'home' };
  // A hash wins when it names something; otherwise the prerendered path does.
  const hash = window.location.hash;
  const fromHash = Boolean(hash) && hash !== '#';
  const key = fromHash ? 'hash:' + hash : 'path:' + window.location.pathname;
  if (key !== snapshotKey) {
    snapshotKey = key;
    snapshotRoute = fromHash ? parseHash(hash) : parsePath(locationPath()) ?? parseHash(hash);
  }
  return snapshotRoute;
}

function subscribe(notify: () => void): () => void {
  window.addEventListener('hashchange', notify);
  window.addEventListener('popstate', notify);
  return () => {
    window.removeEventListener('hashchange', notify);
    window.removeEventListener('popstate', notify);
  };
}

export function useRoute(): Route {
  // The third argument is the server snapshot. A prerendered page is hydrated
  // with the same path route the build wrote, so both snapshots agree.
  return useSyncExternalStore(subscribe, currentRoute, currentRoute);
}

/**
 * Browser-tab metadata for a route.
 *
 * Hash routes share one HTML document, so `document.title` and the description
 * meta tag are the only per-record metadata a reader sees in a tab or a
 * bookmarked link. The functions stay pure and corpus-free: the record view
 * passes the name it already displays, so the entry router never imports the
 * compiled dataset. Titles name the site because a shared link usually opens as
 * a background tab; the record kind, and the credited hand for a work, keep
 * same-named works and witnesses apart.
 */
export type DocumentLocale = 'zh' | 'en';
export type RecordDocumentKind = 'work' | 'person' | 'note' | 'object';

export interface RecordDocument {
  kind: RecordDocumentKind;
  /** The record name as already shown in the current locale. */
  title: string;
  /** The credited hand for a work, localised; omitted when unrecorded. */
  credit?: string;
}

const SITE = { zh: '碑帖之间', en: 'Between Steles' } as const;

const RECORD_KIND_LABEL = {
  zh: { work: '作品', person: '书家', note: '读帖笔记', object: '实物' },
  en: { work: 'Work', person: 'Calligrapher', note: 'Reading note', object: 'Object' },
} as const;

const SITE_DESCRIPTION = {
  zh: '碑帖之间是一个由书法爱好者共同建设的开放共享书法知识项目，从作品、书家、传世实物与可追溯的来源出发学习书法。',
  en: 'Between Steles is an open, collaboratively built library for studying Chinese calligraphy through works, calligraphers, surviving witnesses and traceable sources.',
};

/** The credited hand that names a work in a title. */
export function recordCredit(
  attribution: readonly Attribution[],
  locale: DocumentLocale,
): string | undefined {
  const credited = attribution.find((entry) => entry.role === 'calligrapher') ?? attribution[0];
  if (!credited) return undefined;
  return locale === 'en' ? credited.nameEn ?? credited.name : credited.name;
}

type RecordRouteType = RecordDocumentKind | 'folio' | 'transmission';

function recordFallbackTitle(type: RecordRouteType, locale: DocumentLocale): string {
  const label = type === 'folio'
    ? (locale === 'zh' ? '编年' : 'Chronology')
    : RECORD_KIND_LABEL[locale][type === 'work' || type === 'person' || type === 'note' ? type : 'object'];
  return `${label} · ${SITE[locale]}`;
}

function sectionTitle(id: SectionId, locale: DocumentLocale): string {
  const label = locale === 'zh'
    ? { results: '检索', map: '地图', detail: '记录' }[id]
    : { results: 'search', map: 'map', detail: 'record' }[id];
  return locale === 'zh' ? `访碑 · ${label} · ${SITE.zh}` : `Atlas · ${label} · ${SITE.en}`;
}

export function documentTitle(route: Route, locale: DocumentLocale, record?: RecordDocument): string {
  switch (route.type) {
    case 'work':
    case 'person':
    case 'note':
    case 'object':
    case 'folio':
    case 'transmission':
      return record?.title.trim()
        ? [record.title.trim(), record.credit?.trim(), RECORD_KIND_LABEL[locale][record.kind], SITE[locale]]
          .filter((part): part is string => Boolean(part))
          .join(' · ')
        : recordFallbackTitle(route.type, locale);
    case 'home':
      return locale === 'zh' ? `访碑 · ${SITE.zh}` : `Atlas · ${SITE.en}`;
    case 'collections':
      return locale === 'zh' ? `访碑 · 现存地图 · ${SITE.zh}` : `Atlas · surviving witnesses · ${SITE.en}`;
    case 'catalogue':
      return locale === 'zh' ? `编年 · 碑帖长卷 · ${SITE.zh}` : `Chronology · the long scroll · ${SITE.en}`;
    case 'shulun':
      return [route.chapter && chapters[route.chapter][locale], locale === 'zh' ? '古代书论' : 'Classical calligraphy writings', SITE[locale]].filter(Boolean).join(' · ');
    case 'library':
      if (route.kind === 'people') {
        return locale === 'zh' ? `读帖 · 书家 · ${SITE.zh}` : `Reading room · calligraphers · ${SITE.en}`;
      }
      if (route.kind === 'notes') {
        return locale === 'zh' ? `读帖 · 读帖笔记 · ${SITE.zh}` : `Reading room · reading notes · ${SITE.en}`;
      }
      return locale === 'zh' ? `读帖 · ${SITE.zh}` : `Reading room · ${SITE.en}`;
    case 'about':
      return locale === 'zh' ? `关于我们 · ${SITE.zh}` : `About · ${SITE.en}`;
    case 'join':
      return locale === 'zh' ? `参与共建 · ${SITE.zh}` : `Join in · ${SITE.en}`;
    case 'section':
      return sectionTitle(route.id, locale);
  }
}

export function documentDescription(route: Route, locale: DocumentLocale, record?: RecordDocument): string {
  switch (route.type) {
    case 'work':
    case 'person':
    case 'note':
    case 'object':
    case 'folio':
    case 'transmission':
      if (!record?.title.trim()) return SITE_DESCRIPTION[locale];
      return locale === 'zh'
        ? `在碑帖之间阅读《${record.title.trim()}》的记录：背景、传世实物与可追溯的参考来源。`
        : `Read the record for ${record.title.trim()} on Between Steles: background, surviving witnesses and traceable sources.`;
    case 'home':
      return locale === 'zh'
        ? '碑帖之间从作品、书家、传世实物与可追溯的来源出发学习书法；首页按今天的收藏地或原址查找仍存世的碑帖实物。'
        : 'Between Steles studies Chinese calligraphy through works, calligraphers, surviving witnesses and traceable sources; find surviving witnesses by their present holding or original site.';
    case 'collections':
      return locale === 'zh'
        ? '按今天的收藏地或原址查找仍存世的碑帖实物；没有可靠坐标的地点只列文字，不猜位置。'
        : 'Find surviving witnesses by their present holding or original site; places without a reliable coordinate are listed in words only.';
    case 'catalogue':
      return locale === 'zh'
        ? '按时代顺序展开的碑帖长卷，从先秦到近现代，随一件原石、拓本或墨迹读它的流传。'
        : 'The works in chronological order, from the pre-Qin period to the present; follow a stone, rubbing or manuscript through its transmission.';
    case 'shulun':
      return locale === 'zh' ? '澡雪辑录与撰文，分笔法、结体和章法三篇，附原文、注释与出处。' : 'Classical Chinese texts on brushwork, structure and composition, compiled and annotated by Zaoxue.';
    case 'library':
      return locale === 'zh'
        ? '作品、书家、读帖笔记与实物档案的检索入口，每条记录都留有可打开的出处。'
        : 'Search works, calligraphers, reading notes and witness records; every entry keeps its sources openable.';
    case 'about':
      return locale === 'zh'
        ? '碑帖之间的项目由来、定位与理念。'
        : 'Why Between Steles exists, what it is and what it is not.';
    case 'join':
      return locale === 'zh'
        ? '普通爱好者可以怎样参与碑帖之间的整理、校勘与补充。'
        : 'How ordinary enthusiasts can help compile, check and extend Between Steles.';
    case 'section':
      return locale === 'zh'
        ? '在访碑工作区检索碑帖实物，查看现存地图与实物档案。'
        : 'Search witnesses in the atlas workspace, and open the surviving map or an object record.';
  }
}
