import { ButtonLink } from '../ButtonLink';
import { airport } from '../data';
import { t } from '../i18n';
import { language } from '../i18n/language';

/** Flying without a tower: long to read, so each part opens on a tap. */
export function Fob() {
  const lang = language();
  const words = t().airport;
  return (
    <section aria-label={words.fob}>
      <h2>{words.fob}</h2>
      {airport.fob.map(({ title, items, source, url }) => (
        <details key={title.de} className="rules">
          <summary>{title[lang]}</summary>
          <ul>
            {items.map((item) => (
              <li key={item.de}>{item[lang]}</li>
            ))}
          </ul>
          <p className="hint">{source[lang]}</p>
          {url && <ButtonLink href={url} icon="globe" short="edfz.de" title={words.fobRules} wide />}
        </details>
      ))}
    </section>
  );
}
