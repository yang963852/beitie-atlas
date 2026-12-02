import { useEffect, useRef } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import bifa from '../../docs/shulun-bifa.md?raw';
import jieti from '../../docs/shulun-jieti.md?raw';
import zhangfa from '../../docs/shulun-zhangfa.md?raw';
import { chapterIds, chapters, type Chapter } from '../domain/shulun';
import { contentHref, type Route } from '../domain/route';
import { useLocale } from '../i18n';
import { useDocumentMetadata } from '../i18n/document';
import { useLibraryStrings } from '../i18n/library';
import { tabHref, tabs } from './library-parts';
import { ReaderHeader } from './ReaderHeader';

const manuscripts = { bifa, jieti, zhangfa };

function Manuscript({ chapter }: { chapter: Chapter }) {
  const { locale } = useLocale();
  const lines = manuscripts[chapter].split(/\r?\n/);
  const firstSection = lines.findIndex(line => line.startsWith('## '));
  const nextSection = lines.findIndex((line, index) => index > firstSection && line.startsWith('## '));
  const body = lines.slice(nextSection).join('\n');
  const entries = [...body.matchAll(/^### (.+)$/gm)];
  return <article lang="zh-Hans">
    <header className="library-heading">
      <p className="library-kicker">古代书论 · 辑要稿</p>
      <h1>{chapters[chapter].zh}</h1>
      <p className="library-byline">{lines[2]}</p>
    </header>
    <div className="knowledge-prose shulun-prose">
      <details><summary>版本与收录说明</summary>
        <Markdown skipHtml remarkPlugins={[remarkGfm]}>{lines.slice(4, nextSection).join('\n')}</Markdown>
      </details>
      <label className="shulun-jump">篇内目录
        <select defaultValue="" onChange={event => {
          document.getElementById(event.target.value)?.focus();
          event.target.value = '';
        }}>
          <option value="">选择书论条目</option>
          {entries.map(match => <option key={match.index} value={'entry-' + match.index}>{match[1]}</option>)}
        </select>
      </label>
      <Markdown skipHtml remarkPlugins={[remarkGfm]} components={{
        h3: ({ node, children }) => <h3 id={'entry-' + node?.position?.start.offset} tabIndex={-1}>{children}</h3>,
      }}>{body}</Markdown>
    </div>
    <nav className="library-footlinks" aria-label={locale === 'zh' ? '古代书论' : 'Classical writings'}>
      <a href={contentHref({ type: 'shulun' })}>← {locale === 'zh' ? '古代书论目录' : 'Classical writings'}</a>
    </nav>
  </article>;
}

export default function Shulun({ route }: { route: Route }) {
  const { locale } = useLocale();
  const t = useLibraryStrings();
  const main = useRef<HTMLElement>(null);
  const chapter = route.type === 'shulun' ? route.chapter : undefined;
  const zh = locale === 'zh';
  const title = zh ? '古代书论' : 'Classical writings';
  useDocumentMetadata(route, undefined);
  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [chapter]);
  return <div className="reading-room">
    <ReaderHeader active="library" />
    <main className="reading-main" id="reading-main" tabIndex={-1} ref={main}>
      {chapter ? <>
        <nav className="library-back" aria-label={title}><a href={contentHref({ type: 'shulun' })}>← {title}</a></nav>
        <Manuscript key={chapter} chapter={chapter} />
      </> : <>
        <header className="library-head"><h1>{title}</h1>
          <p className="library-lede">{zh ? '辑录与撰文：澡雪' : 'Compiled and written by Zaoxue · Chinese texts'}</p>
        </header>
        <div className="library-tools"><nav aria-label={t.title}>
          {tabs.map(tab => <a key={tab} href={tabHref(tab)}>{t[tab]}</a>)}
          <a href={contentHref({ type: 'shulun' })} aria-current="page">{title}</a>
        </nav></div>
        <section className="library-shelf"><h2>{zh ? '篇目' : 'Chapters'}</h2>
          <ul className="library-index library-index--notes">{chapterIds.map(id => <li key={id}>
            <a href={contentHref({ type: 'shulun', chapter: id })}>{chapters[id][locale]}</a>
            <p className="library-index__note">{zh ? chapters[id].scope : chapters[id].scopeEn}</p>
          </li>)}</ul>
        </section>
      </>}
    </main>
    <footer className="reading-footer"><a href={tabHref('people')}>{zh ? '返回读帖' : 'Reading room'}</a></footer>
  </div>;
}
