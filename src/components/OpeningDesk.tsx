import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { useLocale } from '../i18n';
import { contentHref } from '../domain/route';
import { useDocumentMetadata } from '../i18n/document';
import { preloadAtlas } from '../domain/preload';
import type { createClassroom } from './classroom-scene';
import windowLandscape from '../assets/opening-window-landscape.webp';
import windowPortrait from '../assets/opening-window-portrait.webp';
import deskLandscape from '../assets/opening-desk-landscape.webp';
import deskPortrait from '../assets/opening-desk-portrait.webp';
import './opening-desk.css';

/**
 * The opening is the first paint: a still of the window, then a live camera
 * that settles over the copying desk. Nothing moves the brush until the reader
 * clicks the paper. A tab that has already settled the desk returns to it
 * directly; a new tab plays the opening once.
 *
 * The stills are rendered from the same classroom scene (`OPENING` in
 * classroom-scene.ts). Their paper anchors are the projected practice sheet,
 * measured in the capture at each aspect ratio.
 */
const SEEN_KEY = 'beitie.opening.seen';
const POSTER_HOLD_MS = 1600;
const SLOW_FRAME_MS = 2500;
const STRIKE_FALLBACK_MS = 2600;

type Phase = 'opening' | 'ready' | 'entering' | 'still';
type StillReason = 'return' | 'reduced' | 'failed';

interface StillLayout {
  width: number;
  height: number;
  paper: { x: number; y: number; w: number; h: number };
}

// Measured from the two desk captures in the same scene (1440×900 and, at
// phone DPR 2, 780×1687). The paper anchor is the projected practice sheet.
const STILLS: Record<'landscape' | 'portrait', StillLayout> = {
  landscape: {
    width: 1440, height: 900,
    paper: { x: 0.45591, y: 0.51708, w: 0.71422, h: 0.45804 },
  },
  portrait: {
    width: 780, height: 1687,
    paper: { x: 0.48023, y: 0.59117, w: 1.41361, h: 0.62315 },
  },
};

