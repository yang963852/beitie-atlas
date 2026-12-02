/**
 * Server-only entry for the prerender build.
 *
 * It renders the same reader tree the browser hydrates, but supplies the corpus
 * views eagerly: the static entry cannot wait for `React.lazy`, and the build
 * already knows which view each route needs. `renderToString` keeps the
 * hydration markers `renderToStaticMarkup` drops.
 */
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App, { type CorpusViews } from './App';
import Shulun from './components/Shulun';
import AtlasApp from './AtlasApp';
import { CollectionsPage } from './components/CollectionsPage';
import { AtlasTimeline } from './components/AtlasTimeline';
import { KnowledgeCatalogue } from './components/LibraryIndex';
import { KnowledgeLibrary } from './components/KnowledgeLibrary';
import { ObjectLanding } from './components/ObjectLanding';
import { RootErrorBoundary } from './components/RootErrorBoundary';
import type { Route } from './domain/route';

const VIEWS: CorpusViews = {
  shulun: Shulun,
  workspace: AtlasApp,
  collections: CollectionsPage,
  timeline: AtlasTimeline,
  catalogue: KnowledgeCatalogue,
  library: KnowledgeLibrary,
  objectLanding: ObjectLanding,
};

export function renderRoute(route: Route): string {
  return renderToString(
    <StrictMode>
      <RootErrorBoundary>
        <App routeOverride={route} views={VIEWS} locale="zh" landing={route.type === 'object'} />
      </RootErrorBoundary>
    </StrictMode>,
  );
}
