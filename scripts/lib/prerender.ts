/**
 * Pure parts of the prerender build: which pages exist, what a page says, and
 * how its markup enters the built HTML shell.
 *
 * The browser still owns routing after hydration; these pages only give a
 * shared link, a crawler or a reader without JavaScript the real record.
 */
import { publicUrl } from '../../src/domain/public-url';
import {
  documentDescription,
  documentTitle,
  recordCredit,
  type RecordDocument,
  type Route,
} from '../../src/domain/route';
import type { CompiledKnowledge } from './knowledge-compiler';

export interface PrerenderPage {
  route: Route;
  /** Path relative to `dist/`, always ending in `index.html`. */
  output: string;
}

export interface PageMetadata {
  title: string;
  description: string;
  /** The canonical absolute URL for this stored page. */
  url: string;
  /** Serialised JSON-LD, safe to embed inside a `<script>` element. */
  jsonLd: string;
}

/** Every record gets a page; the three static reading pages follow. */
export function prerenderPages(knowledge: CompiledKnowledge): PrerenderPage[] {
  const pages: PrerenderPage[] = [];
  for (const work of knowledge.works) {
    pages.push({ route: { type: 'work', id: work.id }, output: outputFor({ type: 'work', id: work.id }) });
  }
  for (const object of knowledge.objects) {
    pages.push({ route: { type: 'object', id: object.id }, output: outputFor({ type: 'object', id: object.id }) });
  }
  for (const article of knowledge.articles) {
    if (article.kind === 'people') {
      pages.push({ route: { type: 'person', id: article.id }, output: outputFor({ type: 'person', id: article.id }) });
    } else if (article.kind === 'notes') {
      pages.push({ route: { type: 'note', id: article.id }, output: outputFor({ type: 'note', id: article.id }) });
    }
  }
  for (const route of [
    { type: 'library' } as Route,
    { type: 'about' } as Route,
    { type: 'join' } as Route,
  ]) {
    pages.push({ route, output: outputFor(route) });
  }
  return pages;
}

/**
 * The 古代书论 chapters were published under `/library/shulun/` before they
 * became reading notes. Those addresses stay served so a saved link keeps
 * working: each page renders the note that replaced it, and its canonical link
 * names the address the note owns. They are deliberately not part of
 * `prerenderPages`, so the sitemap lists every record once.
 */
export function legacyShulunPages(): PrerenderPage[] {
  return [
    { route: { type: 'library', kind: 'notes' }, output: 'library/shulun/index.html' },
    ...(['bifa', 'jieti', 'zhangfa'] as const).map((chapter) => ({
      route: { type: 'note', id: 'shulun-' + chapter } as Route,
      output: 'library/shulun/' + chapter + '/index.html',
    })),
  ];
}

export function outputFor(route: Route): string {
  switch (route.type) {
    case 'work':
    case 'person':
    case 'note':
    case 'object':
      return route.type + '/' + route.id + '/index.html';
    case 'library':
      return 'library/index.html';
    case 'about':
      return 'about/index.html';
    case 'join':
      return 'join/index.html';
    default:
      throw new Error('No prerendered page for route ' + route.type);
  }
}

/** The record name the page and the tab already show. */
export function recordFor(route: Route, knowledge: CompiledKnowledge): RecordDocument | undefined {
  if (route.type === 'work') {
    const work = knowledge.works.find((item) => item.id === route.id);
    return work
      ? { kind: 'work', title: work.titles.zh, credit: recordCredit(work.attribution, 'zh') }
      : undefined;
  }
  if (route.type === 'object') {
    const object = knowledge.objects.find((item) => item.id === route.id);
    return object ? { kind: 'object', title: object.titles.zh } : undefined;
  }
  if (route.type === 'person' || route.type === 'note') {
    const kind = route.type === 'person' ? 'people' : 'notes';
    const article = knowledge.articles.find((item) => item.kind === kind && item.id === route.id);
    return article ? { kind: route.type, title: article.titleZh } : undefined;
  }
  return undefined;
}

/**
 * The page's own metadata. `canonical` names the address the page points at,
 * which differs from `route` only for a retired address that renders a record
 * it no longer owns.
 */
