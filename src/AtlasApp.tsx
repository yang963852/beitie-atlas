import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ContributionPanel } from './components/ContributionPanel';
import { JourneyMap } from './components/JourneyMap';
import { MapPanel } from './components/MapPanel';
import { ObjectDetail } from './components/ObjectDetail';
import { ResultsList } from './components/ResultsList';
import { isReleaseBuild } from './domain/build';
import { APP_VERSION, BUILD_DATE, BUILD_REVISION, BUILD_STAMP } from './domain/version';
import { getDataset, getObject, getValidationReport, hasDraftRecords } from './domain/data';
import { currentRoute, href, type Route, type SectionId } from './domain/route';
import type { StudyFilter } from './domain/types';
import { filterObjects } from './domain/search';
import { useLocale } from './i18n';
import { useDocumentMetadata } from './i18n/document';
import { ReaderHeader } from './components/ReaderHeader';
import { buildMarkers } from './map/markers';

const JOURNEY_OBJECT_ID = 'yan-qinli-original-stele';

function isJourney(route: Route): boolean {
  return !isReleaseBuild && route.type === 'journey' && route.id === JOURNEY_OBJECT_ID;
}

function objectIdFromRoute(route: Route): string | null {
  if (isJourney(route)) return JOURNEY_OBJECT_ID;
  return route.type === 'object' ? route.id : null;
}

/**
 * The three responsive tiers of the reading room. Phone shows one exploration
 * pane at a time, tablet keeps list and map side by side and opens the record
 * as a floating sheet, desktop shows all three panes. The boundaries mirror
 * the CSS breakpoints in `styles.css`.
 */
type LayoutMode = 'phone' | 'tablet' | 'desktop';

function readLayoutMode(): LayoutMode {
  // Without `matchMedia` (test environment) assume the desktop layout.
  if (!window.matchMedia) return 'desktop';
  if (window.matchMedia('(min-width: 1200px)').matches) return 'desktop';
  if (window.matchMedia('(min-width: 768px)').matches) return 'tablet';
  return 'phone';
}

function useLayoutMode(): LayoutMode {
  const [mode, setMode] = useState<LayoutMode>(readLayoutMode);

  useEffect(() => {
    const wide = window.matchMedia?.('(min-width: 768px)');
    const desktop = window.matchMedia?.('(min-width: 1200px)');
    if (!wide || !desktop) return;
    const update = () => setMode(readLayoutMode());
    update();
    wide.addEventListener('change', update);
    desktop.addEventListener('change', update);
    return () => {
      wide.removeEventListener('change', update);
      desktop.removeEventListener('change', update);
    };
  }, []);

  return mode;
}

function revealSection(id: string, animate: boolean) {
  const section = document.getElementById(id);
  const narrow = window.matchMedia?.('(max-width: 767px)')?.matches ?? false;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  // At desktop widths all three panes are visible. Scrolling there only pushed
  // the section nav under the sticky masthead, so focus without moving the page.
  if (narrow) {
    section?.scrollIntoView?.({ behavior: animate && !reduceMotion ? 'smooth' : 'instant', block: 'start' });
  }
  section?.focus({ preventScroll: true });
}

/**
 * The records workspace: list, map and record pane.
 *
 * Split out of `App.tsx` so the whole compiled corpus can be fetched on demand
 * instead of on the opening desk. This module, and everything it imports,
 * lives in the lazy workspace chunk.
 */
