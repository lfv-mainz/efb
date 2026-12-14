import type { Cruise, PowerSetting } from '../../scripts/cruise-schema';
import { interpolate } from '../tl/calc';

export interface Segment {
  fuelL: number;
  timeMin: number;
  distanceNm: number;
}
export interface Setting {
  name: string;
  rpm: number;
  /** Only where the manual gives engine and propeller rpm. */
  propRpm: number | null;
  /** Null where the manual gives no manifold pressure. */
  mpInHg: number | null;
  fuelLph: number;
  /** What endurance and range are worked out with: never less than the endurance graph implies. */
  planLph: number;
  /** Null outside the airspeed graph. */
  ktas: number | null;
  noEco: boolean;
}

/** The standard temperature column of the power tables. */
export const isaTempC = (pressureAltitudeFt: number) => 15 - (2 * pressureAltitudeFt) / 1000;

const SEA_LEVEL_MARGIN_FT = 100;

const within = (xs: number[], x: number) => x >= xs[0]! && x <= xs.at(-1)!;
const oneDecimal = (value: number) => Math.round(value * 10) / 10;
// Fuel is rounded up; the small subtraction keeps 21.5000001 at 21.5.
const upOneDecimal = (value: number) => Math.ceil(value * 10 - 1e-6) / 10 || 0;

export function densityAltitude(table: Cruise['densityAltitude'], paFt: number, tempC: number): number | null {
  const { tempsC, pressureAltitudesFt, values } = table;
  if (!within(tempsC, tempC) || !within(pressureAltitudesFt, paFt)) return null;
  const at = (row: (number | null)[]) => {
    const exact = tempsC.indexOf(tempC);
    if (exact >= 0) return row[exact]!;
    const next = tempsC.findIndex((t) => t > tempC);
    const [a, b] = [row[next - 1]!, row[next]!];
    if (a === null || b === null) return null;
    return interpolate([tempsC[next - 1]!, tempsC[next]!], [a, b], tempC);
  };
  const upper = Math.max(
    1,
    pressureAltitudesFt.findIndex((alt) => alt >= paFt),
  );
  const ends = [upper - 1, upper];
  const found = ends.map((i) => at(values[i]!));
  if (found.some((v) => v === null)) return null;
  return interpolate(
    ends.map((i) => pressureAltitudesFt[i]!),
    found as number[],
    paFt,
  );
}

function trueAirspeed(cruise: Cruise, name: string, densityFt: number | null): number | null {
  if (densityFt === null) return null;
  const { lines, fullThrottle } = cruise.trueAirspeed;
  const read = (points: [number, number][], at: number) => {
    const densities = points.map((p) => p[0]);
    return within(densities, at)
      ? interpolate(
          densities,
          points.map((p) => p[1]),
          at,
        )
      : null;
  };
  // The curve starts at 0 ft; a graph reading just below it is still sea level.
  const atCurve = densityFt < 0 && densityFt > -SEA_LEVEL_MARGIN_FT ? 0 : densityFt;
  const full = read(fullThrottle, atCurve);
  const line = lines[name];
  // Where a power line has met full throttle, the curve is all there is.
  if (!line || densityFt > line.at(-1)![0]) return full === null ? null : Math.round(full);
  const power = read(line, densityFt);
  if (power === null || (full === null && atCurve >= 0)) return null;
  return Math.round(Math.min(power, full ?? Infinity));
}

/** The consumption behind the full-tank endurance graph, which starts and ends at sea level. */
function graphFuelLph(cruise: Cruise, name: string, paFt: number, densityFt: number): number {
  const points = cruise.endurance.curves[name]!;
  const hours = interpolate(
    points.map((p) => p[0]),
    points.map((p) => p[1]),
    Math.min(Math.max(densityFt, points[0]![0]), points.at(-1)![0]),
  );
  const top = Math.min(Math.max(paFt, 0), cruise.climb.altitudesFt.at(-1)!);
  const climb = climbSegment(cruise.climb, 0, top, 0)!;
  const descent = descentSegment(cruise.descent, top, 0)!;
  const { taxiL, reserveL } = cruise.fuel;
  const litres = cruise.endurance.usableFuelL - taxiL - climb.fuelL - descent.fuelL - reserveL;
  return litres / (hours - (climb.timeMin + descent.timeMin) / 60);
}

