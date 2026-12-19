import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { Icon } from '../navigation/Icon';
import type { Route } from '../route';
import { chooseAircraft, featuresOf, useAircraft, type Feature } from './selection';

// What each page needs of an aircraft; the list marks the ones without it.
const NEEDS: Partial<Record<Route['screen'], Feature>> = {
  mb: 'mb',
  tl: 'tl',
  perf: 'perf',
  sheet: 'mb',
  aircraft: 'speeds',
};

/** After a choice, an address that names the old aircraft names the new one. */
function followInAddress(registration: string) {
  const [, section, named] = window.location.hash.split('/');
  if (section && named) window.location.replace(`#/${section}/${registration}`);
}

function Picker({ current, feature, onDone }: { current: string; feature?: Feature; onDone: () => void }) {
  const words = t().aircraft;
  const { listed } = useAircraft();
  const categories = [...new Set(listed.map((a) => a.category))];
  const pick = (registration: string) => {
    chooseAircraft(registration);
    followInAddress(registration);
    onDone();
  };
  return (
    <div className="aircraft-picker" role="dialog" aria-label={words.choose}>
      {categories.map((category) => (
        <section key={category}>
          <h2>{words.categories[category]}</h2>
          <ul>
            {listed
              .filter((a) => a.category === category)
              .map((a) => (
                <li key={a.registration}>
                  <button
                    type="button"
                    aria-current={a.registration === current || undefined}
                    onClick={() => pick(a.registration)}
                  >
                    <strong>{a.registration}</strong>
                    <span>{a.type}</span>
                    {feature && !featuresOf(a).includes(feature) && <em>{words.noData}</em>}
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The aircraft of the whole app, under the title on every page, and the place to change it. */
export function AircraftStrip({ route }: { route: Route }) {
  const named = 'registration' in route ? route.registration : undefined;
  const { aircraft } = useAircraft(named);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const words = t().aircraft;

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    const onPointer = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) close();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', close);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', close);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div className="aircraft-strip" ref={box}>
      <button
        type="button"
        className="aircraft-switch"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={aircraft ? words.current(aircraft.registration, aircraft.type) : words.choose}
        onClick={() => setOpen(!open)}
      >
        <Icon name="aircraft" />
        {aircraft ? (
          <>
            <strong>{aircraft.registration}</strong>
            <span>{aircraft.type}</span>
          </>
        ) : (
          <span>{words.choose}</span>
        )}
        <Icon name="chevron" />
      </button>
      {open && (
        <Picker current={aircraft?.registration ?? ''} feature={NEEDS[route.screen]} onDone={() => setOpen(false)} />
      )}
    </div>
  );
}
