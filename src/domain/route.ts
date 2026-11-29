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

export type SectionId = 'results' | 'map' | 'detail';
export type LibraryKind = 'people' | 'notes';

export type Route =
  | { type: 'home' }
  | { type: 'collections' }
  | { type: 'catalogue' }
  | { type: 'object'; id: string }
  | { type: 'journey'; id: string }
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

const JOURNEY_PATTERN = /^#\/object\/([a-z0-9-]+)\/journey$/;
const LIBRARY_PATTERN = /^#\/library(?:\/(people|notes))?$/;
const SECTION_PATTERN = /^#(results|map|detail)$/;

const STATIC: Record<string, Route> = {
  '#': { type: 'home' },
  '#catalogue': { type: 'catalogue' },
  '#/collections': { type: 'collections' },
  '#/about': { type: 'about' },
  '#/join': { type: 'join' },
};

export function parseHash(hash: string): Route {
  const value = hash || '#';
  if (STATIC[value]) return STATIC[value];

  const journey = JOURNEY_PATTERN.exec(value);
  if (journey) return { type: 'journey', id: journey[1] };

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
  if (route.type === 'journey') return `#/object/${route.id}/journey`;
  if (route.type === 'library') return route.kind ? `#/library/${route.kind}` : '#/library';
  if (route.type === 'section') return `#${route.id}`;
  const base = HREF[route.type] ?? '#';
  return 'id' in route ? base + route.id : base;
}

/** Push a route and notify hash listeners the same way a native link does. */
export function navigate(route: Route, state?: unknown): void {
  window.history.pushState(state ?? null, '', href(route));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Cached snapshot: `useSyncExternalStore` needs a stable object per hash. */
let snapshotHash: string | null = null;
let snapshotRoute: Route = { type: 'home' };

export function currentRoute(): Route {
  const hash = typeof window === 'undefined' ? '' : window.location.hash;
  if (hash !== snapshotHash) {
    snapshotHash = hash;
    snapshotRoute = parseHash(hash);
  }
  return snapshotRoute;
}

function subscribe(notify: () => void): () => void {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, currentRoute);
}

