/**
 * Write one static HTML page per record into `dist/`.
 *
 * Run after `vite build`: the script uses the built `dist/index.html` as the
 * shell and renders the same reader tree through Vite's SSR pipeline. `npm run
 * build` and `npm run release` both call it, so a preview and a formal edition
 * carry the same pages.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createServer, type Manifest } from 'vite';
import { storedPathFor, type Route } from '../src/domain/route';
import { readCompiledKnowledge } from './lib/knowledge-compiler';
import {
  injectPage,
  legacyShulunPages,
  metadataFor,
  prerenderPages,
  rewriteBundledAssets,
  sitemapXml,
} from './lib/prerender';

// The browser hydrates a production bundle, so the server renderer must be the
// production build too: the development renderer inserts markers the client
// build never expects, which surfaces as a hydration error.
process.env.NODE_ENV = 'production';

const root = process.cwd();
const dist = join(root, 'dist');
let shell: string;
try {
  shell = readFileSync(join(dist, 'index.html'), 'utf8');
} catch {
  console.error('[prerender] dist/index.html is missing. Run vite build first.');
  process.exit(1);
}

const knowledge = readCompiledKnowledge(root);
const pages = prerenderPages(knowledge);
const legacyPages = legacyShulunPages();

const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8')) as Manifest;
// The HTML shell links the global stylesheet. Reader CSS belongs to the lazy
// library chunks, so include it on these pages before any script runs. Vite can
// put a shared import's CSS on a separate chunk instead of the source entry, so
// walk the import graph rather than reading each entry's own `css` field.
function cssClosure(keys: string[]): string[] {
  const css = new Set<string>();
  const seen = new Set<string>();
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    const item = manifest[key];
    if (!item) return;
    for (const asset of item.css ?? []) css.add(asset);
    // The HTML entry is listed as an import and already links the global
    // stylesheet in the shell; following it would inject that stylesheet a
    // second time under a different request mode.
    for (const dependency of item.imports ?? []) if (dependency !== 'index.html') visit(dependency);
  };
  for (const key of keys) visit(key);
  return [...css];
}
const libraryCss = cssClosure([
  'src/components/library-parts.tsx',
  'src/components/KnowledgeLibrary.tsx',
  'src/components/LibraryIndex.tsx',
]);
if (!libraryCss.length) throw new Error('The built reading library stylesheet is missing.');

// The root page renders the atlas directly, so its stylesheet must be in the
// server HTML: the first paint should not wait for the route chunk.
const collectionsCss = cssClosure([
  'src/components/CollectionsPage.tsx',
  'src/components/CollectionAtlas.tsx',
  'src/components/MapPanel.tsx',
]);
if (!collectionsCss.length) throw new Error('The built collection atlas stylesheet is missing.');

// Removing the generated page trees first means a deleted record cannot leave
// a stale page behind.
for (const dir of ['work', 'person', 'note', 'object', 'library', 'about', 'join']) {
  rmSync(join(dist, dir), { recursive: true, force: true });
}

const started = Date.now();
const server = await createServer({
  root,
  mode: 'production',
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true },
});

let rendered = 0;
try {
  const libraryStyles = libraryCss.map(asset => server.config.base + asset);
  const collectionStyles = collectionsCss.map(asset => server.config.base + asset);
  const entry = await server.ssrLoadModule('/src/server-entry.tsx') as {
    renderRoute(route: Route): string;
  };
  for (const page of [...pages, ...legacyPages]) {
    const markup = rewriteBundledAssets(entry.renderRoute(page.route), manifest, server.config.base);
    const file = join(dist, page.output);
    mkdirSync(dirname(file), { recursive: true });
    const type = page.route.type;
    const styles = type === 'library' || type === 'work' || type === 'person' || type === 'note' ? libraryStyles : [];
    // A retired address renders a view that owns no stored page, so its
    // canonical link names the reading room instead.
    const canonical = storedPathFor(page.route) == null ? ({ type: 'library' } as Route) : page.route;
    writeFileSync(file, injectPage(shell, markup, metadataFor(page.route, knowledge, canonical), styles), 'utf8');
    rendered += 1;
  }

  // The root page carries the atlas itself; a reader without JavaScript gets
  // the same place list and object counts before the entry script runs. The
  // shell was read before any page was written, so this last write does not
  // change the pages above.
  const home: Route = { type: 'home' };
  const homeMarkup = rewriteBundledAssets(entry.renderRoute(home), manifest, server.config.base);
  writeFileSync(
    join(dist, 'index.html'),
    injectPage(shell, homeMarkup, metadataFor(home, knowledge), collectionStyles),
    'utf8',
  );
  rendered += 1;
} finally {
  await server.close();
}

// The sitemap uses the same public URL function as each page's canonical link.
writeFileSync(join(dist, 'sitemap.xml'), sitemapXml(pages), 'utf8');

console.log(
  '[prerender] ' + rendered + ' pages and sitemap.xml in ' + ((Date.now() - started) / 1000).toFixed(1) + 's.',
);
