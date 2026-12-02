import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App, { type CorpusViews } from './App';
import { RootErrorBoundary } from './components/RootErrorBoundary';
import { currentRoute, matchesServedPath, type Route } from './domain/route';
import { initialLocale } from './i18n';
import { showStartupFailure } from './startup-recovery';
import './styles.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  showStartupFailure(new Error('Root element #root is missing from index.html.'));
}

/**
 * A prerendered page already carries Chinese markup. Load the same view chunk
 * before hydrating so React does not suspend into a fallback, and return no
 * views for the pages whose tree is already eager.
 */
async function viewsForPrerenderedPage(route: Route): Promise<CorpusViews | undefined> {
  if (route.type === 'home' || route.type === 'collections') {
    const { CollectionsPage } = await import('./components/CollectionsPage');
    return { collections: CollectionsPage };
  }
  if (route.type === 'shulun') return { shulun: (await import('./components/Shulun')).default };
  if (route.type === 'library') {
    const { KnowledgeCatalogue } = await import('./components/LibraryIndex');
    return { catalogue: KnowledgeCatalogue };
  }
  if (route.type === 'work' || route.type === 'person' || route.type === 'note') {
    const { KnowledgeLibrary } = await import('./components/KnowledgeLibrary');
    return { library: KnowledgeLibrary };
  }
  if (route.type === 'object') {
    const { ObjectLanding } = await import('./components/ObjectLanding');
    return { objectLanding: ObjectLanding };
  }
  return undefined;
}

async function start(container: HTMLElement): Promise<void> {
  // A named hash can override the served path, and a saved English preference
  // can override the server's language. Both need a fresh client tree. The
  // prerendered atlas also shows the default filter, so a saved atlas view
  // restored from this history entry must be rendered rather than hydrated.
  const route = currentRoute();
  const savedAtlasView = (route.type === 'home' || route.type === 'collections')
    && Boolean(window.history.state?.collectionAtlas);
  const hydrate = container.hasChildNodes() && initialLocale() === 'zh' && matchesServedPath(route)
    && !savedAtlasView;
  const views = hydrate ? await viewsForPrerenderedPage(route) : undefined;
  const tree = (
    <StrictMode>
      <RootErrorBoundary>
        <App views={views} landing={hydrate && route.type === 'object'} />
      </RootErrorBoundary>
    </StrictMode>
  );
  if (hydrate) {
    hydrateRoot(container, tree);
  } else {
    createRoot(container).render(tree);
  }
}

if (rootElement) {
  void start(rootElement).catch((error: unknown) => {
    // A failed dynamic chunk must not erase the prerendered reading text.
    console.error('[beitie] startup failed', error);
    showStartupFailure(error);
  });
}
