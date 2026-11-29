import { describe, expect, it } from 'vitest';
import { readCompiledKnowledge } from '../scripts/lib/knowledge-compiler';
import { href, navigate, parseHash, type Route } from '../src/domain/route';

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

  it('pushes a route with its history state and notifies hash listeners', () => {
    const original = window.location.hash;
    try {
      window.history.replaceState(null, '', '#results');
      let changes = 0;
      const listener = () => { changes += 1; };
      window.addEventListener('hashchange', listener);
      try {
        navigate({ type: 'transmission', id: 'witness-jizhi' }, { fromFolio: 'yan-qinli-bei' });
        expect(window.location.hash).toBe('#/transmission/witness-jizhi');
        expect(window.history.state).toEqual({ fromFolio: 'yan-qinli-bei' });
        expect(changes).toBe(1);
      } finally {
        window.removeEventListener('hashchange', listener);
      }
    } finally {
      window.history.replaceState(null, '', original);
    }
  });
});
