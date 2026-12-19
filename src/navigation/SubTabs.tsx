import { useEffect } from 'react';
import { t } from '../i18n';
import type { Route } from '../route';
import { GROUPS, groupOf, rememberPage } from './groups';

/** The pages of the open group side by side, at the top of the page. */
export function SubTabs({ route }: { route: Route }) {
  const group = groupOf(route.screen);
  useEffect(() => rememberPage(route.screen), [route.screen]);
  if (!group) return null;
  return (
    <nav className="subtabs" aria-label={t().nav[group]}>
      {GROUPS[group].map((page) => (
        <a key={page.screen} href={page.href} aria-current={page.screen === route.screen ? 'page' : undefined}>
          {t().nav[page.screen]}
        </a>
      ))}
    </nav>
  );
}
