import { unitName } from '../fuelUnits';
import { day } from '../i18n/format';
import { t } from '../i18n';
import type { LoadingProfile } from '../../scripts/loading-schema';
import { ClearButton } from '../aircraft/ClearButton';
import { Remarks } from './Cautions';
import { calculate, type Weighed } from './calc';
import { Envelope } from './Envelope';
import { Results } from './Results';
import { emptyFor, useSavedInputs } from './savedInputs';
import { toLoading } from './toLoading';
import { SmallPrint } from '../SmallPrint';

// Only the fields this aircraft has a place for, with their labels.
const fieldsFor = (profile: LoadingProfile) => {
  const words = t().mb;
  const unit = unitName(profile.fuelUnit ?? 'l');
  const two = Boolean(profile.secondTank);
  const rear = profile.rearArmM !== undefined;
  return [
    { key: 'pilotKg', label: words.pilot, shown: true },
    { key: 'passengerKg', label: words.passenger, shown: true },
    { key: 'rearLeftKg', label: words.rearLeft, shown: rear },
    { key: 'rearRightKg', label: words.rearRight, shown: rear },
    { key: 'baggageKg', label: words.baggage(profile.maxBaggageKg), shown: true },
    { key: 'fuelL', label: two ? words.mainFuel : words.fuel(unit), shown: true },
    { key: 'fuel2L', label: words.secondFuel, shown: two },
    { key: 'taxiL', label: words.taxi(unit), shown: true },
    { key: 'tripL', label: words.trip(unit), shown: true },
  ] as const;
};

interface Props {
  registration: string;
  profile: LoadingProfile;
  weighed: Weighed & { date: string };
  titleAction: HTMLElement | null;
}

export function Calculator({ registration, profile, weighed, titleAction }: Props) {
  const [text, setText] = useSavedInputs(registration);
  const unit = profile.fuelUnit ?? 'l';
  const loading = toLoading(text, unit);
  const result = calculate(profile, weighed, loading);

  return (
    <div className="columns">
      <div>
        <div className="fields">
          {fieldsFor(profile)
            .filter((f) => f.shown)
            .map(({ key, label }) => (
              <label key={key}>
                {label}
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={text[key]}
                  onChange={(event) => setText({ ...text, [key]: event.target.value })}
                />
              </label>
            ))}
        </div>
        <ClearButton into={titleAction} onClear={() => setText(emptyFor(registration))} />
      </div>
      <div>
        <Results result={result} hasPilot={loading.pilotKg > 0} weighed={weighed} />
        <Envelope profile={profile} weighed={weighed} result={result} />
        <SmallPrint>
          <p className="hint">{t().mb.note(profile.source, day(weighed.date))}</p>
        </SmallPrint>
        <Remarks profile={profile} />
      </div>
    </div>
  );
}
