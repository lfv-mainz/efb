import { day } from '../i18n/format';
import { t } from '../i18n';
import type { LoadingProfile } from '../../scripts/loading-schema';
import { Icon } from '../navigation/Icon';
import { calculate, type Weighed } from './calc';
import { Envelope } from './Envelope';
import { Results } from './Results';
import { EMPTY, useSavedInputs } from './savedInputs';
import { toLoading } from './toLoading';

const FIELDS = [
  { key: 'pilotKg', label: 'pilot' },
  { key: 'passengerKg', label: 'passenger' },
  { key: 'baggageKg', label: 'baggage' },
  { key: 'fuelL', label: 'fuel' },
  { key: 'tripL', label: 'trip' },
] as const;

interface Props {
  registration: string;
  profile: LoadingProfile;
  weighed: Weighed & { date: string };
}

export function Calculator({ registration, profile, weighed }: Props) {
  const [text, setText] = useSavedInputs(registration);
  const loading = toLoading(text);
  const result = calculate(profile, weighed, loading);

  return (
    <div className="columns">
      <div>
        <div className="fields">
          {FIELDS.map(({ key, label }) => (
            <label key={key}>
              {t().mb[label]}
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
        <p className="hint">{t().mb.note(profile.source, day(weighed.date))}</p>
      </div>
    </div>
  );
}
