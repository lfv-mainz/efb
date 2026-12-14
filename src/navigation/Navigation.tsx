import { useEffect, useState } from 'react';
import { t } from '../i18n';
import type { Route } from '../route';
import { Icon } from './Icon';

const TABS = [
  { screen: 'weather', href: '#/wetter' },
  { screen: 'airport', href: '#/flugplatz' },
  { screen: 'mb', href: '#/mb' },
  { screen: 'tl', href: '#/tl' },
] as const;

// Pages that do not fit beside each other on a phone. Wide screens show them as tabs too.
const REST = [
  { screen: 'perf', href: '#/leistung' },
  { screen: 'speeds', href: '#/speeds' },
  { screen: 'aircraft', href: '#/steckbrief' },
  { screen: 'contacts', href: '#/kontakte' },
  { screen: 'settings', href: '#/einstellungen' },
  { screen: 'info', href: '#/info' },
] as const;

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
      {TABS.map((tab) => (
        <Tab key={tab.screen} {...tab} route={route} onClick={close} />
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
