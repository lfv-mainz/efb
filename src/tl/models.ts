import type { DistanceEntry } from '../../scripts/distances-schema';
import type { Performance } from '../../scripts/performance-schema';
import tables from '../generated/distances.json';
import data from '../generated/performance.json';
import { t } from '../i18n';
import { chartDistance, SAFETY, withCorrections, type Conditions, type Distance, type Kind } from './calc';
import { tableDistance } from './tables';

export type { Kind };
export interface Surface {
  grass: boolean;
  wet: boolean;
  safety: boolean;
}
/** The distance that counts, and without the safety supplement if one was added. */
export type Total = (Distance & { plain: Distance | null }) | { outside: string };

/** What the screen needs to know about an aircraft, however its manual presents it. */
export interface DistanceModel {
  has: (kind: Kind) => boolean;
  distance: (kind: Kind, conditions: Conditions, surface: Surface) => Total;
  /** Tailwind is counted this much stronger before the manual's figures are read. */
  tailwindFactor: number;
  /** Null where the figures carry their own limit. */
  maxTailwindKt: number | null;
  crosswindLimitKt: number;
  speedsKias: Performance['speedsKias'] | null;
  note: () => string;
}

const performance = data as unknown as Performance;
const FOOT_M = 0.3048;
const up = (value: number) => Math.ceil(Number(value.toFixed(6)));
// The graph's tailwind lines count the wind in full; taking half as much again is the usual caution.
const CHART_TAILWIND_FACTOR = 1.5;

function withSafety(surface: Surface, correct: (s: Surface) => Distance): Total {
  const plain = surface.safety ? correct({ ...surface, safety: false }) : null;
  return { ...correct(surface), plain };
}

function chartModel(profile: string): DistanceModel | undefined {
  const chart = performance.charts.find((x) => x.profiles.includes(profile));
  if (!chart) return undefined;
  return {
    has: () => true,
    distance: (kind, conditions, surface) => {
      const found = chartDistance(performance, chart[kind], kind, conditions);
      if ('outside' in found) return found;
      return withSafety(surface, (s) => withCorrections(found, kind, s));
    },
    tailwindFactor: CHART_TAILWIND_FACTOR,
    maxTailwindKt: performance.tailwindKt.at(-1)!,
    crosswindLimitKt: performance.crosswindLimitKt,
    speedsKias: performance.speedsKias,
    note: () => t().tl.note,
  };
}

function tableModel(profile: string): DistanceModel | undefined {
  const entry = (tables as unknown as DistanceEntry[]).find((x) => x.profiles.includes(profile));
  if (!entry) return undefined;
  const scale = entry.unit === 'ft' ? FOOT_M : 1;
  return {
    has: (kind) => entry[kind] !== null,
    distance: (kind, conditions, surface) => {
      const figures = entry[kind];
      if (!figures) return { outside: t().tl.noTakeoffData };
      const found = tableDistance(figures, conditions, surface);
      if ('outside' in found) return found;
      return withSafety(surface, (s) => {
        const factor = scale * (s.safety ? SAFETY[kind] : 1);
        return { rollM: up(found.rollM * factor), distanceM: up(found.distanceM * factor) };
      });
    },
    tailwindFactor: 1,
    maxTailwindKt: null,
    crosswindLimitKt: entry.crosswindLimitKt,
    speedsKias: null,
    note: () => [t().tl.tableNote(entry.manual, entry.pages, entry.remark !== 'readFromGraphs'), entry.remark ? t().tl[entry.remark] : ''].join(' ').trim(),
  };
}

export const distancesFor = (profile: string): DistanceModel | undefined => chartModel(profile) ?? tableModel(profile);
