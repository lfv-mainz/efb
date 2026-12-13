import airport from '../generated/airport.json';
import data from '../generated/contacts.json';
import { fromData, t } from '../i18n';
import { Icon } from '../navigation/Icon';
import { MyPosition } from './MyPosition';
import type { Position } from './position';

const { calls, flightPlan } = data.emergency;
// In the order to inform them: rescue, accident bureau, flight information and search centre, club.
const club = airport.phones.filter((phone) => phone.label === 'Verein');
const ORDER = [...calls, ...flightPlan, ...club];

function CallButton({ call, wide }: { call: (typeof ORDER)[number]; wide: boolean }) {
  return (
    <a
      className={wide ? 'action wide' : 'action tile'}
      href={`tel:${call.number.replaceAll(/[ -]/g, '')}`}
      aria-label={t().call(fromData(call.label))}
      title={`${fromData(call.label)}: ${call.number}`}
    >
      <Icon name="phone" />
      <span>{fromData(wide ? call.label : call.short)}</span>
    </a>
  );
}

export function OnGround({ position, retry, active }: { position: Position; retry: () => void; active: boolean }) {
  const words = t().emergency;
  const [first, ...others] = ORDER;
  return (
    <section className="view" aria-label={words.onGround} data-active={active || undefined}>
      <h2>{words.onGround}</h2>
      <div className="buttons stacked">
        <CallButton call={first!} wide />
      </div>
      <MyPosition position={position} retry={retry} />
      <div className="buttons">
        {others.map((call) => (
          <CallButton key={call.number} call={call} wide={false} />
        ))}
      </div>
      <p className="hint">{words.flightPlanNote}</p>
    </section>
  );
}
