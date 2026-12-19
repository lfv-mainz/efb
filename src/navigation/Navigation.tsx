import { useEffect, useState } from 'react';
import { t } from '../i18n';
import type { Route } from '../route';
import { Icon } from './Icon';
import { groupOf, hrefOf } from './groups';

// Main entries; the pages of a group are tabs at the top of the page.
const TABS = [
  { id: 'briefing', icon: 'weather', group: 'briefing' },
  { id: 'flight', icon: 'form', group: 'flight' },
  { id: 'aircraft', icon: 'aircraft', screen: 'aircraft', href: '#/steckbrief' },
  { id: 'contacts', icon: 'contacts', screen: 'contacts', href: '#/kontakte' },
] as const;

const REST = [
  { screen: 'export', href: '#/export' },
  { screen: 'settings', href: '#/einstellungen' },
  { screen: 'info', href: '#/info' },
] as const;

function Entry({ entry, route, onClick }: { entry: (typeof TABS)[number]; route: Route; onClick: () => void }) {
  const here = 'group' in entry ? groupOf(route.screen) === entry.group : route.screen === entry.screen;
  const href = 'group' in entry ? hrefOf(entry.group) : entry.href;
  return (
    <a href={href} aria-current={here ? 'page' : undefined} onClick={onClick}>
      <Icon name={entry.icon} />
      {t().nav[entry.id]}
    </a>
  );
}

function Tab({
  screen,
  href,
  route,
  onClick,
}: {
  screen: keyof ReturnType<typeof t>['nav'] & Route['screen'];
  href: string;
  route: Route;
  onClick?: () => void;
}) {
  return (
    <a href={href} aria-current={route.screen === screen ? 'page' : undefined} onClick={onClick}>
      <Icon name={screen} />
      {t().nav[screen]}
    </a>
  );
}

export function Navigation({ route }: { route: Route }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const inside = REST.some((tab) => tab.screen === route.screen);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', close);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', close);
    };
  }, [open]);

  return (
    <nav>
      {TABS.map((entry) => (
        <Entry key={entry.id} entry={entry} route={route} onClick={close} />
      ))}
      <button
        type="button"
        className="more"
        aria-expanded={open}
        aria-current={inside || undefined}
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" />
        {t().nav.more}
      </button>
      <div className="rest" data-open={open || undefined}>
        {REST.map((tab) => (
          <Tab key={tab.screen} {...tab} route={route} onClick={close} />
        ))}
      </div>
    </nav>
  );
}
