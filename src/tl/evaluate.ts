import { t } from '../i18n';
import { given, toNumber } from '../number';
import { pressureAltitude, windComponents, type Distance } from './calc';
import { distancesFor, type DistanceModel, type Kind } from './models';
import { runwayFor } from './runway';
import type { Conditions, Masses } from './saved';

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
  speedsKias: DistanceModel['speedsKias'];
  note: string;
}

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

function wind(c: Conditions, heading: number, model: DistanceModel | undefined) {
  const speed = toNumber(c.windKt);
  const gustKt = toNumber(c.gustKt);
  if (speed === 0 && gustKt === 0) return { headwind: 0, status: t().tl.noWind, warning: null };
  const direction = given(c.windDirectionDeg);
  if (![speed, direction].every(Number.isFinite)) return null;
  const mean = windComponents(direction, speed, heading);
  // With a tailwind the gusts count, because they are the less favourable value.
  const gust = windComponents(direction, Math.max(gustKt || 0, speed), heading);
  const headwind = gust.headwindKt < 0 ? gust.headwindKt : mean.headwindKt;
  const factor = model?.tailwindFactor ?? 1;
  const tail = factor === 1 ? t().tl.tailwindPlain : t().tl.tailwind;
  const along = headwind < 0 ? tail(-headwind) : t().tl.headwind(headwind);
  const limit = model?.crosswindLimitKt ?? Infinity;
  return {
    warning: gust.crosswindKt > limit ? t().tl.crosswindOver(gust.crosswindKt, limit) : null,
    headwind: headwind < 0 ? headwind * factor : headwind,
    status: `${along}, ${t().tl.crosswind(mean.crosswindKt)}`,
  };
}

/** The first thing that keeps the distances from being worked out, or null. */
function whatIsMissing(
  model: DistanceModel | undefined,
  c: Conditions,
  runway: { headingDeg: number; lengthM: number; elevationFt: number },
  windKnown: boolean,
): string | null {
  if (!model) return t().tl.noCharts;
  const wrong = implausible(c);
  if (wrong) return wrong;
  if (![runway.headingDeg, runway.lengthM, runway.elevationFt].every(Number.isFinite)) return t().tl.enterRunway;
  if (![c.tempC, c.qnhHpa].every((text) => Number.isFinite(given(text)))) return t().tl.enterTemp;
  return windKnown ? null : t().tl.enterWindFrom;
}

export function evaluate(profile: string, masses: Masses, c: Conditions, emptyMassKg = 0): Evaluation {
  const model = distancesFor(profile);
  const temp = given(c.tempC);
  const qnh = given(c.qnhHpa);
  const { headingDeg, lengthM, elevationFt } = runwayFor(c);
  const along = wind(c, headingDeg, model);
  const missing = whatIsMissing(model, c, { headingDeg, lengthM, elevationFt }, along !== null);

  const row = (kind: Kind, massText: string): Row => {
    if (model && !model.has(kind)) return { reason: t().tl.noTakeoffData };
    const mass = given(massText);
    if (!(mass > 0)) return { reason: t().tl.enterMass };
    if (mass < emptyMassKg) return { reason: t().tl.belowEmpty };
    if (missing || !model || !along) return { reason: '–' };
    const maxTailwind = model.maxTailwindKt;
    if (maxTailwind !== null && -along.headwind > maxTailwind) {
      return { reason: t().tl.tailwindOver(Math.floor(maxTailwind / model.tailwindFactor)) };
    }
    const conditions = {
      pressureAltitudeFt: pressureAltitude(elevationFt, qnh),
      tempC: temp,
      massKg: mass,
      headwindKt: along.headwind,
    };
    const found = model.distance(kind, conditions, c);
    if ('outside' in found) return { reason: found.outside };
    return { ...found, fits: found.distanceM <= lengthM, lengthM };
  };

  return {
    status: missing ?? along!.status,
    warning: along?.warning ?? null,
    pressure:
      !implausible(c) && [qnh, elevationFt].every(Number.isFinite)
        ? { altitudeFt: pressureAltitude(elevationFt, qnh), elevationFt, qnhHpa: qnh }
        : null,
    takeoff: row('takeoff', masses.takeoffKg),
    landing: row('landing', masses.landingKg),
    speedsKias: model?.speedsKias ?? null,
    note: model?.note() ?? '',
  };
}
