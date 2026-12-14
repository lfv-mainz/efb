import type { Cruise } from '../../scripts/cruise-schema';
import type { Simple } from '../../scripts/tables-schema';
import { GAL_L } from '../fuelUnits';
import { cruise, cruiseTables } from '../data';
import { climbSegment, cruiseSettings, densityAltitude, descentSegment, type Segment, type Setting } from './calc';
import { fixedSettings, flowSettings, mapSettings, rpmSettings, tableClimb, tableSettings } from './simple';

/** What the page needs to know about an aircraft, however its manual presents it. */
export interface Model {
  massKg: number;
  /** Only for an aircraft without a loading profile to say it. */
  usableFuelL?: number;
  /** Taxi fuel, the reserve time the check is made against, and the litres that go with it. */
  fuel: { taxiL: number; reserveL: number; reserveMin: number };
  settings: (paFt: number, tempC: number) => Setting[];
  densityFt: (paFt: number, tempC: number) => number | null;
  /** Null above the chart; undefined where the manual has nothing on it. */
  climb: (fromFt: number, toFt: number, isaDeviationC: number) => Segment | null | undefined;
  descent: (fromFt: number, toFt: number) => Segment | null | undefined;
  source: { kind: 'aquila'; data: Cruise } | { kind: Simple['kind']; data: Simple };
}

// Feet of density altitude for each degree above standard temperature.
const DENSITY_FT_PER_C = 120;

function aquila(data: Cruise): Model {
  return {
    massKg: data.massKg,
    fuel: data.fuel,
    settings: (paFt, tempC) => cruiseSettings(data, paFt, tempC),
    densityFt: (paFt, tempC) => densityAltitude(data.densityAltitude, paFt, tempC),
    climb: (from, to, deviation) => climbSegment(data.climb, from, to, deviation),
    descent: (from, to) => descentSegment(data.descent, from, to),
    source: { kind: 'aquila', data },
  };
}

function plain(data: Simple): Model {
  const table = data.kind === 'table';
  const climbing =
    (data.kind === 'table' || data.kind === 'rpm') && data.climb
      ? { climb: data.climb, climbPercent: data.climbPercent, pages: data.pages }
      : undefined;
  const taxiL = data.kind === 'map' ? data.taxiL : table ? data.taxiGal * GAL_L : 0;
  return {
    massKg: data.massKg,
    ...(data.kind === 'flow' ? { usableFuelL: data.usableFuelL } : {}),
    fuel: { taxiL, reserveL: 0, reserveMin: 30 },
    settings: (paFt, tempC) => {
      if (data.kind === 'table') return tableSettings(data, paFt, tempC);
      if (data.kind === 'flow') return flowSettings(data, paFt);
      if (data.kind === 'map') return mapSettings(data, paFt, tempC);
      return data.kind === 'rpm' ? rpmSettings(data, paFt, tempC) : fixedSettings(data);
    },
    densityFt: (paFt, tempC) => paFt + DENSITY_FT_PER_C * (tempC - 15 + (2 * paFt) / 1000),
    climb: climbing ? (from, to, deviation) => tableClimb(climbing, from, to, deviation) : () => undefined,
    descent: () => undefined,
    source: { kind: data.kind, data },
  };
}

export function modelFor(profile: string): Model | undefined {
  const found = cruise.find((c) => c.profile === profile);
  if (found) return aquila(found);
  const other = cruiseTables.find((c) => c.profile === profile);
  return other && plain(other);
}
