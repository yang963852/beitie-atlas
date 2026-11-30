/**
 * The minimal shell a shared object link opens with.
 *
 * A full workspace page would embed the search list, the map pane and all 188
 * result rows into every static file. This shell keeps the record itself,
 * the masthead and the footer; the first in-app navigation switches back to the
 * full workspace.
 */
import { BUILD_STAMP } from '../domain/version';
import { getObject } from '../domain/data';
import { contentHref, type Route } from '../domain/route';
import { useLocale } from '../i18n';
import { useDocumentMetadata } from '../i18n/document';
import { ObjectDetail } from './ObjectDetail';
import { ReaderHeader } from './ReaderHeader';

export function ObjectLanding({ route }: { route: Route }) {
  const { locale, strings } = useLocale();
  const object = route.type === 'object' ? getObject(route.id) : undefined;
  useDocumentMetadata(route, object ? { kind: 'object', title: object.titles[locale] } : undefined);
  return (
    <div className="app">
      <ReaderHeader active="collections" />
      <main className="workspace workspace--landing" data-mobile-view="detail" data-detail-open="true">
        <section className="pane pane--detail" id="detail" aria-label={strings.detailHeading} tabIndex={-1}>
          {object ? (
            <ObjectDetail object={object} />
          ) : (
            <div className="detail-empty">
              <h2 className="detail-empty__title">
                {locale === 'zh' ? '没有找到这条实物记录' : 'This object record was not found'}
              </h2>
              <p className="detail-empty__body">
                <a href={contentHref({ type: 'library' })}>
                  {locale === 'zh' ? '返回读帖' : 'Back to the reading room'}
                </a>
              </p>
            </div>
          )}
        </section>
      </main>
      <footer className="footer">
        <a href={contentHref({ type: 'library' })}>{locale === 'zh' ? '读帖' : 'Reading room'}</a>
        <span className="footer__note">{BUILD_STAMP[locale]}</span>
      </footer>
    </div>
  );
}
