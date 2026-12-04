import { describe, expect, it } from 'vitest';
import { readCompiledKnowledge } from '../scripts/lib/knowledge-compiler';
import {
  injectPage,
  legacyShulunPages,
  metadataFor,
  prerenderPages,
  rewriteBundledAssets,
  sitemapXml,
} from '../scripts/lib/prerender';

const compiled = readCompiledKnowledge(process.cwd());

describe('prerender page plan', () => {
  it('writes one page per record plus the reading pages', () => {
    const pages = prerenderPages(compiled);
    expect(pages).toHaveLength(
      compiled.counts.works + compiled.counts.objects
        + compiled.counts.peopleArticles + compiled.counts.noteArticles + 3,
    );
    expect(new Set(pages.map((page) => page.output)).size).toBe(pages.length);
    expect(pages.some((page) => page.output === 'object/witness-jizhi/index.html')).toBe(true);
    expect(pages.some((page) => page.output === 'library/index.html')).toBe(true);
  });

  it('keeps the retired 古代书论 addresses served by the notes that replaced them', () => {
    const pages = legacyShulunPages();
    expect(pages.map((page) => page.output)).toEqual([
      'library/shulun/index.html',
      'library/shulun/bifa/index.html',
      'library/shulun/jieti/index.html',
      'library/shulun/zhangfa/index.html',
    ]);
    expect(pages[0].route).toEqual({ type: 'library', kind: 'notes' });
    expect(pages[1].route).toEqual({ type: 'note', id: 'shulun-bifa' });
    // A retired address stays out of the sitemap, so a record is listed once.
    expect(prerenderPages(compiled).some((page) => page.output.startsWith('library/shulun/'))).toBe(false);
  });

  it('names a work page after the record and keeps its stable id', () => {
    const metadata = metadataFor({ type: 'work', id: 'yan-qinli-bei' }, compiled);
    expect(metadata.title).toContain('颜勤礼碑');
    expect(metadata.title).toContain('碑帖之间');
    const jsonLd = JSON.parse(metadata.jsonLd);
    expect(jsonLd).toMatchObject({
      '@type': 'CreativeWork',
      identifier: 'yan-qinli-bei',
      url: 'https://yang963852.github.io/beitie-atlas/work/yan-qinli-bei/',
    });
    expect(metadata.url).toBe('https://yang963852.github.io/beitie-atlas/work/yan-qinli-bei/');
  });

  it('writes a sitemap from the same public URLs as the canonical tags', () => {
    const pages = prerenderPages(compiled);
    const xml = sitemapXml(pages);
    expect(xml).toContain('<loc>https://yang963852.github.io/beitie-atlas/</loc>');
    expect(xml).toContain('<loc>https://yang963852.github.io/beitie-atlas/library/</loc>');
    expect(xml).toContain('<loc>https://yang963852.github.io/beitie-atlas/work/yan-qinli-bei/</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(pages.length + 1);
  });

  it('marks a person page as a schema.org Person', () => {
    const metadata = metadataFor({ type: 'person', id: 'yan-zhenqing' }, compiled);
    expect(JSON.parse(metadata.jsonLd)['@type']).toBe('Person');
  });

  it('gives the root atlas the site URL as its stored page', () => {
    const metadata = metadataFor({ type: 'home' }, compiled);
    expect(metadata.title).toContain('碑帖之间');
    expect(metadata.url).toBe('https://yang963852.github.io/beitie-atlas/');
    expect(metadata.description).toContain('书法');
  });

  it('fills the shell title, description, structured data and root', () => {
    const template = [
      '<html><head>',
      '<title>旧标题</title>',
      '<meta name="description" content="旧描述" />',
      '<meta property="og:title" content="旧" />',
      '<meta property="og:description" content="旧" />',
      '<meta name="twitter:description" content="旧" />',
      '<link rel="canonical" href="https://example.org/old" />',
      '<meta property="og:url" content="https://example.org/old" />',
      '</head><body><div id="root"></div>',
      '<noscript><h1 id="no-script-title">碑帖之间</h1></noscript>',
      '<script type="module" src="/x.js"></script></body></html>',
    ].join('');
    const html = injectPage(template, '<h1>记录 $&</h1>', {
      title: '标题',
      description: '描述',
      url: 'https://yang963852.github.io/beitie-atlas/work/example/',
      jsonLd: '{"@type":"CreativeWork"}',
    }, ['/beitie-atlas/assets/KnowledgeLibrary-hash.css']);
    expect(html).toContain('<title>标题</title>');
    expect(html).toContain('name="description" content="描述"');
    expect(html).toContain('property="og:title" content="标题"');
    expect(html).toContain('<link rel="canonical" href="https://yang963852.github.io/beitie-atlas/work/example/" />');
    expect(html).toContain('<meta property="og:url" content="https://yang963852.github.io/beitie-atlas/work/example/" />');
    expect(html).toContain('<script type="application/ld+json">{"@type":"CreativeWork"}</script>');
    expect(html).toContain('<link rel="stylesheet" href="/beitie-atlas/assets/KnowledgeLibrary-hash.css" />');
    expect(html).toContain('<div id="root"><h1>记录 $&</h1></div>');
    expect(html).toContain('<p class="no-script-entry__title">碑帖之间</p>');
    expect(html).not.toContain('<h1 id="no-script-title">');
  });

  it('rewrites an SSR source asset path to the file Vite emitted', () => {
    const manifest = {
      'src/assets/shenlong-opening.webp': { file: 'assets/shenlong-opening-abc.webp' },
      'src/components/Thing.tsx': { file: 'assets/Thing-abc.js' },
    };
    const html = rewriteBundledAssets(
      '<img src="/beitie-atlas/src/assets/shenlong-opening.webp" />',
      manifest,
      '/beitie-atlas/',
    );
    expect(html).toBe('<img src="/beitie-atlas/assets/shenlong-opening-abc.webp" />');
  });

  it('refuses to inject into a shell without the placeholders', () => {
    expect(() => injectPage('<html></html>', '<h1>记录</h1>', {
      title: 'T', description: 'D', url: 'https://example.org/', jsonLd: '{}',
    })).toThrow(/<title>/);
  });
});
