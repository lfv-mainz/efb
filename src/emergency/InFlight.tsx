import { contacts as data } from '../data';
import { fromData, t } from '../i18n';
import { useOwnAircraft } from './ownAircraft';
import { LightSignals } from './LightSignals';
import type { Position } from './position';
import { fromAirfield } from './Surroundings';

/** The distress call written out, so it only has to be read. */
function Mayday({ position }: { position: Position }) {
  const words = t().emergency;
  const aircraft = useOwnAircraft();
  const where =
    position.state === 'found' && !position.stale
      ? fromAirfield(position.latitude, position.longitude)
      : words.fillPosition;
  const callsign = aircraft ? `${aircraft.registration}, ${aircraft.icaoType}` : words.fillCallsign;
  // The pilot fills in what starts with an ellipsis.
  const lines = [words.fillStation, callsign, words.fillNature, where, words.fillHeight, words.fillPersons];
  return (
    <>
      <p className="mayday">{words.mayday}</p>
      <ul className="script">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="hint">{words.urgency}</p>
    </>
  );
}

export function InFlight({ position, active }: { position: Position; active: boolean }) {
  const words = t().emergency;
  return (
    <section className="view" aria-label={words.inFlight} data-active={active || undefined}>
      <h2>{words.inFlight}</h2>
      <dl className="readings">
        {data.emergency.codes.map((code) => (
          <div key={code.label}>
            <dt>{fromData(code.label)}</dt>
            <dd>{code.value}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">{words.frequencyFirst}</p>
      <Mayday position={position} />
      <LightSignals />
    </section>
  );
}
