import { ButtonLink } from '../ButtonLink';
import type { Aircraft } from '../data';
import { t } from '../i18n';
import { day, number } from '../i18n/format';
import { language } from '../i18n/language';
import { Icon } from '../navigation/Icon';
import { PageTitle } from '../PageTitle';
import { fromLitres, unitName } from '../fuelUnits';
import { madeText } from '../sheet/made';
import { Procedures, SpeedsSheet } from '../speeds/SpeedsSheet';
import { distancesFor } from '../tl/models';
import { useNow } from '../useNow';
import { featuresOf, fuelUnitFor, profileFor, sheetFor, typeFor, useAircraft } from './selection';

const PAGES = { mb: 'mb', tl: 'tl', perf: 'leistung' } as const;
// Masses and arms as the weighing report prints them.
const exact = (value: number) => number(value, { maximumFractionDigits: 3 });

/** What is known about an aircraft; a line for which there is nothing is left out. */
function factsOf(aircraft: Aircraft): [string, string][] {
  const { category, pate, weighing, registration } = aircraft;
  const words = t().aircraft;
  const profile = profileFor(registration);
  const type = typeFor(registration);
  const crosswind = type ? distancesFor(type)?.crosswindLimitKt : undefined;
  const unit = fuelUnitFor(registration);
  const fuel = (litres: number) =>
    `${number(fromLitres(litres, unit), { maximumFractionDigits: 1 })} ${unitName(unit)}`;
  const usable = (profile?.usableFuelL ?? 0) + (profile?.secondTank?.usableFuelL ?? 0);
  const facts: [string, string | null | undefined][] = [
    [words.category, words.categories[category]],
    [words.icaoType, aircraft.icaoType],
    [words.colours, aircraft.colours],
    [words.equipment, aircraft.equipment && words.equipmentValue(aircraft.equipment)],
    [words.serviceCeiling, aircraft.serviceCeilingFt ? `${number(aircraft.serviceCeilingFt)} ft` : null],
    [words.glideRatio, aircraft.glideRatio ? `1 : ${exact(aircraft.glideRatio)}` : null],
    [words.engine, aircraft.engine],
    [words.fuel, aircraft.fuel],
    [words.tanks, profile?.tankL ? words.tanksValue(fuel(profile.tankL), fuel(usable)) : null],
    [words.usableFuel, profile && !profile.tankL ? fuel(usable) : null],
    [words.tabs, profile?.tabsL ? words.tabsValue(fuel(profile.tabsL)) : null],
    [words.oil, aircraft.oil],
    [words.coolant, aircraft.coolant],
    [words.pate, pate],
    [words.weighed, weighing && day(weighing.date)],
    [words.emptyMass, weighing && `${exact(weighing.emptyMassKg)} kg`],
    [words.emptyArm, weighing && `${exact(weighing.armM)} m`],
    [words.maxTakeoff, weighing && `${exact(weighing.maxTakeoffKg)} kg`],
    [words.maxLanding, profile && `${exact(profile.maxLandingKg)} kg`],
    [words.maxBaggage, profile && `${exact(profile.maxBaggageKg)} kg`],
    [words.crosswind, crosswind ? `${crosswind} kt` : null],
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
          {featuresOf(aircraft)
            .filter((feature) => feature !== 'speeds')
            .map((feature) => (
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

export function AircraftScreen({ registration }: { registration?: string }) {
  const { aircraft } = useAircraft(registration);
  const now = useNow(60_000);

  if (!aircraft) {
    return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  }
  const speeds = sheetFor(aircraft.registration);
  const made = madeText(now);
  // One A5 page each, for the ForeFlight content pack and for printing.
  const pages = [
    <section key="speeds" className="sheet-part">
      <h2>{t().nav.speeds}</h2>
      {speeds ? <SpeedsSheet sheet={speeds} /> : <p>{t().speeds.unavailable}</p>}
    </section>,
    speeds?.procedures && (
      <section key="procedures" className="sheet-part">
        <h2>{t().speeds.procedures}</h2>
        <Procedures sheet={speeds} />
      </section>
    ),
    <section key="facts" className="sheet-part">
      <h2>{t().aircraft.factsTitle}</h2>
      <Details aircraft={aircraft} />
    </section>,
  ].filter(Boolean);

  return (
    <div className="sheet">
      <PageTitle title={t().nav.aircraft}>{t().pageLine.aircraft}</PageTitle>
      {pages.map((page, i) => (
        <div key={i} className={i > 0 ? 'sheet-page own-page' : 'sheet-page'}>
          <p className="page-line">{t().sheet.pageLine(aircraft.registration, made, i + 1, pages.length)}</p>
          {/* On paper, and in the ForeFlight content pack, there is no top bar. */}
          {i === 0 && (
            <div className="sheet-head">
              <h2>
                {aircraft.registration} · {aircraft.type}
              </h2>
            </div>
          )}
          {page}
          {i === pages.length - 1 && (
            <div className="sheet-foot">
              <p className="hint">{t().sheet.disclaimer}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
