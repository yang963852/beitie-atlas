import { fireEvent, waitFor, render, screen, within } from '@testing-library/react';
import { beforeAll, expect, it } from 'vitest';
import App from '../src/App';
import { hasDirectSurvivingObject } from '../src/components/AtlasTimeline';
import { warmRoutes } from './warm-routes';

beforeAll(async () => {
  await warmRoutes(['timeline', 'collections']);
}, 120000);

function visit(hash: string) {
  window.history.replaceState(null, '', hash);
  render(<App />);
}

it('keeps only works with a directly linked surviving object', () => {
  visit('#catalogue');
  const cards = Array.from(document.querySelectorAll<HTMLAnchorElement>('.atlas-card'));
  expect(cards).toHaveLength(183);
  expect(cards.slice(-3).map(card => card.hash)).toEqual([
    '#/folio/wuchangshuo-lin-shiguwen', '#/folio/yu-couplet', '#/folio/zhao-puchu-shen-colophon',
  ]);
  expect(cards.at(-2)).toHaveTextContent('草书五言联');
  expect(cards.at(-1)).toHaveTextContent('行书跋沈尹默论书札卷');
  for (const id of ['hejie-biao', 'jian-jizhi-biao', 'deng-shiru-baishicaotangji', 'shen-yinmo-dakai-jia']) {
    expect(document.querySelector(`.atlas-card[href="#/folio/${id}"]`)).toBeNull();
  }
  expect(screen.getByText(/收录作品/).parentElement).toHaveTextContent('183');
});

it('qualifies a lost stele through a documented late rubbing', () => {
  // Maintainer-confirmed case: the stone is lost, and one Republican-era
  // rubbing has a collection record and is documented as preserving strokes
  // lost after damage. The fixture keeps those facts in the object, not in a
  // title or date heuristic; only direct attribution and survival count.
  const republicanRubbing = {
    workId: 'fixture-lost-stele',
    survivalStatus: 'surviving' as const,
    objectType: 'rubbing' as const,
    productionDate: { kind: 'year' as const, startYear: 1947 },
  };
  expect(hasDirectSurvivingObject('fixture-lost-stele', [republicanRubbing])).toBe(true);
  expect(hasDirectSurvivingObject('fixture-lost-stele', [{ ...republicanRubbing, workId: 'another-work' }])).toBe(false);
  expect(hasDirectSurvivingObject('fixture-lost-stele', [{ ...republicanRubbing, survivalStatus: 'unknown' as const }])).toBe(false);
});

it('explains a work with no direct witness and points to its independent record', () => {
  visit('#/folio/shen-yinmo-dakai-jia');
  const notice = screen.getByRole('status');
  expect(notice).toHaveTextContent('甲种本大楷习字帖');
  expect(notice).toHaveTextContent(/没有可直接归属的实物/);
  expect(within(notice).getByRole('link', { name: '阅读独立作品档案' }))
    .toHaveAttribute('href', '/work/shen-yinmo-dakai-jia/');
  expect(document.querySelector('.folio')).toBeNull();
});

it('keeps a work with an unresolved witness out and says why', () => {
  visit('#/folio/deng-shiru-baishicaotangji');
  const notice = screen.getByRole('status');
  expect(notice).toHaveTextContent('白氏草堂记');
  expect(notice).toHaveTextContent(/存世状态仍待考/);
  expect(within(notice).getByRole('link', { name: '阅读独立作品档案' }))
    .toHaveAttribute('href', '/work/deng-shiru-baishicaotangji/');
});

it('returns from an excluded work’s witness to the work record', () => {
  visit('#/transmission/deng-baishicaotangji-six-panels');
  expect(screen.getByRole('link', { name: '← 返回作品档案' }))
    .toHaveAttribute('href', '/work/deng-shiru-baishicaotangji/');
});

it('lays the focused slip on the reading desk and links to its folio', () => {
  visit('#catalogue');
  const desk = screen.getByRole('region', { name: '案头' });
  const cards = Array.from(document.querySelectorAll<HTMLAnchorElement>('.atlas-card'));
  expect(within(desk).getByRole('link')).toHaveAttribute('href', cards[0].getAttribute('href'));

  const later = cards[30];
  fireEvent.focus(later);
  const link = within(desk).getByRole('link');
  expect(link).toHaveAttribute('href', later.getAttribute('href'));
  expect(link).toHaveTextContent(within(later).getByRole('heading', { level: 3 }).textContent!);
});

