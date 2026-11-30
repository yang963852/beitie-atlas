import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

/**
 * The opening film is optional: the question and its doors must work without
 * it, and the three.js scene may only be fetched after the reader asks. The
 * module is mocked so the lifecycle can be asserted without a GPU.
 */
const mocks = vi.hoisted(() => {
  const scene = {
    visibility: vi.fn(),
    strike: vi.fn(() => ({ x: 42, y: 58 })),
    reset: vi.fn(),
    dispose: vi.fn(),
  };
  return { scene, loadDeskAssets: vi.fn(), createClassroom: vi.fn() };
});

vi.mock('../src/components/classroom-scene', () => ({
  loadDeskAssets: mocks.loadDeskAssets,
  createClassroom: mocks.createClassroom,
}));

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

let cameraReady: (() => void) | null = null;

function enableScene() {
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.stubGlobal('matchMedia', vi.fn((query: string) => mediaQuery(query, false)));
  mocks.loadDeskAssets.mockResolvedValue({ images: [], surfaces: { felt: {}, paper: {} } });
  mocks.createClassroom.mockImplementation(
    (_canvas: unknown, onReady: () => void, _assets: unknown, onWarm?: () => void) => {
      onWarm?.();
      cameraReady = onReady;
      return mocks.scene;
    },
  );
}

function arriveAtDesk() {
  act(() => { cameraReady?.(); });
}

async function flush() {
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
}

function playLink() {
  return screen.getByRole('link', { name: /观看落墨/ });
}

beforeEach(() => {
  window.history.replaceState(null, '', window.location.pathname);
  window.localStorage.clear();
  cameraReady = null;
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('optional opening film', () => {
  it('loads the classroom only when asked, then plays the strike and enters the atlas', async () => {
    enableScene();
    vi.useFakeTimers();
    render(<App />);
    expect(mocks.loadDeskAssets).not.toHaveBeenCalled();
    expect(mocks.createClassroom).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(playLink());
      await flush();
    });
    expect(mocks.loadDeskAssets).toHaveBeenCalledTimes(1);
    expect(mocks.createClassroom).toHaveBeenCalledTimes(1);
    expect(screen.getByText('开场播放中…')).toBeInTheDocument();

    // A second click while the film is running must not start another load.
    fireEvent.click(playLink());
    expect(mocks.loadDeskAssets).toHaveBeenCalledTimes(1);
    expect(mocks.createClassroom).toHaveBeenCalledTimes(1);

    arriveAtDesk();
    act(() => { vi.advanceTimersByTime(1500); });
    expect(mocks.scene.strike).toHaveBeenCalledTimes(1);

    await act(async () => { vi.advanceTimersByTime(3300); });
    expect(window.location.hash).toBe('#/collections');
    expect(mocks.scene.dispose).toHaveBeenCalled();
  });

  it('stops and disposes the scene when the reader leaves mid-film', async () => {
    enableScene();
    vi.useFakeTimers();
    const view = render(<App />);
    await act(async () => {
      fireEvent.click(playLink());
      await flush();
    });
    expect(mocks.createClassroom).toHaveBeenCalledTimes(1);

    view.unmount();
    expect(mocks.scene.dispose).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(mocks.scene.strike).not.toHaveBeenCalled();
  });

  it('skips the film and disposes when the reader chooses', async () => {
    enableScene();
    vi.useFakeTimers();
    render(<App />);
    await act(async () => {
      fireEvent.click(playLink());
      await flush();
    });

    fireEvent.click(screen.getByRole('button', { name: '跳过开场' }));
    expect(window.location.hash).toBe('#/collections');
    expect(mocks.scene.dispose).toHaveBeenCalledTimes(1);
  });

  it('reports a failed film and keeps the atlas links usable', async () => {
    enableScene();
    mocks.loadDeskAssets.mockRejectedValueOnce(new Error('offline'));
    render(<App />);
    await act(async () => {
      fireEvent.click(playLink());
      await flush();
    });

    expect(mocks.createClassroom).not.toHaveBeenCalled();
    expect(screen.getByText('三维开场未能载入，访碑入口仍可使用。')).toBeInTheDocument();
    const play = document.querySelector('.desk__play') as HTMLElement;
    const enter = within(play).getByRole('link', { name: /进入访碑/ });
    expect(enter.getAttribute('href')).toBe('#/collections');
    fireEvent.click(enter);
    expect(window.location.hash).toBe('#/collections');
  });

  it('never loads the scene when the reader prefers reduced motion', () => {
    enableScene();
    vi.stubGlobal('matchMedia', vi.fn((query: string) =>
      mediaQuery(query, query === '(prefers-reduced-motion: reduce)')));
    render(<App />);

    fireEvent.click(playLink());
    expect(window.location.hash).toBe('#/collections');
    expect(mocks.loadDeskAssets).not.toHaveBeenCalled();
    expect(mocks.createClassroom).not.toHaveBeenCalled();
  });

  it('sends the film action to the atlas when WebGL is missing', () => {
    enableScene();
    vi.unstubAllGlobals();
    render(<App />);

    fireEvent.click(playLink());
    expect(window.location.hash).toBe('#/collections');
    expect(mocks.loadDeskAssets).not.toHaveBeenCalled();
    expect(mocks.createClassroom).not.toHaveBeenCalled();
  });
});
