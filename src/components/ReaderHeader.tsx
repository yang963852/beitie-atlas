import { contentHref } from '../domain/route';
import { useLocale } from '../i18n';
import { LocaleSwitch } from './LocaleSwitch';

export type SiteSection = 'catalogue' | 'collections' | 'library' | 'about' | 'join';

/**
 * The one masthead for every view: the seal brand, the language switch and
 * the section nav. `active` marks the current section; a route that does not
 * belong to one section (a loading fallback) omits it. The styles live in
 * the shared stylesheet so the entry chunk does not pull a route CSS file.
 */
export function ReaderHeader({ active }: { active?: SiteSection }) {
  const { locale, strings } = useLocale();
  const zh = locale === 'zh';
  return <>
    <header className="atlas-mast">
      <a href={import.meta.env.BASE_URL} className="atlas-brand">
        <span className="atlas-seal" aria-hidden="true">碑</span>
        {strings.siteTitleZh}
        <small lang="en">Between Steles</small>
      </a>
      <LocaleSwitch />
    </header>
    <nav className="reader-sections" aria-label={strings.sectionsLabel}>
      <a href={contentHref({ type: 'collections' })} aria-current={active === 'collections' ? 'page' : undefined}>{zh ? '访碑' : 'Atlas'}</a>
      <a href={contentHref({ type: 'catalogue' })} aria-current={active === 'catalogue' ? 'page' : undefined}>{zh ? '编年' : 'Chronology'}</a>
      <a href={contentHref({ type: 'library' })} aria-current={active === 'library' ? 'page' : undefined}>{zh ? '读帖' : 'Reading room'}</a>
      <a href={contentHref({ type: 'about' })} aria-current={active === 'about' ? 'page' : undefined}>{strings.navAbout}</a>
      <a href={contentHref({ type: 'join' })} aria-current={active === 'join' ? 'page' : undefined}>{strings.navJoin}</a>
    </nav>
  </>;
}