function seenBefore(): boolean {
  if (typeof window === 'undefined') return false;
  try { return window.sessionStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
}

function markSeen(): void {
  try { window.sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
}

/** A tab that has already settled, reduced motion or no WebGL starts at the desk. */
function initialDesk(): { still: boolean; reason: StillReason } {
  if (typeof window === 'undefined') return { still: false, reason: 'failed' };
  if (seenBefore()) return { still: true, reason: 'return' };
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return { still: true, reason: 'reduced' };
  }
  if (!window.WebGL2RenderingContext) return { still: true, reason: 'failed' };
  return { still: false, reason: 'failed' };
}

/** Map a normalized point in a `cover` image to the box it fills. */
function placeStill(section: HTMLElement, portrait: boolean): void {
  const image = portrait ? STILLS.portrait : STILLS.landscape;
  const width = section.clientWidth, height = section.clientHeight;
  if (!width || !height) return;
  const scale = Math.max(width / image.width, height / image.height);
  const shownWidth = image.width * scale, shownHeight = image.height * scale;
  const left = (width - shownWidth) / 2, top = (height - shownHeight) / 2;
  const { paper } = image;
  section.style.setProperty('--paper-cx', left + paper.x * shownWidth + 'px');
  section.style.setProperty('--paper-cy', top + paper.y * shownHeight + 'px');
  section.style.setProperty('--paper-w', paper.w * shownWidth + 'px');
  section.style.setProperty('--paper-h', paper.h * shownHeight + 'px');
  const words = Math.min(paper.w * shownWidth * (portrait ? 0.32 : 0.55), width * 0.72);
  section.style.setProperty('--words-w', words + 'px');
  section.style.setProperty('--words-h', paper.h * shownHeight * 0.76 + 'px');
  section.style.setProperty('--words-shift', '0px');
  section.style.setProperty('--words-shift-x',
    (portrait ? -1 : 1) * paper.w * shownWidth * (portrait ? 0.15 : 0.24) + 'px');
}

export function OpeningDesk({ enter }: { enter: () => void }) {
  const { strings } = useLocale();
  useDocumentMetadata({ type: 'home' });
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createClassroom> | null>(null);
  const [initial] = useState(initialDesk);
  const [phase, setPhase] = useState<Phase>(initial.still ? 'still' : 'opening');
  const [stillReason, setStillReason] = useState<StillReason>(initial.reason);
  const [live, setLive] = useState(false);
  const [black, setBlack] = useState(false);
  const [ink, setInk] = useState(false);
  const entered = useRef(false);
  const finished = useRef(false);
  const veil = useRef(false);
  const timers = useRef<number[]>([]);

  const later = (callback: () => void, delay: number) => {
    const id = window.setTimeout(callback, delay);
    timers.current.push(id);
    return id;
  };
  const clearLater = () => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  };

  function beginNavigation() {
    if (finished.current || veil.current) return;
    veil.current = true;
    setBlack(true);
    // Let the veil become opaque before the route swaps underneath it.
    later(finish, 180);
  }

  function finish() {
    if (finished.current) return;
    finished.current = true;
    clearLater();
    markSeen();
    const curtain = document.createElement('div');
    curtain.className = 'desk__reveal';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(curtain);
    const remove = () => curtain.remove();
    curtain.addEventListener('animationend', remove, { once: true });
    window.setTimeout(remove, 900);
    enter();
    scene.current?.dispose();
    scene.current = null;
  }

  useEffect(() => {
    const element = canvas.current;
    const surface = section.current;
    if (!element || !surface) return;

    const seen = seenBefore();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (seen || reduced || !window.WebGL2RenderingContext) {
      setStillReason(seen ? 'return' : reduced ? 'reduced' : 'failed');
      setPhase('still');
      return;
    }

    let disposed = false;
    let slow = 0;
    let first = 0;
    const mountedAt = performance.now();
    const pause = () => scene.current?.visibility(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', pause);

    const abandon = () => {
      if (disposed) return;
      disposed = true;
      window.clearTimeout(slow);
      window.clearTimeout(first);
      document.removeEventListener('visibilitychange', pause);
      scene.current?.dispose();
      scene.current = null;
      setLive(false);
      setStillReason('failed');
      setPhase('still');
    };

    slow = window.setTimeout(abandon, SLOW_FRAME_MS);
    void import('./classroom-scene').then(async ({ createClassroom, loadDeskAssets }) => {
      const assets = await loadDeskAssets();
      if (disposed) return;
      scene.current = createClassroom(element, assets, {
        onFirstFrame() {
          if (disposed) return;
          window.clearTimeout(slow);
          // The first live frame is the poster pose: show it while the poster
          // is still underneath, then start the camera after the hold.
          setLive(true);
          const hold = Math.max(0, POSTER_HOLD_MS - (performance.now() - mountedAt));
          first = window.setTimeout(() => {
            if (disposed) return;
            scene.current?.begin();
          }, hold);
        },
        onSettled() {
          if (disposed) return;
          markSeen();
          setPhase('ready');
        },
        onBlack() {
          if (disposed) return;
          beginNavigation();
        },
        onContextLost(navigating) {
          if (disposed) return;
          if (navigating) beginNavigation();
          else abandon();
        },
      });
    }).catch(abandon);

    // The desk still answers a slow frame or a lost context; fetch it while
    // the window is still playing rather than at the moment it is needed.
    later(() => { const preload = new Image(); preload.src = deskLandscape; }, 1200);

    return () => {
      disposed = true;
      window.clearTimeout(slow);
      window.clearTimeout(first);
      clearLater();
      document.removeEventListener('visibilitychange', pause);
      scene.current?.dispose();
      scene.current = null;
    };
    // The opening is one mount: `enter`, the scene and the stills do not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (phase !== 'still') return;
    const node = section.current;
    if (!node) return;
    const media = window.matchMedia?.('(max-aspect-ratio: 17/20)');
    const place = () => placeStill(node, Boolean(media?.matches));
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [phase]);

  // A return or a reduced-motion visit needs the desk still immediately; start
  // its request with the first render instead of at the fallback moment.
  useEffect(() => {
    if (!initial.still) return;
    const image = new Image();
    image.src = window.matchMedia?.('(max-aspect-ratio: 17/20)').matches ? deskPortrait : deskLandscape;
  }, [initial.still]);

  useEffect(() => () => clearLater(), []);

  function staticEnter() {
    if (entered.current || finished.current) return;
    entered.current = true;
    void preloadAtlas();
    markSeen();
    if (stillReason === 'reduced') { finish(); return; }
    setInk(true);
    later(() => setBlack(true), 720);
    later(finish, 1040);
  }

  function activate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (phase === 'still') {
      event.preventDefault();
      staticEnter();
      return;
    }
    if (phase !== 'ready' || entered.current) return;
    event.preventDefault();
    entered.current = true;
    void preloadAtlas();
    setInk(false);
    setPhase('entering');
    scene.current?.strike();
    // If the render loop is throttled or the GPU stalls, the route still opens.
    later(beginNavigation, STRIKE_FALLBACK_MS);
  }

  const interactive = phase === 'ready' || phase === 'still';
  return (
    <section
      ref={section}
      className="desk"
      data-phase={phase}
      data-live={live || undefined}
      data-black={black || undefined}
      aria-labelledby="opening-title"
    >
      {!initial.still && phase !== 'still' && (
        <picture className="desk__still desk__still--window" aria-hidden="true">
          <source media="(max-aspect-ratio: 17/20)" srcSet={windowPortrait} />
          <img src={windowLandscape} alt="" fetchPriority="high" decoding="async" />
        </picture>
      )}
      <canvas ref={canvas} className="desk__scene" aria-hidden="true" />
      {phase === 'still' && (
        <picture className="desk__still desk__still--desk" aria-hidden="true">
          <source media="(max-aspect-ratio: 17/20)" srcSet={deskPortrait} />
          <img src={deskLandscape} alt="" decoding="async" />
        </picture>
      )}
      <a
        className="desk__paper"
        href={contentHref({ type: 'collections' })}
        // A plain click is always ours: even if a later handler bails, the
        // anchor must not replace the page before the brush has played.
        onClickCapture={event => {
          if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) event.preventDefault();
        }}
        onClick={activate}
        aria-labelledby="opening-title"
        aria-describedby="desk-instruction"
        aria-disabled={!interactive || undefined}
        tabIndex={interactive ? undefined : -1}
      >
        <h1 id="opening-title" className="desk__words">
          <span>{strings.taglineLead}</span>
          <span>{strings.tagline}</span>
        </h1>
        <span id="desk-instruction" className="visually-hidden">{strings.deskInstruction}</span>
      </a>
      {ink && <i className="desk__ink" aria-hidden="true" />}
      <div className="desk__veil" aria-hidden="true" />
    </section>
  );
}
