import { useState } from 'react';
import { t } from '../i18n';
import { PageTitle } from '../PageTitle';
import { InFlight } from './InFlight';
import { OnGround } from './OnGround';
import { usePosition } from './position';

const VIEWS = ['inFlight', 'onGround'] as const;

export function EmergencyScreen() {
  const words = t().emergency;
  const { position, retry } = usePosition();
  const [view, setView] = useState<(typeof VIEWS)[number]>('inFlight');
  return (
    <>
      <PageTitle title={words.title}>{words.subtitle}</PageTitle>
      {/* Only on narrow screens; wide ones show both side by side. */}
      <div className="runways views" role="group" aria-label={words.title}>
        {VIEWS.map((name) => (
          <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)}>
            {words[name]}
          </button>
        ))}
      </div>
      <div className="columns">
        <InFlight position={position} active={view === 'inFlight'} />
        <OnGround position={position} retry={retry} active={view === 'onGround'} />
      </div>
    </>
  );
}
