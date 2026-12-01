import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { warmRoutes } from './warm-routes';

/**
 * The opening now plays by itself once per tab, waits for the reader at the
 * desk, and only then brings the brush to the paper. The scene is mocked so
 * these tests can assert the lifecycle without a GPU; the static desk and the
 * no-WebGL path are the real components in jsdom.
 */
const mocks = vi.hoisted(() => {
  type Options = {
    onFirstFrame?: () => void;
    onSettled?: () => void;
    onBlack?: () => void;
    onContextLost?: (navigating: boolean) => void;
  };
  return {
    createClassroom: vi.fn(),
    loadDeskAssets: vi.fn(),
    preloadAtlas: vi.fn(() => Promise.resolve()),
    scene: null as null | {
      begin: ReturnType<typeof vi.fn>;
      strike: ReturnType<typeof vi.fn>;
      visibility: ReturnType<typeof vi.fn>;
      dispose: ReturnType<typeof vi.fn>;
    },
    options: null as Options | null,
  };
});

vi.mock('../src/components/classroom-scene', () => ({
  loadDeskAssets: mocks.loadDeskAssets,
  createClassroom: mocks.createClassroom,
}));
vi.mock('../src/domain/preload', () => ({ preloadAtlas: mocks.preloadAtlas }));

function mediaQuery(query: string, matches: boolean) {
  return {
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };
}

function enableScene({ reduced = false } = {}) {
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.stubGlobal('matchMedia', vi.fn((query: string) =>
    mediaQuery(query, reduced && query.includes('prefers-reduced-motion'))));
  mocks.loadDeskAssets.mockResolvedValue({ images: [], surfaces: { felt: {}, paper: {} } });
  mocks.createClassroom.mockImplementation((_canvas: unknown, _assets: unknown, options: {
    onFirstFrame?: () => void;
    onSettled?: () => void;
    onBlack?: () => void;
    onContextLost?: (navigating: boolean) => void;
  }) => {
    mocks.options = options;
    mocks.scene = {
      begin: vi.fn(() => options.onSettled?.()),
      strike: vi.fn(() => ({ x: 42, y: 58 })),
      visibility: vi.fn(),
      dispose: vi.fn(),
    };
    options.onFirstFrame?.();
    return mocks.scene;
  });
}

async function mountAndLoad() {
  render(<App />);
  await act(async () => {
    for (let i = 0; i < 10; i += 1) await Promise.resolve();
  });
  act(() => vi.advanceTimersByTime(5100));
}

async function mountAtDesk() {
  vi.useFakeTimers();
  enableScene();
  await mountAndLoad();
}

beforeEach(() => {
  window.history.replaceState(null, '', window.location.pathname);
  window.localStorage.clear();
  window.sessionStorage.clear();
  mocks.scene = null;
  mocks.options = null;
  vi.clearAllMocks();
});

