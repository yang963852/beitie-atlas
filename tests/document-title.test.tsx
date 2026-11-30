import { act, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';
import { warmRoutes } from './warm-routes';

function navigate(hash: string) {
  act(() => {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

beforeEach(() => {
  window.localStorage.clear();
});

beforeAll(async () => {
  await warmRoutes(['catalogue', 'library', 'workspace']);
}, 120000);

describe('browser tab metadata', () => {
  it('names the work and the site when a work page opens', () => {
    window.history.replaceState(null, '', '#/work/yan-qinli-bei');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('颜勤礼碑');
    expect(document.title).toContain('颜勤礼碑');
    expect(document.title).toContain('碑帖之间');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain('颜勤礼碑');
  });

  it('uses the English record name and site name in the English interface', () => {
    window.localStorage.setItem('beitie.locale', 'en');
    window.history.replaceState(null, '', '#/work/yan-qinli-bei');
    render(<App />);
    expect(document.title).toContain('Stele of Yan Qinli');
    expect(document.title).toContain('Between Steles');
  });

  it('updates the tab as the route changes', () => {
    window.history.replaceState(null, '', '#/library');
    render(<App />);
    expect(document.title).toContain('读帖');
    navigate('#/work/yan-qinli-bei');
    expect(document.title).toContain('颜勤礼碑');
    navigate('#/object/yan-qinli-original-stele');
    expect(document.title).toContain('颜勤礼碑');
    expect(document.title).toContain('实物');
    navigate('#');
    expect(document.title).toContain('碑帖之间');
  });
});
