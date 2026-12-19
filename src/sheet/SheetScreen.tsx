import { useState } from 'react';
import { PageTitle } from '../PageTitle';
import { ClearButton } from '../aircraft/ClearButton';
import { keyFor as mbKey } from '../mb/savedInputs';
import { WEATHER_KEY as PERF_WEATHER_KEY } from '../perf/Inputs';
import { WEATHER_KEY as TL_WEATHER_KEY } from '../tl/Prefill';
import { CONDITIONS_KEY, massesKey } from '../tl/saved';
import { fuelUnitFor, profileFor, typeFor, useAircraft } from '../aircraft/selection';
import type { Aircraft } from '../data';
import { clock, day, number } from '../i18n/format';
import { t } from '../i18n';
import { Envelope } from '../mb/Envelope';
import { wholeKg } from '../mb/wholeKg';
import { Icon } from '../navigation/Icon';
import { isOld } from '../time';
import { useNow } from '../useNow';
import { Distances } from '../tl/Distances';
import { evaluate } from '../tl/evaluate';
import { massesFromMb } from '../tl/fromMb';
import { distancesFor } from '../tl/models';
import { OTHER, runwayFor } from '../tl/runway';
import { readSavedTl } from '../tl/saved';
import { loadSheet, type Line } from './loadSheet';
import { madeText } from './made';
import { fromLitres, unitName, unitSuffix } from '../fuelUnits';
import { evaluate as evaluateCruise } from '../perf/evaluate';
import { modelFor } from '../perf/model';
import { Results as CruiseResults } from '../perf/Results';
import { FLIGHT_KEY, NEW_FLIGHT, NO_TANKS, tanksKey } from '../perf/saved';
import { readSaved } from '../tl/saved';