beforeAll(async () => {
  await warmRoutes(['timeline']);
}, 120000);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('opening desk lifecycle', () => {
  it('plays the classroom by itself, settles, and then waits without striking', async () => {
    await mountAtDesk();

    expect(mocks.loadDeskAssets).toHaveBeenCalledTimes(1);
    expect(mocks.createClassroom).toHaveBeenCalledTimes(1);
    expect(mocks.scene?.begin).toHaveBeenCalledTimes(1);

    const paper = screen.getByRole('link', { name: '案头所临，如今藏在何处？' });
    expect(paper).toHaveAttribute('href', '#/collections');
    expect(document.querySelector('.desk')?.getAttribute('data-phase')).toBe('ready');

    act(() => vi.advanceTimersByTime(10000));
    expect(mocks.scene?.strike).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('');
  });

  it('keeps the window moving until a late first frame, then dissolves before travel', async () => {
    vi.useFakeTimers();
    enableScene();
    mocks.createClassroom.mockImplementationOnce((_canvas, _assets, options) => {
      mocks.options = options;
      return { begin: vi.fn(), dispose: vi.fn() };
    });
    await mountAndLoad();
    const desk = document.querySelector('.desk');
    expect(desk).toHaveAttribute('data-phase', 'opening');
    expect(desk).not.toHaveAttribute('data-live');
    act(() => mocks.options?.onFirstFrame?.());
    act(() => vi.advanceTimersByTime(1));
    expect(desk).toHaveAttribute('data-live');
    const classroom = mocks.createClassroom.mock.results[0].value;
    expect(classroom.begin).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(900));
    expect(classroom.begin).toHaveBeenCalledTimes(1);
  });

  it('starts one strike on the paper and navigates once through the fallback', async () => {
    await mountAtDesk();
    const paper = screen.getByRole('link', { name: '案头所临，如今藏在何处？' });

    fireEvent.click(paper);
    expect(mocks.scene?.strike).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.desk')?.getAttribute('data-phase')).toBe('entering');

    // A quick second click must not create a second brush or wash.
    fireEvent.click(paper);
    expect(mocks.scene?.strike).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe('');

    act(() => vi.advanceTimersByTime(2600));
    expect(window.location.hash).toBe('');
    act(() => vi.advanceTimersByTime(200));
    expect(window.location.hash).toBe('#/collections');
    expect(mocks.scene?.dispose).toHaveBeenCalled();
  });

  it('returns a settled tab to the desk without loading the classroom', async () => {
    window.sessionStorage.setItem('beitie.opening.seen', '1');
    window.history.replaceState(null, '', window.location.pathname);
    vi.useFakeTimers();
    render(<App />);

    expect(document.querySelector('.desk')?.getAttribute('data-phase')).toBe('still');
    expect(mocks.loadDeskAssets).not.toHaveBeenCalled();
    const paper = screen.getByRole('link', { name: '案头所临，如今藏在何处？' });
    expect(paper).toBeVisible();

    fireEvent.click(paper);
    expect(document.querySelector('.desk__ink')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1100));
    expect(window.location.hash).toBe('#/collections');
  });

  it('respects reduced motion and enters on the first activation', () => {
    enableScene({ reduced: true });
    render(<App />);

    expect(document.querySelector('.desk')?.getAttribute('data-phase')).toBe('still');
    expect(mocks.loadDeskAssets).not.toHaveBeenCalled();
    const paper = screen.getByRole('link', { name: '案头所临，如今藏在何处？' });
    fireEvent.click(paper);
    expect(window.location.hash).toBe('#/collections');
    expect(mocks.createClassroom).not.toHaveBeenCalled();
  });

  it('honours reduced motion on a return visit as well', () => {
    enableScene({ reduced: true });
    window.sessionStorage.setItem('beitie.opening.seen', '1');
    render(<App />);
    fireEvent.click(screen.getByRole('link', { name: '案头所临，如今藏在何处？' }));
    expect(window.location.hash).toBe('#/collections');
    expect(document.querySelector('.desk__ink')).toBeNull();
  });

  it('keeps the still desk clickable without WebGL', () => {
    vi.useFakeTimers();
    render(<App />);
    expect(document.querySelector('.desk')?.getAttribute('data-phase')).toBe('still');
    const paper = screen.getByRole('link', { name: '案头所临，如今藏在何处？' });
    fireEvent.click(paper);
    act(() => vi.advanceTimersByTime(1100));
    expect(window.location.hash).toBe('#/collections');
  });

  it('disposes the scene when the reader leaves during the opening', async () => {
    vi.useFakeTimers();
    enableScene();
    const view = render(<App />);
    await act(async () => {
      for (let i = 0; i < 10; i += 1) await Promise.resolve();
    });
    expect(mocks.createClassroom).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(mocks.scene?.dispose).toHaveBeenCalledTimes(1);
  });

  it('falls back to the still desk when the context is lost before the strike', async () => {
    await mountAtDesk();
    act(() => mocks.options?.onContextLost?.(false));
    expect(document.querySelector('.desk')?.getAttribute('data-phase')).toBe('still');
    expect(mocks.scene?.dispose).toHaveBeenCalled();
  });

  it('finishes the one navigation when the context is lost after the strike', async () => {
    await mountAtDesk();
    fireEvent.click(screen.getByRole('link', { name: '案头所临，如今藏在何处？' }));
    act(() => mocks.options?.onContextLost?.(true));
    act(() => vi.advanceTimersByTime(200));
    expect(window.location.hash).toBe('#/collections');
  });

  it('does not start the classroom for a work deep link', async () => {
    await warmRoutes(['library']);
    window.history.replaceState(null, '', '#/work/yan-qinli-bei');
    render(<App />);
    await act(async () => {
      for (let i = 0; i < 10; i += 1) await Promise.resolve();
    });
    expect(screen.getByRole('heading', { level: 1, name: /颜勤礼碑/ })).toBeInTheDocument();
    expect(mocks.loadDeskAssets).not.toHaveBeenCalled();
    expect(mocks.createClassroom).not.toHaveBeenCalled();
  });
});
