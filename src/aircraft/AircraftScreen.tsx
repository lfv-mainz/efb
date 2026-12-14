import { useHidden } from '../useHidden';
import { ButtonLink } from '../ButtonLink';
import type { Aircraft } from '../data';
import { t } from '../i18n';
import { day, number } from '../i18n/format';
import { language } from '../i18n/language';
import { Icon } from '../navigation/Icon';
import { PageTitle } from '../PageTitle';
import { AircraftChips } from './AircraftChips';
import { allAircraft, featuresOf, pickedAircraft } from './selection';

const PAGES = { mb: 'mb', tl: 'tl', perf: 'leistung', speeds: 'speeds' } as const;
// Masses and arms as the weighing report prints them.
const exact = (value: number) => number(value, { maximumFractionDigits: 3 });

/** What is known about an aircraft; a line for which there is nothing is left out. */
function factsOf(aircraft: Aircraft): [string, string][] {
  const { category, pate, weighing } = aircraft;
  const words = t().aircraft;
  const facts: [string, string | null | undefined][] = [
    [words.category, words.categories[category]],
    [words.engine, aircraft.engine],
    [words.fuel, aircraft.fuel],
    [words.oil, aircraft.oil],
    [words.pate, pate],
    [words.weighed, weighing && day(weighing.date)],
    [words.emptyMass, weighing && `${exact(weighing.emptyMassKg)} kg`],
    [words.emptyArm, weighing && `${exact(weighing.armM)} m`],
    [words.maxTakeoff, weighing && `${exact(weighing.maxTakeoffKg)} kg`],
  ];
  return facts.filter((fact): fact is [string, string] => Boolean(fact[1]));
}

function Details({ aircraft }: { aircraft: Aircraft }) {
  const words = t().aircraft;
  const { registration, documentsUrl, websiteUrl } = aircraft;
  return (
    <div className="columns">
      <div>
        <dl className="facts">
          {factsOf(aircraft).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {aircraft.servicingNotes?.map((note) => (
          <p key={note.de} className="notice">
            {note[language()]}
          </p>
        ))}
      </div>
      <div>
        <div className="buttons">
          {documentsUrl && (
            <ButtonLink href={documentsUrl} icon="folder" short={words.documents} title={words.documents} />
          )}
          {websiteUrl && <ButtonLink href={websiteUrl} icon="globe" short={words.website} title={words.website} />}
          {featuresOf(aircraft).map((feature) => (
            <a key={feature} className="action tile" href={`#/${PAGES[feature]}/${registration}`}>
              <Icon name={feature} />
              <span>{t().nav[feature]}</span>
            </a>
          ))}
        </div>
        {documentsUrl && <p className="hint">{words.documentsNote}</p>}
      </div>
    </div>
  );
}

/** Only looks things up: unlike the calculators it does not remember the aircraft, because the
 * emergency page takes the callsign from the one remembered. */
export function AircraftScreen({ registration }: { registration?: string }) {
  const { hidden } = useHidden('efb.hidden.v1');
  const listed = allAircraft.filter((a) => !hidden.includes(a.registration));
  const last = pickedAircraft();
  const aircraft = registration
    ? allAircraft.find((a) => a.registration === registration)
    : (listed.find((a) => a.registration === last) ?? listed[0]);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  }

  return (
    <>
      <PageTitle title={aircraft.registration} className="callsign">
        {aircraft.type}
      </PageTitle>
      <AircraftChips screen="steckbrief" listed={listed} current={aircraft.registration} />
      <Details aircraft={aircraft} />
    </>
  );
}
