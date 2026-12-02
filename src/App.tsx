import { Component, lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { ProjectPage, type ProjectPageKind } from './components/ProjectPage';
import { ReaderHeader } from './components/ReaderHeader';
import { href, navigate, parsePublicPath, storedPathFor, useRoute, type Route } from './domain/route';
import { RouteHistoryContext } from './domain/route-history';
import { BUILD_STAMP } from './domain/version';
import { LocaleProvider, useLocale, type Locale } from './i18n';

/**
 * The atlas is the first paint. Every route that reads the compiled corpus is
 * loaded on demand, so the entry chunk stays small. The corpus itself lives in
 * a shared chunk imported by the lazy routes, never by this module.
 */
const AtlasWorkspace = lazy(() => import('./AtlasApp'));
const CollectionsAtlas = lazy(() => import('./components/CollectionsPage'));
const AtlasTimeline = lazy(() =>
  import('./components/AtlasTimeline').then((module) => ({ default: module.AtlasTimeline })),
);
const KnowledgeCatalogue = lazy(() =>
  import('./components/LibraryIndex').then((module) => ({ default: module.KnowledgeCatalogue })),
);
const KnowledgeLibrary = lazy(() =>
  import('./components/KnowledgeLibrary').then((module) => ({ default: module.KnowledgeLibrary })),
);
const Shulun = lazy(() => import('./components/Shulun'));
const ObjectLandingView = lazy(() =>
  import('./components/ObjectLanding').then((module) => ({ default: module.ObjectLanding })),
);

/**
 * The corpus views can be supplied eagerly by the prerender build and by the
 * hydration entry. The default stays lazy so the entry chunk never downloads
 * the compiled corpus.
 */
export interface CorpusViews {
  shulun?: ComponentType<{ route: Route }>;
  workspace?: ComponentType<{ route: Route }>;
  collections?: ComponentType<{ route: Route }>;
  timeline?: ComponentType<{ route: Route }>;
  catalogue?: ComponentType<{ route: Route }>;
  library?: ComponentType<{ route: Route }>;
  objectLanding?: ComponentType<{ route: Route }>;
}

const LAZY_VIEWS: CorpusViews = {
  shulun: Shulun,
  workspace: AtlasWorkspace,
  collections: CollectionsAtlas,
  timeline: AtlasTimeline,
  catalogue: KnowledgeCatalogue,
  library: KnowledgeLibrary,
  objectLanding: ObjectLandingView,
};

type RouteView = 'shulun' | 'project' | 'collections' | 'timeline' | 'catalogue' | 'library' | 'workspace';

/** Which lazy view owns each route; an unknown hash lands on the workspace. */
const ROUTE_VIEW: Partial<Record<Route['type'], RouteView>> = {
  shulun: 'shulun', home: 'collections', about: 'project', join: 'project',
  collections: 'collections', catalogue: 'timeline', folio: 'timeline', transmission: 'timeline',
  library: 'catalogue', work: 'library', person: 'library', note: 'library',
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

function Reader({
  routeOverride,
  views = LAZY_VIEWS,
  landing = false,
}: {
  routeOverride?: Route;
  views?: CorpusViews;
  /** The first render of a prerendered object page uses the detail-only shell. */
  landing?: boolean;
}) {
  const { locale } = useLocale();
  const liveRoute = useRoute();
  const route = routeOverride ?? liveRoute;
  const [staticLanding, setStaticLanding] = useState(landing);
  // The catalogue and the record are separate lazy views now, so the reader's
  // previous address survives the unmount in a ref scoped to this app. A new
  // remount (reload or new tab) starts with no history, as a new visit should.
  const previousRoute = useRef<Route | null>(null);
  const shownRoute = useRef<Route | null>(null);
  if (shownRoute.current === null) shownRoute.current = route;
  else if (href(shownRoute.current) !== href(route)) {
    previousRoute.current = shownRoute.current;
    shownRoute.current = route;
  }

  useEffect(() => {
    if (!staticLanding) return;
    const leave = () => setStaticLanding(false);
    window.addEventListener('hashchange', leave);
    window.addEventListener('popstate', leave);
    return () => {
      window.removeEventListener('hashchange', leave);
      window.removeEventListener('popstate', leave);
    };
  }, [staticLanding]);

  // Content links carry a real stored address so a new tab, a refresh or a
  // reader without JavaScript lands on the prerendered page. A plain click
  // stays in the app: push the same address and let the route update.
  useEffect(() => {
    const follow = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.hash) return;
      const next = parsePublicPath(url.pathname);
      if (!next || storedPathFor(next) == null) return;
      event.preventDefault();
      navigate(next);
    };
    document.addEventListener('click', follow);
    return () => document.removeEventListener('click', follow);
  }, []);

  const view = ROUTE_VIEW[route.type] ?? 'workspace';
  if (view === 'project') return <ProjectPage page={route.type as ProjectPageKind} />;
  const Collections = views.collections ?? CollectionsAtlas;
  const Timeline = views.timeline ?? AtlasTimeline;
  const Catalogue = views.catalogue ?? KnowledgeCatalogue;
  const Writings = views.shulun ?? Shulun;
  const Library = views.library ?? KnowledgeLibrary;
  const Workspace = views.workspace ?? AtlasWorkspace;
  const Landing = views.objectLanding ?? ObjectLandingView;
  const landingObject = staticLanding && route.type === 'object';
  // A prerendered page hydrates an eagerly supplied view. Keeping a Suspense
  // boundary around it would make React expect fallback markers the static
  // markup never had, so the boundary is only used for a lazy view.
  const eager = landingObject
    ? Boolean(views.objectLanding)
    : view === 'collections'
      ? Boolean(views.collections)
      : view === 'timeline'
        ? Boolean(views.timeline)
        : view === 'catalogue'
          ? Boolean(views.catalogue)
          : view === 'library'
            ? Boolean(views.library)
            : Boolean(view === 'shulun' ? views.shulun : views.workspace);
  const content = landingObject
    ? <Landing route={route} />
    : view === 'collections'
      ? <Collections route={route} />
      : view === 'timeline'
        ? <Timeline route={route} />
        : view === 'catalogue'
          ? <Catalogue route={route} />
          : view === 'library'
            ? <Library route={route} />
            : view === 'shulun' ? <Writings route={route} /> : <Workspace route={route} />;
  return (
    <RouteErrorBoundary locale={locale}>
      <RouteHistoryContext.Provider value={previousRoute.current}>
        {eager ? content : <Suspense fallback={<RouteFallback />}>{content}</Suspense>}
      </RouteHistoryContext.Provider>
    </RouteErrorBoundary>
  );
}

export default function App({
  routeOverride,
  views,
  locale,
  landing,
}: {
  /** Fixed route for a prerendered page; the browser reads the location. */
  routeOverride?: Route;
  views?: CorpusViews;
  /** Fixed language for the prerender build. */
  locale?: Locale;
  /** A shared object link opens the detail-only shell first. */
  landing?: boolean;
} = {}) {
  return (
    <LocaleProvider initialLocale={locale}>
      <Reader routeOverride={routeOverride} views={views} landing={landing} />
    </LocaleProvider>
  );
}
