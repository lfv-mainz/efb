import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { readStored, writeStored } from '../storage';
import type { LoadingProfile } from '../../scripts/loading-schema';
import type { Weighed } from '../mb/calc';
import { IntoTitle } from '../aircraft/IntoTitle';
import { massesFromMb } from './fromMb';
import { OTHER } from './runway';
import type { Conditions, Masses } from './saved';
import { takeOverWeather } from './takeOverWeather';
import { TransferButton } from './TransferButton';

interface Props {
  registration: string;
  /** Undefined without a weighing: then there is no M&B to take masses from. */
  profile: LoadingProfile | undefined;
  weighed: Weighed | null;
  masses: Masses;
  onMasses: (patch: Partial<Masses>) => void;
  conditions: Conditions;
  onConditions: (patch: Partial<Conditions>) => void;
  titleAction: HTMLElement | null;
}

const stamp = (m: { takeoffKg: string; landingKg: string }) => `${m.takeoffKg}/${m.landingKg}`;

// The weather values as last taken over; while the fields still show them, they follow the weather.
export const WEATHER_KEY = 'efb.tl.fromWeather.v1';
const weatherStamp = (c: Conditions) => [c.windDirectionDeg, c.windKt, c.gustKt, c.tempC, c.qnhHpa].join('/');
const noWeather = (c: Conditions) => weatherStamp(c) === '////';

/** Masses follow M&B until the pilot types their own: empty, or still what was taken over. */
export const followsMb = (m: Masses) => (m.takeoffKg === '' && m.landingKg === '') || stamp(m) === m.fromMb;
/** Weather values follow the weather until the pilot types their own; never for another airfield. */
export const followsWeather = (c: Conditions, taken: string | null) =>
  c.runway !== OTHER && (noWeather(c) || weatherStamp(c) === taken);

// Fills the fields from M&B and from the weather, on request only.
export function Prefill({
  registration,
  profile,
  weighed,
  masses,
  onMasses,
  conditions,
  onConditions,
  titleAction,
}: Props) {
  const [empty, setEmpty] = useState(false);
  const [note, setNote] = useState('');
  const [refused, setRefused] = useState<string[]>([]);
  const found = profile && weighed ? massesFromMb(registration, profile, weighed) : null;
  const fromMb = found && 'takeoffKg' in found ? found : null;
  const rejected = found && 'problems' in found ? found.problems : null;
  const changed = masses.fromMb !== '' && (rejected !== null || (fromMb !== null && stamp(fromMb) !== masses.fromMb));

  // On opening the page: take over what has changed, as long as nothing was typed over it.
  const follow = followsMb(masses);
  const target = fromMb ? stamp(fromMb) : rejected ? '' : null;
  useEffect(() => {
    if (!follow || target === null || target === masses.fromMb) return;
    if (fromMb) onMasses({ ...fromMb, fromMb: target });
    // What M&B does not accept is not flown: no distances from it.
    else onMasses({ takeoffKg: '', landingKg: '', fromMb: '' });
  }, [follow, target]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (
      !followsWeather(
        conditions,
        readStored(WEATHER_KEY, (raw) => (typeof raw === 'string' ? raw : null)),
      )
    )
      return;
    let live = true;
    void takeOverWeather().then(({ patch, note: said }) => {
      if (!live || !patch.asOf || patch.asOf === conditions.asOf) return;
      const next = { ...conditions, ...patch };
      writeStored(WEATHER_KEY, weatherStamp(next));
      onConditions({ ...patch, runway: '' });
      setNote(said);
    });
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const takeMasses = () => {
    setEmpty(found === null);
    setRefused(rejected ?? []);
    if (fromMb) onMasses({ ...fromMb, fromMb: stamp(fromMb) });
  };
  const takeWeather = async () => {
    const { patch, note: said } = await takeOverWeather();
    writeStored(WEATHER_KEY, weatherStamp({ ...conditions, ...patch }));
    // New wind makes the choice between 07 and 25 open again; another airfield stays chosen.
    onConditions(conditions.runway === OTHER ? patch : { ...patch, runway: '' });
    setNote(said);
  };

  return (
    <>
      <IntoTitle into={titleAction}>
        <TransferButton
          icon="reload"
          label={profile ? t().tl.refresh : t().tl.copyWeather}
          onClick={() => {
            if (profile) takeMasses();
            void takeWeather();
          }}
        />
      </IntoTitle>
      {empty && <p className="hint">{t().tl.noLoading}</p>}
      {(refused.length > 0 || (follow && rejected)) && (
        <p className="notice">{t().tl.notTaken((rejected ?? refused).join(', '))}</p>
      )}
      {changed && <p className="notice">{t().tl.mbChanged}</p>}
      {conditions.runway === OTHER && <p className="notice">{t().tl.otherNotice}</p>}
      {note && <p className="hint">{note}</p>}
    </>
  );
}
