import type { LoadingProfile } from '../../scripts/loading-schema';
import { fuelUnitFor, profileFor, sheetFor, typeFor } from '../aircraft/selection';
import type { Aircraft } from '../data';
import { limitAt } from '../mb/calc';
import { isaTempC, type Setting } from '../perf/calc';
import { modelFor, type Model } from '../perf/model';

/*
 * A SkyDemon aircraft profile (.aircraft), worked out from two files of a club that publishes
 * its own (github.com/MIK-dev-team/aircraft-profiles). The format is XML:
 * - masses in kg; fuel always in litres, FuelMeasurementVolumeType only says how it is shown;
 * - arms in any unit as long as all of them use it, here metres from the datum;
 * - Envelope: arm,mass pairs around the centre of gravity envelope;
 * - climb, descent and cruise in ft/min, kt and litres per hour, cruise per level as true airspeed.
 * Attributes the app has no figures for are left out, so that SkyDemon keeps its own defaults.
 */

// Seats are not asked for; the middle of their travel, as on the summary sheet.
const SEAT_MIDDLE = 0.5;
const LEVEL_STEP_FT = 1000;
const HIGHEST_FT = 14_000;
const BANDS = [55, 65, 75];
const BAND_WIDTH = 5;
const percentOf = (name: string) => Number(/(\d+)\s*%/.exec(name)?.[1] ?? Number.NaN);

const escape = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const decimal = (value: number, digits = 6) => value.toFixed(digits);
const attributes = (values: Record<string, string | number | null | undefined>) =>
  Object.entries(values)
    .filter((entry): entry is [string, string | number] => entry[1] !== null && entry[1] !== undefined)
    .map(([name, value]) => `${name}="${escape(String(value))}"`)
    .join(' ');

/** SkyDemon's fuel names: AVGAS stays AVGAS, car fuel is Mogas with AVGAS allowed instead. */
function fuelTypes(fuel: string) {
  return /100\s*LL|avgas/i.test(fuel)
    ? { FuelType: 'AvGas100LL', AlternateFuelType: 'None' }
    : { FuelType: 'Mogas', AlternateFuelType: 'AvGas100LL' };
}

/** The envelope as SkyDemon draws it: forward limit upwards, aft limit downwards, arm before mass. */
export function envelope(profile: LoadingProfile, fromKg: number, toKg: number): string {
  const corners = (limit: LoadingProfile['cgForeM']) =>
    typeof limit === 'number' ? [] : limit.map(([mass]) => mass).filter((mass) => mass > fromKg && mass < toKg);
  const masses = [...new Set([fromKg, ...corners(profile.cgForeM), ...corners(profile.cgAftM), toKg])].toSorted(
    (a, b) => a - b,
  );
  const fore = masses.map((mass) => [limitAt(profile.cgForeM, mass), mass] as const);
  const aft = masses.map((mass) => [limitAt(profile.cgAftM, mass), mass] as const).toReversed();
  return [...fore, ...aft].map(([arm, mass]) => `${decimal(arm, 4)},${decimal(mass, 1)}`).join(',');
}

/** Rate and fuel flow of a climb or descent of one step, from the manual's graphs or tables. */
function rate(segment: ReturnType<Model['climb']>, feet: number) {
  if (!segment || !(segment.timeMin > 0)) return null;
  return { fpm: feet / segment.timeMin, lph: (segment.fuelL / segment.timeMin) * 60 };
}

