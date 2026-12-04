import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';
import { warmRoutes } from './warm-routes';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

function navigate(hash: string) {
  act(() => {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

beforeEach(() => {
  localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/library/');
});

beforeAll(async () => {
  await warmRoutes(['catalogue', 'library', 'timeline', 'workspace']);
}, 120000);

describe('reading routes', () => {
  it('opens the cited witness from a work background without a separate guide', () => {
    window.history.replaceState(null, '', '/work/lin-tie-ce/');
    render(<App />);
    const link = screen.getByRole('link', { name: '实物条目', exact: true });
    expect(link).toHaveAttribute('href', '/object/lin-tie-ce-copybook/');
    expect(screen.getByRole('link', { name: '北京故宫展品页' })).toHaveAttribute(
      'href', 'https://www.dpm.org.cn/vr/stone-moat/wyd_108.html',
    );
  });

  it('keeps a work without a located object readable at its own record', () => {
    window.history.replaceState(null, '', '/work/shen-yinmo-dakai-jia/');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('甲种本大楷习字帖');
    expect(screen.getByRole('heading', { name: '传世实物' })).toBeInTheDocument();
    expect(screen.getByText('本项目尚未收录可辨实物。')).toBeVisible();
    expect(screen.getByText(/当代课程书单/)).toBeVisible();
  });

  it('connects a person and both physical witnesses through the authored guide', () => {
    window.history.replaceState(null, '', '/person/yan-zhenqing');
    render(<App />);
    expect(screen.getAllByRole('link', { name: /颜勤礼碑/ }).some(link => link.getAttribute('href') === '/work/yan-qinli-bei/')).toBe(true);
    navigate('/work/yan-qinli-bei/');
    const witnesses = screen.getByRole('heading', { name: '传世实物' }).closest('section')!;
    fireEvent.click(within(witnesses).getByRole('button', { name: /原石/ }));
    expect(within(witnesses).getByRole('link', { name: '在地图与完整记录中查看' })).toHaveAttribute('href', '/object/yan-qinli-original-stele/');
    fireEvent.click(within(witnesses).getByRole('button', { name: /民国拓本/ }));
    expect(within(witnesses).getByRole('link', { name: '在地图与完整记录中查看' })).toHaveAttribute('href', '/object/dpm-rubbing-xin00045406/');
    navigate('/object/dpm-rubbing-xin00045406/');
    expect(screen.getByRole('heading', { name: '颜勤礼碑（民国拓本）' })).toBeVisible();
    const workLine = within(screen.getByRole('article')).getAllByRole('link', { name: '颜勤礼碑' });
    expect(workLine.some(link => link.getAttribute('href') === '/work/yan-qinli-bei/')).toBe(true);
  });

  it('shows the same sourced relationship from both endpoints', () => {
    window.history.replaceState(null, '', '/person/shen-yinmo/');
    render(<App />);
    for (const [id, other] of [['shen-yinmo', 'zhao-puchu'], ['zhao-puchu', 'shen-yinmo']]) {
      navigate('/person/' + id);
      const section = screen.getByRole('heading', { name: '人物往来' }).closest('section')!;
      expect(within(section).getAllByRole('link').some(link => link.getAttribute('href') === '/person/' + other + '/')).toBe(true);
      expect(section.textContent).toContain('诗词唱和');
      expect(section.querySelector('a[href*="shanghaimuseum"]')).toBeTruthy();
    }
  });
});

it('edits the authored document or the canonical work record according to its source', () => {
  render(<App />);
  navigate('/work/yan-qinli-bei/');
  expect(screen.getByRole('link', {name: '编辑条目并提交'})).toHaveAttribute('href',
    'https://github.com/yang963852/beitie-atlas/edit/main/knowledge/works/yan-qinli-bei.md');
  navigate('/work/langya-keshi');
  expect(screen.getByRole('link', {name: '编辑条目并提交'})).toHaveAttribute('href',
    'https://github.com/yang963852/beitie-atlas/edit/main/knowledge/works/langya-keshi.md');
});

it('keeps the edit actions at the end of the reading content', () => {
  render(<App />);
  navigate('/work/yan-qinli-bei/');
  const article = screen.getByRole('article');
  const edit = within(article).getByRole('link', { name: '编辑条目并提交' });
  // The guide is the first thing after the title; the edit action closes the article.
  expect(article.querySelector('.library-heading .library-edit')).toBeNull();
  expect(edit.closest('.library-editrow')).not.toBeNull();
  const prose = article.querySelector('.knowledge-prose')!;
  expect(prose.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const sources = article.querySelectorAll('.library-section .sources');
  expect(sources.length).toBeGreaterThan(0);
  expect(sources[sources.length - 1].compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  // A witness's own source draft follows its location, history and claims.
  const objectEdit = within(article).getByRole('link', { name: '编辑这件实物的源稿' });
  const object = article.querySelector('.library-object')!;
  expect(object.lastElementChild).toBe(objectEdit);
  const timeline = object.querySelector('.timeline')!;
  expect(timeline.compareDocumentPosition(objectEdit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  navigate('/work/shen-yinmo-dakai-jia/');
  expect(screen.getByRole('link', { name: '编辑条目并提交' }).closest('.library-editrow')).not.toBeNull();
});

it('opens the reading room on calligraphers, without a works tab', () => {
  window.history.replaceState(null, '', '/library/');
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('书家');
  expect(screen.getByRole('link', { name: '书家' })).toHaveAttribute('aria-current', 'page');
  expect(screen.queryByRole('link', { name: '作品' })).toBeNull();
  expect(screen.getByRole('searchbox', { name: '搜索书家' })).toBeVisible();
  expect(screen.queryByRole('link', { name: '兰亭序' })).toBeNull();
  expect(screen.getByRole('link', { name: '颜真卿' })).toBeVisible();
});

it('prints a provenance date once when the recorded wording repeats the label', () => {
  window.history.replaceState(null, '', '/work/yan-qinli-bei/');
  render(<App />);
  const timeline = document.querySelector('.timeline');
  expect(timeline?.textContent?.match(/1922年10月/g)?.length).toBe(1);
  expect(timeline?.textContent).toContain('1928年三四月间');
});

it('shows no workflow status on a published work or witness', () => {
  window.history.replaceState(null, '', '/work/yan-qinli-bei/');
  render(<App />);
  const entry = screen.getByRole('article');
  expect(entry.textContent).not.toContain('已审核');
  expect(entry.textContent).not.toContain('草稿');
  expect(entry.textContent).not.toContain('审核说明');
  navigate('/object/yan-qinli-original-stele/');
  const detail = screen.getByRole('article');
  expect(detail.textContent).not.toContain('已审核');
  expect(detail.textContent).not.toContain('草稿');
  expect(detail.textContent).not.toContain('审核说明');
});

it('names the current edition on the library page', () => {
  window.history.replaceState(null, '', '/library/');
  render(<App />);
  const colophon = document.querySelector('.reading-colophon');
  expect(colophon?.textContent).toContain(version);
});

describe('empty reading-notes shelf', () => {
  it('invites a contribution and hides search, categories and view-all', () => {
    window.history.replaceState(null, '', '#/library/notes');
    const { container } = render(<App />);
    expect(screen.getByRole('link', { name: '读帖笔记' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('读帖笔记');
    expect(screen.getByRole('heading', { name: '读帖笔记暂未收录' })).toBeVisible();
    expect(screen.getByText(/经编辑核对后，这里会自动恢复列表/)).toBeVisible();
    expect(within(screen.getByRole('heading', { name: '读帖笔记暂未收录' }).parentElement!)
      .getByRole('link', { name: '补充资料' })).toHaveAttribute(
      'href', 'https://github.com/yang963852/beitie-atlas/issues/new?template=knowledge.yml');
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button', { name: '查看全部笔记' })).toBeNull();
    expect(container.querySelectorAll('.library-index--notes > li')).toHaveLength(0);
  });

  it('keeps the invitation readable in English', () => {
    window.history.replaceState(null, '', '#/library/notes');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Reading notes');
    expect(screen.getByRole('heading', { name: 'Reading notes are not being collected' })).toBeVisible();
    expect(within(screen.getByRole('heading', { name: 'Reading notes are not being collected' }).parentElement!)
      .getByRole('link', { name: 'Suggest a source' })).toBeVisible();
  });

  it('explains an old note address and offers a way back', () => {
    window.history.replaceState(null, '', '#/note/yan-qinli-story');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('这篇笔记已不在收录范围');
    expect(screen.getByText(/作品与书家的记录仍在/)).toBeVisible();
    expect(screen.getAllByRole('link', { name: /返回读帖/ })[0]).toHaveAttribute('href', '/library/');
    expect(screen.getAllByRole('link', { name: '补充资料' }).length).toBeGreaterThan(0);
  });
});

describe('returning to a catalogue visit', () => {
  it('keeps the search and the row after Back, and Forward opens the person again', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '颜真卿' } });
    fireEvent.click(screen.getByRole('link', { name: '颜真卿' }));
    navigate('/person/yan-zhenqing/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('颜真卿');

    navigate('/library/');
    expect(screen.getByRole('searchbox')).toHaveValue('颜真卿');
    expect(screen.getByRole('link', { name: '颜真卿' })).toHaveFocus();

    navigate('/person/yan-zhenqing/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('颜真卿');
  });

  it('keeps the keyboard on the row the reader left through the in-page return', () => {
    render(<App />);
    const row = screen.getByRole('link', { name: '颜真卿' });
    row.focus();
    fireEvent.click(row);
    navigate('/person/yan-zhenqing/');
    fireEvent.click(screen.getByRole('link', { name: /返回读帖/ }));
    navigate('/library/');

    expect(screen.getByRole('link', { name: '颜真卿' })).toHaveFocus();
  });

  it('starts a catalogue opened from another section without the old query', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '颜真卿' } });
    fireEvent.click(screen.getByRole('link', { name: '颜真卿' }));
    navigate('/person/yan-zhenqing/');
    navigate('/library/');
    expect(screen.getByRole('searchbox')).toHaveValue('颜真卿');

    navigate('#/about');
    navigate('/library/');
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('starts a newly opened document clean even after an earlier visit', () => {
    const first = render(<App />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '颜真卿' } });
    fireEvent.click(screen.getByRole('link', { name: '颜真卿' }));
    navigate('/person/yan-zhenqing/');
    navigate('/library/');
    expect(screen.getByRole('searchbox')).toHaveValue('颜真卿');

    first.unmount();
    render(<App />);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('offers a chronology return from a directly opened work', () => {
    window.history.replaceState(null, '', '/work/yan-qinli-bei/');
    render(<App />);
    const back = screen.getByRole('link', { name: /返回编年/ });
    expect(back).toHaveAttribute('href', '#catalogue');
    navigate('#catalogue');
    expect(document.querySelector('.atlas-card')).not.toBeNull();
  });

  it('names the searched column in the visible hint and the accessible name', () => {
    render(<App />);
    expect(screen.getByRole('searchbox', { name: '搜索书家' })).toBeVisible();
    navigate('#/library/people');
    expect(screen.getByRole('searchbox', { name: '搜索书家' })).toBeVisible();
    navigate('#/library/notes');
    expect(screen.queryByRole('searchbox')).toBeNull();
    navigate('#/library/people');
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByRole('searchbox', { name: 'Search calligraphers' })).toBeVisible();
  });
});

it('keeps works and removed notes out of the calligrapher index', () => {
  window.history.replaceState(null, '', '/library/');
  const { container } = render(<App />);
  expect(container.querySelector('a[href^="/work/"]')).toBeNull();
  expect(container.querySelector('a[href^="/note/"]')).toBeNull();
});

it('finds people inside the calligrapher catalogue', () => {
  window.history.replaceState(null, '', '#/library/people');
  render(<App />);
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '沈尹默' } });
  expect(screen.getByRole('link', { name: '沈尹默' })).toHaveAttribute('href', '/person/shen-yinmo/');
});

it('groups calligraphers by their recorded dynasty', () => {
  window.history.replaceState(null, '', '#/library/people');
  render(<App />);
  const tang = Array.from(document.querySelectorAll('.library-shelf')).find(
    (shelf) => shelf.querySelector('h2')?.textContent?.startsWith('唐'),
  ) as HTMLElement | undefined;
  expect(tang).toBeTruthy();
  expect(within(tang!).getByRole('link', { name: '颜真卿' })).toBeInTheDocument();
});
