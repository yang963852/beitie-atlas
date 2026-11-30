import { afterEach, describe, expect, it } from 'vitest';
import { showStartupFailure, withBasePath } from '../src/startup-recovery';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('startup recovery', () => {
  it('joins the deployment base and a site path', () => {
    expect(withBasePath('/beitie-atlas/', 'library/')).toBe('/beitie-atlas/library/');
    expect(withBasePath('/beitie-atlas', '/library/')).toBe('/beitie-atlas/library/');
    expect(withBasePath('/', 'library/')).toBe('/library/');
  });

  it('keeps the prerendered body and offers keyboard links', () => {
    document.body.innerHTML = '<div id="root"><main><h1>颜勤礼碑</h1><p>正文保留。</p></main></div>';
    const prefilled = document.querySelector('#root')?.innerHTML;

    const notice = showStartupFailure(new Error('Failed to fetch dynamically imported module'), {
      locale: 'zh',
      baseUrl: '/beitie-atlas/',
    });

    expect(document.querySelector('#root')?.innerHTML).toBe(prefilled);
    expect(notice.getAttribute('role')).toBe('alert');
    expect(notice).toHaveFocus();
    expect(notice).toHaveTextContent('页面资源未能载入');
    expect(notice).toHaveTextContent('Failed to fetch dynamically imported module');

    const library = notice.querySelector('a') as HTMLAnchorElement;
    expect(library).toHaveTextContent('打开知识库');
    expect(library.getAttribute('href')).toBe('/beitie-atlas/library/');

    const reload = notice.querySelectorAll('a')[1] as HTMLAnchorElement;
    expect(reload).toHaveTextContent('重新载入此页');
    expect(reload.getAttribute('href')).toBe(window.location.href);
  });

  it('uses English copy when the reader chose English', () => {
    const notice = showStartupFailure(new Error('offline'), { locale: 'en', baseUrl: '/' });
    expect(notice).toHaveTextContent('A page resource could not be loaded');
    expect(notice).toHaveTextContent('Open the library');
    expect(notice.querySelectorAll('a')[0].getAttribute('href')).toBe('/library/');
  });

  it('shows only one notice when startup fails more than once', () => {
    const first = showStartupFailure(new Error('first'), { locale: 'zh', baseUrl: '/' });
    const second = showStartupFailure(new Error('second'), { locale: 'zh', baseUrl: '/' });
    expect(second).toBe(first);
    expect(document.querySelectorAll('.startup-recovery')).toHaveLength(1);
    expect(document.body).toHaveTextContent('first');
    expect(document.body).not.toHaveTextContent('second');
  });
});
