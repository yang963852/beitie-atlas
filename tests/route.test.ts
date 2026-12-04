import { describe, expect, it } from 'vitest';
import { readCompiledKnowledge } from '../scripts/lib/knowledge-compiler';
import { contentHref, currentRoute, href, matchesServedPath, navigate, parseHash, parsePath, parsePublicPath, storedPathFor, type Route } from '../src/domain/route';

const compiled = readCompiledKnowledge(process.cwd());

/** Every public link shape, including the fallback and the workspace anchors. */
const shapes: Array<[string, Route]> = [
  ['#', { type: 'home' }],
  ['#/collections', { type: 'collections' }],
  ['#catalogue', { type: 'catalogue' }],
  ['#/object/witness-lanting', { type: 'object', id: 'witness-lanting' }],
  ['#/folio/lanting', { type: 'folio', id: 'lanting' }],
  ['#/transmission/witness-jizhi', { type: 'transmission', id: 'witness-jizhi' }],
  ['#/library', { type: 'library' }],
  ['#/library/people', { type: 'library', kind: 'people' }],
  ['#/library/notes', { type: 'library', kind: 'notes' }],
  ['#/work/yan-qinli-bei', { type: 'work', id: 'yan-qinli-bei' }],
  ['#/person/yan-zhenqing', { type: 'person', id: 'yan-zhenqing' }],
  ['#/note/yan-qinli-story', { type: 'note', id: 'yan-qinli-story' }],
  ['#/about', { type: 'about' }],
  ['#/join', { type: 'join' }],
  ['#results', { type: 'section', id: 'results' }],
  ['#map', { type: 'section', id: 'map' }],
  ['#detail', { type: 'section', id: 'detail' }],
];

describe('hash route table', () => {
  it.each(shapes)('generates and reads %s', (hash, route) => {
    expect(href(route)).toBe(hash);
    expect(parseHash(hash)).toEqual(route);
  });

  it('sends an unknown prefix to the reading workspace', () => {
    expect(parseHash('#/not-a-route')).toEqual({ type: 'section', id: 'results' });
  });

  it('resolves the retired journey link to its object record', () => {
    expect(parseHash('#/object/yan-qinli-original-stele/journey'))
      .toEqual({ type: 'object', id: 'yan-qinli-original-stele' });
  });

  it('resolves the retired 古代书论 addresses to the notes that replaced them', () => {
    expect(parseHash('#/library/shulun')).toEqual({ type: 'library', kind: 'notes' });
    expect(parseHash('#/library/shulun/bifa')).toEqual({ type: 'note', id: 'shulun-bifa' });
    expect(parsePath('/library/shulun/')).toEqual({ type: 'library', kind: 'notes' });
    expect(parsePath('/library/shulun/jieti/')).toEqual({ type: 'note', id: 'shulun-jieti' });
    expect(parsePath('/library/shulun/zhangfa/index.html')).toEqual({ type: 'note', id: 'shulun-zhangfa' });
    expect(parsePath('/library/shulun/unknown/')).toBeNull();
  });

  it('round-trips every record id in the current compiled corpus', () => {
    const routes: Route[] = [
      ...compiled.works.map(({ id }) => ({ type: 'work', id } as const)),
      ...compiled.objects.map(({ id }) => ({ type: 'object', id } as const)),
      ...compiled.articles.filter((article) => article.kind === 'people')
        .map(({ id }) => ({ type: 'person', id } as const)),
      ...compiled.articles.filter((article) => article.kind === 'notes')
        .map(({ id }) => ({ type: 'note', id } as const)),
    ];
    expect(routes).toHaveLength(
      compiled.counts.works + compiled.counts.objects
        + compiled.counts.peopleArticles + compiled.counts.noteArticles,
    );
    for (const route of routes) {
      expect(parseHash(href(route))).toEqual(route);
    }
  });

  it('pushes a route with its history state and notifies route listeners', () => {
    const original = window.location.hash;
    try {
      window.history.replaceState(null, '', '#results');
      let changes = 0;
      const listener = () => { changes += 1; };
      window.addEventListener('popstate', listener);
      try {
        navigate({ type: 'transmission', id: 'witness-jizhi' }, { fromFolio: 'yan-qinli-bei' });
        expect(window.location.hash).toBe('#/transmission/witness-jizhi');
        expect(window.history.state).toEqual({ fromFolio: 'yan-qinli-bei' });
        expect(changes).toBe(1);
      } finally {
        window.removeEventListener('popstate', listener);
      }
    } finally {
      window.history.replaceState(null, '', original);
    }
  });
});

