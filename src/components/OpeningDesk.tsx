import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useLocale } from '../i18n';
import { isReleaseBuild } from '../domain/build';
import { contentHref, navigate, type Route } from '../domain/route';
import { useDocumentMetadata } from '../i18n/document';
import { EDITION_LABEL } from '../domain/version';
import type { createClassroom } from './classroom-scene';
import { LocaleSwitch } from './LocaleSwitch';
import './opening-desk.css';

/**
 * The opening desk opens as a still photograph of the practice sheet. The
 * question and the three doors are ordinary links in the first paint; the
 * classroom film behind "Watch the ink fall" is an optional extra that loads
 * the three.js scene only after the reader asks for it.
 */
type Playback = 'idle' | 'loading' | 'playing' | 'failed';

export function OpeningDesk({ enter, openPlate }: { enter: () => void; openPlate: () => void }) {
  const { strings, locale } = useLocale();
  useDocumentMetadata({ type: 'home' });
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createClassroom> | null>(null);
  const [phase, setPhase] = useState<'poster' | 'approach' | 'desk'>('poster');
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [playback, setPlayback] = useState<Playback>('idle');
  const entering = useRef(false);
  const loading = useRef(false);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }

  function releaseScene() {
    scene.current?.dispose();
    scene.current = null;
  }

  function fail() {
    if (!loading.current) return;
    loading.current = false;
    entering.current = false;
    clearTimers();
    releaseScene();
    setPhase('poster');
    setOrigin(null);
    setPlayback('failed');
  }

  function finish() {
    if (!entering.current) return;
    entering.current = false;
    loading.current = false;
    clearTimers();
    if (origin && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      // Carry the opaque frame across the React route change, then reveal the timeline.
      const curtain = document.createElement('div');
      curtain.className = 'desk__reveal';
      curtain.setAttribute('aria-hidden', 'true');
      document.body.appendChild(curtain);
      const remove = () => curtain.remove();
      curtain.addEventListener('animationend', remove, { once: true });
      window.setTimeout(remove, 800);
    }
    releaseScene();
    enter();
    setOrigin(null);
    setPlayback('idle');
  }

  useEffect(() => {
    if (!origin) return;
    const timer = window.setTimeout(finish, 3300);
    timers.current.push(timer);
    return () => window.clearTimeout(timer);
    // `finish` reads the origin of this render, which is the frame being shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin]);

  useEffect(() => () => {
    // Leaving mid-film, or after it, stops the loop and frees the scene.
    loading.current = false;
    entering.current = false;
    clearTimers();
    scene.current?.dispose();
    scene.current = null;
  }, []);

  async function startScene() {
    const element = canvas.current;
    if (!element) return;
    try {
      const { createClassroom, loadDeskAssets } = await import('./classroom-scene');
      const assets = await loadDeskAssets();
      if (!loading.current || !canvas.current) return;
      element.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        fail();
      }, { once: true });
      scene.current = createClassroom(
        element,
        () => {
          if (!loading.current) return;
          setPhase('desk');
          // Let the question settle on the sheet before the brush falls.
          timers.current.push(window.setTimeout(strike, 1500));
        },
        assets,
        () => {
          if (!loading.current) return;
          setPhase('approach');
          setPlayback('playing');
        },
      );
    } catch {
      fail();
    }
  }

  function strike() {
    if (!loading.current || entering.current) return;
    entering.current = true;
    setOrigin(scene.current?.strike() ?? { x: 50, y: 50 });
  }

  function play(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (playback === 'failed') {
      event.preventDefault();
      enter();
      return;
    }
    if (entering.current || loading.current) {
      event.preventDefault();
      return;
    }
    // A reader who asked for less motion, or whose device cannot draw the
    // classroom, still follows the link to its destination immediately.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !window.WebGL2RenderingContext) {
      event.preventDefault();
      enter();
      return;
    }
    event.preventDefault();
    loading.current = true;
    setPlayback('loading');
    void startScene();
  }

  function skip() {
    clearTimers();
    entering.current = false;
    loading.current = false;
    releaseScene();
    setPhase('poster');
    setOrigin(null);
    setPlayback('idle');
    enter();
  }

  const entry = (route: Route, seal: string, label: string, hint: string) => (
    <li>
      <a
        className="desk__entry-link"
        href={contentHref(route)}
        onClick={(event) => {
          // The href is the real destination for a new tab, a middle click or
          // a reader without JavaScript; the plain click stays in the app.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigate(route);
        }}
      >
        <span className="desk__entry-seal" aria-hidden="true">{seal}</span>
        <span className="desk__entry-text">
          <span className="desk__entry-label">{label}</span>
          <span className="desk__entry-hint">{hint}</span>
        </span>
      </a>
    </li>
  );

  const busy = playback === 'loading' || playback === 'playing';
  return (
    <section className="desk" data-scene={phase} data-entering={Boolean(origin)} aria-labelledby="opening-title">
      <canvas ref={canvas} className="desk__scene" aria-hidden="true" />
      <nav className="desk__library" aria-label={locale === 'zh' ? '项目入口' : 'Project links'}>
        {!isReleaseBuild && <span>{EDITION_LABEL[locale]}</span>}
        <LocaleSwitch className="langswitch langswitch--desk" />
        <a href={contentHref({ type: 'about' })}>{strings.navAbout}</a>
        <a href={contentHref({ type: 'join' })}>{strings.navJoin}</a>
        <a href={contentHref({ type: 'library' })}><span className="desk__seal" aria-hidden="true">碑</span>{locale === 'zh' ? '读帖' : 'Reading room'}</a>
      </nav>
      <a className="desk__credit" href={contentHref({ type: 'object', id: 'witness-lanting' })} onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openPlate();
      }}>
        {locale === 'zh' ? '帖影 · 兰亭序神龙本（局部）' : 'Plate · Shenlong copy (detail)'}
      </a>
      <div className="desk__sheet">
        <h1 id="opening-title" className="desk__words">
          <span>{strings.taglineLead}</span><span>{strings.tagline}</span>
        </h1>
        <div className="desk__entry">
          <ul className="desk__actions">
            {entry({ type: 'library' }, '读', strings.entryReadingRoom, strings.entryReadingRoomHint)}
            {entry({ type: 'collections' }, '碑', strings.entryAtlas, strings.entryAtlasHint)}
            {entry({ type: 'catalogue' }, '年', strings.entryChronology, strings.entryChronologyHint)}
          </ul>
          <p className="desk__play">
            <a
              className="desk__play-action"
              href={contentHref({ type: 'collections' })}
              onClick={play}
              aria-disabled={busy || undefined}
              aria-describedby="desk-play-note"
            >
              <span className="desk__play-mark" aria-hidden="true">{playback === 'failed' ? '→' : '▷'}</span>
              {playback === 'failed' ? strings.enterAtlas : strings.watchOpening}
            </a>
            <span className="desk__play-note" id="desk-play-note" role="status">
              {playback === 'failed'
                ? strings.openingFailed
                : playback === 'loading'
                  ? strings.preparingOpening
                  : playback === 'playing'
                    ? strings.playingOpening
                    : strings.watchOpeningNote}
            </span>
            {busy && <button type="button" className="desk__skip" onClick={skip}>{strings.skipOpening}</button>}
          </p>
        </div>
      </div>
      <aside className="desk__intro" lang={locale === 'zh' ? 'zh-Hans' : 'en'} aria-label={locale === 'zh' ? '项目简述' : 'About this project'}>
        <p className="desk__intro-lead">{strings.homeLead}</p>
        <p>{strings.homeLede}</p>
        <p className="desk__intro-motto">{strings.motto}</p>
      </aside>
      {origin && <>
        {phase === 'poster' && <i className="desk__ink" aria-hidden="true" style={{ left: origin.x + '%', top: origin.y + '%' }} />}
        <div className="desk__veil" aria-hidden="true" onAnimationEnd={finish} />
      </>}
    </section>
  );
}