it('keeps the rubbing’s transmission separate from the original stone on a direct map link', () => {
  visit('#/transmission/dpm-rubbing-xin00045406');
  const page = screen.getByRole('main');
  expect(within(page).getByRole('heading',{level:1})).toHaveTextContent('民国拓本');
  expect(within(page).getByText(/所引资料尚未记下这件实物/)).toBeVisible();
  expect(within(page).queryByText(/在地下数米处发现此石/)).not.toBeInTheDocument();
});

it('opens the extant map directly with a witness type selector', () => {
  visit('#/collections');
  expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('访碑');
  expect(screen.getByRole('combobox', {name: '实物类型'})).toContainElement(screen.getByRole('option', {name: '拓本'}));
  expect(screen.getByRole('group', {name: '本图点位'})).toBeVisible();
});

it('filters surviving witnesses by province and lists their titles', () => {
  visit('#/collections');
  const provinces = screen.getByRole('group', { name: '按省份筛选' });
  fireEvent.click(within(provinces).getByRole('button', { name: /^陕西/ }));

  const panel = screen.getByRole('complementary', { name: '按省份浏览' });
  expect(within(panel).getByRole('button', { name: /颜勤礼碑（原石）/ })).toBeVisible();
  expect(within(panel).queryByRole('button', { name: /伯远帖/ })).not.toBeInTheDocument();

  fireEvent.click(within(provinces).getByRole('button', { name: /^全部/ }));
  expect(within(panel).queryByRole('button', { name: /颜勤礼碑（原石）/ })).not.toBeInTheDocument();
});

it('shows the coordinate caveat for a representative map point', () => {
  visit('#/collections');
  expect(screen.getByText(/以北海公园（维基数据 Q133650）作代表点/)).toBeVisible();
});

it('keeps a province place without coordinates readable and marks it not mapped', () => {
  visit('#/collections');
  const provinces = screen.getByRole('group', { name: '按省份筛选' });
  fireEvent.click(within(provinces).getByRole('button', { name: /^陕西/ }));

  const panel = screen.getByRole('complementary', { name: '按省份浏览' });
  expect(within(panel).getByText('汉中市博物馆')).toBeVisible();
  expect(within(panel).getByText('石门颂（摩崖）')).toBeVisible();
  expect(within(panel).getByText('石门铭（摩崖）')).toBeVisible();
  expect(within(panel).getAllByText('未上图').length).toBeGreaterThan(0);
});

it('restores the selected province after reading a witness', async () => {
  visit('#/collections');
  const provinces = screen.getByRole('group', { name: '按省份筛选' });
  const shaanxi = within(provinces).getByRole('button', { name: /^陕西/ });
  fireEvent.click(shaanxi);

  const panel = screen.getByRole('complementary', { name: '按省份浏览' });
  fireEvent.click(within(panel).getByRole('button', { name: /颜勤礼碑（原石）/ }));
  await waitFor(() => expect(screen.queryByRole('group', { name: '按省份筛选' })).toBeNull());

  window.history.back();
  await waitFor(() => {
    const restored = within(screen.getByRole('group', { name: '按省份筛选' }))
      .getByRole('button', { name: /^陕西/ });
    expect(restored).toHaveAttribute('aria-pressed', 'true');
  });
});

it('restores the collection filter and open place after reading a witness', async () => {
  visit('#/collections');
  const filter = () => screen.getByRole('combobox', { name: '实物类型' });
  fireEvent.change(filter(), { target: { value: 'original-stele' } });
  const index = () => screen.getByRole('group', { name: '本图点位' });
  const place = within(index()).getAllByRole('button')[0];
  const label = place.textContent!;
  fireEvent.click(place);
  fireEvent.click(document.querySelector<HTMLButtonElement>('.place-card__list button')!);
  await waitFor(() => expect(screen.queryByRole('combobox', { name: '实物类型' })).toBeNull());
  window.history.back();
  await waitFor(() => expect(filter()).toHaveValue('original-stele'));
  await waitFor(() => {
    const restored = within(index()).getAllByRole('button').find(b => b.textContent === label);
    expect(restored).toHaveAttribute('aria-pressed', 'true');
  });
});

it('shows the editorial inference alongside both colophon dates on transmission links', () => {
  visit('#/transmission/witness-jizhi');
  const page = screen.getByRole('main');
  expect(page).toHaveTextContent('1282');
  expect(page).toHaveTextContent('1283');
  expect(page).toHaveTextContent('编辑推定');
});