describe('prerendered path routes', () => {
  it('parses the served record and static paths', () => {
    expect(parsePath('/')).toEqual({ type: 'home' });
    expect(parsePath('/work/yan-qinli-bei/')).toEqual({ type: 'work', id: 'yan-qinli-bei' });
    expect(parsePath('/work/yan-qinli-bei/index.html')).toEqual({ type: 'work', id: 'yan-qinli-bei' });
    expect(parsePath('/object/witness-jizhi/')).toEqual({ type: 'object', id: 'witness-jizhi' });
    expect(parsePath('/person/yan-zhenqing/')).toEqual({ type: 'person', id: 'yan-zhenqing' });
    expect(parsePath('/note/yan-qinli-story/')).toEqual({ type: 'note', id: 'yan-qinli-story' });
    expect(parsePath('/library/')).toEqual({ type: 'library' });
    expect(parsePath('/about/')).toEqual({ type: 'about' });
    expect(parsePath('/join/')).toEqual({ type: 'join' });
    expect(parsePath('/library/people/')).toBeNull();
    expect(parsePath('/not-a-route/')).toBeNull();
  });

  it('round-trips every record id through the path it is served at', () => {
    const routes: Route[] = [
      ...compiled.works.map(({ id }) => ({ type: 'work', id } as const)),
      ...compiled.objects.map(({ id }) => ({ type: 'object', id } as const)),
      ...compiled.articles.filter((article) => article.kind === 'people')
        .map(({ id }) => ({ type: 'person', id } as const)),
      ...compiled.articles.filter((article) => article.kind === 'notes')
        .map(({ id }) => ({ type: 'note', id } as const)),
    ];
    for (const route of routes) {
      const id = 'id' in route ? route.id : '';
      expect(parsePath('/' + route.type + '/' + id + '/')).toEqual(route);
    }
  });

  it('names the stored path and rejects hash-only views', () => {
    expect(storedPathFor({ type: 'home' })).toBe('/');
    expect(storedPathFor({ type: 'work', id: 'yan-qinli-bei' })).toBe('/work/yan-qinli-bei/');
    expect(storedPathFor({ type: 'library' })).toBe('/library/');
    expect(storedPathFor({ type: 'collections' })).toBeNull();
    expect(storedPathFor({ type: 'section', id: 'map' })).toBeNull();
  });

  it('lets a named hash win over the served path', () => {
    try {
      window.history.replaceState(null, '', '/work/yan-qinli-bei/');
      expect(currentRoute()).toEqual({ type: 'work', id: 'yan-qinli-bei' });
      expect(matchesServedPath(currentRoute())).toBe(true);

      window.history.replaceState(null, '', '/work/yan-qinli-bei/#/person/yan-zhenqing');
      expect(currentRoute()).toEqual({ type: 'person', id: 'yan-zhenqing' });
      expect(matchesServedPath(currentRoute())).toBe(false);
    } finally {
      window.history.replaceState(null, '', '/#results');
    }
  });
});

describe('stored public links', () => {
  it('uses a real path where a page exists and keeps the hash fallback', () => {
    expect(contentHref({ type: 'home' })).toBe('/');
    expect(contentHref({ type: 'library' })).toBe('/library/');
    // Only the default tab is prerendered; the other tabs keep the hash route.
    expect(contentHref({ type: 'library', kind: 'people' })).toBe('#/library/people');
    expect(contentHref({ type: 'library', kind: 'notes' })).toBe('#/library/notes');
    expect(contentHref({ type: 'work', id: 'yan-qinli-bei' })).toBe('/work/yan-qinli-bei/');
    expect(contentHref({ type: 'person', id: 'yan-zhenqing' })).toBe('/person/yan-zhenqing/');
    expect(contentHref({ type: 'note', id: 'yan-qinli-story' })).toBe('/note/yan-qinli-story/');
    expect(contentHref({ type: 'object', id: 'witness-lanting' })).toBe('/object/witness-lanting/');
    expect(contentHref({ type: 'collections' })).toBe('#/collections');
    expect(contentHref({ type: 'folio', id: 'lanting' })).toBe('#/folio/lanting');
  });

  it('parses a public pathname back to the same route', () => {
    expect(parsePublicPath('/work/yan-qinli-bei/')).toEqual({ type: 'work', id: 'yan-qinli-bei' });
    expect(parsePublicPath('/library/')).toEqual({ type: 'library' });
    expect(parsePublicPath('/about/')).toEqual({ type: 'about' });
    expect(parsePublicPath('/')).toEqual({ type: 'home' });
  });

  it('pushes the stored path for a record and notifies listeners', () => {
    const original = window.location.href;
    try {
      window.history.replaceState(null, '', '/');
      let changes = 0;
      const listener = () => { changes += 1; };
      window.addEventListener('popstate', listener);
      try {
        navigate({ type: 'work', id: 'yan-qinli-bei' });
        expect(window.location.pathname).toBe('/work/yan-qinli-bei/');
        expect(window.location.hash).toBe('');
        expect(changes).toBe(1);
      } finally {
        window.removeEventListener('popstate', listener);
      }
    } finally {
      window.history.replaceState(null, '', original);
    }
  });
});
