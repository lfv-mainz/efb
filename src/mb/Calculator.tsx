import { unitName } from '../fuelUnits';
import { day } from '../i18n/format';
import { t } from '../i18n';
import type { LoadingProfile } from '../../scripts/loading-schema';
import { Icon } from '../navigation/Icon';
import { Remarks } from './Cautions';
import { calculate, type Weighed } from './calc';
import { Envelope } from './Envelope';
import { Results } from './Results';
import { EMPTY, useSavedInputs } from './savedInputs';
import { toLoading } from './toLoading';

// Only the fields this aircraft has a place for.
const fieldsFor = (profile: LoadingProfile) => {
  const two = Boolean(profile.secondTank);
  return [
    { key: 'pilotKg', label: 'pilot', shown: true },
    { key: 'passengerKg', label: 'passenger', shown: true },
    { key: 'rearLeftKg', label: 'rearLeft', shown: profile.rearArmM !== undefined },
    { key: 'rearRightKg', label: 'rearRight', shown: profile.rearArmM !== undefined },
    { key: 'baggageKg', label: 'baggage', shown: true },
    { key: 'fuelL', label: two ? 'mainFuel' : 'fuel', shown: true },
    { key: 'fuel2L', label: 'secondFuel', shown: two },
    { key: 'tripL', label: 'trip', shown: true },
  ] as const;
};

type PlainLabel = 'pilot' | 'passenger' | 'rearLeft' | 'rearRight' | 'baggage' | 'mainFuel' | 'secondFuel';

interface Props {
  registration: string;
  profile: LoadingProfile;
  weighed: Weighed & { date: string };
}

export function Calculator({ registration, profile, weighed }: Props) {
  const [text, setText] = useSavedInputs(registration);
  const unit = profile.fuelUnit ?? 'l';
  const loading = toLoading(text, unit);
  const result = calculate(profile, weighed, loading);

  return (
    <div className="columns">
      <div>
        <div className="fields">
          {fieldsFor(profile).filter((f) => f.shown).map(({ key, label }) => (
            <label key={key}>
              {key === 'fuelL' && !profile.secondTank ? t().mb.fuel(unitName(unit)) : key === 'tripL' ? t().mb.trip(unitName(unit)) : t().mb[label as PlainLabel]}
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
        <div className="buttons">
          <button
            type="button"
            className="action tile"
            onClick={() => setText(EMPTY)}
            aria-label={t().mb.clear}
            title={t().mb.clear}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>
      <div>
        <Results result={result} hasPilot={loading.pilotKg > 0} weighed={weighed} />
        <Envelope profile={profile} weighed={weighed} result={result} />
        <p className="hint">{profile.emptyFromClubSheet
            ? t().mb.noteUnweighed(profile.source, day(weighed.date))
            : t().mb.note(profile.source, day(weighed.date))}</p>
        <Remarks profile={profile} />
      </div>
    </div>
  );
}