export function metadataFor(route: Route, knowledge: CompiledKnowledge, canonical: Route = route): PageMetadata {
  const record = recordFor(route, knowledge);
  const title = documentTitle(route, 'zh', record);
  const description = documentDescription(route, 'zh', record);
  const type = route.type === 'person' ? 'Person' : 'CreativeWork';
  const url = publicUrl(canonical);
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': type,
    identifier: 'id' in route ? route.id : route.type,
    name: title,
    description,
    url,
    inLanguage: 'zh-Hans',
  }).replace(/</g, '\\u003c');
  return { title, description, url, jsonLd };
}

const escapeAttribute = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const escapeXmlText = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The SSR renderer resolves a `?url` import to its source path, while the built
 * page must request the hashed file Vite emitted. Rewrite those source paths
 * from the build manifest so prerendered media works before hydration as well.
 */
export function rewriteBundledAssets(
  markup: string,
  manifest: Record<string, { file?: string }>,
  base: string,
): string {
  let html = markup;
  for (const [key, entry] of Object.entries(manifest)) {
    if (!key.startsWith('src/assets/') || !entry.file) continue;
    html = html.split(base + key).join(base + entry.file);
  }
  return html;
}

/** The home page plus every stored page, each named by `publicUrl`. */
export function sitemapXml(pages: readonly PrerenderPage[]): string {
  const urls = [publicUrl({ type: 'home' }), ...pages.map((page) => publicUrl(page.route))];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => '  <url><loc>' + escapeXmlText(url) + '</loc></url>'),
    '</urlset>',
    '',
  ].join('\n');
}

function replaceOnce(html: string, pattern: RegExp | string, replacement: string, label: string): string {
  const present = typeof pattern === 'string' ? html.includes(pattern) : pattern.test(html);
  if (!present) throw new Error('The built HTML has no ' + label + ' to replace.');
  return html.replace(pattern, () => replacement);
}

/** Put the page metadata and the server markup into the built HTML shell. */
export function injectPage(
  template: string,
  markup: string,
  metadata: PageMetadata,
  styles: readonly string[] = [],
): string {
  if (!markup.trim()) throw new Error('The server render produced empty markup.');
  let html = replaceOnce(
    template,
    /<title>[\s\S]*?<\/title>/,
    '<title>' + escapeAttribute(metadata.title) + '</title>',
    '<title>',
  );
  html = replaceOnce(
    html,
    /<meta\s+name="description"[\s\S]*?\/>/,
    '<meta name="description" content="' + escapeAttribute(metadata.description) + '" />',
    'description meta tag',
  );
  html = replaceOnce(
    html,
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    '<link rel="canonical" href="' + escapeAttribute(metadata.url) + '" />',
    'canonical link',
  );
  html = replaceOnce(
    html,
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    '<meta property="og:url" content="' + escapeAttribute(metadata.url) + '" />',
    'og:url meta tag',
  );
  html = replaceOnce(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    '<meta property="og:title" content="' + escapeAttribute(metadata.title) + '" />',
    'og:title meta tag',
  );
  html = replaceOnce(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    '<meta property="og:description" content="' + escapeAttribute(metadata.description) + '" />',
    'og:description meta tag',
  );
  html = replaceOnce(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    '<meta name="twitter:description" content="' + escapeAttribute(metadata.description) + '" />',
    'twitter:description meta tag',
  );
  html = replaceOnce(
    html,
    '</head>',
    styles.map(asset => '    <link rel="stylesheet" href="' + escapeAttribute(asset) + '" />\n').join('')
      + '    <script type="application/ld+json">' + metadata.jsonLd + '</script>\n  </head>',
    '</head>',
  );
  // A record page already has its own h1 in the server markup. The no-script
  // navigation below it keeps its title, but not a second top-level heading.
  html = replaceOnce(
    html,
    '<h1 id="no-script-title">碑帖之间</h1>',
    '<p class="no-script-entry__title">碑帖之间</p>',
    'no-script heading',
  );
  return replaceOnce(
    html,
    '<div id="root"></div>',
    '<div id="root">' + markup + '</div>',
    'empty root element',
  );
}
