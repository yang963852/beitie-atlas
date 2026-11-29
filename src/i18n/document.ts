/**
 * Keeps the browser tab in step with the current route.
 *
 * Hash routes share one HTML document, so `document.title` and the description
 * meta tag are the only per-record metadata a tab, a bookmark or a crawler
 * without JavaScript sees. The wording comes from the pure table in
 * `domain/route.ts`; the record view passes the name it already displays.
 */
import { useEffect } from 'react';
import { documentDescription, documentTitle, type RecordDocument, type Route } from '../domain/route';
import { useLocale } from './index';

export function useDocumentMetadata(route: Route, record?: RecordDocument): void {
  const { locale } = useLocale();
  const title = documentTitle(route, locale, record);
  const description = documentDescription(route, locale, record);

  useEffect(() => {
    document.title = title;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [title, description]);
}
