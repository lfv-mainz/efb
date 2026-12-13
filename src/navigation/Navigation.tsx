import type { Route } from '../route';
import { Icon } from './Icon';

const TABS = [
  { screen: 'weather', href: '#/wetter', label: 'Wetter' },
  { screen: 'airport', href: '#/flugplatz', label: 'Flugplatz' },
  { screen: 'aircraft', href: '#/flugzeuge', label: 'Flugzeuge' },
  { screen: 'contacts', href: '#/kontakte', label: 'Kontakte' },
] as const;

export function Navigation({ route }: { route: Route }) {
  const current = route.screen === 'detail' ? 'aircraft' : route.screen;
  return (
    <nav>
      {TABS.map(({ screen, href, label }) => (
        <a key={screen} href={href} aria-current={current === screen ? 'page' : undefined}>
          <Icon name={screen} />
          {label}
        </a>
      ))}
    </nav>
  );
}
