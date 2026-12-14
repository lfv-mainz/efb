import { PageTitle } from '../PageTitle';
import { UpdateCheck } from './UpdateCheck';
import { chooseLanguage, chosenLanguage, type LanguageChoice } from '../i18n/language';
import { t } from '../i18n';
import { useState } from 'react';
import { useAddressConsent } from '../emergency/addressConsent';
import { chooseTheme, chosenTheme, type Theme } from '../preferences/theme';
import { Picker } from './Picker';
import { allAircraft, featuresOf, type Feature } from '../aircraft/selection';
import { stations, type Aircraft } from '../data';
import { useHidden } from '../useHidden';

interface Option {
  id: string;
  label: string;
  /** Small marks behind the label. */
  flags?: Feature[];
  /** Why there is nothing to show or hide. */
  unavailable?: string;
}

interface Group {
  title: string;
  options: Option[];
}

interface Props {
  storageKey: string;
  /** One section each. What is hidden is stored together, so they share one state. */
  groups: Group[];
}

function Choices({ storageKey, groups }: Props) {
  const { hidden, toggle } = useHidden(storageKey);
  return groups.map(({ title, options }) => (
    <section key={title} aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {options.map(({ id, label, flags = [], unavailable }) => (
          <li key={id}>
            {unavailable ? (
              <p className="row plain">
                {label}
                <span className="flags hint">{unavailable}</span>
              </p>
            ) : (
              <label className="row">
                <input type="checkbox" checked={!hidden.includes(id)} onChange={() => toggle(id)} />
                {label}
                <span className="flags">
                  {flags.map((flag) => (
                    <span key={flag} className="flag">
                      {t().nav[flag]}
                    </span>
                  ))}
                </span>
              </label>
            )}
          </li>
        ))}
      </ul>
    </section>
  ));
}

const aircraftOptions = (category: Aircraft['category']): Option[] =>
  allAircraft
    .filter((a) => a.category === category)
    .map((a) => {
      const flags = featuresOf(a);
      const unavailable = flags.length === 0 ? t().settings.noData : undefined;
      return { id: a.registration, label: `${a.registration} ${a.type}`, flags, unavailable };
    });

export function SettingsScreen() {
  const [addressAllowed, setAddressAllowed] = useAddressConsent();
  const [theme, setTheme] = useState(chosenTheme);
  const [choice, setChoice] = useState(chosenLanguage);
  const words = t().settings;
  const themes = [
    { value: 'system', label: words.device },
    { value: 'light', label: words.light },
    { value: 'dark', label: words.dark },
  ] as const;
  // Each language by its own name, so it can be found from the other one.
  const languages = [
    { value: 'system', label: words.device },
    { value: 'de', label: 'Deutsch' },
    { value: 'en', label: 'English' },
  ] as const;
  const pickLanguage = (next: LanguageChoice) => {
    chooseLanguage(next);
    setChoice(next);
  };
  const pickTheme = (next: Theme) => {
    chooseTheme(next);
    setTheme(next);
  };
  return (
    <>
      <PageTitle title={words.title}>{words.local}</PageTitle>
      <div className="split">
        <div>
          <Picker title={words.language} name="language" options={languages} value={choice} onChange={pickLanguage} />
          <Picker title={words.appearance} name="theme" options={themes} value={theme} onChange={pickTheme} />
          <section aria-label={words.privacy}>
            <h2>{words.privacy}</h2>
            <label className="row">
              <input
                type="checkbox"
                checked={addressAllowed}
                onChange={(event) => setAddressAllowed(event.target.checked)}
              />
              {words.addressLookup}
            </label>
          </section>
          <Choices
            storageKey="efb.hiddenStations.v1"
            groups={[
              { title: words.stations, options: stations.map((s) => ({ id: s.id, label: `${s.name} (${s.id})` })) },
            ]}
          />
          <UpdateCheck />
        </div>
        <div>
          <Choices
            storageKey="efb.hidden.v1"
            groups={[
              { title: words.planes, options: aircraftOptions('motor') },
              { title: words.microlights, options: aircraftOptions('ul') },
            ]}
          />
        </div>
      </div>
    </>
  );
}
