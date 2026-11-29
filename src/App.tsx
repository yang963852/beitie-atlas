import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { OpeningDesk } from './components/OpeningDesk';
import { ProjectPage, type ProjectPageKind } from './components/ProjectPage';
import { ReaderHeader } from './components/ReaderHeader';
import { href, navigate, useRoute, type Route } from './domain/route';
import { BUILD_STAMP } from './domain/version';
import { LocaleProvider, useLocale, type Locale } from './i18n';

/**
 * The opening desk is the first paint and stays in the entry chunk. Every route
 * that reads the compiled corpus is loaded on demand, so a reader who never
 * opens the records does not download the full text. The corpus itself lives in
 * a shared chunk imported by the three lazy routes, never by this module.
 */
const AtlasWorkspace = lazy(() => import('./AtlasApp'));
const AtlasTimeline = lazy(() =>
  import('./components/AtlasTimeline').then((module) => ({ default: module.AtlasTimeline })),
);
const KnowledgeLibrary = lazy(() =>
  import('./components/KnowledgeLibrary').then((module) => ({ default: module.KnowledgeLibrary })),
);

/** Which lazy view owns each route; an unknown hash lands on the workspace. */
const ROUTE_VIEW: Partial<Record<Route['type'], 'project' | 'home' | 'timeline' | 'library'>> = {
  home: 'home', about: 'project', join: 'project',
  collections: 'timeline', catalogue: 'timeline', folio: 'timeline', transmission: 'timeline',
  library: 'library', work: 'library', person: 'library', note: 'library',
};

/**
 * Shown while a route chunk is fetched. The masthead, the language control and
 * the edition footer are part of the entry chunk, so the reader sees a usable
 * page rather than a blank screen while the corpus arrives.
 */
function RouteFallback() {
  const { locale } = useLocale();
  return (
    <div className="app" aria-busy="true">
      <ReaderHeader />
      <main className="workspace">
        <p className="detail-empty__body" role="status">
          {locale === 'zh' ? '正在载入图录…' : 'Loading the catalogue…'}
        </p>
      </main>
      <footer className="footer">
        <span className="footer__note">{BUILD_STAMP[locale]}</span>
      </footer>
    </div>
  );
}

/**
 * A failed route chunk would otherwise blank the page: React caches the rejected
 * import, so a retry means a reload. Say so instead of leaving a white screen.
 */
class RouteErrorBoundary extends Component<
  { locale: Locale; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[beitie] route chunk failed', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    const zh = this.props.locale === 'zh';
    return (
      <div className="app">
        <div className="alert" role="alert">
          <p className="alert__title">{zh ? '这一页未能载入' : 'This page could not be loaded'}</p>
          <p>
            {zh
              ? '页面资源未能载入，可能是网络中断。重新载入后再试。'
              : 'A page resource failed to load, possibly because the connection dropped. Reload to try again.'}
          </p>
          <p>
            <button type="button" className="footer__link" onClick={() => window.location.reload()}>
              {zh ? '重新载入' : 'Reload'}
            </button>
          </p>
        </div>
      </div>
    );
  }
}

function Reader() {
  const { locale } = useLocale();
  const route = useRoute();
  const view = ROUTE_VIEW[route.type] ?? 'workspace';
  if (view === 'project') return <ProjectPage page={route.type as ProjectPageKind} />;
  if (view === 'home') {
    return <main>
      <a className="skip-link" href={href({ type: 'collections' })}>{locale === 'en' ? 'Skip to the atlas' : '直接进入访碑'}</a>
      <OpeningDesk
        enter={() => navigate({ type: 'collections' })}
        openPlate={() => navigate({ type: 'object', id: 'witness-lanting' })}
      />
    </main>;
  }
  return (
    <RouteErrorBoundary locale={locale}>
      <Suspense fallback={<RouteFallback />}>
        {view === 'timeline'
          ? <AtlasTimeline route={route} />
          : view === 'library'
            ? <KnowledgeLibrary route={route} />
            : <AtlasWorkspace route={route} />}
      </Suspense>
    </RouteErrorBoundary>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <Reader />
    </LocaleProvider>
  );
}
