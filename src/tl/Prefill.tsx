import { t } from '../i18n';
import { useState } from 'react';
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

  const takeMasses = () => {
    setEmpty(found === null);
    setRefused(rejected ?? []);
    if (fromMb) onMasses({ ...fromMb, fromMb: stamp(fromMb) });
  };
  const takeWeather = async () => {
    const { patch, note: said } = await takeOverWeather();
    // New wind makes the choice between 07 and 25 open again; another airfield stays chosen.
    onConditions(conditions.runway === OTHER ? patch : { ...patch, runway: '' });
    setNote(said);
  };

  return (
    <>
      <IntoTitle into={titleAction}>
        {profile && <TransferButton icon="mb" short={t().tl.copyMbShort} title={t().tl.copyMb} onClick={takeMasses} />}
        <TransferButton
          icon="weather"
          short={t().tl.copyWeatherShort}
          title={t().tl.copyWeather}
          onClick={() => void takeWeather()}
        />
      </IntoTitle>
      {empty && <p className="hint">{t().tl.noLoading}</p>}
      {refused.length > 0 && <p className="notice">{t().tl.notTaken(refused.join(', '))}</p>}
      {changed && <p className="notice">{t().tl.mbChanged}</p>}
      {conditions.runway === OTHER && <p className="notice">{t().tl.otherNotice}</p>}
      {note && <p className="hint">{note}</p>}
    </>
  );
}
