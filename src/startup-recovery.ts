import { initialLocale, type Locale } from './i18n';
import { enStrings } from './i18n/en';
import { zhStrings } from './i18n/zh';

export interface StartupRecoveryOptions {
  locale?: Locale;
  /** Vite's deployment base, e.g. `/beitie-atlas/`. */
  baseUrl?: string;
  error?: unknown;
}

/** Join a Vite base path and a site-relative path without losing either slash. */
export function withBasePath(baseUrl: string, path: string): string {
  const base = baseUrl || '/';
  return (base.endsWith('/') ? base : base + '/') + path.replace(/^\/+/, '');
}

function buildBaseUrl(): string {
  const env = (import.meta as { env?: { BASE_URL?: string } }).env;
  return env?.BASE_URL ?? '/';
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

/**
 * A plain-DOM notice for a failure that happens before React can render.
 *
 * It never replaces `#root`: a prerendered page still carries its reading text,
 * and the reader can keep it while following a normal static link. Both actions
 * are anchors, so they stay reachable by keyboard and work without any further
 * script.
 */
export function startupRecoveryElement(options: StartupRecoveryOptions = {}): HTMLElement {
  const locale = options.locale ?? initialLocale();
  const strings = locale === 'en' ? enStrings : zhStrings;
  const baseUrl = options.baseUrl ?? buildBaseUrl();

  const notice = document.createElement('div');
  notice.className = 'startup-recovery';
  notice.setAttribute('role', 'alert');
  notice.tabIndex = -1;

  const title = document.createElement('p');
  title.className = 'startup-recovery__title';
  title.textContent = strings.startupTitle;

  const body = document.createElement('p');
  body.textContent = strings.startupBody;

  const actions = document.createElement('p');
  actions.className = 'startup-recovery__actions';

  const library = document.createElement('a');
  library.href = withBasePath(baseUrl, 'library/');
  library.textContent = strings.startupLibrary;

  const reload = document.createElement('a');
  reload.href = typeof window === 'undefined' ? withBasePath(baseUrl, '') : window.location.href;
  reload.textContent = strings.startupReload;

  actions.append(library, reload);
  notice.append(title, body, actions);

  if (options.error != null) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = strings.startupDetail;
    const message = document.createElement('p');
    message.className = 'mono';
    message.textContent = errorText(options.error);
    details.append(summary, message);
    notice.append(details);
  }
  return notice;
}

/** Show the notice once, ahead of `#root`, and move focus to it. */
export function showStartupFailure(error: unknown, options: Omit<StartupRecoveryOptions, 'error'> = {}): HTMLElement {
  const existing = document.getElementById('startup-recovery');
  if (existing) return existing;

  const notice = startupRecoveryElement({ ...options, error });
  notice.id = 'startup-recovery';
  const root = document.getElementById('root');
  if (root && root.parentNode === document.body) {
    document.body.insertBefore(notice, root);
  } else {
    document.body.prepend(notice);
  }
  notice.focus();
  return notice;
}
