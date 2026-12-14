import type { DistanceData, TableData } from '../../scripts/distances-schema';
import { t } from '../i18n';
import { isaTempC } from '../perf/calc';
import { interpolate, type Conditions, type Distance } from './calc';

export type Found = Distance | { outside: string };

/** Value between the two points around x; null if one that counts is missing from the table. */
function between(xs: number[], x: number, at: (i: number) => number | null): number | null {
  if (xs.length === 1) return at(0);
  const upper = Math.max(
    1,
    xs.findIndex((v) => v >= x),
  );
  const share = (x - xs[upper - 1]!) / (xs[upper]! - xs[upper - 1]!);
  const low = share < 1 ? at(upper - 1) : 0;
  const high = share > 0 ? at(upper) : 0;
  return low === null || high === null ? null : low * (1 - share) + high * share;
}

const clamp = (value: number, xs: number[]) => Math.min(Math.max(value, xs[0]!), xs.at(-1)!);

function fromTable(data: TableData, c: Conditions): Found {
  const temp = data.temperature === 'oat' ? c.tempC : c.tempC - isaTempC(c.pressureAltitudeFt);
  if (temp > data.tempsC.at(-1)!) return { outside: t().tl.outsideTable };
  if (c.pressureAltitudeFt > data.altitudesFt.at(-1)!)
    return { outside: t().tl.altitudeOver(data.altitudesFt.at(-1)!) };
  const masses = data.masses.map((m) => m.kg);
  // Anything more favourable than the table shows is read at its edge.
  const [x, altitude, mass] = [
    clamp(temp, data.tempsC),
    clamp(c.pressureAltitudeFt, data.altitudesFt),
    clamp(c.massKg, masses),
  ];
  const read = (key: 'roll' | 'total') =>
    between(masses, mass, (m) =>
      between(data.altitudesFt, altitude, (a) => between(data.tempsC, x, (i) => data.masses[m]![key][a]![i]!)),
    );
  const [rollM, distanceM] = [read('roll'), read('total')];
  return rollM === null || distanceM === null ? { outside: t().tl.outsideTable } : { rollM, distanceM };
}

function fromFactors(data: Extract<DistanceData, { kind: 'factors' }>, c: Conditions): Found {
  const altitude = Math.max(c.pressureAltitudeFt, 0);
  // Standard conditions and below earn nothing; only higher and hotter is added.
  const factor =
    (1 + (data.percentPer1000Ft / 100) * (altitude / 1000)) *
    (1 + (data.percentPerC / 100) * Math.max(0, c.tempC - isaTempC(altitude)));
  const mass = clamp(c.massKg, data.massesKg);
  const read = (values: number[]) => interpolate(data.massesKg, values, mass) * factor;
  return { rollM: read(data.roll), distanceM: read(data.total) };
}

function windFactor(data: DistanceData, headwindKt: number): number | { outside: string } {
  if (headwindKt >= 0) {
    const points = data.headwind;
    const wind = Math.min(headwindKt, points.at(-1)![0]);
    return points.length === 1
      ? 1
      : interpolate(
          points.map((p) => p[0]),
          points.map((p) => p[1]),
          wind,
        );
  }
  if (!data.tailwind) return { outside: t().tl.noTailwindFigure };
  if (-headwindKt > data.tailwind.maxKt) return { outside: t().tl.tailwindOver(data.tailwind.maxKt) };
  return 1 + (data.tailwind.percentPer2Kt / 100) * (-headwindKt / 2);
}

/** Read from the manual's figures, with wind and surface supplements, in the manual's unit. */
export function tableDistance(figures: DistanceData, c: Conditions, surface: { grass: boolean; wet: boolean }): Found {
  const grassTable = surface.grass && figures.kind === 'table' ? figures.grassTable : undefined;
  const data: DistanceData = grassTable ? ({ ...figures, masses: grassTable } as DistanceData) : figures;
  const heaviest = data.kind === 'table' ? data.masses.at(-1)!.kg : data.massesKg.at(-1)!;
  if (c.massKg > heaviest) return { outside: t().tl.massOver(heaviest) };
  const found = data.kind === 'table' ? fromTable(data, c) : fromFactors(data, c);
  if ('outside' in found) return found;
  const wind = windFactor(data, c.headwindKt);
  if (typeof wind !== 'number') return wind;
  const [rollM, distanceM] = [found.rollM * wind, found.distanceM * wind];
  const supplement = surface.grass ? (surface.wet ? data.wetGrass : data.grass) : surface.wet ? data.wetPaved : null;
  if (!supplement) return { rollM, distanceM };
  const share = supplement.percent / 100;
  const extra = rollM * share;
  return {
    rollM: rollM + extra,
    distanceM: supplement.of === 'roll' ? distanceM + extra : distanceM * (1 + share),
  };
}
