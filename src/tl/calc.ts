import { t } from '../i18n';
import type { Graph, Performance } from '../../scripts/performance-schema';

export interface Conditions {
  pressureAltitudeFt: number;
  tempC: number;
  massKg: number;
  /** Negative for tailwind. */
  headwindKt: number;
}
export interface Distance {
  rollM: number;
  distanceM: number;
}
export type ChartResult = Distance | { outside: string };
export type Kind = 'takeoff' | 'landing';

const HPA_STANDARD = 1013.25;
const FT_PER_HPA = 27;
const GRASS_TAKEOFF_ROLL = 1.25;
// Wet grass is taken as the manual's soft grass.
const SOFT_GRASS_TAKEOFF_ROLL = 1.4;
const LANDING_GRASS = 1.15;
const LANDING_WET = 1.15;
export const SAFETY = { takeoff: 1.33, landing: 1.43 };

/** Straight lines between the points; xs must rise or fall steadily and contain x. */
export function interpolate(xs: number[], ys: number[], x: number): number {
  const last = xs.length - 1;
  for (let i = 0; i < last; i++) {
    const a = xs[i]!;
    const b = xs[i + 1]!;
    if (x >= Math.min(a, b) && x <= Math.max(a, b)) return ys[i]! + ((ys[i + 1]! - ys[i]!) * (x - a)) / (b - a);
  }
  return ys[last]!;
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/**
 * One step through a graph: come in with a distance at the reference line and follow the
 * guide lines to x. Below the lowest line the lowest one is used, which reads longer.
 */
function follow(lines: number[][], axis: number[], start: number, x: number): number | null {
  const entries = lines.map((line) => line[0]!);
  if (start > entries.at(-1)!) return null;
  const values = lines.map((line) => interpolate(axis, line, x));
  return interpolate(entries, values, Math.max(start, entries[0]!));
}

const beyond = (performance: Performance, c: Conditions): string | null => {
  const maxMass = Math.max(...performance.massesKg);
  const maxTailwind = performance.tailwindKt.at(-1)!;
  const maxTemp = performance.tempsC.at(-1)!;
  const maxAltitude = performance.pressureAltitudesFt.at(-1)!;
  if (c.massKg > maxMass) return t().tl.massOver(maxMass);
  if (c.tempC > maxTemp) return t().tl.tempOver(maxTemp);
  if (-c.headwindKt > maxTailwind) return t().tl.tailwindOver(maxTailwind);
  if (c.pressureAltitudeFt > maxAltitude) return t().tl.altitudeOver(maxAltitude);
  return null;
};

export function chartDistance(performance: Performance, graph: Graph, kind: Kind, c: Conditions): ChartResult {
  const outside = beyond(performance, c);
  if (outside) return { outside };

  const { tempsC, pressureAltitudesFt, massesKg, headwindKt, tailwindKt } = performance;
  // Anything more favourable than the graph shows is read at its edge.
  const temp = clamp(c.tempC, tempsC[0]!, tempsC.at(-1)!);
  const altitude = Math.max(c.pressureAltitudeFt, pressureAltitudesFt[0]!);
  const mass = Math.max(c.massKg, Math.min(...massesKg));
  const wind = Math.min(c.headwindKt, headwindKt.at(-1)!);

  const atTemp = graph.byPressureAltitude.map((line) => interpolate(tempsC, line, temp));
  const start = interpolate(pressureAltitudesFt, atTemp, altitude);
  const atMass = follow(graph.byMass, massesKg, start, mass);
  const atWind =
    atMass === null
      ? null
      : wind >= 0
        ? follow(graph.headwind, headwindKt, atMass, wind)
        : follow(graph.tailwind, tailwindKt, atMass, -wind);

  // The last step converts between ground roll (take-off) or distance (landing) and the other.
  const [from, to] = kind === 'takeoff' ? [0, 1] : [1, 0];
  const entries = graph.rollAndDistance.map((line) => line[from]!);
  if (atWind === null || atWind > entries.at(-1)!) return { outside: t().tl.outsideChart };
  const known = Math.max(atWind, entries[0]!);
  const other = interpolate(
    entries,
    graph.rollAndDistance.map((line) => line[to]!),
    known,
  );
  const [rollM, distanceM] = kind === 'takeoff' ? [known, other] : [other, known];
  return { rollM: Math.round(rollM), distanceM: Math.round(distanceM) };
}

interface Corrections {
  grass: boolean;
  wet: boolean;
  safety: boolean;
}

/** Surface and safety supplements, rounded up to whole metres. */
export function withCorrections({ rollM, distanceM }: Distance, kind: Kind, c: Corrections): Distance {
  let roll = rollM;
  let distance = distanceM;
  if (kind === 'takeoff' && c.grass) {
    // The manual lengthens the roll; the part in the air stays as it is.
    const factor = c.wet ? SOFT_GRASS_TAKEOFF_ROLL : GRASS_TAKEOFF_ROLL;
    distance += roll * (factor - 1);
    roll *= factor;
  }
  if (kind === 'landing') {
    const factor = (c.grass ? LANDING_GRASS : 1) * (c.wet ? LANDING_WET : 1);
    roll *= factor;
    distance *= factor;
  }
  const safety = c.safety ? SAFETY[kind] : 1;
  const up = (value: number) => Math.ceil(Number((value * safety).toFixed(6)));
  return { rollM: up(roll), distanceM: up(distance) };
}

export const pressureAltitude = (elevationFt: number, qnhHpa: number) =>
  Math.round(elevationFt + (HPA_STANDARD - qnhHpa) * FT_PER_HPA);

export function windComponents(directionDeg: number, speedKt: number, headingDeg: number) {
  const angle = ((directionDeg - headingDeg) * Math.PI) / 180;
  const whole = (value: number) => Math.round(value) || 0;
  return {
    headwindKt: whole(speedKt * Math.cos(angle)),
    crosswindKt: whole(Math.abs(speedKt * Math.sin(angle))),
  };
}