function settingAt(cruise: Cruise, setting: PowerSetting, altitudeFt: number, tempC: number): Setting | null {
  // Below sea level pressure the table's first row counts.
  const paFt = Math.max(altitudeFt, 0);
  const altitudes = setting.rows.map((r) => r[0]);
  if (paFt > altitudes.at(-1)!) return null;
  const column = (i: 1 | 2 | 3 | 4, altitude: number) =>
    interpolate(
      altitudes,
      setting.rows.map((r) => r[i]!),
      Math.max(altitude, altitudes[0]!),
    );
  const deviation = tempC - isaTempC(paFt);
  const corrected = (percent: number) => 1 + (deviation / 10) * (percent / 100);
  const density = densityAltitude(cruise.densityAltitude, paFt, tempC);
  // Too warm for the graph means too warm to say what the engine uses.
  if (density === null && deviation > 0) return null;
  // The manual has two ways: table at pressure altitude with a supplement, or table at
  // density altitude without one. The higher consumption counts.
  const byDensity = column(3, Math.min(density ?? 0, altitudes.at(-1)!));
  const byPressure = column(3, paFt) * corrected(cruise.power.fuelPercentPer10C);
  const fuelLph = upOneDecimal(Math.max(byPressure, byDensity));
  const fromGraph = graphFuelLph(cruise, setting.name, paFt, density ?? 0);
  const lastEco = Math.max(-1, ...altitudes.filter((a) => a < (setting.noEcoFromFt ?? Infinity)));
  const tens = (value: number) => Math.round(value / 10) * 10;
  return {
    name: setting.name,
    rpm: tens(column(1, paFt)),
    propRpm: setting.rows[0]![4] === undefined ? null : tens(column(4, paFt)),
    mpInHg: oneDecimal(column(2, paFt) * corrected(cruise.power.mpPercentPer10C)),
    fuelLph,
    planLph: Math.max(fuelLph, upOneDecimal(fromGraph)),
    ktas: trueAirspeed(cruise, setting.name, density),
    noEco: setting.noEcoFromFt !== undefined && Math.max(paFt, 0) > lastEco,
  };
}

/** The power settings the table has for this pressure altitude. */
export const cruiseSettings = (cruise: Cruise, paFt: number, tempC: number): Setting[] =>
  cruise.power.settings.flatMap((setting) => settingAt(cruise, setting, paFt, tempC) ?? []);

type Table = Pick<Cruise['climb'], 'altitudesFt' | 'fuelL' | 'timeMin' | 'distanceNm'>;

/** What the graph shows between two pressure altitudes, or null above it. */
function between(table: Table, lowFt: number, highFt: number, factor: number): Segment | null {
  const { altitudesFt } = table;
  if (highFt > altitudesFt.at(-1)!) return null;
  const low = Math.max(lowFt, 0);
  const high = Math.max(highFt, low);
  const gain = (values: number[]) =>
    (interpolate(altitudesFt, values, high) - interpolate(altitudesFt, values, low)) * factor;
  return { fuelL: gain(table.fuelL), timeMin: gain(table.timeMin), distanceNm: gain(table.distanceNm) };
}

export function climbSegment(climb: Cruise['climb'], fromFt: number, toFt: number, isaDeviationC: number) {
  const steps = Math.max(0, Math.ceil(oneDecimal(isaDeviationC) / climb.isaStepC));
  return between(climb, fromFt, toFt, 1 + (steps * climb.percent) / 100);
}

export const descentSegment = (descent: Cruise['descent'], fromFt: number, toFt: number) =>
  between(descent, toFt, fromFt, 1);

export interface Trip {
  /** Airborne, from take-off to landing. */
  timeMin: number;
  rangeNm: number | null;
  reserveL: number;
}

interface TripInput {
  climb: Segment;
  descent: Segment;
  fuelL: number;
  reserveMin: number;
  rules: Cruise['fuel'];
}

/** Flight time and still-air distance until only the reserve is left; null if there is not even that. */
export function tripFor(
  { planLph, ktas }: Pick<Setting, 'planLph' | 'ktas'>,
  { climb, descent, fuelL, reserveMin, rules }: TripInput,
): Trip | null {
  // From the manual's reserve time on, never less than the litres the manual reserves for it.
  const least = reserveMin >= rules.reserveMin ? rules.reserveL : 0;
  const reserveL = Math.max((reserveMin / 60) * planLph, least);
  const cruiseHours = (fuelL - rules.taxiL - climb.fuelL - descent.fuelL - reserveL) / planLph;
  if (cruiseHours < 0) return null;
  return {
    timeMin: Math.floor(climb.timeMin + cruiseHours * 60 + descent.timeMin + 1e-6),
    rangeNm: ktas === null ? null : Math.floor(climb.distanceNm + cruiseHours * ktas + descent.distanceNm + 1e-6),
    reserveL: upOneDecimal(reserveL),
  };
}
