import { t } from '../i18n';
import type { Graph, Performance } from '../../scripts/performance-schema';
import data from '../generated/performance.json';
import { toNumber } from '../mb/toLoading';
import { chartDistance, pressureAltitude, windComponents, withCorrections, type Distance, type Kind } from './calc';
import { runwayFor } from './runway';
import type { Conditions, Masses } from './saved';

const performance = data as unknown as Performance;

/** The distance that counts, and without the safety supplement if one was added. */
export type Row = (Distance & { fits: boolean; lengthM: number; plain: Distance | null }) | { reason: string };
export interface Evaluation {
  /** Why nothing can be calculated yet, or the wind the numbers were calculated with. */
  status: string;
  warning: string | null;
  /** What the charts are read at, with what it comes from; null until QNH and elevation are known. */
  pressure: { altitudeFt: number; elevationFt: number; qnhHpa: number } | null;
  takeoff: Row;
  landing: Row;
}

// The graph's tailwind lines count the wind in full; taking half as much again is the usual caution.
const TAILWIND_FACTOR = 1.5;

const given = (text: string) => (text.trim() === '' ? NaN : toNumber(text));

// Outside these a value is a typing mistake, and a distance from it would mislead.
const RANGES = [
  ['windDirectionDeg', 0, 360, 'windFrom'],
  ['windKt', 0, 99, 'wind'],
  ['gustKt', 0, 99, 'gust'],
  ['tempC', -40, 60, 'temp'],
  ['qnhHpa', 850, 1100, 'qnh'],
] as const;

function implausible(c: Conditions): string | null {
  const wrong = RANGES.find(([key, low, high]) => {
    const value = given(c[key]);
    return c[key].trim() !== '' && !(value >= low && value <= high);
  });
  return wrong ? t().tl.checkValue(t().tl[wrong[3]]) : null;
}

function wind(c: Conditions, heading: number) {
  const speed = toNumber(c.windKt);
  const gustKt = toNumber(c.gustKt);
  if (speed === 0 && gustKt === 0) return { headwind: 0, status: t().tl.noWind, warning: null };
  const direction = given(c.windDirectionDeg);
  if (![speed, direction].every(Number.isFinite)) return null;
  const mean = windComponents(direction, speed, heading);
  // With a tailwind the gusts count, because they are the less favourable value.
  const gust = windComponents(direction, Math.max(gustKt || 0, speed), heading);
  const headwind = gust.headwindKt < 0 ? gust.headwindKt : mean.headwindKt;
  const along = headwind < 0 ? t().tl.tailwind(-headwind) : t().tl.headwind(headwind);
  const limit = performance.crosswindLimitKt;
  return {
    warning:
      gust.crosswindKt > limit ? t().tl.crosswindOver(gust.crosswindKt, limit) : null,
    headwind: headwind < 0 ? headwind * TAILWIND_FACTOR : headwind,
    status: `${along}, ${t().tl.crosswind(mean.crosswindKt)}`,
  };
}

export function evaluate(profile: string, masses: Masses, c: Conditions, emptyMassKg = 0): Evaluation {
  const chart = performance.charts.find((x) => x.profiles.includes(profile));
  const temp = given(c.tempC);
  const qnh = given(c.qnhHpa);
  const { headingDeg, lengthM, elevationFt } = runwayFor(c);
  const along = wind(c, headingDeg);
  const wrong = implausible(c);
  const missing = !chart
    ? t().tl.noCharts
    : wrong
      ? wrong
      : ![headingDeg, lengthM, elevationFt].every(Number.isFinite)
      ? t().tl.enterRunway
      : ![temp, qnh].every(Number.isFinite)
      ? t().tl.enterTemp
      : !along
        ? t().tl.enterWindFrom
        : null;

  const row = (graph: Graph | undefined, kind: Kind, massText: string): Row => {
    const mass = given(massText);
    if (!(mass > 0)) return { reason: t().tl.enterMass };
    if (mass < emptyMassKg) return { reason: t().tl.belowEmpty };
    if (missing || !graph || !along) return { reason: '–' };
    const maxTailwind = performance.tailwindKt.at(-1)!;
    if (-along.headwind > maxTailwind) {
      return { reason: t().tl.tailwindOver(Math.floor(maxTailwind / TAILWIND_FACTOR)) };
    }
    const found = chartDistance(performance, graph, kind, {
      pressureAltitudeFt: pressureAltitude(elevationFt, qnh),
      tempC: temp,
      massKg: mass,
      headwindKt: along.headwind,
    });
    if ('outside' in found) return { reason: found.outside };
    const total = withCorrections(found, kind, c);
    const plain = c.safety ? withCorrections(found, kind, { ...c, safety: false }) : null;
    return { ...total, fits: total.distanceM <= lengthM, lengthM, plain };
  };

  return {
    status: missing ?? along!.status,
    warning: along?.warning ?? null,
    pressure:
      !wrong && [qnh, elevationFt].every(Number.isFinite)
        ? { altitudeFt: pressureAltitude(elevationFt, qnh), elevationFt, qnhHpa: qnh }
        : null,
    takeoff: row(chart?.takeoff, 'takeoff', masses.takeoffKg),
    landing: row(chart?.landing, 'landing', masses.landingKg),
  };
}
