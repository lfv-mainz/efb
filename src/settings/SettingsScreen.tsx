import { PageTitle } from '../PageTitle';
import { chooseLanguage, chosenLanguage, type LanguageChoice } from '../i18n/language';
import { t } from '../i18n';
import { useState } from 'react';
import { chooseTheme, chosenTheme, type Theme } from '../preferences/theme';
import { Picker } from './Picker';
import { allAircraft, featuresOf } from '../aircraft/selection';
import stations from '../generated/stations.json';
import { useHidden } from '../useHidden';

interface Option {
  id: string;
  label: string;
  /** Small marks behind the label. */
  flags?: string[];
  /** Why there is nothing to show or hide. */
  unavailable?: string;
}

interface Props {
  title: string;
  storageKey: string;
  options: Option[];
}

function Choices({ title, storageKey, options }: Props) {
  const { hidden, toggle } = useHidden(storageKey);
  return (
    <section aria-label={title}>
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
                      {flag === 'Start/Ldg' ? t().nav.tl : flag === 'Leistung' ? t().nav.perf : flag}
                    </span>
                  ))}
                </span>
              </label>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SettingsScreen() {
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
      <Picker title={words.language} name="language" options={languages} value={choice} onChange={pickLanguage} />
      <Picker title={words.appearance} name="theme" options={themes} value={theme} onChange={pickTheme} />
      <Choices
        title={words.aircraft}
        storageKey="efb.hidden.v1"
        options={allAircraft.map((a) => {
          const flags = featuresOf(a);
          const unavailable = flags.length === 0 ? words.noData : undefined;
          return { id: a.registration, label: `${a.registration} ${a.type}`, flags, unavailable };
        })}
      />
      <Choices
        title={words.stations}
        storageKey="efb.hiddenStations.v1"
        options={stations.map((s) => ({ id: s.id, label: `${s.name} (${s.id})` }))}
      />
    </>
  );
}
