import { describe, expect, it } from 'vitest';
import { readCompiledKnowledge } from '../scripts/lib/knowledge-compiler';
import { injectPage, metadataFor, prerenderPages } from '../scripts/lib/prerender';

const compiled = readCompiledKnowledge(process.cwd());

describe('prerender page plan', () => {
  it('writes one page per record plus the three reading pages', () => {
    const pages = prerenderPages(compiled);
    expect(pages).toHaveLength(
      compiled.counts.works + compiled.counts.objects
        + compiled.counts.peopleArticles + compiled.counts.noteArticles + 3,
    );
    expect(new Set(pages.map((page) => page.output)).size).toBe(pages.length);
    expect(pages.some((page) => page.output === 'object/witness-jizhi/index.html')).toBe(true);
    expect(pages.some((page) => page.output === 'library/index.html')).toBe(true);
  });

  it('names a work page after the record and keeps its stable id', () => {
    const metadata = metadataFor({ type: 'work', id: 'yan-qinli-bei' }, compiled);
    expect(metadata.title).toContain('颜勤礼碑');
    expect(metadata.title).toContain('碑帖之间');
    const jsonLd = JSON.parse(metadata.jsonLd);
    expect(jsonLd).toMatchObject({
      '@type': 'CreativeWork',
      identifier: 'yan-qinli-bei',
      url: '#/work/yan-qinli-bei',
    });
  });

  it('marks a person page as a schema.org Person', () => {
    const metadata = metadataFor({ type: 'person', id: 'yan-zhenqing' }, compiled);
    expect(JSON.parse(metadata.jsonLd)['@type']).toBe('Person');
  });

  it('fills the shell title, description, structured data and root', () => {
    const template = [
      '<html><head>',
      '<title>旧标题</title>',
      '<meta name="description" content="旧描述" />',
      '<meta property="og:title" content="旧" />',
      '<meta property="og:description" content="旧" />',
      '<meta name="twitter:description" content="旧" />',
      '</head><body><div id="root"></div><script type="module" src="/x.js"></script></body></html>',
    ].join('');
    const html = injectPage(template, '<h1>记录 $&</h1>', {
      title: '标题',
      description: '描述',
      jsonLd: '{"@type":"CreativeWork"}',
    }, ['/beitie-atlas/assets/KnowledgeLibrary-hash.css']);
    expect(html).toContain('<title>标题</title>');
    expect(html).toContain('name="description" content="描述"');
    expect(html).toContain('property="og:title" content="标题"');
    expect(html).toContain('<script type="application/ld+json">{"@type":"CreativeWork"}</script>');
    expect(html).toContain('<link rel="stylesheet" href="/beitie-atlas/assets/KnowledgeLibrary-hash.css" />');
    expect(html).toContain('<div id="root"><h1>记录 $&</h1></div>');
  });

  it('refuses to inject into a shell without the placeholders', () => {
    expect(() => injectPage('<html></html>', '<h1>记录</h1>', {
      title: 'T', description: 'D', jsonLd: '{}',
    })).toThrow(/<title>/);
  });
});
