/**
 * Pure parts of the prerender build: which pages exist, what a page says, and
 * how its markup enters the built HTML shell.
 *
 * The browser still owns routing after hydration; these pages only give a
 * shared link, a crawler or a reader without JavaScript the real record.
 */
import {
  documentDescription,
  documentTitle,
  href,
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

export function metadataFor(route: Route, knowledge: CompiledKnowledge): PageMetadata {
  const record = recordFor(route, knowledge);
  const title = documentTitle(route, 'zh', record);
  const description = documentDescription(route, 'zh', record);
  const type = route.type === 'person' ? 'Person' : 'CreativeWork';
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': type,
    identifier: 'id' in route ? route.id : route.type,
    name: title,
    description,
    url: href(route),
    inLanguage: 'zh-Hans',
  }).replace(/</g, '\\u003c');
  return { title, description, jsonLd };
}

const escapeAttribute = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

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
  return replaceOnce(
    html,
    '<div id="root"></div>',
    '<div id="root">' + markup + '</div>',
    'empty root element',
  );
}