const arm = (value: number) =>
  Number.isFinite(value) ? number(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '–';
// Burnt fuel is shown as a negative mass; masses otherwise rounded up, as on the M&B page.
const mass = (kg: number) => (kg < 0 ? `−${wholeKg(-kg)}` : String(wholeKg(kg)));
const moment = ({ massKg, armM }: Line) =>
  Number.isFinite(armM) ? number(massKg * armM, { maximumFractionDigits: 0 }) : '–';

function MassAndBalance({ aircraft }: { aircraft: Aircraft }) {
  const words = t().sheet;
  const profile = profileFor(aircraft.registration);
  const weighed = aircraft.weighing;
  if (!profile || !weighed) return null;
  const sheet = loadSheet(aircraft.registration, profile, weighed);
  return (
    <section className="sheet-part">
      <h2>{words.mbTitle}</h2>
      <p className="hint">
        {words.weighed(day(weighed.date), number(weighed.maxTakeoffKg), number(profile.maxLandingKg))}
      </p>
      {!sheet ? (
        <p className="notice">{words.noLoading}</p>
      ) : (
        <>
          <table className="loadsheet">
            <thead>
              <tr>
                <td />
                <th scope="col">{words.massColumn}</th>
                <th scope="col">{words.armColumn}</th>
                <th scope="col">{words.momentColumn}</th>
              </tr>
            </thead>
            <tbody>
              {sheet.lines.map((line) => (
                <tr key={line.name} className={line.total ? 'total' : undefined}>
                  <th scope="row">{line.name}</th>
                  <td>{mass(line.massKg)}</td>
                  <td>{arm(line.armM)}</td>
                  <td>{moment(line)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="sheet-figures">
            <div>
              <dl className="results">
                <dt>{words.cgTakeoff}</dt>
                <dd>{words.cgRange(arm(sheet.limits.takeoff[0]), arm(sheet.limits.takeoff[1]))}</dd>
                <dt>{words.cgLanding}</dt>
                <dd>{words.cgRange(arm(sheet.limits.landing[0]), arm(sheet.limits.landing[1]))}</dd>
              </dl>
              {sheet.result.problems.length > 0 ? (
                <div role="status" className="verdict bad">
                  {sheet.result.problems.map((problem) => (
                    <p key={problem}>✗ {problem}</p>
                  ))}
                </div>
              ) : (
                <div role="status" className="verdict good">
                  <p>✓ {t().mb.within}</p>
                </div>
              )}
              <p className="hint">{words.seats}</p>
            </div>
            <Envelope profile={profile} weighed={weighed} result={sheet.result} />
          </div>
        </>
      )}
    </section>
  );
}

function Conditions({ registration }: { registration: string }) {
  const words = t().sheet;
  const tl = t().tl;
  const { masses, conditions: c } = readSavedTl(registration);
  const runway = runwayFor(c);
  const where = runway.id === OTHER ? words.otherRunway : tl.runway(runway.id);
  const surface = [c.grass ? tl.grass : words.paved, ...(c.wet ? [tl.wet] : [])].join(', ');
  const wind =
    c.windKt.trim() === '' && c.gustKt.trim() === ''
      ? '–'
      : `${c.windDirectionDeg || '–'}° / ${c.windKt || 0} kt${c.gustKt ? ` G${c.gustKt}` : ''}`;
  const rows: [string, string][] = [
    [
      words.runway,
      `${where}: ${number(runway.headingDeg)}°, ${number(runway.lengthM)} m, ${number(runway.elevationFt)} ft`,
    ],
    [words.surface, surface],
    [words.wind, wind],
    [words.tempQnh, `${c.tempC || '–'} °C / ${c.qnhHpa || '–'} hPa`],
    [words.masses, `${masses.takeoffKg || '–'} / ${masses.landingKg || '–'} kg`],
    [tl.safety, c.safety ? words.yes : words.no],
  ];
  return (
    <dl className="sheet-conditions">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** What says that the figures on the sheet may not belong together. */
function mismatches(aircraft: Aircraft, now: number): string[] {
  const words = t().sheet;
  const { masses, conditions } = readSavedTl(aircraft.registration);
  const profile = profileFor(aircraft.registration);
  const found = profile && aircraft.weighing ? massesFromMb(aircraft.registration, profile, aircraft.weighing) : null;
  const fromMb = found && 'takeoffKg' in found ? found : null;
  const notes = [
    ...(fromMb && (fromMb.takeoffKg !== masses.takeoffKg || fromMb.landingKg !== masses.landingKg)
      ? [words.massesDiffer(fromMb.takeoffKg, fromMb.landingKg)]
      : []),
    ...(conditions.asOf && isOld(conditions.asOf, new Date(now)) ? [words.weatherOld] : []),
  ];
  return notes;
}

function Mismatches({ aircraft, now }: { aircraft: Aircraft; now: number }) {
  return mismatches(aircraft, now).map((note) => (
    <p key={note} className="notice" role="alert">
      {note}
    </p>
  ));
}

function TakeoffAndLanding({ aircraft, type, now }: { aircraft: Aircraft; type: string; now: number }) {
  const words = t().sheet;
  const { masses, conditions } = readSavedTl(aircraft.registration);
  const evaluation = evaluate(type, masses, conditions, aircraft.weighing?.emptyMassKg);
  const asOf = conditions.asOf ? new Date(conditions.asOf) : null;
  return (
    <section className="sheet-part">
      <h2>
        {words.tlTitle}
        <span className="page-tag"> · {aircraft.registration}</span>
      </h2>
      {asOf && <p className="hint">{t().tl.weatherAsOf(day(conditions.asOf), clock(asOf, 'UTC'))}</p>}
      <Mismatches aircraft={aircraft} now={now} />
      <Conditions registration={aircraft.registration} />
      <Distances evaluation={evaluation} />
      <p className="hint">{evaluation.note}</p>
    </section>
  );
}

/** The cruise model and the usable fuel of an aircraft, or null where the cruise page has nothing. */
function cruiseOf(aircraft: Aircraft) {
  const type = typeFor(aircraft.registration);
  const model = type ? modelFor(type) : undefined;
  if (!model) return null;
  const profile = aircraft.weighing ? profileFor(aircraft.registration) : undefined;
  const usableFuelL = profile ? profile.usableFuelL + (profile.secondTank?.usableFuelL ?? 0) : model.usableFuelL;
  return usableFuelL === undefined ? null : { model, usableFuelL };
}

/** Endurance and range for the altitude and fuel entered on the cruise page. */
function Cruise({ aircraft }: { aircraft: Aircraft }) {
  const words = t().sheet;
  const cruise = cruiseOf(aircraft);
  if (!cruise) return null;
  const { model, usableFuelL } = cruise;
  const unit = fuelUnitFor(aircraft.registration);
  const flight = readSaved(FLIGHT_KEY, NEW_FLIGHT);
  const tanks = readSaved(tanksKey(aircraft.registration, unitSuffix(unit)), NO_TANKS);
  const rows: [string, string][] = [
    [words.altitude, flight.altitudeFt ? `${flight.altitudeFt} ft` : '–'],
    [words.tempQnh, `${flight.tempC || '–'} °C / ${flight.qnhHpa || '–'} hPa`],
    [words.fuelOnBoard, tanks.fuelL ? `${tanks.fuelL} ${unitName(unit)}` : '–'],
    [words.reserve, flight.reserveMin ? `${flight.reserveMin} min` : '–'],
  ];
  return (
    <section className="sheet-part">
      <h2>
        {words.cruiseTitle}
        <span className="page-tag"> · {aircraft.registration}</span>
      </h2>
      <dl className="sheet-conditions">
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <CruiseResults
        model={model}
        evaluation={evaluateCruise(model, usableFuelL, flight, tanks.fuelL, unit)}
        unit={unit}
      />
      <p className="hint">{words.usable(`${number(fromLitres(usableFuelL, unit))} ${unitName(unit)}`)}</p>
    </section>
  );
}

type State = 'good' | 'warn' | 'bad';
interface Verdict {
  title: string;
  state: State;
  lines: string[];
}
const whole = (value: number) => number(Math.ceil(value));
const hours = (minutes: number) => `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

/** Mass and balance in one line: within limits, what is not, or what is missing. */
function mbVerdict(aircraft: Aircraft): Verdict | null {
  const words = t().sheet;
  const profile = profileFor(aircraft.registration);
  if (!profile || !aircraft.weighing) return null;
  const sheet = loadSheet(aircraft.registration, profile, aircraft.weighing);
  const title = words.mbTitle;
  if (!sheet) return { title, state: 'warn', lines: [words.noLoading] };
  const { problems, takeoff, landing } = sheet.result;
  if (problems.length > 0) return { title, state: 'bad', lines: problems };
  return { title, state: 'good', lines: [words.mbGood(mass(takeoff.massKg), mass(landing.massKg))] };
}

/** Take-off and landing: whether both fit the runway, with what may make the figures stale. */
function tlVerdict(aircraft: Aircraft, type: string, now: number): Verdict {
  const words = t().sheet;
  const title = words.tlTitle;
  const { masses, conditions } = readSavedTl(aircraft.registration);
  const evaluation = evaluate(type, masses, conditions, aircraft.weighing?.emptyMassKg);
  const { takeoff, landing } = evaluation;
  if ('reason' in takeoff || 'reason' in landing) {
    const reason = 'reason' in takeoff ? takeoff.reason : 'reason' in landing ? landing.reason : '';
    return { title, state: 'warn', lines: [reason === '–' ? evaluation.status : reason] };
  }
  const short = [
    ...(takeoff.fits ? [] : [words.takeoffShort(whole(takeoff.distanceM), whole(takeoff.lengthM))]),
    ...(landing.fits ? [] : [words.landingShort(whole(landing.distanceM), whole(landing.lengthM))]),
    ...(evaluation.warning ? [evaluation.warning] : []),
  ];
  if (short.length > 0) return { title, state: 'bad', lines: short };
  const runway = runwayFor(conditions);
  const where = runway.id === OTHER ? words.otherRunway : t().tl.runway(runway.id);
  const good = words.tlGood(whole(takeoff.distanceM), whole(landing.distanceM), where, whole(runway.lengthM));
  const stale = mismatches(aircraft, now);
  return { title, state: stale.length > 0 ? 'warn' : 'good', lines: [good, ...stale] };
}

/** The cruise: how long the fuel lasts down to the reserve, or why that is not known. */
function cruiseVerdict(aircraft: Aircraft): Verdict | null {
  const words = t().sheet;
  const cruise = cruiseOf(aircraft);
  if (!cruise) return null;
  const title = words.cruiseTitle;
  const unit = fuelUnitFor(aircraft.registration);
  const flight = readSaved(FLIGHT_KEY, NEW_FLIGHT);
  const tanks = readSaved(tanksKey(aircraft.registration, unitSuffix(unit)), NO_TANKS);
  const { status, plan } = evaluateCruise(cruise.model, cruise.usableFuelL, flight, tanks.fuelL, unit);
  if (!plan) return { title, state: 'warn', lines: [status] };
  if (typeof plan.trips === 'string') return { title, state: 'warn', lines: [plan.trips] };
  const { reserveMin, rows } = plan.trips;
  const times = rows.flatMap(({ trip }) => (trip ? [trip.timeMin] : []));
  if (times.length === 0) return { title, state: 'warn', lines: [status] };
  const lines = [words.cruiseGood(hours(Math.min(...times)), hours(Math.max(...times)), number(reserveMin))];
  if (reserveMin < cruise.model.fuel.reserveMin) {
    return { title, state: 'bad', lines: [t().perf.lowReserve(reserveMin), ...lines] };
  }
  return { title, state: 'good', lines };
}

/** First of all: is everything fine, and if not, what is wrong or missing. Same box as on the M&B page. */
function Overview({ verdicts }: { verdicts: Verdict[] }) {
  const words = t().sheet;
  const bad = verdicts.some((v) => v.state === 'bad');
  const open = verdicts.filter((v) => v.state !== 'good');
  if (open.length === 0) {
    return (
      <div role="status" className="verdict good sheet-overview" aria-label={words.overview}>
        <p>✓ {words.allGood}</p>
      </div>
    );
  }
  return (
    <div role="status" className={`verdict ${bad ? 'bad' : 'warn'} sheet-overview`} aria-label={words.overview}>
      {open.map(({ title, state, lines }) => (
        <div key={title}>
          <p>{title}</p>
          {lines.map((line) => (
            <p key={line} className="overview-line">
              {state === 'bad' ? '✗' : '!'} {line}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}

function PrintButton({ aircraft }: { aircraft: Aircraft }) {
  const words = t().sheet;
  const print = () => {
    // The name of the PDF comes from the page title.
    const before = document.title;
    const now = new Date();
    document.title = `${aircraft.registration} ${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(now)} ${clock(now, 'Europe/Berlin').replace(':', '')}`;
    window.addEventListener('afterprint', () => (document.title = before), { once: true });
    window.print();
  };
  return (
    <div className="buttons stacked print-button">
      <button type="button" className="action wide" onClick={print}>
        <Icon name="print" />
        {words.print}
      </button>
    </div>
  );
}

/** Everything entered for one flight of one aircraft: M&B, take-off and landing, cruise. */
function clearFlight(registration: string) {
  const unit = fuelUnitFor(registration);
  for (const key of [
    mbKey(registration),
    massesKey(registration),
    CONDITIONS_KEY,
    FLIGHT_KEY,
    tanksKey(registration, unitSuffix(unit)),
    TL_WEATHER_KEY,
    PERF_WEATHER_KEY,
  ]) {
    localStorage.removeItem(key);
  }
}

export function SheetScreen({ registration }: { registration?: string }) {
  const { aircraft } = useAircraft(registration);
  const words = t().sheet;
  const now = useNow(60_000);
  const [titleAction, setTitleAction] = useState<HTMLElement | null>(null);
  // The sheet reads what is stored; after clearing it is drawn again.
  const [, setCleared] = useState(0);

  if (!aircraft) return <p>{registration ? t().aircraft.notFound : t().aircraft.noneSelected}</p>;
  const type = typeFor(aircraft.registration);
  const made = madeText(now);
  const hasTl = Boolean(type && distancesFor(type));
  const verdicts = [
    mbVerdict(aircraft),
    hasTl ? tlVerdict(aircraft, type!, now) : null,
    cruiseVerdict(aircraft),
  ].filter((v): v is Verdict => v !== null);
  const foot = (
    <div className="sheet-foot">
      <p className="hint">{words.disclaimer}</p>
      <p className="signature">{words.signature}</p>
    </div>
  );
  // One A5 page each, known in advance, so every page can say which of how many it is: first whether
  // all is fine, signed below it, then the sections in the order of the tabs.
  const pages = [
    <div key="overview">
      <div className="sheet-head">
        <h2>
          {aircraft.registration} · {aircraft.type}
        </h2>
      </div>
      {verdicts.length > 0 && <Overview verdicts={verdicts} />}
      {foot}
    </div>,
    profileFor(aircraft.registration) && aircraft.weighing && <MassAndBalance key="mb" aircraft={aircraft} />,
    hasTl && <TakeoffAndLanding key="tl" aircraft={aircraft} type={type!} now={now} />,
    cruiseOf(aircraft) && <Cruise key="cruise" aircraft={aircraft} />,
  ].filter(Boolean);

  return (
    <div className="sheet">
      <PageTitle title={t().nav.sheet} actionRef={setTitleAction}>
        {t().pageLine.sheet}
      </PageTitle>
      <ClearButton
        into={titleAction}
        label={words.clearAll}
        onClear={() => {
          if (!window.confirm(words.clearConfirm(aircraft.registration))) return;
          clearFlight(aircraft.registration);
          setCleared((n) => n + 1);
        }}
      />
      <PrintButton aircraft={aircraft} />
      {pages.map((page, i) => (
        <div key={i} className={i > 0 ? 'sheet-page own-page' : 'sheet-page'}>
          <p className="page-line">{words.pageLine(aircraft.registration, made, i + 1, pages.length)}</p>
          {page}
        </div>
      ))}
    </div>
  );
}