export default function AtlasApp({ route }: { route: Route }) {
  const dataset = getDataset();
  const report = getValidationReport();
  const { locale, strings } = useLocale();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<StudyFilter>('all');
  const [journeyOpen, setJourneyOpen] = useState(() => isJourney(route));
  const [originalsOnly, setOriginalsOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(() => objectIdFromRoute(route));
  /** Mobile: which of the two exploration panes is visible. Ignored by CSS above 768px. */
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>(() => isJourney(route) ? 'map' : 'list');
  /** Mobile: a record opened full width. Ignored by CSS above 768px. */
  const [detailOpen, setDetailOpen] = useState(() => !isJourney(route) && objectIdFromRoute(route) !== null);
  /** The contribution form is a page-level section; a null id means "not about one record". */
  const [contribute, setContribute] = useState<{ open: boolean; objectId: string | null }>({
    open: false,
    objectId: null,
  });

  // A selected record can change the hash without notifying the router (the
  // workspace keeps the map open), so the tab follows the record on screen.
  const documentObject = getObject(selectedId) ?? getObject(objectIdFromRoute(route));
  useDocumentMetadata(
    route,
    documentObject ? { kind: 'object', title: documentObject.titles[locale] } : undefined,
  );

  const layoutMode = useLayoutMode();
  // Desktop and tablet always show the map pane. On a phone it is one of two
  // exploration panes, so the provider must not mount into a hidden
  // zero-height container.
  const mapActive = layoutMode !== 'phone' || (!detailOpen && mobilePane === 'map');
  const returnFocus = useRef<HTMLElement | null>(null);
  const pendingFocus = useRef<'detail' | 'return' | null>(null);

  useLayoutEffect(() => {
    const id = objectIdFromRoute(route);
    if (route.type === 'section') revealSection(route.id, false);
    if (id && getObject(id)) revealSection(isJourney(route) ? 'map' : 'detail', false);
  }, []);

  useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    // Phone and tablet both push the record into a dedicated view (full-width
    // pane or floating sheet) and move focus with it; desktop keeps focus
    // where the reader left it.
    if (layoutMode === 'desktop' || !target) return;
    if (target === 'detail') {
      document.getElementById('detail')?.focus();
    } else if (returnFocus.current?.getClientRects().length) {
      returnFocus.current.focus();
    } else {
      document.getElementById(mobilePane === 'map' ? 'map' : 'results')?.focus();
    }
  }, [detailOpen, mobilePane, layoutMode]);

  useEffect(() => {
    // On a tablet the record opens as a floating sheet over the map; Escape
    // returns to the exploration panes the same way the back link does.
    if (layoutMode !== 'tablet' || !detailOpen) return;
    const closeSheet = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      pendingFocus.current = 'return';
      setDetailOpen(false);
    };
    window.addEventListener('keydown', closeSheet);
    return () => window.removeEventListener('keydown', closeSheet);
  }, [layoutMode, detailOpen]);

  useEffect(() => {
    const handleHashChange = () => {
      const current = currentRoute();
      // A manually typed section hash must not erase an explicit selection.
      if (current.type === 'section') return;
      const id = objectIdFromRoute(current);
      if (id) {
        setCategory('all');
        setQuery('');
      }
      setSelectedId(id);
      setJourneyOpen(isJourney(current));
      if (isJourney(current)) setMobilePane('map');
      setDetailOpen(id !== null && !isJourney(current));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const selectObject = (id: string) => {
    setSelectedId(id);
    setJourneyOpen(false);
    const next = href({ type: 'object', id });
    if (window.location.hash !== next) {
      // Preserve the share link and Back history without firing the handler
      // that opens detail for external hash navigation.
      window.history.pushState(null, '', next);
    }
  };

  const openObject = (id: string) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    pendingFocus.current = 'detail';
    selectObject(id);
    setDetailOpen(true);
  };

  /**
   * Section links move focus and scroll without touching the URL hash. The hash
   * belongs to `#/object/<id>` routing; changing it here would clear the parsed
   * object on the next hashchange and break Back.
   */
  const goToSection = (id: SectionId) => {
    if (id === 'detail') {
      setDetailOpen(true);
    } else {
      setDetailOpen(false);
      setMobilePane(id === 'map' ? 'map' : 'list');
    }

    const reveal = () => revealSection(id, true);
    // The mobile pane can be hidden until the navigation update commits.
    if (layoutMode === 'phone') window.requestAnimationFrame(reveal);
    else reveal();
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    // Searching is a list activity; on mobile return to the list instead of
    // leaving a stale record covering the results.
    setDetailOpen(false);
  };

  const filtered = useMemo(() => filterObjects(dataset.objects, query, category), [dataset, query, category]);
  const mapObjects = useMemo(
    () => originalsOnly
      ? filtered.filter(({ objectType, survivalStatus }) =>
        survivalStatus === 'surviving' &&
        // A surviving fragment of the original stone is still an original, not
        // a copy. A recarving is a later stone and stays out of this filter.
        (objectType === 'original-stele' ||
          objectType === 'cliff-inscription' ||
          objectType === 'bronze-vessel' ||
          objectType === 'fragment' ||
          objectType === 'ink-manuscript'))
      : filtered,
    [filtered, originalsOnly],
  );
  const markers = useMemo(
    () => buildMarkers(dataset.places, mapObjects, locale).markers,
    [dataset, mapObjects, locale],
  );

  const activeObject = selectedId
    ? (filtered.find((object) => object.id === selectedId) ?? filtered[0] ?? null)
    : (filtered[0] ?? null);
  const canOpenJourney = !isReleaseBuild && activeObject?.id === JOURNEY_OBJECT_ID;
  const showJourney = () => {
    const journeyHref = href({ type: 'journey', id: JOURNEY_OBJECT_ID });
    if (window.location.hash !== journeyHref) window.history.pushState(null, '', journeyHref);
    setJourneyOpen(true);
    goToSection('map');
    window.requestAnimationFrame(() => revealSection('map', false));
  };
  const selectedPlaceId = selectedId && activeObject?.id === selectedId
    ? markers.find((marker) => marker.objectIds.includes(selectedId))?.placeId
    : undefined;

  const sectionLink = (id: SectionId, label: string) => (
    <a
      className="workspace-jumps__link"
      href={href({ type: 'section', id })}
      onClick={(event) => {
        event.preventDefault();
        goToSection(id);
      }}
    >
      {label}
    </a>
  );

  return (
    <div className="app">
      <a
        className="skip-link"
        href={href({ type: 'section', id: 'results' })}
        onClick={(event) => {
          event.preventDefault();
          goToSection('results');
        }}
      >
        {strings.skipToResults}
      </a>

      <ReaderHeader active="collections" />

      {/* List / map / record jumps belong to this workspace, not to the site
          nav; they only render where all three panes share one screen. */}
      <nav className="workspace-jumps" aria-label={strings.sectionsLabel}>
        <span className="workspace-jumps__label" aria-hidden="true">
          {locale === 'zh' ? '工作台' : 'Workspace'}
        </span>
        {sectionLink('results', strings.resultsHeading)}
        {sectionLink('map', strings.mapHeading)}
        {sectionLink('detail', strings.detailHeading)}
      </nav>

      {report.ok ? null : (
        <div className="alert" role="alert">
          <p className="alert__title">{strings.validationErrorTitle}</p>
          <p>{strings.validationErrorBody}</p>
          <ul>
            {report.errors.slice(0, 6).map((issue) => (
              <li key={`${issue.code}-${issue.path}`}>
                <span className="mono">{issue.code}</span> · {issue.path}: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div id="catalogue" tabIndex={-1}>
      {/* A record is a pushed view on mobile: the list/map switch belongs to the
          exploration level, and "Back to records" is the way out. */}
      {detailOpen ? null : (
        <div className="viewswitch" role="group" aria-label={strings.mobileViewLabel}>
          <button
            type="button"
            className="viewswitch__button"
            aria-pressed={mobilePane === 'list'}
            onClick={() => {
              setMobilePane('list');
              setDetailOpen(false);
            }}
          >
            {strings.mobileListView}
          </button>
          <button
            type="button"
            className="viewswitch__button"
            aria-pressed={mobilePane === 'map'}
            onClick={() => {
              setMobilePane('map');
              setDetailOpen(false);
            }}
          >
            {strings.mobileMapView}
          </button>
        </div>
      )}

      <main
        className="workspace"
        data-mobile-view={detailOpen ? 'detail' : mobilePane}
        data-detail-open={detailOpen || undefined}
      >
        <section
          className="pane pane--results"
          id="results"
          aria-label={strings.resultsHeading}
          tabIndex={-1}
        >
          <ResultsList
            objects={filtered}
            total={dataset.objects.length}
            selectedId={activeObject?.id ?? null}
            category={category}
            onCategoryChange={(value) => {
              setCategory(value);
              setDetailOpen(false);
              if (selectedId && !filterObjects(dataset.objects, query, value).some((object) => object.id === selectedId)) {
                setSelectedId(null);
                window.history.replaceState(null, '', href({ type: 'section', id: 'results' }));
              }
            }}
            query={query}
            onQueryChange={handleQueryChange}
            onSelect={openObject}
          />
        </section>

        {journeyOpen && canOpenJourney && activeObject ? (
          <JourneyMap object={activeObject} active={mapActive} onClose={() => {
            selectObject(activeObject.id);
            window.requestAnimationFrame(() => revealSection('map', false));
          }} />
        ) : <MapPanel
          onJourney={canOpenJourney ? showJourney : undefined}
          markers={markers}
          objects={mapObjects}
          originalsOnly={originalsOnly}
          onOriginalsOnlyChange={setOriginalsOnly}
          onOpenObject={openObject}
          active={mapActive}
          selectedPlaceId={selectedPlaceId}
        />}

        <section
          className="pane pane--detail"
          id="detail"
          aria-label={strings.detailHeading}
          tabIndex={-1}
        >
          {activeObject ? (
            <ObjectDetail
              object={activeObject}
              onJourney={canOpenJourney ? showJourney : undefined}
              onBack={() => {
                pendingFocus.current = 'return';
                setDetailOpen(false);
              }}
              onShowMap={markers.some((marker) => marker.objectIds.includes(activeObject.id))
                ? () => {
                  setJourneyOpen(false);
                  selectObject(activeObject.id);
                  goToSection('map');
                }
                : undefined}
              onContribute={() => setContribute({ open: true, objectId: activeObject.id })}
            />
          ) : (
            <div className="detail-empty">
              <h2 className="detail-empty__title">{strings.detailEmptyTitle}</h2>
              <p className="detail-empty__body">{strings.detailEmptyBody}</p>
            </div>
          )}
        </section>
      </main>
      </div>

      {contribute.open ? <ContributionPanel
        key={contribute.objectId ?? 'general'}
        object={contribute.objectId ? (getObject(contribute.objectId) ?? null) : null}
        onClose={() => setContribute((current) => ({ ...current, open: false }))}
      /> : null}

      <footer className="footer">
        <a href={href({ type: 'library' })}>{locale === 'zh' ? '读帖' : 'Reading room'}</a>
        <span className="footer__note">{BUILD_STAMP[locale]}</span>
        {!isReleaseBuild && <a href="https://github.com/yang963852/beitie-atlas/issues/new?template=beta-feedback.yml">{locale === 'zh' ? '提交反馈' : 'Feedback'}</a>}
        {!isReleaseBuild && hasDraftRecords() ? <p className="footer__note">{strings.draftNotice}</p> : null}
        <p className="footer__note">{strings.footerNote}</p>
        <button
          type="button"
          className="footer__link"
          onClick={() => setContribute({ open: true, objectId: null })}
        >
          {strings.contributeFooterLink}
        </button>
        <details className="footer__details">
          <summary>{strings.buildInfoLabel}</summary>
          <p>{strings.buildInfoEdition(APP_VERSION, BUILD_REVISION, BUILD_DATE)}</p>
          <p>
            {strings.buildInfoOk(
              report.counts.objects,
              report.counts.events,
              report.warnings.length,
            )}
          </p>
        </details>
      </footer>
    </div>
  );
}
