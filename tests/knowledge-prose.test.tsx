import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KnowledgeProse } from '../src/components/KnowledgeProse';
import type { KnowledgeArticle } from '../src/domain/knowledge';
import { LocaleProvider } from '../src/i18n';

const fixture: KnowledgeArticle = {
  kind: 'works',
  id: 'prose-fixture',
  titleZh: '七段导读排版样例',
  titleEn: 'Seven-part guide fixture',
  state: 'reviewed',
  people: [],
  works: [],
  objects: [],
  sources: [],
  en: '',
  zh: `# 导读

## 中文

### 阅读提示

#### 01 概述

先读全文，再回到字例。

#### 02 历史与流传

> 待专业审读：此处保留待核判断。

#### 05 临习指南

1. 读原文
2. 对读字例
   - 注意行款
   - 保留疑问

#### 06 延伸学习

- 查阅馆方著录
- 对照相关作品`,
};

describe('KnowledgeProse seven-part guide markup', () => {
  it('renders semantic subheadings, review notices and ordered/unordered lists', () => {
    render(<LocaleProvider><KnowledgeProse guide={fixture} /></LocaleProvider>);

    const prose = document.querySelector<HTMLElement>('.knowledge-prose')!;
    expect(within(prose).getByRole('heading', { level: 2, name: '导读' })).toBeVisible();
    expect(within(prose).getByRole('heading', { level: 3, name: '阅读提示' })).toBeVisible();
    expect(within(prose).getByRole('heading', { level: 4, name: '01 概述' })).toBeVisible();
    expect(within(prose).getByRole('heading', { level: 4, name: '05 临习指南' })).toBeVisible();
    expect(within(prose).queryByRole('heading', { level: 1 })).not.toBeInTheDocument();

    const notice = within(prose).getByText('待专业审读：此处保留待核判断。').closest('blockquote');
    expect(notice).toBeVisible();
    expect(notice).toHaveTextContent('待专业审读：');

    const steps = prose.querySelector<HTMLOListElement>('ol')!;
    expect(steps).toBeVisible();
    expect(within(steps).getAllByRole('listitem')).toHaveLength(4);
    expect(within(steps).getAllByRole('listitem').map(item => item.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '读原文',
      '对读字例 注意行款 保留疑问',
      '注意行款',
      '保留疑问',
    ]);
    expect(steps.querySelector('ul')).toBeVisible();
    const resources = prose.querySelectorAll<HTMLUListElement>('ul')[1];
    expect(within(resources).getAllByRole('listitem').map(item => item.textContent)).toEqual([
      '查阅馆方著录',
      '对照相关作品',
    ]);
  });
});
