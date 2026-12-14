import { t } from '../i18n';
import { useEffect, useRef } from 'react';
import type { Aircraft } from '../data';

interface Props {
  screen: 'mb' | 'tl' | 'leistung' | 'speeds' | 'steckbrief';
  listed: Aircraft[];
  current: string;
}

export function AircraftChips({ screen, listed, current }: Props) {
  const chosen = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    // Twelve aircraft do not fit on a phone; bring the chosen one into view.
    chosen.current?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
  }, [current]);

  return (
    <nav className="chips" aria-label={t().aircraft.nav}>
      {listed.map((a) => (
        <a
          key={a.registration}
          ref={a.registration === current ? chosen : undefined}
          href={`#/${screen}/${a.registration}`}
          aria-current={a.registration === current ? 'page' : undefined}
        >
          {a.registration}
        </a>
      ))}
    </nav>
  );
}