/** Cruise, climb and descent from the cruise page's model, at standard temperature. */
function performance(model: Model, climbKias: number | undefined) {
  const levels: number[] = [];
  const profiles = new Map<string, { level: number; ktas: number; lph: number }[]>();
  const perLevel: [number, Setting[]][] = [];
  for (let level = LEVEL_STEP_FT; level <= HIGHEST_FT; level += LEVEL_STEP_FT) {
    const settings = model.settings(level, isaTempC(level)).filter((s) => s.ktas !== null);
    if (settings.length > 0) perLevel.push([level, settings]);
  }
  // Where a setting keeps its name at every level it is one profile; where the power changes with
  // the level (rpm and manifold pressure tables), the setting nearest 55, 65 and 75 % is taken.
  const names = new Set(perLevel.flatMap(([, settings]) => settings.map((s) => s.name)));
  const steady = perLevel.every(([, settings]) => settings.length === names.size);
  for (const [level, settings] of perLevel) {
    levels.push(level);
    const chosen: [string, Setting][] = steady
      ? settings.map((s) => [s.name, s])
      : BANDS.flatMap((band) => {
          const near = settings
            .filter((s) => Math.abs(percentOf(s.name) - band) <= BAND_WIDTH)
            .toSorted((a, b) => Math.abs(percentOf(a.name) - band) - Math.abs(percentOf(b.name) - band))[0];
          return near ? [[`${band} %`, near] as [string, Setting]] : [];
        });
    for (const [name, s] of chosen) {
      profiles.set(name, [...(profiles.get(name) ?? []), { level, ktas: s.ktas!, lph: s.planLph }]);
    }
  }
  const top = levels.at(-1);
  const lines: string[] = [];
  const low = rate(model.climb(0, LEVEL_STEP_FT, 0), LEVEL_STEP_FT);
  const high = top ? rate(model.climb(top - LEVEL_STEP_FT, top, 0), LEVEL_STEP_FT) : null;
  if (low) {
    lines.push(
      `  <ClimbProfile ${attributes({
        FpmSL: decimal(low.fpm),
        FpmSC: decimal((high ?? low).fpm),
        IndicatedAirspeed: climbKias === undefined ? undefined : decimal(climbKias),
        FuelBurnSL: decimal(low.lph),
        FuelBurnSC: decimal((high ?? low).lph),
      })} />`,
    );
  }
  const down = top ? rate(model.descent(top, 0), top) : null;
  if (down) lines.push(`  <DescentProfile ${attributes({ Fpm: decimal(-down.fpm), FuelBurn: decimal(down.lph) })} />`);
  if (profiles.size > 0) {
    lines.push('  <CruiseProfiles>');
    for (const [name, entries] of profiles) {
      const first = entries[0]!;
      lines.push(
        `    <CruiseProfile ${attributes({
          Name: name,
          AirspeedType: 'True',
          FuelBurn: decimal(first.lph),
          Airspeed: decimal(first.ktas),
        })}>`,
        ...entries.map(
          (e) =>
            `      <Entry ${attributes({ Level: e.level, Airspeed: decimal(e.ktas), FuelBurn: decimal(e.lph) })} />`,
        ),
        '    </CruiseProfile>',
      );
    }
    lines.push('  </CruiseProfiles>');
  }
  return lines;
}

function loadingPoints(profile: LoadingProfile) {
  const seat = profile.seatArmForeM + (profile.seatArmAftM - profile.seatArmForeM) * SEAT_MIDDLE;
  const arm = (value: number) => decimal(value, 4);
  const main = profile.usableFuelL;
  const unusable = profile.tankL ? Math.max(profile.tankL - main - (profile.secondTank?.usableFuelL ?? 0), 0) : 0;
  const points = [
    `    <FuelLoadingPoint ${attributes({
      Name: 'Fuel',
      LeverArm: arm(profile.fuelArmM),
      LeverArmLat: '0.00',
      DefaultValue: '0.00',
      Capacity: decimal(main, 2),
      Unusable: decimal(unusable, 2),
    })} />`,
    ...(profile.secondTank
      ? [
          `    <FuelLoadingPoint ${attributes({
            Name: 'Wing tanks',
            LeverArm: arm(profile.secondTank.armM),
            LeverArmLat: '0.00',
            DefaultValue: '0.00',
            Capacity: decimal(profile.secondTank.usableFuelL, 2),
            Unusable: '0.00',
          })} />`,
        ]
      : []),
    ...[
      ['Pilot', seat],
      ['Front Passenger', seat],
      ...(profile.rearArmM ? [['Rear Passengers', profile.rearArmM] as const] : []),
      ['Baggage', profile.baggageArmM],
    ].map(
      ([name, lever]) =>
        `    <LoadingPoint ${attributes({ Name: name, LeverArm: arm(lever as number), LeverArmLat: '0.00', DefaultValue: '0.00' })} />`,
    ),
  ];
  return ['  <LoadingPoints>', ...points, '  </LoadingPoints>'];
}

