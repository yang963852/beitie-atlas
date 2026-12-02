/**
 * Small pieces shared by the catalogue index and the record page.
 *
 * This module imports no compiled data, so both views can use it without the
 * index pulling in the article bodies. Its stylesheet is shared for the same
 * reason; the prerender manifest finds the CSS through this module.
 */
import type { ReactNode } from 'react';
import { contentHref } from '../domain/route';
import type { KnowledgeKind } from '../domain/knowledge-types';
import { useLocale } from '../i18n';
import './knowledge-library.css';

/**
 * The reading room is a people index and a note shelf. Works keep their own
 * record pages and the chronology, but the former works tab would duplicate
 * the chronology, so it is no longer part of this navigation.
 */
export const tabs: KnowledgeKind[] = ['people', 'notes'];
export const downloadHref = (import.meta.env.BASE_URL || '/') + 'download/beitie-knowledge.zip';

export interface LinkableEntry {
  kind: KnowledgeKind;
  id: string;
  titleZh: string;
  titleEn: string;
}

export function entryHref(entry: Pick<LinkableEntry, 'kind' | 'id'>): string {
  return contentHref(
    entry.kind === 'works'
      ? { type: 'work', id: entry.id }
      : entry.kind === 'people'
        ? { type: 'person', id: entry.id }
        : { type: 'note', id: entry.id },
  );
}

export const tabHref = (kind: KnowledgeKind) =>
  contentHref(kind === 'notes' ? { type: 'library', kind: 'notes' } : { type: 'library' });

export function EntryLink({ entry, linkRef, onClick }: {
  entry: LinkableEntry;
  linkRef?: (node: HTMLAnchorElement | null) => void;
  onClick?: () => void;
}) {
  const { locale } = useLocale();
  return (
    <a href={entryHref(entry)} ref={linkRef} onClick={onClick}>
      {locale === 'zh' ? entry.titleZh : entry.titleEn || entry.titleZh}
    </a>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="library-section"><h2>{title}</h2>{children}</section>;
}
