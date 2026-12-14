import { airport, contacts as data } from '../data';
import { fromData, t } from '../i18n';
import { Icon } from '../navigation/Icon';
import { MyPosition } from './MyPosition';
import type { Position } from './position';

const { calls, flightPlan } = data.emergency;
// In the order to inform them: rescue, accident bureau, flight information and search centre, club.
const club = airport.phones.filter((phone) => phone.emergency);
const ORDER = [...calls, ...flightPlan, ...club];

// Label and number: whoever has no signal here reads it out or dials it on another phone.
function CallButton({ call }: { call: (typeof ORDER)[number] }) {
  return (
    <a
      className="action wide"
      href={`tel:${call.number.replaceAll(/[ -]/g, '')}`}
      aria-label={t().call(fromData(call.label))}
    >
      <Icon name="phone" />
      <span>{fromData(call.label)}</span>
      <span className="dial">{call.number}</span>
    </a>
  );
}

export function OnGround({ position, retry, active }: { position: Position; retry: () => void; active: boolean }) {
  const words = t().emergency;
  return (
    <section className="view" aria-label={words.onGround} data-active={active || undefined}>
      <h2>{words.onGround}</h2>
      <MyPosition position={position} retry={retry}>
        <div className="buttons stacked">
          {ORDER.map((call) => (
            <CallButton key={call.number} call={call} />
          ))}
        </div>
        <p className="hint">{words.flightPlanNote}</p>
        <p className="hint">{words.reporting}</p>
      </MyPosition>
    </section>
  );
}
