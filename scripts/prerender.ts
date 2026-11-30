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
import type { Route } from '../src/domain/route';
import { readCompiledKnowledge } from './lib/knowledge-compiler';
import {
  injectPage,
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

const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8')) as Manifest;
// The HTML shell links the global stylesheet. Reader CSS belongs to the
// lazy library chunk, so include it on these pages before any script runs.
const libraryCss = manifest['src/components/KnowledgeLibrary.tsx']?.css;
if (!libraryCss?.length) throw new Error('The built reading library stylesheet is missing.');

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
  const entry = await server.ssrLoadModule('/src/server-entry.tsx') as {
    renderRoute(route: Route): string;
  };
  for (const page of pages) {
    const markup = rewriteBundledAssets(entry.renderRoute(page.route), manifest, server.config.base);
    const file = join(dist, page.output);
    mkdirSync(dirname(file), { recursive: true });
    const type = page.route.type;
    const styles = type === 'library' || type === 'work' || type === 'person' || type === 'note' ? libraryStyles : [];
    writeFileSync(file, injectPage(shell, markup, metadataFor(page.route, knowledge), styles), 'utf8');
    rendered += 1;
  }

  // The opening desk is also a stored page: the question and its three doors
  // are visible before the entry script runs, and a reader without JavaScript
  // still gets them. The shell was read before any page was written, so this
  // last write does not change the pages above.
  const home: Route = { type: 'home' };
  const homeMarkup = rewriteBundledAssets(entry.renderRoute(home), manifest, server.config.base);
  writeFileSync(
    join(dist, 'index.html'),
    injectPage(shell, homeMarkup, metadataFor(home, knowledge)),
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