const firstNumber = (value: number | string | undefined) =>
  value === undefined ? undefined : Number.parseInt(String(value), 10) || undefined;

/** Whether there is enough for a profile: a loading profile and a weighing. */
export const hasSkydemon = (aircraft: Aircraft) =>
  Boolean(profileFor(aircraft.registration) && aircraft.weighing && !aircraft.withoutFigures);

export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const germanDay = (date: Date) => isoDay(date).split('-').toReversed().join('.');

/** The file name, with the day it was made: "D-EUKS 2026-12-19.aircraft". */
export const skydemonFileName = (registration: string, madeOn: Date) => `${registration} ${isoDay(madeOn)}.aircraft`;

/**
 * The profile file for one aircraft, or null where there is no weighing or loading profile.
 * The profile's name carries the day it was made, so that an old one can be told apart in SkyDemon.
 */
export function skydemonAircraft(aircraft: Aircraft, madeOn: Date): string | null {
  const profile = profileFor(aircraft.registration);
  const weighed = aircraft.weighing;
  if (!profile || !weighed || !hasSkydemon(aircraft)) return null;
  const type = typeFor(aircraft.registration);
  const model = type ? modelFor(type) : undefined;
  const speeds = sheetFor(aircraft.registration);
  const lines = model ? performance(model, firstNumber(speeds?.reference.vy)) : [];
  const glideKias = firstNumber(speeds?.reference.vg);
  const fromKg = Math.min(profile.diagramFromKg ?? weighed.emptyMassKg, weighed.emptyMassKg);
  const head = attributes({
    AirframeType: 'Aeroplane',
    Name: `${aircraft.type} (LFV Mainz, Stand ${germanDay(madeOn)})`,
    Registration: aircraft.registration,
    ...fuelTypes(aircraft.fuel),
    FuelMeasurementType: 'Volume',
    FuelMeasurementVolumeType: fuelUnitFor(aircraft.registration) === 'gal' ? 'USGallons' : 'Litres',
    FuelMeasurementMassType: 'Kilograms',
    TaxiFuel: decimal(profile.taxiL),
    FinalReserveMinutes: model?.fuel.reserveMin ?? 30,
    MaxFuel: decimal(profile.usableFuelL + (profile.secondTank?.usableFuelL ?? 0)),
    WeightBalanceType: 'Standard',
    EmptyWeight: decimal(weighed.emptyMassKg),
    MaximumWeight: decimal(weighed.maxTakeoffKg),
    EmptyArmLon: decimal(weighed.armM, 4),
    EmptyArmLat: '0.00',
    MinimumArmLat: '0.00',
    MaximumArmLat: '0.00',
    Type: aircraft.icaoType,
    ColourMarkings: aircraft.colours,
    Equipment1: aircraft.equipment?.codes,
    Equipment2: aircraft.equipment?.surveillance,
    PbnEquipment: aircraft.equipment?.pbn,
    ServiceCeiling: aircraft.serviceCeilingFt,
    GlideAirspeed: glideKias && decimal(glideKias, 2),
    GlideRatio: aircraft.glideRatio && decimal(aircraft.glideRatio, 2),
    EnvelopeType: 'DatumDistance',
    Envelope: envelope(profile, fromKg, weighed.maxTakeoffKg),
  });
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<Aircraft ${head}>`,
    ...lines,
    ...loadingPoints(profile),
    '</Aircraft>',
    '',
  ].join('\r\n');
}
